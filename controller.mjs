/* Controller-mode data access.
   This module is the only place a controller request reads account data, and it is
   allowed to touch exactly two tables: users_public (a view with no sensitive
   columns) and the ticket it was opened for. It must never name messages,
   conversations, posts, listings, stories or reels. boundary.test.mjs enforces that.
   SQLite cannot grant per-table privileges to a role, so on Postgres this must be a
   separate DB user with SELECT on users_public only. See README. */
import { db } from './db.mjs';

export const PUBLIC_FIELDS = ['id', 'name', 'uni', 'college', 'year', 'phone', 'email', 'status', 'verified', 'created_at'];

export async function controllerAccount(ticketId) {
  const ticket = await db.prepare('SELECT id, user_id, kind, state, created_at FROM tickets WHERE id = ?').get(ticketId);
  if (!ticket) return null;
  const row = await db.prepare('SELECT * FROM users_public WHERE id = ?').get(ticket.user_id);
  if (!row) return null;
  const out = {};
  for (const k of PUBLIC_FIELDS) out[k] = row[k];
  return { ticket: { id: ticket.id, kind: ticket.kind, state: ticket.state, created_at: ticket.created_at }, account: out };
}

export async function controllerTicketThread(ticketId) {
  /* The ticket thread is the only private text a controller may see: it is the
     conversation the person opened with support. No other table is readable. */
  const t = await db.prepare('SELECT id, body, created_at FROM tickets WHERE id = ?').get(ticketId);
  if (!t) return null;
  const replies = await db.prepare("SELECT author_kind, body, created_at FROM ticket_replies WHERE ticket_id = ? AND author_kind IN ('user','staff') ORDER BY id").all(ticketId);
  return { ticket: t, replies };
}
