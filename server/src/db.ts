import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config(); // .env en repli

const pool = mysql.createPool({
  host:               process.env.DB_HOST || 'localhost',
  port:               Number(process.env.DB_PORT) || 3306,
  user:               process.env.DB_USER || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME || 'forsa_antigaspi',
  waitForConnections: true,
  connectionLimit:    10,
  // Les colonnes DECIMAL sont renvoyées en nombres, JSON déjà parsé.
  decimalNumbers:     false,
});

export default pool;
