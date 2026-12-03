// Données FICTIVES de démonstration : commerces, offres, réservations, avis.
// Tous les comptes ont le mot de passe  demo1234
//   Clients      : 20 100 001 … 20 100 004
//   Commerçants  : 20 200 001 … 20 200 016  (voir la liste affichée en fin de script)
// Relançable : `npm run db:seed` vide d'abord les tables puis réinsère.
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from '../db';

dotenv.config({ path: '.env.local' });
dotenv.config();

const PASSWORD = 'demo1234';

type Variant = { type: string; values: { label: string; price?: number }[] };
interface SeedOffer {
  title: string; description: string; item_type: 'Specific Product' | 'Surprise Box';
  original: number; price: number; left: number; pickup: string; days: number;
  image?: string; variants?: Variant[];
}
interface SeedBiz {
  name: string; type: string; city: string; address: string; lat: number; lng: number;
  open_from: string; open_to: string; description: string; image: string; rating: number;
  offers: SeedOffer[];
}

const IMG: Record<string, string> = {
  'Restaurant': 'resturant.jpg', 'Pâtisserie': 'patisserie.jpg', 'Boulangerie': 'boulangerie.jpg',
  'Hotel': 'hotel.jpg', 'Café': 'patisserie.jpg', 'Fast-food': 'fastfood.jpg',
  'Supermarché': 'supermarche.jpg', 'Épicerie': 'epicerie.jpg', 'Traiteur': 'traiteur.jpg',
  'Poulet & Rôtisserie': 'poulet.jpg', 'Poissonnerie': 'poissonnerie.jpg',
};
const img = (type: string) => `/image/${IMG[type] ?? 'autre.png'}`;

