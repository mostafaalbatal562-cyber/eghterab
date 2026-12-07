/* Database facade.

   Picks a driver from DATABASE_URL and gives the rest of the server one async API:
     db.prepare(sql).get/all/run(...params)   (params are always `?`)
     db.exec(sql)
     db.tx(async (t) => { ... })              (t has the same prepare/exec shape)
   No DATABASE_URL means local SQLite in ./data/eghterab.db, which is how he runs it on
   his laptop: no database to install, no password to set.
*/
import path from 'node:path';
import { createSqlite } from './sqlite.mjs';
import { createPg, createPglite, databaseUrl } from './pgdb.mjs';
import { schemaSql, ADDED_COLUMNS } from './pgddl.mjs';

const url = databaseUrl();
const FILE = process.env.EGHTERAB_DB || path.join(process.cwd(), 'data', 'eghterab.db');

const driver = url.startsWith('pglite:')
  ? await createPglite()
  : url
    ? await createPg(url)
    : createSqlite(FILE);

export const db = {
  driver: driver.driver,
  prepare: (sql) => driver.prepare(sql),
  exec: (sql) => driver.exec(sql),
  tx: (fn) => driver.tx(fn),
};

export async function migrate() {
  await driver.applySchema(driver.driver === 'sqlite' ? schemaSql() : undefined);
  await driver.ensureColumns(ADDED_COLUMNS);
  /* Indexes over a column that ensureColumns just added have to come after it, or a database created
     before that column existed would fail to migrate. */
  await db.exec('CREATE UNIQUE INDEX IF NOT EXISTS ticket_replies_dedupe_idx ON ticket_replies(dedupe)');
  /* The view is the only place the Control reads accounts from, and it lists its columns one by one:
     a database created before a column existed keeps the old view, so it is rebuilt here every start. */
  await db.exec('DROP VIEW IF EXISTS users_public');
  await db.exec('CREATE VIEW users_public AS SELECT id, name, display_name, uni, college, year, phone, email, status, verified, created_at, home_area, home_lat, home_lng FROM users');
}

export const closeDb = () => driver.close();

export const now = () => new Date().toISOString();

export async function audit({ actorId = null, actorRole = '', action, targetKind = '', targetId = '', reason = '', meta = {} }) {
  await db.prepare('INSERT INTO audit_log (actor_id, actor_role, action, target_kind, target_id, reason, meta, created_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(actorId, actorRole, action, targetKind, String(targetId), reason, JSON.stringify(meta), now());
}

export async function notify(userId, kind, title, body = '') {
  await db.prepare('INSERT INTO notifications (user_id, kind, title, body, created_at) VALUES (?,?,?,?,?)')
    .run(userId, kind, title, body, now());
}
