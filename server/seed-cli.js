import 'dotenv/config';
import fs from 'node:fs';
import { db, initDb } from './db/index.js';
import { seedData } from './seed.js';
import { PATHS } from './config.js';

const reset = process.argv.includes('--reset');

if (reset) {
  if (db.mode === 'json' && fs.existsSync(PATHS.dataFile)) fs.unlinkSync(PATHS.dataFile);
  if (db.mode === 'mysql') {
    for (const table of ['comments', 'transactions', 'candidates', 'gift_tiers', 'banners_and_quotes', 'events', 'admins']) {
      await db.pool.query(`DELETE FROM \`${table}\``);
    }
  }
}

if (reset) {
  // initDb() mengisi data otomatis saat tabel kosong, jadi di sini init saja
  // lalu seed sekali agar tidak terjadi duplikasi.
  await db.init();
  await seedData(db);
  console.log('Seed selesai. Data contoh berhasil dibuat ulang.');
} else {
  await initDb();
  console.log(`Database siap (${db.mode}). ${(await db.list('events')).length} event tersedia.`);
}
process.exit(0);
