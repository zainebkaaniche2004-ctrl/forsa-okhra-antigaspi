# Forsa Okhra — module anti-gaspillage

Marketplace tunisienne d'**invendus alimentaires** : restaurants, pâtisseries, boulangeries, hôtels, traiteurs…
publient leurs surplus à prix réduit ; les clients les découvrent (liste ou carte), les réservent avec un code de
confirmation et les retirent sur place avec un code de retrait.

> Extrait de l'application Forsa Okhra, limité à la partie **food / anti-gaspillage**. Toutes les données de
> démonstration sont **fictives**.

## Fonctionnalités

**Client** : parcourir les offres (filtre ville / catégorie / produit ou boîte surprise, recherche, carte Leaflet),
détail d'offre avec variantes, réservation (code de confirmation → code de retrait), historique et annulation,
avis sur les offres et les commerces, pages publiques des partenaires.

**Commerçant** : tableau de bord (offres actives, articles sauvés, revenus), création / mise en ligne / suppression
d'offres, gestion des réservations (retiré / annulé, le stock est restitué à l'annulation).

## Stack

- Front : React 18 + TypeScript + Vite + Tailwind v4 + Leaflet + motion
- Back : Node + Express + TypeScript, MySQL (`mysql2`), JWT (`jsonwebtoken`), `bcryptjs`

## Démarrage

Prérequis : Node 20+, MySQL 8 (ou MariaDB 10.5+).

```bash
# 1. Backend
cd server
npm install
cp .env.example .env.local        # puis renseigne DB_PASSWORD et JWT_SECRET
npm run db:init                   # crée la base + les tables (db/schema.sql)
npm run db:seed                   # insère les données fictives
npm run dev                       # API sur http://localhost:4000

# 2. Frontend (autre terminal, à la racine)
npm install
npm run dev                       # http://localhost:5173  (proxy /api → :4000)
```

`npm run db:reset` (dans `server/`) supprime et recrée la base avec les données de démo.

## Comptes de démonstration

Mot de passe de tous les comptes : **`demo1234`**

| Rôle | Téléphone | Exemple |
|---|---|---|
| Client | `20100001` … `20100004` | Amine Ben Salah, Sarra Trabelsi… |
| Commerçant | `20200001` … `20200016` | `20200001` Restaurant El Medina, `20200004` Pâtisserie Les Délices de Carthage, `20200009` Hôtel Le Palmier Doré… |

Les 16 commerces fictifs : 3 restaurants, 3 pâtisseries, 2 boulangeries, 3 hôtels, 1 café, 1 fast-food,
1 traiteur, 1 supermarché, 1 épicerie, 1 rôtisserie, 1 poissonnerie — avec ~30 offres, des réservations et des avis.
Les offres expirent après quelques jours : relance `npm run db:seed` pour les renouveler.

## Code de confirmation (SMS)

Dans l'app d'origine, un SMS (Twilio) est envoyé avant chaque réservation. Ici **aucun SMS n'est envoyé** :
le code à 4 chiffres est renvoyé par l'API (`dev_code`) et affiché dans la fenêtre de réservation.
Pour de vrais SMS, branche ton fournisseur dans `server/src/routes/reservations.ts` (route `/request-sms`).

## Structure

```
server/
  db/schema.sql            schéma MySQL
  src/routes/              auth, offers, reservations, business, users
  src/scripts/             initDb.ts (schéma), seed.ts (données fictives)
src/
  App.tsx                  navigation par état (pas de router)
  components/              OfferCard, OfferDetailsModal, MapView, BusinessDashboard…
  api.ts                   appels HTTP
```

## Ce qui n'est volontairement pas inclus

Secteurs non-food, commandes de boutique, menus / happy hour, messagerie, notifications push, CEO dashboard,
commissions, publicités / pixel Meta, application mobile Capacitor, upload d'images (Cloudinary — les images de démo
sont dans `public/image/`).
