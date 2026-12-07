/* Postgres driver.

   Two ways in, one implementation:
   - DATABASE_URL=postgres://... uses the `pg` pool against a real Postgres server.
   - DATABASE_URL=pglite:memory: uses PGlite (Postgres compiled to WASM) in-process. That
     exists so the test suites can run against real Postgres SQL on a machine with no
     server installed; it is not a production driver.

   Placeholders are rewritten here, once, so every call site keeps writing `?`.
   INSERTs get `RETURNING id` appended so `run()` can hand back lastInsertRowid the way
   the SQLite driver does. */
import { postgresSchema, postgresColumns } from './pgddl.mjs';

/* Rewrite ? to $n, skipping single-quoted strings and dollar-quoted blocks. */
export function toPg(sql) {
  let out = '';
  let n = 0;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (c === "'") {
      out += c;
      for (i++; i < sql.length; i++) {
        out += sql[i];
        if (sql[i] === "'" && sql[i + 1] === "'") { out += sql[++i]; continue; }
        if (sql[i] === "'") break;
      }
      continue;
    }
    if (c === '$' && sql[i + 1] === '$') {
      const end = sql.indexOf('$$', i + 2);
      if (end > -1) { out += sql.slice(i, end + 2); i = end + 1; continue; }
    }
    out += c === '?' ? `$${++n}` : c;
  }
  return out;
}

/* Which tables have an id column: parsed from schema.sql so a table without one
   (sessions is keyed by token_hash) never gets a bogus RETURNING id. */
import { schemaSql } from './pgddl.mjs';
const ID_TABLES = new Set();
for (const m of schemaSql().matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\n\);/g)) {
  if (/^\s*id\s/m.test(m[2])) ID_TABLES.add(m[1]);
}
const wantsId = (sql) => {
  const m = /^\s*insert\s+into\s+(\w+)/i.exec(sql);
  return !!m && ID_TABLES.has(m[1]) && !/returning/i.test(sql);
};

function makeDriver(driverName, rawQuery, exec, tx, close) {
  return {
    driver: driverName,
    prepare(sql) {
      const withId = wantsId(sql);
      const text = toPg(withId ? `${sql.replace(/;\s*$/, '')} RETURNING id` : sql);
      return {
        get: async (...params) => (await rawQuery(text, params)).rows[0] || null,
        all: async (...params) => (await rawQuery(text, params)).rows,
        /* changes is the server's own row count, not the length of the returned rows: an UPDATE with no
           RETURNING returns no rows but still changed one. Anything guarding on .changes depends on this. */
        run: async (...params) => {
          const r = await rawQuery(text, params);
          return { changes: Number(r.rowCount ?? r.rows.length), lastInsertRowid: withId && r.rows[0] ? Number(r.rows[0].id) : undefined };
        },
      };
    },
    exec: (sql) => exec(sql),
    tx,
    async applySchema() { await exec(postgresSchema()); },
    async ensureColumns() { await exec(postgresColumns()); },
    close,
  };
}

export async function createPg(url) {
  const pg = (await import('pg')).default;
  pg.types.setTypeParser(20, Number); /* int8 -> number, so counts compare like SQLite */
  pg.types.setTypeParser(1700, Number);
  const pool = new pg.Pool({
    connectionString: url,
    ssl: /sslmode=require/.test(url) ? { rejectUnauthorized: false } : undefined,
    max: 5,
  });
  const rawQuery = async (text, params = []) => {
    const r = await pool.query(text, params);
    return { rows: r.rows, rowCount: r.rowCount };
  };
  return makeDriver(
    'postgres',
    rawQuery,
    async (sql) => { await pool.query(sql); },
    async (fn) => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const tx = {
          prepare: (sql) => {
            const withId = wantsId(sql);
            const text = toPg(withId ? `${sql.replace(/;\s*$/, '')} RETURNING id` : sql);
            return {
              get: async (...p) => (await client.query(text, p)).rows[0] || null,
              all: async (...p) => (await client.query(text, p)).rows,
              run: async (...p) => {
                const r = await client.query(text, p);
                return { changes: Number(r.rowCount ?? r.rows.length), lastInsertRowid: withId && r.rows[0] ? Number(r.rows[0].id) : undefined };
              },
            };
          },
          exec: async (sql) => { await client.query(sql); },
        };
        const v = await fn(tx);
        await client.query('COMMIT');
        return v;
      } catch (e) {
        try { await client.query('ROLLBACK'); } catch {}
        throw e;
      } finally {
        client.release();
      }
    },
    () => pool.end(),
  );
}

export async function createPglite() {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  /* PGlite reports affectedRows as 0 for an UPDATE inside a transaction even when the row changed.
     Asking for the affected rows back gives an honest count on both paths. */
  const wantsCount = (sql) => /^\s*(update|delete)\b/i.test(sql) && !/returning/i.test(sql);
  const rawQuery = async (text, params = []) => {
    const counted = wantsCount(text);
    const r = await db.query(counted ? `${text.replace(/;\s*$/, '')} RETURNING 1` : text, params);
    return { rows: r.rows, rowCount: counted ? r.rows.length : (r.affectedRows ?? r.rows.length) };
  };
  return makeDriver(
    'postgres',
    rawQuery,
    async (sql) => { await db.exec(sql); },
    async (fn) => db.transaction(async (t) => fn({
      prepare: (sql) => {
        const withId = wantsId(sql);
        const counted = wantsCount(sql);
        const text = toPg(withId ? `${sql.replace(/;\s*$/, '')} RETURNING id` : counted ? `${sql.replace(/;\s*$/, '')} RETURNING 1` : sql);
        return {
          get: async (...p) => (await t.query(text, p)).rows[0] || null,
          all: async (...p) => (await t.query(text, p)).rows,
          run: async (...p) => {
            const r = await t.query(text, p);
            return { changes: r.rows.length, lastInsertRowid: withId && r.rows[0] ? Number(r.rows[0].id) : undefined };
          },
        };
      },
      exec: async (sql) => { await t.exec(sql); },
    })),
    async () => { await db.close(); },
  );
}

export const databaseUrl = () => process.env.DATABASE_URL || '';
