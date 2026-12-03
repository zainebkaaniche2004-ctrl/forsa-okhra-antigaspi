import { Router, Response } from 'express';
import pool from '../db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
// Démo : pas de modération IA — tous les avis sont publiés.
const moderateReview = async (_: { text: string; userId: number }) =>
  ({ status: 'safe' as 'safe' | 'review' | 'blocked', reason: '' });

const router = Router();

// ── Helper : calcule expires_at ───────────────────────────────────────────
// Pour "Aujourd'hui" (valid_days=1) : utilise l'heure de fin du pickup_time
// Pour multi-jours : aujourd'hui + (validDays-1) jours à open_to
function calcExpiresAt(validDays: number, openTo: string | null, pickupTime?: string | null): string {
  const d = new Date();

  // Produit "Aujourd'hui seulement" : expiration = aujourd'hui à l'heure de fin du retrait
  if (validDays === 1 && pickupTime && pickupTime.includes("Aujourd'hui")) {
    const match = pickupTime.match(/(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/);
    if (match) {
      const [h, m] = match[2].split(':').map(Number);
      d.setHours(h, m, 0, 0);
      return d.toISOString().slice(0, 19).replace('T', ' ');
    }
  }

  // Multi-jours : valid_days=1 → aujourd'hui, valid_days=2 → demain, etc.
  d.setDate(d.getDate() + validDays - 1);
  if (openTo) {
    const [h, m] = openTo.split(':').map(Number);
    d.setHours(h, m, 0, 0);
  } else {
    d.setHours(23, 59, 0, 0);
  }
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

// ──────────────────────────────────────────────
// GET /api/offers
// Public — filtres : ?city=&category=&item_type=
// ──────────────────────────────────────────────
router.get('/', async (req, res: Response) => {
  const { city, category, item_type } = req.query;

  // 1. Auto-expirer les offres dont expires_at est dépassé
  try {
    await pool.query(`
      UPDATE offers
      SET sold_out = TRUE, sold_out_at = NOW()
      WHERE sold_out = FALSE
        AND expires_at IS NOT NULL
        AND expires_at < NOW()
    `);
  } catch (e) {
    console.warn('[auto-expire]', e);
  }

  let query = `
    SELECT
      o.id, o.title, o.description, o.category, o.item_type,
      o.original_price, o.discounted_price, o.variants,
      o.items_left, o.pickup_time, o.valid_days, o.expires_at,
      o.image_url, o.sold_out, o.sold_out_at, o.created_at,
      b.id        AS business_id,
      b.name      AS restaurantName,
      b.address,  b.city, b.rating, b.lat, b.lng,
      b.open_from AS business_open_from,
      b.open_to   AS business_open_to
    FROM offers o
    JOIN businesses b ON o.business_id = b.id
    WHERE 1 = 1
  `;
  const params: any[] = [];

  if (city)      { query += ' AND b.city = ?';                           params.push(city);      }
  if (category)  { query += ' AND LOWER(o.category) = LOWER(?)';        params.push(category);  }
  if (item_type) { query += ' AND o.item_type = ?';                      params.push(item_type); }

  // Produits expirés par expires_at → cachés immédiatement
  // Produits "Aujourd'hui" sans expires_at → cachés dès que l'heure de fin de retrait est passée
  // Produits épuisés manuellement → visibles 1 jour
  query += " AND (o.expires_at IS NULL OR o.expires_at >= NOW())";
  query += " AND NOT (o.pickup_time LIKE 'Aujourd%hui%' AND TIME(NOW()) > STR_TO_DATE(TRIM(SUBSTRING_INDEX(o.pickup_time, ' - ', -1)), '%H:%i'))";
  query += " AND (o.sold_out = FALSE OR o.sold_out_at IS NULL OR o.sold_out_at > DATE_SUB(NOW(), INTERVAL 1 DAY))";
  query += ' ORDER BY o.sold_out ASC, o.created_at DESC';

  try {
    const [rows] = await pool.query(query, params) as any;
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json(rows);
  } catch (err) {
    console.error('[GET /offers]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ──────────────────────────────────────────────
// GET /api/offers/business/mine  (BEFORE /:id to avoid shadowing)
// ──────────────────────────────────────────────
router.get(
  '/business/mine',
  authenticate,
  requireRole('business'),
  async (req: AuthRequest, res: Response) => {
    try {
      // Auto-expire: expires_at dépassé
      try {
        await pool.query(`
          UPDATE offers SET sold_out = TRUE, sold_out_at = NOW()
          WHERE business_id = ? AND sold_out = FALSE
            AND expires_at IS NOT NULL AND expires_at < NOW()
        `, [req.user!.businessId]);
      } catch (e) { console.warn('[auto-expire/mine/expires_at]', e); }

      // Auto-expire: Aujourd'hui pickup window passée
      try {
        await pool.query(`
          UPDATE offers SET sold_out = TRUE, sold_out_at = NOW()
          WHERE business_id = ? AND sold_out = FALSE
            AND pickup_time LIKE 'Aujourd%hui%'
            AND TIME(NOW()) > STR_TO_DATE(TRIM(SUBSTRING_INDEX(pickup_time, ' - ', -1)), '%H:%i')
        `, [req.user!.businessId]);
      } catch (e) { console.warn('[auto-expire/mine/pickup]', e); }

      const [rows] = await pool.query(
        `SELECT * FROM offers
         WHERE business_id = ?
           AND (expires_at IS NULL OR expires_at >= NOW())
         ORDER BY sold_out ASC, created_at DESC`,
        [req.user!.businessId]
      ) as any;
      res.json(rows);
    } catch (err) {
      console.error('[GET /offers/business/mine]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

// ──────────────────────────────────────────────
// GET /api/offers/business/:id  — offres publiques d'un commerce
// ──────────────────────────────────────────────
router.get('/business/:id', async (req, res: Response) => {
  const bId = req.params.id;
  try {
    const [rows] = await pool.query(
      `SELECT
         o.id, o.title, o.description, o.category, o.item_type,
         o.original_price, o.discounted_price,
         o.items_left, o.pickup_time, o.valid_days, o.expires_at,
         o.image_url, o.sold_out, o.sold_out_at, o.created_at,
         b.id        AS business_id,
         b.name      AS restaurantName,
         b.address,  b.city, b.rating, b.lat, b.lng,
         b.open_from AS business_open_from,
         b.open_to   AS business_open_to
       FROM offers o
       JOIN businesses b ON o.business_id = b.id
       WHERE o.business_id = ?
         AND (o.expires_at IS NULL OR o.expires_at >= NOW())
         AND NOT (o.pickup_time LIKE 'Aujourd%hui%'
                  AND TIME(NOW()) > STR_TO_DATE(TRIM(SUBSTRING_INDEX(o.pickup_time, ' - ', -1)), '%H:%i'))
         AND (o.sold_out = FALSE OR o.sold_out_at IS NULL OR o.sold_out_at > DATE_SUB(NOW(), INTERVAL 1 DAY))
       ORDER BY o.sold_out ASC, o.created_at DESC`,
      [bId]
    ) as any;
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    res.json(rows);
  } catch (err) {
    console.error('[GET /offers/business/:id]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ──────────────────────────────────────────────
// GET /api/offers/:id
// ──────────────────────────────────────────────
router.get('/:id', async (req, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT o.*,
              b.name AS restaurantName, b.address, b.city, b.rating, b.lat, b.lng,
              b.open_from AS business_open_from, b.open_to AS business_open_to
       FROM offers o
       JOIN businesses b ON o.business_id = b.id
       WHERE o.id = ?`,
      [req.params.id]
    ) as any;

    if (!rows[0]) { res.status(404).json({ error: 'Offre introuvable.' }); return; }
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    res.json(rows[0]);
  } catch (err) {
    console.error('[GET /offers/:id]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ──────────────────────────────────────────────
// POST /api/offers
// ──────────────────────────────────────────────
router.post(
  '/',
  authenticate,
  requireRole('business'),
  async (req: AuthRequest, res: Response) => {
    const {
      title, description, category, item_type,
      original_price, discounted_price,
      items_left, pickup_time, image_url,
      valid_days, expires_at_iso, variants,
    } = req.body;

    const hasVariants = Array.isArray(variants) && variants.length > 0;

    if (!title || !category || !item_type || original_price == null || discounted_price == null || items_left == null) {
      res.status(400).json({ error: 'Champs obligatoires manquants.' });
      return;
    }
    if (String(title).length > 120) {
      res.status(400).json({ error: 'Le titre ne peut pas dépasser 120 caractères.' });
      return;
    }
    if (description && String(description).length > 500) {
      res.status(400).json({ error: 'La description ne peut pas dépasser 500 caractères.' });
      return;
    }
    if (Number(items_left) <= 0) {
      res.status(400).json({ error: 'Le stock doit être supérieur à 0.' });
      return;
    }
    if (!hasVariants && item_type !== 'Surprise Box' && Number(discounted_price) >= Number(original_price)) {
      res.status(400).json({ error: 'Le prix réduit doit être inférieur au prix original.' });
      return;
    }

    try {
      let expiresAt: string | null = null;
      if (expires_at_iso) {
        // Heure calculée côté client (fuseau horaire correct) → stocker en UTC MySQL
        expiresAt = new Date(expires_at_iso).toISOString().slice(0, 19).replace('T', ' ');
      } else if (valid_days && valid_days > 0) {
        const [bizRows] = await pool.query(
          'SELECT open_to FROM businesses WHERE id = ?',
          [req.user!.businessId]
        ) as any;
        const openTo = bizRows[0]?.open_to ?? null;
        expiresAt = calcExpiresAt(Number(valid_days), openTo, pickup_time ?? null);
      }

      const [result] = await pool.query(
        `INSERT INTO offers
           (business_id, title, description, category, item_type,
            original_price, discounted_price, items_left,
            pickup_time, image_url, valid_days, expires_at, variants)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user!.businessId, title, description ?? null, category, item_type,
          original_price, discounted_price, items_left,
          pickup_time ?? null, image_url ?? null,
          valid_days ?? null, expiresAt,
          hasVariants ? JSON.stringify(variants) : null,
        ]
      ) as any;

      res.status(201).json({ id: result.insertId, message: 'Offre créée.' });
    } catch (err) {
      console.error('[POST /offers]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

// ──────────────────────────────────────────────
// PUT /api/offers/:id
// ──────────────────────────────────────────────
router.put(
  '/:id',
  authenticate,
  requireRole('business'),
  async (req: AuthRequest, res: Response) => {
    const {
      title, description, category, item_type,
      original_price, discounted_price,
      items_left, pickup_time, image_url, sold_out,
      valid_days, expires_at_iso, variants,
    } = req.body;

    try {
      const [existing] = await pool.query(
        'SELECT id FROM offers WHERE id = ? AND business_id = ?',
        [req.params.id, req.user!.businessId]
      ) as any;

      if (!existing[0]) {
        res.status(404).json({ error: 'Offre introuvable ou accès refusé.' });
        return;
      }

      // Recalculer expires_at
      let expiresAt: string | null | undefined = undefined;
      if (expires_at_iso) {
        expiresAt = new Date(expires_at_iso).toISOString().slice(0, 19).replace('T', ' ');
      } else if (valid_days !== undefined) {
        if (valid_days && valid_days > 0) {
          const [bizRows] = await pool.query(
            'SELECT open_to FROM businesses WHERE id = ?',
            [req.user!.businessId]
          ) as any;
          const openTo = bizRows[0]?.open_to ?? null;
          expiresAt = calcExpiresAt(Number(valid_days), openTo, pickup_time ?? null);
        } else {
          expiresAt = null;
        }
      }

      await pool.query(
        `UPDATE offers SET
           title            = COALESCE(?, title),
           description      = COALESCE(?, description),
           category         = COALESCE(?, category),
           item_type        = COALESCE(?, item_type),
           original_price   = COALESCE(?, original_price),
           discounted_price = COALESCE(?, discounted_price),
           items_left       = COALESCE(?, items_left),
           pickup_time      = COALESCE(?, pickup_time),
           image_url        = COALESCE(?, image_url),
           sold_out         = COALESCE(?, sold_out),
           sold_out_at      = CASE
                                WHEN ? = 1 AND sold_out = FALSE THEN NOW()
                                ELSE sold_out_at
                              END,
           valid_days       = COALESCE(?, valid_days),
           expires_at       = COALESCE(?, expires_at),
           variants         = COALESCE(?, variants)
         WHERE id = ?`,
        [
          title, description, category, item_type,
          original_price, discounted_price, items_left,
          pickup_time, image_url,
          sold_out !== undefined ? (sold_out ? 1 : 0) : null,
          sold_out !== undefined ? (sold_out ? 1 : 0) : 0,
          valid_days ?? null,
          expiresAt ?? null,
          variants !== undefined ? (Array.isArray(variants) && variants.length > 0 ? JSON.stringify(variants) : null) : null,
          req.params.id,
        ]
      );

      res.json({ message: 'Offre mise à jour.' });
    } catch (err) {
      console.error('[PUT /offers/:id]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

// ──────────────────────────────────────────────
// DELETE /api/offers/:id
// ──────────────────────────────────────────────
router.delete(
  '/:id',
  authenticate,
  requireRole('business'),
  async (req: AuthRequest, res: Response) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [existing] = await conn.query(
        'SELECT id FROM offers WHERE id = ? AND business_id = ?',
        [req.params.id, req.user!.businessId]
      ) as any;

      if (!existing[0]) {
        await conn.rollback();
        res.status(404).json({ error: 'Offre introuvable ou accès refusé.' });
        return;
      }

      // Cancel any pending reservations so customers aren't left with ghost bookings
      await conn.query(
        `UPDATE reservations SET status = 'cancelled'
         WHERE offer_id = ? AND status = 'pending'`,
        [req.params.id]
      );

      await conn.query('DELETE FROM offers WHERE id = ?', [req.params.id]);

      await conn.commit();
      res.json({ message: 'Offre supprimée.' });
    } catch (err) {
      await conn.rollback();
      console.error('[DELETE /offers/:id]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    } finally {
      conn.release();
    }
  }
);

// ──────────────────────────────────────────────────────────
// GET /api/offers/:id/reviews  — avis publics d'une offre
// ──────────────────────────────────────────────────────────
router.get('/:id/reviews', async (req, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT rv.id, rv.user_id, rv.rating, rv.comment, rv.created_at,
              COALESCE(u.name, CONCAT('Client ***', RIGHT(u.phone, 2))) AS reviewer_name
       FROM offer_reviews rv
       JOIN users u ON rv.user_id = u.id
       WHERE rv.offer_id = ?
         AND rv.moderation_status IN ('safe')
       ORDER BY rv.created_at DESC`,
      [req.params.id]
    ) as any;
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.json(rows);
  } catch (err) {
    console.error('[GET /offers/:id/reviews]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ──────────────────────────────────────────────────────────
// POST /api/offers/:id/reviews  — poster un avis (client)
// Body : { rating, comment? }
// ──────────────────────────────────────────────────────────
router.post(
  '/:id/reviews',
  authenticate,
  requireRole('customer'),
  async (req: AuthRequest, res: Response) => {
    const { rating, comment } = req.body;
    const offerId = req.params.id;

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Note invalide (1–5).' });
      return;
    }
    if (comment && String(comment).length > 300) {
      res.status(400).json({ error: 'Le commentaire ne peut pas dépasser 300 caractères.' });
      return;
    }

    try {
      const [existing] = await pool.query(
        'SELECT id FROM offer_reviews WHERE user_id = ? AND offer_id = ?',
        [req.user!.userId, offerId]
      ) as any;
      if (existing.length > 0) {
        res.status(409).json({ error: 'Vous avez déjà laissé un avis pour cette offre.' });
        return;
      }

      let moderationStatus: 'safe' | 'review' | 'blocked' = 'safe';
      if (comment && comment.trim()) {
        const mod = await moderateReview({ text: comment, userId: req.user!.userId });
        if (mod.status === 'blocked') {
          res.status(422).json({ error: `Avis non publié : ${mod.reason}` });
          return;
        }
        moderationStatus = mod.status;
      }

      const [result] = await pool.query(
        `INSERT INTO offer_reviews (offer_id, user_id, rating, comment, moderation_status)
         VALUES (?, ?, ?, ?, ?)`,
        [offerId, req.user!.userId, rating, comment ?? null, moderationStatus]
      ) as any;

      const message = moderationStatus === 'review'
        ? 'Votre avis sera vérifié avant publication.'
        : 'Avis publié.';
      res.status(201).json({ id: result.insertId, message, underReview: moderationStatus === 'review' });
    } catch (err) {
      console.error('[POST /offers/:id/reviews]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

// ──────────────────────────────────────────────────────────
// PUT /api/offers/:id/reviews  — modifier son propre avis
// ──────────────────────────────────────────────────────────
router.put(
  '/:id/reviews',
  authenticate,
  requireRole('customer'),
  async (req: AuthRequest, res: Response) => {
    const { rating, comment } = req.body;
    const offerId = req.params.id;

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Note invalide (1–5).' }); return;
    }
    if (comment && String(comment).length > 300) {
      res.status(400).json({ error: 'Le commentaire ne peut pas dépasser 300 caractères.' }); return;
    }

    try {
      const [existing] = await pool.query(
        'SELECT id FROM offer_reviews WHERE user_id = ? AND offer_id = ?',
        [req.user!.userId, offerId]
      ) as any;
      if (existing.length === 0) {
        res.status(404).json({ error: 'Aucun avis à modifier.' }); return;
      }

      let moderationStatus: 'safe' | 'review' | 'blocked' = 'safe';
      if (comment && comment.trim()) {
        const mod = await moderateReview({ text: comment, userId: req.user!.userId });
        if (mod.status === 'blocked') {
          res.status(422).json({ error: `Avis non publié : ${mod.reason}` }); return;
        }
        moderationStatus = mod.status;
      }

      await pool.query(
        `UPDATE offer_reviews SET rating = ?, comment = ?, moderation_status = ?
         WHERE user_id = ? AND offer_id = ?`,
        [rating, comment ?? null, moderationStatus, req.user!.userId, offerId]
      );

      res.json({ message: 'Avis modifié.' });
    } catch (err) {
      console.error('[PUT /offers/:id/reviews]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

// ──────────────────────────────────────────────────────────
// DELETE /api/offers/:id/reviews  — supprimer son propre avis
// ──────────────────────────────────────────────────────────
router.delete(
  '/:id/reviews',
  authenticate,
  requireRole('customer'),
  async (req: AuthRequest, res: Response) => {
    try {
      const [result] = await pool.query(
        'DELETE FROM offer_reviews WHERE user_id = ? AND offer_id = ?',
        [req.user!.userId, req.params.id]
      ) as any;
      if (result.affectedRows === 0) {
        res.status(404).json({ error: 'Aucun avis à supprimer.' }); return;
      }
      res.json({ message: 'Avis supprimé.' });
    } catch (err) {
      console.error('[DELETE /offers/:id/reviews]', err);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  }
);

export default router;