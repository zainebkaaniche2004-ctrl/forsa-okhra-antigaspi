// Crée la base (si besoin) et applique db/schema.sql.  `--drop` la recrée à neuf.
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config({ path: '.env.local' });
dotenv.config();

(async () => {
  const dbName = process.env.DB_NAME || 'forsa_antigaspi';
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  if (process.argv.includes('--drop')) await conn.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${dbName}\``);
  await conn.query(fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf8'));
  console.log(`Base « ${dbName} » prête.`);
  await conn.end();
})().catch(e => { console.error(e); process.exit(1); });
