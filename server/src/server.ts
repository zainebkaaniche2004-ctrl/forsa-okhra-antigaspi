import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

import authRoutes         from './routes/auth';
import offersRoutes       from './routes/offers';
import reservationsRoutes from './routes/reservations';
import businessRoutes     from './routes/business';
import usersRoutes        from './routes/users';

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET manquant (copie server/.env.example vers server/.env.local).');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || true, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => { res.json({ ok: true }); });

app.use('/api/auth',         authRoutes);
app.use('/api/offers',       offersRoutes);
app.use('/api/reservations', reservationsRoutes);
app.use('/api/business',     businessRoutes);
app.use('/api/users',        usersRoutes);

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => console.log(`API anti-gaspillage sur http://localhost:${PORT}`));