const BUSINESSES: SeedBiz[] = [
  // ───────── Restaurants ─────────
  { name: 'Restaurant El Medina', type: 'Restaurant', city: 'Tunis', address: '12 Rue Jemaa Ezzitouna, Médina de Tunis',
    lat: 36.7990, lng: 10.1707, open_from: '11:00', open_to: '23:00', rating: 4.6, image: img('Restaurant'),
    description: 'Cuisine tunisienne traditionnelle dans une maison de la médina. Nous sauvons chaque soir les plats du jour non servis.',
    offers: [
      { title: 'Couscous à l\'agneau (portion)', description: 'Couscous d\'agneau aux légumes du marché, préparé ce midi.', item_type: 'Specific Product', original: 18, price: 8, left: 6, pickup: 'Tous les jours 21:00 - 22:30', days: 5 },
      { title: 'Boîte surprise du chef', description: 'Un assortiment de plats du jour : entrée, plat et dessert.', item_type: 'Surprise Box', original: 30, price: 10, left: 4, pickup: 'Tous les jours 21:30 - 22:30', days: 5 },
    ] },
  { name: 'Le Jasmin Gourmand', type: 'Restaurant', city: 'Tunis', address: 'Avenue de la Liberté, Lac 2',
    lat: 36.8470, lng: 10.2700, open_from: '12:00', open_to: '23:30', rating: 4.4, image: img('Restaurant'),
    description: 'Restaurant méditerranéen. Nos plats préparés en trop deviennent des paniers à petit prix.',
    offers: [
      { title: 'Lasagnes maison', description: 'Lasagnes bolognaise gratinées, portion individuelle.', item_type: 'Specific Product', original: 16, price: 7, left: 8, pickup: 'Tous les jours 22:00 - 23:00', days: 4 },
      { title: 'Pizza du soir', description: 'Pizza préparée en fin de service — choisis ta taille.', item_type: 'Specific Product', original: 14, price: 6, left: 10, pickup: 'Tous les jours 22:00 - 23:00', days: 4,
        variants: [{ type: 'Taille', values: [{ label: 'Moyenne', price: 6 }, { label: 'Grande', price: 9 }] }] },
    ] },
  { name: 'Dar Sfaxia', type: 'Restaurant', city: 'Sfax', address: 'Rue Habib Bourguiba, Sfax',
    lat: 34.7406, lng: 10.7603, open_from: '11:30', open_to: '22:30', rating: 4.7, image: img('Restaurant'),
    description: 'Spécialités sfaxiennes : poisson, kafteji, ojja. Zéro gaspillage en cuisine.',
    offers: [
      { title: 'Ojja aux fruits de mer', description: 'Ojja crevettes et merguez, servie avec pain.', item_type: 'Specific Product', original: 20, price: 9, left: 5, pickup: 'Tous les jours 21:30 - 22:30', days: 3 },
      { title: 'Panier Kafteji', description: 'Kafteji frais + salade méchouia.', item_type: 'Specific Product', original: 12, price: 5, left: 7, pickup: 'Tous les jours 21:30 - 22:30', days: 3 },
    ] },
  // ───────── Pâtisseries ─────────
  { name: 'Pâtisserie Les Délices de Carthage', type: 'Pâtisserie', city: 'Tunis', address: '45 Avenue Habib Bourguiba, Tunis',
    lat: 36.7992, lng: 10.1815, open_from: '07:00', open_to: '21:00', rating: 4.8, image: img('Pâtisserie'),
    description: 'Pâtisserie fine et orientale. Les gâteaux du jour sont proposés à prix cassé avant la fermeture.',
    offers: [
      { title: 'Assortiment de baklawa (500 g)', description: 'Baklawa aux amandes et pistaches, fabriquée ce matin.', item_type: 'Specific Product', original: 25, price: 12, left: 6, pickup: 'Tous les jours 19:00 - 20:30', days: 4 },
      { title: 'Boîte surprise pâtisseries', description: 'Un mélange de 6 pâtisseries du jour : millefeuille, éclairs, tartelettes…', item_type: 'Surprise Box', original: 24, price: 8, left: 5, pickup: 'Tous les jours 19:30 - 20:30', days: 4 },
      { title: 'Gâteau fraisier (part)', description: 'Part individuelle de fraisier, crème légère.', item_type: 'Specific Product', original: 7, price: 3.5, left: 10, pickup: 'Tous les jours 19:00 - 20:30', days: 2 },
    ] },
  { name: 'Maison Zriba', type: 'Pâtisserie', city: 'Sousse', address: 'Boulevard 14 Janvier, Sousse',
    lat: 35.8256, lng: 10.6369, open_from: '06:30', open_to: '20:30', rating: 4.5, image: img('Pâtisserie'),
    description: 'Zriba, makroud, cornes de gazelle… et tout le fait-maison du jour à prix réduit en fin de journée.',
    offers: [
      { title: 'Makroud au miel (6 pièces)', description: 'Makroud fourrés aux dattes, frits du jour.', item_type: 'Specific Product', original: 9, price: 4, left: 12, pickup: 'Tous les jours 18:30 - 20:00', days: 5 },
      { title: 'Cornes de gazelle (douzaine)', description: 'Douze cornes de gazelle aux amandes.', item_type: 'Specific Product', original: 20, price: 10, left: 6, pickup: 'Tous les jours 18:30 - 20:00', days: 5 },
    ] },
  { name: 'Sucré Salé Bakery', type: 'Pâtisserie', city: 'Ariana', address: 'Cité Ennasr 2, Ariana',
    lat: 36.8625, lng: 10.1647, open_from: '08:00', open_to: '20:00', rating: 4.3, image: img('Pâtisserie'),
    description: 'Cakes, cupcakes et viennoiseries modernes.',
    offers: [
      { title: 'Cupcakes assortis (x4)', description: 'Quatre cupcakes du jour, glaçage aux saveurs variées.', item_type: 'Specific Product', original: 14, price: 6, left: 8, pickup: 'Tous les jours 18:00 - 19:30', days: 3 },
      { title: 'Cheesecake spéculoos (entier)', description: 'Cheesecake entier, 8 parts.', item_type: 'Specific Product', original: 40, price: 22, left: 2, pickup: 'Tous les jours 18:00 - 19:30', days: 2 },
    ] },
  // ───────── Boulangeries ─────────
  { name: 'Boulangerie Le Fournil du Lac', type: 'Boulangerie', city: 'Tunis', address: 'Les Berges du Lac 1, Tunis',
    lat: 36.8340, lng: 10.2290, open_from: '06:00', open_to: '20:00', rating: 4.5, image: img('Boulangerie'),
    description: 'Pains artisanaux et viennoiseries. Les invendus du jour sont à prix mini à partir de 18h.',
    offers: [
      { title: 'Panier viennoiseries', description: 'Croissants, pains au chocolat, chaussons du jour.', item_type: 'Surprise Box', original: 15, price: 5, left: 9, pickup: 'Tous les jours 18:30 - 19:45', days: 4 },
      { title: 'Pain de campagne + 2 baguettes', description: 'Pain au levain et deux baguettes tradition.', item_type: 'Specific Product', original: 5, price: 2, left: 14, pickup: 'Tous les jours 18:30 - 19:45', days: 4 },
    ] },
  { name: 'Baguette d\'Or', type: 'Boulangerie', city: 'Sfax', address: 'Route de Tunis km 2, Sfax',
    lat: 34.7550, lng: 10.7400, open_from: '05:30', open_to: '21:00', rating: 4.2, image: img('Boulangerie'),
    description: 'Boulangerie de quartier, four à bois.',
    offers: [
      { title: 'Lot de 6 baguettes', description: 'Six baguettes cuites cet après-midi.', item_type: 'Specific Product', original: 3.6, price: 1.8, left: 20, pickup: 'Tous les jours 19:00 - 20:30', days: 3 },
      { title: 'Boîte surprise boulangerie', description: 'Pains spéciaux, brioches et tartes salées.', item_type: 'Surprise Box', original: 12, price: 4, left: 7, pickup: 'Tous les jours 19:00 - 20:30', days: 3 },
    ] },
  // ───────── Hôtels ─────────
  { name: 'Hôtel Le Palmier Doré', type: 'Hotel', city: 'Nabeul', address: 'Zone touristique, Hammamet',
    lat: 36.4000, lng: 10.6150, open_from: '07:00', open_to: '23:00', rating: 4.5, image: img('Hotel'),
    description: 'Hôtel 4★ en bord de mer. Les surplus du buffet (salades, plats chauds, desserts) sont proposés au public en fin de service.',
    offers: [
      { title: 'Panier buffet du soir', description: 'Plats chauds, salades et desserts du buffet de ce soir.', item_type: 'Surprise Box', original: 45, price: 15, left: 6, pickup: 'Tous les jours 21:30 - 22:30', days: 6 },
      { title: 'Plateau desserts de l\'hôtel', description: 'Assortiment de desserts : tiramisu, crème brûlée, fruits frais.', item_type: 'Specific Product', original: 28, price: 10, left: 5, pickup: 'Tous les jours 21:30 - 22:30', days: 6 },
    ] },
  { name: 'Hôtel Médina Palace', type: 'Hotel', city: 'Sousse', address: 'Boulevard Taieb Mhiri, Sousse',
    lat: 35.8330, lng: 10.6300, open_from: '06:30', open_to: '23:00', rating: 4.3, image: img('Hotel'),
    description: 'Hôtel de ville, petit-déjeuner et dîner buffet. Démarche anti-gaspi avec Forsa Okhra.',
    offers: [
      { title: 'Panier petit-déjeuner', description: 'Viennoiseries, pain, confitures, fromages, fruits du buffet.', item_type: 'Surprise Box', original: 30, price: 10, left: 8, pickup: 'Tous les jours 10:30 - 11:30', days: 6 },
      { title: 'Plat du jour (x2 portions)', description: 'Deux portions du plat chaud du restaurant de l\'hôtel.', item_type: 'Specific Product', original: 36, price: 14, left: 4, pickup: 'Tous les jours 21:30 - 22:30', days: 6 },
    ] },
  { name: 'Resort La Perle Bleue', type: 'Hotel', city: 'Monastir', address: 'Route de la Corniche, Skanes, Monastir',
    lat: 35.7640, lng: 10.8340, open_from: '07:00', open_to: '23:30', rating: 4.6, image: img('Hotel'),
    description: 'Resort all-inclusive. Chaque soir, le surplus du buffet est redistribué.',
    offers: [
      { title: 'Panier méditerranéen', description: 'Poissons grillés, légumes, salades et pain frais.', item_type: 'Surprise Box', original: 50, price: 18, left: 5, pickup: 'Tous les jours 22:00 - 23:00', days: 7 },
      { title: 'Corbeille de fruits & pâtisseries', description: 'Fruits de saison et mini-pâtisseries du buffet.', item_type: 'Specific Product', original: 22, price: 8, left: 6, pickup: 'Tous les jours 22:00 - 23:00', days: 7 },
    ] },
  // ───────── Autres commerces food ─────────
  { name: 'Café Sidi Chebaane', type: 'Café', city: 'Tunis', address: 'Sidi Bou Saïd, Tunis',
    lat: 36.8708, lng: 10.3414, open_from: '08:00', open_to: '23:00', rating: 4.4, image: img('Café'),
    description: 'Café avec vue sur la baie. Gâteaux, bambalouni et thés.',
    offers: [
      { title: 'Bambalouni (x6)', description: 'Six beignets tunisiens sucrés du jour.', item_type: 'Specific Product', original: 6, price: 3, left: 10, pickup: 'Tous les jours 20:00 - 22:00', days: 3 },
    ] },
  { name: 'Fast Burger House', type: 'Fast-food', city: 'Ariana', address: 'Avenue de l\'Environnement, Ariana',
    lat: 36.8665, lng: 10.1950, open_from: '11:00', open_to: '01:00', rating: 4.0, image: img('Fast-food'),
    description: 'Burgers, tacos, sandwichs. Les menus préparés en trop sont vendus moitié prix.',
    offers: [
      { title: 'Menu burger + frites', description: 'Burger bœuf, frites maison et boisson.', item_type: 'Specific Product', original: 15, price: 7.5, left: 10, pickup: 'Tous les jours 23:00 - 00:30', days: 4,
        variants: [{ type: 'Burger', values: [{ label: 'Classic', price: 7.5 }, { label: 'Double cheese', price: 9.5 }] }] },
      { title: 'Boîte surprise snack', description: 'Tacos, nuggets et sandwich du jour.', item_type: 'Surprise Box', original: 18, price: 6, left: 6, pickup: 'Tous les jours 23:00 - 00:30', days: 4 },
    ] },
  { name: 'Chez Fatma Traiteur', type: 'Traiteur', city: 'Sfax', address: 'Rue Mongi Slim, Sfax',
    lat: 34.7330, lng: 10.7500, open_from: '09:00', open_to: '20:00', rating: 4.7, image: img('Traiteur'),
    description: 'Traiteur pour mariages et événements. Les plats en surplus des commandes sont proposés au public.',
    offers: [
      { title: 'Plateau brik & salades (6 pers.)', description: 'Briks, salade tunisienne, méchouia, olives.', item_type: 'Specific Product', original: 45, price: 20, left: 3, pickup: 'Tous les jours 17:00 - 19:00', days: 3 },
      { title: 'Boîte surprise traiteur', description: 'Plats salés et sucrés du jour.', item_type: 'Surprise Box', original: 30, price: 11, left: 5, pickup: 'Tous les jours 17:00 - 19:00', days: 3 },
    ] },
  { name: 'Supermarché Bio Frais', type: 'Supermarché', city: 'Ben Arous', address: 'Zone Industrielle, Ben Arous',
    lat: 36.7531, lng: 10.2189, open_from: '08:00', open_to: '21:00', rating: 4.1, image: img('Supermarché'),
    description: 'Produits frais proches de leur date limite, à prix réduit : fruits, légumes, produits laitiers.',
    offers: [
      { title: 'Panier fruits & légumes (5 kg)', description: 'Fruits et légumes de saison un peu mûrs, parfaits pour le jour même.', item_type: 'Surprise Box', original: 18, price: 6, left: 12, pickup: 'Tous les jours 19:00 - 20:30', days: 5 },
      { title: 'Lot yaourts & fromages', description: 'Yaourts nature et fromages, date proche (3 jours).', item_type: 'Specific Product', original: 12, price: 5, left: 9, pickup: 'Tous les jours 19:00 - 20:30', days: 5 },
    ] },
  { name: 'Épicerie Baladi', type: 'Épicerie', city: 'Bizerte', address: 'Rue de Constantinople, Bizerte',
    lat: 37.2744, lng: 9.8739, open_from: '07:30', open_to: '21:30', rating: 4.2, image: img('Épicerie'),
    description: 'Épicerie de quartier : conserves, épices, produits secs.',
    offers: [
      { title: 'Panier épicerie du terroir', description: 'Huile d\'olive, harissa, pâtes, conserves (DLC courte).', item_type: 'Surprise Box', original: 25, price: 9, left: 7, pickup: 'Tous les jours 18:00 - 20:30', days: 6 },
    ] },
  { name: 'Poulet Braisé Le Coq', type: 'Poulet & Rôtisserie', city: 'Sfax', address: 'Avenue Majida Boulila, Sfax',
    lat: 34.7390, lng: 10.7650, open_from: '11:00', open_to: '23:00', rating: 4.3, image: img('Poulet & Rôtisserie'),
    description: 'Poulet rôti, grillades et accompagnements.',
    offers: [
      { title: 'Demi-poulet rôti + frites', description: 'Demi-poulet rôti, frites et salade.', item_type: 'Specific Product', original: 16, price: 8, left: 8, pickup: 'Tous les jours 22:00 - 23:00', days: 3 },
    ] },
  { name: 'Poissonnerie La Goulette', type: 'Poissonnerie', city: 'Tunis', address: 'Port de La Goulette, Tunis',
    lat: 36.8180, lng: 10.3050, open_from: '07:00', open_to: '19:00', rating: 4.6, image: img('Poissonnerie'),
    description: 'Poisson frais du jour. Les invendus sont proposés en lots à petit prix pour être cuisinés le soir même.',
    offers: [
      { title: 'Lot de poissons du jour (2 kg)', description: 'Sardines, dorade et rouget, pêche du matin.', item_type: 'Surprise Box', original: 28, price: 12, left: 6, pickup: 'Tous les jours 17:30 - 18:45', days: 2 },
    ] },
];

