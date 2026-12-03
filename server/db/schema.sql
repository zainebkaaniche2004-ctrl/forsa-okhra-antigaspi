-- Forsa Okhra — module anti-gaspillage (food)
-- MySQL 8 / MariaDB 10.5+. Exécuté par `npm run db:init` (server/).

CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  phone       VARCHAR(20)  NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('customer','business') NOT NULL,
  name        VARCHAR(100) NULL,
  email       VARCHAR(190) NULL,
  address     VARCHAR(255) NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS businesses (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL,
  type        VARCHAR(50)  NOT NULL,          -- Restaurant, Pâtisserie, Hotel, Boulangerie…
  city        VARCHAR(50)  NOT NULL,
  address     VARCHAR(255) NOT NULL,
  description TEXT NULL,
  logo_url    TEXT NULL,
  cover_url   TEXT NULL,
  rating      DECIMAL(2,1) DEFAULT 0.0,
  lat         DECIMAL(10,7) NULL,
  lng         DECIMAL(10,7) NULL,
  open_from   VARCHAR(5) NULL,                -- 'HH:MM'
  open_to     VARCHAR(5) NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS offers (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  business_id      INT NOT NULL,
  title            VARCHAR(150) NOT NULL,
  description      TEXT NULL,
  category         VARCHAR(50) NOT NULL,
  item_type        ENUM('Specific Product','Surprise Box') NOT NULL,
  original_price   DECIMAL(10,2) NOT NULL,
  discounted_price DECIMAL(10,2) NOT NULL,
  variants         JSON NULL,                 -- [{type, values:[{label, price}]}]
  items_left       INT NOT NULL DEFAULT 0,
  pickup_time      VARCHAR(100) NULL,
  valid_days       INT NULL,
  expires_at       DATETIME NULL,
  image_url        TEXT NULL,
  sold_out         BOOLEAN DEFAULT FALSE,
  sold_out_at      DATETIME NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_offers_business (business_id),
  INDEX idx_offers_active (sold_out, expires_at),
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reservations (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  offer_id         INT NOT NULL,
  quantity         INT NOT NULL DEFAULT 1,
  status           ENUM('pending','completed','cancelled') DEFAULT 'pending',
  reservation_code VARCHAR(10) NOT NULL,      -- code présenté au commerçant au retrait
  selected_variant JSON NULL,
  unit_price       DECIMAL(10,2) NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE
);

-- Avis sur un commerce
CREATE TABLE IF NOT EXISTS reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  business_id INT NOT NULL,
  rating      DECIMAL(2,1) NOT NULL,
  comment     TEXT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_review_per_business (user_id, business_id),
  FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Avis sur une offre
CREATE TABLE IF NOT EXISTS offer_reviews (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  offer_id          INT NOT NULL,
  user_id           INT NOT NULL,
  rating            DECIMAL(2,1) NOT NULL,
  comment           TEXT NULL,
  moderation_status ENUM('safe','review','blocked') NOT NULL DEFAULT 'safe',
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_review_per_offer (user_id, offer_id),
  FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_favorites (
  user_id     INT NOT NULL,
  business_id INT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, business_id),
  FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
);

-- Codes de confirmation de réservation (SMS en prod, affiché à l'écran en démo)
CREATE TABLE IF NOT EXISTS sms_codes (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  target     VARCHAR(100) NOT NULL,
  type       VARCHAR(30)  NOT NULL,
  code       VARCHAR(10)  NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts   INT NOT NULL DEFAULT 0,
  UNIQUE KEY uniq_target_type (target, type)
);
