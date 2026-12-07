/**
 * Admin-edited recipient lists for the 09:00 report emails
 * (lane_e.alert_recipients, Users tab > Email recipients). A saved row
 * replaces an email's default To and Cc from lib/alerts/registry.ts; an email
 * with no row keeps its default. Pure helpers here; the database reads and
 * writes are in loadRecipientOverrides and the Users tab actions.
 */
import type { AdminClient } from '@/lib/supabase/server';
import { NAME, type Who } from '@/lib/smileclub/alerts';

/** A known person key, or an email address. */
export type Recipient = string;

export const PEOPLE: readonly Who[] = ['akbar', 'shadi', 'luvi', 'gautam', 'mj', 'mohan', 'fahad'];
const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export const isPerson = (r: string): r is Who => (PEOPLE as readonly string[]).includes(r);
export const isEmail = (r: string) => EMAIL.test(r);
export const recipientName = (r: Recipient) => (isPerson(r) ? NAME[r] : r);

export interface RecipientLists { to: Recipient[]; cc: Recipient[] }

/**
 * Cleans an edited list: trims, lower-cases addresses, drops blanks. Returns an
 * error when an entry is neither a known person nor an email address, when To
 * is empty, or when someone is listed twice.
 */
export function cleanLists(input: { to: string[]; cc: string[] }): { ok: true; lists: RecipientLists } | { ok: false; error: string } {
  const norm = (l: string[]) => l.map((r) => r.trim()).filter(Boolean).map((r) => (isPerson(r) ? r : r.toLowerCase()));
  const to = norm(input.to), cc = norm(input.cc);
  const bad = [...to, ...cc].find((r) => !isPerson(r) && !isEmail(r));
  if (bad) return { ok: false, error: `Not a valid email address: ${bad}` };
  if (!to.length) return { ok: false, error: 'Add at least one person in To.' };
  const all = [...to, ...cc];
  if (new Set(all).size !== all.length) return { ok: false, error: 'Someone is listed twice (To and Cc, or twice in one list).' };
  return { ok: true, lists: { to, cc } };
}

/** The alerts with any saved lists applied. Rows that fail cleanLists are ignored (the default stays). */
export function applyOverrides<A extends { kind: string; to: readonly Recipient[]; cc: readonly Recipient[] }>(
  alerts: readonly A[],
  rows: { kind: string; to_list: string[] | null; cc_list: string[] | null }[],
): A[] {
  const byKind = new Map(rows.map((r) => [r.kind, r]));
  return alerts.map((a) => {
    const row = byKind.get(a.kind);
    if (!row) return a;
    const c = cleanLists({ to: row.to_list ?? [], cc: row.cc_list ?? [] });
    return c.ok ? { ...a, to: c.lists.to, cc: c.lists.cc } : a;
  });
}

/** Saved rows, or [] when the table cannot be read (the defaults then apply). */
export async function loadRecipientOverrides(db: AdminClient): Promise<{ kind: string; to_list: string[]; cc_list: string[]; updated_by: string | null; updated_at: string }[]> {
  const { data, error } = await db.from('alert_recipients').select('kind,to_list,cc_list,updated_by,updated_at');
  return error ? [] : (data ?? []);
}