const CUSTOMERS = [
  { phone: '20100001', name: 'Amine Ben Salah' },
  { phone: '20100002', name: 'Sarra Trabelsi' },
  { phone: '20100003', name: 'Yassine Gharbi' },
  { phone: '20100004', name: 'Ines Mansouri' },
];
const REVIEW_COMMENTS = [
  'Super rapport qualité-prix, tout était frais !', 'Très bonne idée contre le gaspillage, je recommande.',
  'Accueil sympa et portions généreuses.', 'Bon plan, je reviendrai.', 'Panier surprise très généreux !',
];

(async () => {
  const hash = await bcrypt.hash(PASSWORD, 10);
  // Vide les tables dans l'ordre des dépendances
  // SET FOREIGN_KEY_CHECKS est propre à une connexion : on garde la même pour tout le bloc.
  const conn = await pool.getConnection();
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of ['sms_codes', 'user_favorites', 'offer_reviews', 'reviews', 'reservations', 'offers', 'businesses', 'users'])
    await conn.query(`TRUNCATE TABLE ${t}`);
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  conn.release();

  const customerIds: number[] = [];
  for (const c of CUSTOMERS) {
    const [r]: any = await pool.query(
      "INSERT INTO users (phone, password, role, name) VALUES (?, ?, 'customer', ?)", [c.phone, hash, c.name]);
    customerIds.push(r.insertId);
  }

  const offerRows: { id: number; price: number; left: number; businessId: number }[] = [];
  const bizIds: number[] = [];
  for (let i = 0; i < BUSINESSES.length; i++) {
    const b = BUSINESSES[i];
    const phone = `2020${String(i + 1).padStart(4, '0')}`;
    const [u]: any = await pool.query(
      "INSERT INTO users (phone, password, role, name) VALUES (?, ?, 'business', ?)", [phone, hash, b.name]);
    const [bz]: any = await pool.query(
      `INSERT INTO businesses (user_id, name, type, city, address, description, logo_url, cover_url, rating, lat, lng, open_from, open_to)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [u.insertId, b.name, b.type, b.city, b.address, b.description, b.image, b.image, b.rating, b.lat, b.lng, b.open_from, b.open_to]);
    bizIds.push(bz.insertId);
    console.log(`  commerçant ${phone}  →  ${b.name} (${b.type}, ${b.city})`);

    for (const o of b.offers) {
      const [r]: any = await pool.query(
        `INSERT INTO offers (business_id, title, description, category, item_type, original_price, discounted_price,
                             variants, items_left, pickup_time, valid_days, expires_at, image_url)
         VALUES (?,?,?,?,?,?,?,?,?,?,?, DATE_ADD(NOW(), INTERVAL ? DAY), ?)`,
        [bz.insertId, o.title, o.description, b.type, o.item_type, o.original, o.price,
         o.variants ? JSON.stringify(o.variants) : null, o.left, o.pickup, o.days, o.days, o.image ?? b.image]);
      offerRows.push({ id: r.insertId, price: o.price, left: o.left, businessId: bz.insertId });
    }
  }

  // Réservations : quelques retirées (completed), quelques en attente (pending)
  let n = 0;
  for (let k = 0; k < offerRows.length && k < 14; k++) {
    const o = offerRows[k];
    const user = customerIds[k % customerIds.length];
    const status = k % 3 === 0 ? 'pending' : 'completed';
    await pool.query(
      `INSERT INTO reservations (user_id, offer_id, quantity, status, reservation_code, unit_price, created_at)
       VALUES (?,?,?,?,?,?, DATE_SUB(NOW(), INTERVAL ? HOUR))`,
      [user, o.id, 1, status, String(1000 + ((k * 137) % 9000)), o.price, 2 + k * 5]);
    n++;
  }

  // Avis commerces + avis offres
  let reviews = 0;
  for (let k = 0; k < bizIds.length; k++) {
    for (let j = 0; j < 2; j++) {
      const user = customerIds[(k + j) % customerIds.length];
      await pool.query('INSERT IGNORE INTO reviews (user_id, business_id, rating, comment) VALUES (?,?,?,?)',
        [user, bizIds[k], j === 0 ? 5 : 4, REVIEW_COMMENTS[(k + j) % REVIEW_COMMENTS.length]]);
      reviews++;
    }
    await pool.query(
      'UPDATE businesses SET rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE business_id = ?) WHERE id = ?',
      [bizIds[k], bizIds[k]]);
  }
  for (let k = 0; k < offerRows.length; k += 2) {
    await pool.query('INSERT IGNORE INTO offer_reviews (offer_id, user_id, rating, comment) VALUES (?,?,?,?)',
      [offerRows[k].id, customerIds[k % customerIds.length], 5, REVIEW_COMMENTS[k % REVIEW_COMMENTS.length]]);
  }
  // Favoris
  await pool.query('INSERT IGNORE INTO user_favorites (user_id, business_id) VALUES (?,?),(?,?)',
    [customerIds[0], bizIds[0], customerIds[0], bizIds[3]]);

  console.log(`\nSeed terminé : ${CUSTOMERS.length} clients, ${BUSINESSES.length} commerces, ${offerRows.length} offres, ${n} réservations, ${reviews} avis.`);
  console.log(`Mot de passe de tous les comptes : ${PASSWORD}`);
  await pool.end();
})().catch(e => { console.error(e); process.exit(1); });
