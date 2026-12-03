import { Router, Response } from 'express';
import pool from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const [rows]: any = await pool.query(
      'SELECT id, phone, name, role, address, email, created_at FROM users WHERE id = ?', [req.user!.userId]);
    if (!rows.length) { res.status(404).json({ error: 'Utilisateur introuvable.' }); return; }
    res.json(rows[0]);
  } catch (err) {
    console.error('[GET /users/me]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

router.patch('/me/name', authenticate, async (req: AuthRequest, res: Response) => {
  const name = String(req.body.name ?? '').trim().slice(0, 100);
  if (!name) { res.status(400).json({ error: 'Nom requis.' }); return; }
  await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, req.user!.userId]);
  res.json({ ok: true });
});

// Favoris : commerçants favoris du client
router.get('/me/favorites', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const [rows]: any = await pool.query(
      `SELECT b.id, b.name, b.type, 'food' AS sector, b.logo_url, b.city, COALESCE(b.rating, 0) AS rating
       FROM user_favorites f JOIN businesses b ON b.id = f.business_id
       WHERE f.user_id = ? ORDER BY f.created_at DESC`, [req.user!.userId]);
    res.json(rows);
  } catch (err) {
    console.error('[GET /users/me/favorites]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

router.post('/me/favorites/:businessId', authenticate, async (req: AuthRequest, res: Response) => {
  await pool.query('INSERT IGNORE INTO user_favorites (user_id, business_id) VALUES (?, ?)',
    [req.user!.userId, Number(req.params.businessId)]);
  res.json({ ok: true });
});

router.delete('/me/favorites/:businessId', authenticate, async (req: AuthRequest, res: Response) => {
  await pool.query('DELETE FROM user_favorites WHERE user_id = ? AND business_id = ?',
    [req.user!.userId, Number(req.params.businessId)]);
  res.json({ ok: true });
});

export default router;
