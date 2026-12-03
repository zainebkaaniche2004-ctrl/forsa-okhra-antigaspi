import { Router, Response } from 'express';
import pool from '../db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// ──────────────────────────────────────────────────────────
// POST /api/reservations/request-sms
// ──────────────────────────────────────────────────────────
router.post(
  '/request-sms',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;

    // Générer le code et le stocker en DB
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    await pool.query(
      `INSERT INTO sms_codes (target, type, code, expires_at, attempts)
       VALUES (?, 'reservation', ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE), 0)
       ON DUPLICATE KEY UPDATE code = VALUES(code), expires_at = VALUES(expires_at), attempts = 0`,
      [String(userId), code]
    );
    if (process.env.NODE_ENV !== 'production') console.log(`[SMS] Code pour user ${userId} : ${code}`);

    // Démo : aucun SMS réel (Twilio retiré). Le code est renvoyé dans la réponse
    // et affiché par l'interface. Pour de vrais SMS, branche Twilio ici.
    // Hors production ou variables manquantes → renvoyer le code en clair
    res.json({
      message: 'Code SMS envoyé.',
      dev_code: code,
    });
  }
);

// SMS codes stored in DB (sms_codes table) — keyed by userId, type='reservation'

// ──────────────────────────────────────────────────────────
// POST /api/reservations
// Body : { offer_id, quantity, sms_code }
// ──────────────────────────────────────────────────────────
router.post(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    const { offer_id, quantity, sms_code, selected_variant } = req.body;
    const userId = req.user!.userId;

    if (!offer_id || !quantity || !sms_code) {
      res.status(400).json({ error: 'offer_id, quantity et sms_code sont requis.' });
      return;
    }
    if (Number(quantity) <= 0 || !Number.isFinite(Number(quantity))) {
      res.status(400).json({ error: 'La quantité doit être un nombre positif.' });
      return;
    }

    // Nom saisi à la réservation : enregistré sur le compte s'il n'en a pas encore.
    if (typeof req.body.buyer_name === 'string' && req.body.buyer_name.trim()) {
      await pool.query(
        "UPDATE users SET name = ? WHERE id = ? AND (name IS NULL OR name = '')",
        [req.body.buyer_name.trim().slice(0, 100), userId]
      );
    }

    // 1. Vérifier le code SMS depuis la DB
    const [codeRows] = await pool.query(
      `SELECT * FROM sms_codes WHERE target = ? AND type = 'reservation' AND expires_at > NOW()`,
      [String(userId)]
    ) as any;
    const stored = codeRows[0];
    if (!stored) {
      res.status(400).json({ error: 'Code SMS invalide ou expiré.' });
      return;
    }
    if (stored.attempts >= 5) {
      await pool.query(`DELETE FROM sms_codes WHERE target = ? AND type = 'reservation'`, [String(userId)]);
      res.status(429).json({ error: 'Trop de tentatives. Demandez un nouveau code.' });
      return;
    }
    if (stored.code !== String(sms_code)) {
      await pool.query(`UPDATE sms_codes SET attempts = attempts + 1 WHERE target = ? AND type = 'reservation'`, [String(userId)]);
      res.status(400).json({ error: 'Code SMS invalide ou expiré.' });
      return;
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // 2. Lire l'offre avec verrou
      const [offerRows] = await conn.query(
        'SELECT * FROM offers WHERE id = ? AND sold_out = FALSE FOR UPDATE',
        [offer_id]
      ) as any;

      const offer = offerRows[0];
      if (!offer) {
        await conn.rollback();
        res.status(404).json({ error: 'Offre introuvable ou épuisée.' });
        return;
      }

      if (offer.items_left < quantity) {
        await conn.rollback();
        res.status(409).json({ error: `Stock insuffisant. Il reste ${offer.items_left} article(s).` });
        return;
      }

      // 3. Déduire le stock
      const newLeft = offer.items_left - quantity;
      const soldOut = newLeft === 0 ? 1 : 0;
      await conn.query(
        `UPDATE offers SET items_left = ?, sold_out = ?,
         sold_out_at = CASE WHEN ? = 1 AND sold_out = FALSE THEN NOW() ELSE sold_out_at END
         WHERE id = ?`,
        [newLeft, soldOut, soldOut, offer_id]
      );

      // 4. Compute unit_price from selected variant (or fall back to offer.discounted_price)
      let unitPrice: number = parseFloat(offer.discounted_price);
      if (selected_variant && offer.variants) {
        try {
          const varGroups = typeof offer.variants === 'string'
            ? JSON.parse(offer.variants)
            : offer.variants;
          for (const group of (varGroups ?? [])) {
            const selectedLabel = selected_variant[group.type];
            if (selectedLabel) {
              const choice = (group.values ?? []).find((v: any) =>
                typeof v === 'string' ? v === selectedLabel : v.label === selectedLabel
              );
              if (choice && typeof choice === 'object' && choice.price != null) {
                // variant price is the discounted price for that variant
                unitPrice = parseFloat(choice.price);
                break;
              }
            }
          }
        } catch {}
      }

      // 5. Créer la réservation
      const reservationCode = Math.floor(1000 + Math.random() * 9000).toString();
      const [result] = await conn.query(
        `INSERT INTO reservations (user_id, offer_id, quantity, status, reservation_code, selected_variant, unit_price)
         VALUES (?, ?, ?, 'pending', ?, ?, ?)`,
        [
          userId, offer_id, quantity, reservationCode,
          selected_variant ? JSON.stringify(selected_variant) : null,
          unitPrice,
        ]
      ) as any;

      // 6. Invalider le code SMS
      await conn.query(`DELETE FROM sms_codes WHERE target = ? AND type = 'reservation'`, [String(userId)]);

      await conn.commit();

      res.status(201).json({
        message: 'Réservation créée avec succès !',
        reservation: {
          id: result.insertId,
          offer_id,
          quantity,
          status: 'pending',
          reservation_code: reservationCode,
        },
      });
    } catch (err) {
      await conn.rollback();
      console.error('[POST /reservations]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    } finally {
      conn.release();
    }
  }
);

