import { Router, Response } from 'express';
import pool from '../db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/business/partners?city=&type=  — commerces partenaires
router.get('/partners', async (req, res: Response) => {
  const { city, type } = req.query;
  let query = `
    SELECT b.id, b.name, b.type, b.city, b.address, b.logo_url, b.rating,
           COUNT(DISTINCT o.id) AS active_offers
    FROM businesses b
    LEFT JOIN offers o ON o.business_id = b.id AND o.sold_out = FALSE
    WHERE 1 = 1`;
  const params: any[] = [];
  if (city) { query += ' AND b.city = ?'; params.push(city); }
  if (type) { query += ' AND b.type = ?'; params.push(type); }
  query += ' GROUP BY b.id ORDER BY b.rating DESC, active_offers DESC';
  try {
    const [rows] = await pool.query(query, params) as any;
    res.json(rows);
  } catch (err) {
    console.error('[GET /business/partners]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// GET /api/business/profile — profil du commerçant connecté
router.get('/profile', authenticate, requireRole('business'), async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, u.phone FROM businesses b JOIN users u ON u.id = b.user_id WHERE b.id = ?`,
      [req.user!.businessId]) as any;
    if (!rows[0]) { res.status(404).json({ error: 'Introuvable.' }); return; }
    res.json(rows[0]);
  } catch (err) {
    console.error('[GET /business/profile]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// PUT /api/business/profile
router.put('/profile', authenticate, requireRole('business'), async (req: AuthRequest, res: Response) => {
  const f = req.body;
  try {
    await pool.query(
      `UPDATE businesses SET
         name = COALESCE(?, name), type = COALESCE(?, type), city = COALESCE(?, city),
         address = COALESCE(?, address), description = COALESCE(?, description),
         logo_url = COALESCE(?, logo_url), open_from = COALESCE(?, open_from), open_to = COALESCE(?, open_to),
         lat = COALESCE(?, lat), lng = COALESCE(?, lng)
       WHERE id = ?`,
      [f.name ?? null, f.type ?? null, f.city ?? null, f.address ?? null, f.description ?? null,
       f.logo_url ?? null, f.open_from ?? null, f.open_to ?? null, f.lat ?? null, f.lng ?? null,
       req.user!.businessId]);
    res.json({ message: 'Profil mis à jour.' });
  } catch (err) {
    console.error('[PUT /business/profile]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// GET /api/business/dashboard — chiffres clés du commerçant
router.get('/dashboard', authenticate, requireRole('business'), async (req: AuthRequest, res: Response) => {
  try {
    const bid = req.user!.businessId;
    const [[kpi]] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM offers WHERE business_id = ? AND sold_out = FALSE) AS active_offers,
         COALESCE(SUM(CASE WHEN r.status = 'completed' THEN r.quantity END), 0) AS items_saved,
         COALESCE(SUM(CASE WHEN r.status = 'completed' THEN r.quantity * r.unit_price END), 0) AS revenue,
         COALESCE(SUM(CASE WHEN r.status = 'pending' THEN 1 END), 0) AS pending_reservations
       FROM reservations r JOIN offers o ON o.id = r.offer_id WHERE o.business_id = ?`,
      [bid, bid]) as any;
    res.json(kpi);
  } catch (err) {
    console.error('[GET /business/dashboard]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// GET /api/business/:id/reviews
router.get('/:id/reviews', async (req, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT rv.id, rv.user_id, rv.rating, rv.comment, rv.created_at,
              COALESCE(u.name, CONCAT('Client ***', RIGHT(u.phone, 2))) AS reviewer_phone
       FROM reviews rv JOIN users u ON rv.user_id = u.id
       WHERE rv.business_id = ? ORDER BY rv.created_at DESC`, [req.params.id]) as any;
    res.json(rows);
  } catch (err) {
    console.error('[GET /business/:id/reviews]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// POST /api/business/:id/reviews — avis client (un seul par commerce)
router.post('/:id/reviews', authenticate, requireRole('customer'), async (req: AuthRequest, res: Response) => {
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) { res.status(400).json({ error: 'Note invalide (1–5).' }); return; }
  try {
    const [dup] = await pool.query('SELECT id FROM reviews WHERE user_id = ? AND business_id = ?',
      [req.user!.userId, req.params.id]) as any;
    if (dup.length) { res.status(409).json({ error: 'Vous avez déjà noté ce commerce.' }); return; }
    await pool.query('INSERT INTO reviews (user_id, business_id, rating, comment) VALUES (?, ?, ?, ?)',
      [req.user!.userId, req.params.id, rating, comment ?? null]);
    await pool.query(
      'UPDATE businesses SET rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE business_id = ?) WHERE id = ?',
      [req.params.id, req.params.id]);
    res.status(201).json({ message: 'Avis publié.' });
  } catch (err) {
    console.error('[POST /business/:id/reviews]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// GET /api/business/:id — profil public (EN DERNIER)
router.get('/:id', async (req, res: Response) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.id, b.name, b.type, b.city, b.address, b.logo_url, b.cover_url, b.rating, b.description,
              b.open_from, b.open_to, b.lat, b.lng, 'food' AS sector,
              COUNT(DISTINCT o.id) AS active_offers
       FROM businesses b LEFT JOIN offers o ON o.business_id = b.id AND o.sold_out = FALSE
       WHERE b.id = ? GROUP BY b.id`, [req.params.id]) as any;
    if (!rows[0]) { res.status(404).json({ error: 'Introuvable.' }); return; }
    res.json(rows[0]);
  } catch (err) {
    console.error('[GET /business/:id]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

export default router;
