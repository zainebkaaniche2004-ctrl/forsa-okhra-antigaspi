import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { canonicalPhone, phoneLookupKeys, PHONE_DIGITS_SQL, INVALID_PHONE_MESSAGE } from '../utils/phone';

const router = Router();

async function findUsersByPhone(phone: string): Promise<any[]> {
  const keys = phoneLookupKeys(phone);
  const [rows] = await pool.query(
    `SELECT * FROM users WHERE ${PHONE_DIGITS_SQL()} IN (?)`, [keys]
  ) as any;
  return rows;
}

function signToken(user: any, businessId?: number) {
  return jwt.sign(
    { userId: user.id, role: user.role, businessId, sector: 'food', sectors: 'food' },
    process.env.JWT_SECRET as string,
    { expiresIn: '7d' }
  );
}

async function buildUser(user: any) {
  let extra: Record<string, any> = {};
  if (user.role === 'business') {
    const [biz] = await pool.query(
      'SELECT id, name, type, logo_url, open_from, open_to FROM businesses WHERE user_id = ?', [user.id]
    ) as any;
    if (biz[0]) {
      extra = {
        businessId: biz[0].id, businessLogo: biz[0].logo_url, businessName: biz[0].name, businessType: biz[0].type,
        openFrom: biz[0].open_from, openTo: biz[0].open_to,
        hasMenu: false, sector: 'food', sectors: 'food',
      };
    }
  }
  return { id: user.id, phone: user.phone, name: user.name, role: user.role, ...extra };
}

// POST /api/auth/register  — client ou commerçant
router.post('/register', async (req: Request, res: Response) => {
  const {
    phone: rawPhone, password, role, name, email,
    business_name, business_type, city, address, logo_url, lat, lng, open_from, open_to, description,
  } = req.body;

  if (!rawPhone || !password || !role) {
    res.status(400).json({ error: 'Téléphone, mot de passe et rôle requis.' }); return;
  }
  if (!['customer', 'business'].includes(role)) {
    res.status(400).json({ error: 'Rôle invalide.' }); return;
  }
  if (String(password).length < 6) {
    res.status(400).json({ error: 'Mot de passe : 6 caractères minimum.' }); return;
  }
  const phone = canonicalPhone(rawPhone);
  if (!phone) { res.status(400).json({ error: INVALID_PHONE_MESSAGE }); return; }
  if (role === 'business' && (!business_name || !business_type || !city || !address)) {
    res.status(400).json({ error: 'Nom, type, ville et adresse du commerce requis.' }); return;
  }

  const conn = await pool.getConnection();
  try {
    if ((await findUsersByPhone(phone)).length) {
      res.status(409).json({ error: 'Ce numéro est déjà utilisé.' }); return;
    }
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password, 10);
    const [u] = await conn.query(
      'INSERT INTO users (phone, password, role, name, email) VALUES (?, ?, ?, ?, ?)',
      [phone, hash, role, name ?? null, email ?? null]
    ) as any;
    let businessId: number | undefined;
    if (role === 'business') {
      const [b] = await conn.query(
        `INSERT INTO businesses (user_id, name, type, city, address, logo_url, lat, lng, open_from, open_to, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [u.insertId, business_name, business_type, city, address, logo_url ?? null,
         lat ?? null, lng ?? null, open_from ?? null, open_to ?? null, description ?? null]
      ) as any;
      businessId = b.insertId;
    }
    await conn.commit();
    const user = { id: u.insertId, phone, name: name ?? null, role };
    res.status(201).json({ token: signToken(user, businessId), user: await buildUser(user) });
  } catch (err) {
    await conn.rollback();
    console.error('[POST /auth/register]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  } finally { conn.release(); }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const { phone: rawPhone, password } = req.body;
  if (!rawPhone || !password) { res.status(400).json({ error: 'Téléphone et mot de passe requis.' }); return; }
  const phone = canonicalPhone(rawPhone);
  if (!phone) { res.status(401).json({ error: 'Numéro ou mot de passe incorrect.' }); return; }
  try {
    let user: any = null;
    for (const c of await findUsersByPhone(phone)) {
      if (await bcrypt.compare(password, c.password)) { user = c; break; }
    }
    if (!user) { res.status(401).json({ error: 'Numéro ou mot de passe incorrect.' }); return; }
    const built: any = await buildUser(user);
    res.json({ token: signToken(user, built.businessId), user: built });
  } catch (err) {
    console.error('[POST /auth/login]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query('SELECT id, phone, role, name FROM users WHERE id = ?', [req.user!.userId]) as any;
    if (!rows[0]) { res.status(404).json({ error: 'Utilisateur introuvable.' }); return; }
    res.json({ user: await buildUser(rows[0]) });
  } catch (err) {
    console.error('[GET /auth/me]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

router.post('/change-password', authenticate, async (req: AuthRequest, res: Response) => {
  const { old_password, new_password } = req.body;
  if (!old_password || !new_password || String(new_password).length < 6) {
    res.status(400).json({ error: 'Nouveau mot de passe : 6 caractères minimum.' }); return;
  }
  try {
    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user!.userId]) as any;
    if (!rows[0] || !(await bcrypt.compare(old_password, rows[0].password))) {
      res.status(401).json({ error: 'Ancien mot de passe incorrect.' }); return;
    }
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [await bcrypt.hash(new_password, 10), req.user!.userId]);
    res.json({ message: 'Mot de passe modifié.' });
  } catch (err) {
    console.error('[POST /auth/change-password]', err);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

router.post('/logout', (_req, res) => { res.json({ ok: true }); });

export default router;