// ──────────────────────────────────────────────────────────
// GET /api/reservations/mine  — historique du client connecté
// ──────────────────────────────────────────────────────────
router.get(
  '/mine',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    try {
      const [rows] = await pool.query(
        `SELECT
           r.id, r.offer_id, r.quantity, r.status, r.reservation_code, r.created_at,
           o.title, o.description, o.item_type, o.category,
           o.original_price, o.discounted_price,
           o.pickup_time, o.image_url,
           b.id AS business_id,
           b.name AS business_name,
           b.address, b.city, b.rating,
           CASE WHEN b.logo_url LIKE 'data:%' THEN CONCAT('/api/business/', b.id, '/logo') ELSE b.logo_url END AS business_logo,
           (SELECT rating FROM offer_reviews WHERE user_id = r.user_id AND offer_id = o.id LIMIT 1) AS my_offer_rating
         FROM reservations r
         JOIN offers     o ON r.offer_id    = o.id
         JOIN businesses b ON o.business_id = b.id
         WHERE r.user_id = ?
         ORDER BY r.created_at DESC`,
        [req.user!.userId]
      ) as any;

      res.json(rows);
    } catch (err) {
      console.error('[GET /reservations/mine]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

// ──────────────────────────────────────────────────────────
// GET /api/reservations/business  — commandes reçues (commerçant)
// ──────────────────────────────────────────────────────────
router.get(
  '/business',
  authenticate,
  requireRole('business'),
  async (req: AuthRequest, res: Response) => {
    try {
      const [rows] = await pool.query(
        `SELECT
           r.id, r.quantity, r.status, r.reservation_code, r.created_at,
           r.selected_variant, r.unit_price,
           o.title, o.item_type, o.discounted_price,
           u.name  AS client_name,
           u.phone AS client_phone
         FROM reservations r
         JOIN offers     o ON r.offer_id    = o.id
         JOIN users      u ON r.user_id     = u.id
         WHERE o.business_id = ?
         ORDER BY r.created_at DESC`,
        [req.user!.businessId]
      ) as any;

      res.json(rows);
    } catch (err) {
      console.error('[GET /reservations/business]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

// ──────────────────────────────────────────────────────────
// PATCH /api/reservations/:id/status
// Body : { status: 'completed' | 'cancelled' }
// ──────────────────────────────────────────────────────────
router.patch(
  '/:id/status',
  authenticate,
  async (req: AuthRequest, res: Response) => {
    const { status } = req.body;
    const isCustomer = req.user!.role === 'customer';

    // Customers can only cancel; businesses can complete or cancel
    const allowed = isCustomer ? ['cancelled'] : ['completed', 'cancelled'];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Statut invalide.' });
      return;
    }

    const whereClause = isCustomer
      ? 'WHERE r.id = ? AND r.user_id = ?'
      : 'WHERE r.id = ? AND o.business_id = ?';
    const whereParam = isCustomer ? req.user!.userId : req.user!.businessId;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [existing] = await conn.query(
        `SELECT r.id, r.offer_id, r.quantity, r.status FROM reservations r
         JOIN offers o ON r.offer_id = o.id
         ${whereClause}`,
        [req.params.id, whereParam]
      ) as any;

      if (!existing[0]) {
        await conn.rollback();
        res.status(404).json({ error: 'Réservation introuvable ou accès refusé.' });
        return;
      }

      const reservation = existing[0];

      // Prevent double-cancellation or re-completing
      if (reservation.status === status) {
        await conn.rollback();
        res.json({ message: `Statut déjà : ${status}` });
        return;
      }

      await conn.query('UPDATE reservations SET status = ? WHERE id = ?', [status, req.params.id]);

      // Restore stock when cancelling a pending reservation
      if (status === 'cancelled' && reservation.status === 'pending') {
        await conn.query(
          `UPDATE offers
           SET items_left = items_left + ?,
               sold_out   = FALSE,
               sold_out_at = CASE WHEN sold_out = TRUE THEN NULL ELSE sold_out_at END
           WHERE id = ?`,
          [reservation.quantity, reservation.offer_id]
        );
      }

      await conn.commit();
      res.json({ message: `Statut mis à jour : ${status}` });
    } catch (err) {
      await conn.rollback();
      console.error('[PATCH /reservations/:id/status]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    } finally {
      conn.release();
    }
  }
);

export default router;