import { DATABASE_URL } from '../config.js';
import { createJsonAdapter } from './json.js';
import { createMysqlAdapter } from './mysql.js';
import { seedData } from '../seed.js';

export const db = DATABASE_URL ? createMysqlAdapter() : createJsonAdapter();

let ready;

export async function initDb() {
  if (!ready) {
    ready = (async () => {
      await db.init();
      const admins = await db.list('admins');
      if (!admins.length) await seedData(db);
    })();
  }
  return ready;
}
