import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthPayload {
  userId: number;
  role: 'customer' | 'business';
  businessId?: number;
  sector?: string;          // secteur principal du commerçant
  sectors?: string | null;  // CSV de tous ses secteurs (multi-secteur)
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  // Prefer httpOnly cookie; fall back to Authorization Bearer header
  const cookieToken = (req as any).cookies?.token;
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  const token = cookieToken || bearerToken;

  if (!token) {
    res.status(401).json({ error: 'Token manquant ou invalide.' });
    return;
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as AuthPayload;
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Token expiré ou invalide.' });
  }
}

/**
 * Comme `authenticate`, mais l'absence de token n'est PAS une erreur : la route
 * est simplement atteinte avec `req.user` non défini. Sert aux parcours ouverts
 * aux visiteurs non connectés (commande sans création de compte), où la même
 * route doit servir un client identifié comme un invité.
 *
 * Un token présent mais invalide ou expiré est ignoré plutôt que rejeté : le
 * visiteur retombe sur le parcours invité au lieu de se heurter à un 401 en
 * plein paiement.
 */
export function authenticateOptional(req: AuthRequest, _res: Response, next: NextFunction) {
  const cookieToken = (req as any).cookies?.token;
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  const token = cookieToken || bearerToken;

  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET as string) as AuthPayload;
    } catch { /* visiteur non connecté */ }
  }
  next();
}

export function requireRole(role: 'customer' | 'business') {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== role) {
      res.status(403).json({ error: `Accès réservé aux ${role === 'business' ? 'commerçants' : 'clients'}.` });
      return;
    }
    // Token business sans businessId (ancien payload ou compte incomplet) :
    // toutes les requêtes WHERE business_id = ? échoueraient. 401 avec « Token »
    // dans le message → le frontend purge la session et force la reconnexion.
    if (role === 'business' && !req.user.businessId) {
      res.status(401).json({ error: 'Token invalide (session commerçant incomplète). Reconnectez-vous.' });
      return;
    }
    next();
  };
}