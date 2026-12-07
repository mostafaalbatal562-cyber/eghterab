/* One schema, two dialects.

   schema.sql is written in the shared subset (INTEGER PRIMARY KEY, no AUTOINCREMENT,
   no PRAGMA). SQLite runs it as-is; Postgres needs the id columns turned into identity
   columns, the SQLite append-only triggers replaced with a Postgres trigger, and
   `ADD COLUMN IF NOT EXISTS` instead of the PRAGMA column check. Nothing else differs. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dirOf } from './paths.mjs';

/* dirOf, not new URL(import.meta.url).pathname: on Windows the pathname is "/C:/Users/..." and the
   join below made "C:\C:\Users\...\schema.sql", which is what killed the laptop build at startup. */
const here = dirOf(import.meta.url);
export const schemaSql = () => readFileSync(path.join(here, 'schema.sql'), 'utf8');

/* Columns added to older databases by migrate(). Kept in one list so both drivers agree. */
export const ADDED_COLUMNS = [
  ['users', 'display_name', "TEXT NOT NULL DEFAULT ''"],
  ['users', 'email_verified', 'INTEGER NOT NULL DEFAULT 0'],
  ['entitlements', 'expires_at', 'TEXT'],
  ['listings', 'plan', "TEXT NOT NULL DEFAULT 'commission'"],
  ['sessions', 'platform', 'TEXT'],
  ['sessions', 'browser', 'TEXT'],
  ['sessions', 'kind', 'TEXT'],
  ['sessions', 'ua', 'TEXT'],
  ['sessions', 'last_seen_at', 'TEXT'],
  ['sessions', 'ip', 'TEXT'],
  ['ticket_replies', 'dedupe', 'TEXT'],
  ['users', 'home_lat', 'REAL'],
  ['users', 'home_lng', 'REAL'],
  ['users', 'home_area', 'TEXT'],
];

const APPEND_ONLY = ['audit_log', 'review_decisions'];

export function postgresSchema() {
  let ddl = schemaSql()
    .replace(/CREATE TRIGGER IF NOT EXISTS[\s\S]*?END;/g, '')
    .replace(/CREATE VIEW IF NOT EXISTS/g, 'CREATE OR REPLACE VIEW')
    .replace(/INTEGER PRIMARY KEY/g, 'integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY');
  ddl += `
CREATE OR REPLACE FUNCTION eghterab_append_only() RETURNS trigger LANGUAGE plpgsql AS $fn$
BEGIN
  RAISE EXCEPTION 'append-only: % on % is not allowed', TG_OP, TG_TABLE_NAME;
END
$fn$;
`;
  for (const t of APPEND_ONLY) {
    ddl += `DROP TRIGGER IF EXISTS ${t}_append_only ON ${t};
CREATE TRIGGER ${t}_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON ${t} FOR EACH STATEMENT EXECUTE FUNCTION eghterab_append_only();
`;
  }
  return ddl;
}

const pgType = (t) => t.replace(/\bINTEGER\b/g, 'integer').replace(/\bTEXT\b/g, 'text');

export const postgresColumns = () =>
  ADDED_COLUMNS.map(([t, c, ty]) => `ALTER TABLE ${t} ADD COLUMN IF NOT EXISTS ${c} ${pgType(ty)};`).join('\n');
