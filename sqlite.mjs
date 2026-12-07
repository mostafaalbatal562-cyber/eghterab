/* SQLite driver (node:sqlite). Local mode: no dependencies, one file on disk.
   The driver interface is async even though SQLite here is synchronous, so the same
   server code runs on SQLite and Postgres without a second code path. */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export function createSqlite(file) {
  mkdirSync(path.dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec('PRAGMA journal_mode = WAL');
  raw.exec('PRAGMA foreign_keys = ON');

  const self = {
    driver: 'sqlite',
    raw,
    prepare(sql) {
      const s = raw.prepare(sql);
      return {
        get: async (...params) => s.get(...params),
        all: async (...params) => s.all(...params),
        run: async (...params) => {
          const r = s.run(...params);
          return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
        },
      };
    },
    exec: async (sql) => { raw.exec(sql); },
    async tx(fn) {
      /* IMMEDIATE, not plain BEGIN: the write lock is taken when the transaction opens instead of at
         the first write, so a count read inside a transaction is still true when that transaction
         inserts. Plain BEGIN lets two connections both read 19 accounts and both insert the 20th. */
      raw.exec('BEGIN IMMEDIATE');
      try {
        const v = await fn({ prepare: self.prepare, exec: self.exec });
        raw.exec('COMMIT');
        return v;
      } catch (e) {
        try { raw.exec('ROLLBACK'); } catch {}
        throw e;
      }
    },
    async applySchema(ddl) { raw.exec(ddl); },
    async ensureColumns(list) {
      for (const [table, column, type] of list) {
        const cols = raw.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
        if (!cols.includes(column)) raw.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
      }
    },
    close: async () => raw.close(),
  };
  return self;
}
