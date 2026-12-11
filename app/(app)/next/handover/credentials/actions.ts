'use server';

import { randomUUID } from 'node:crypto';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { sendEmail, emailConfigured } from '@/lib/notify/email';
import { OPS_ALERT_FROM } from '@/config/ops';
import { NAME, emailsOf, loadStoredEmails } from '@/lib/smileclub/alerts';
import { ALERT_TO, credentialViewer } from '@/lib/credentials/access';
import { readCredentials } from '@/lib/credentials/sheet';
import { CODE_TTL_MS, MAX_ATTEMPTS, MAX_REQUESTS_PER_HOUR, codeMatches, hashCode, newCode } from '@/lib/credentials/code';

/**
 * Password credentials sub-tab. requestCode emails a one-time code (to all four
 * viewers, or to Fahad only for his own views); revealLogin checks the code and
 * only then reads that one login from the sheet. Errors never include sheet text.
 */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const dubaiTime = (d: Date) => d.toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export async function requestCode(key: string): Promise<{ ok: true; requestId: string; sentTo: string } | { ok: false; error: string }> {
  const viewer = await credentialViewer();
  if (!viewer) return { ok: false, error: 'Your login cannot view credentials.' };
  const secret = process.env.AUTH_SESSION_SECRET;
  const db = getSupabaseAdmin();
  if (!db || !secret || !emailConfigured()) return { ok: false, error: 'Not available right now.' };

  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await db.from('credential_reveals').select('id', { count: 'exact', head: true }).eq('requested_by', viewer.who).gte('created_at', since);
  if ((count ?? 0) >= MAX_REQUESTS_PER_HOUR) return { ok: false, error: 'Too many requests in the last hour. Please try later.' };

  const sheet = await readCredentials(db);
  if ('error' in sheet) return { ok: false, error: sheet.error };
  const row = sheet.rows.find((r) => r.key === key);
  if (!row) return { ok: false, error: 'This login has moved in the sheet. Please refresh the page.' };

  if (!(await loadStoredEmails(db).catch(() => false))) return { ok: false, error: 'Not available right now.' };
  const recipients = viewer.silent ? ['fahad' as const] : [...ALERT_TO];
  const to = recipients.flatMap((w) => emailsOf(w));
  if (!to.length) return { ok: false, error: 'No email addresses found.' };

  const id = randomUUID();
  const code = newCode();
  const now = new Date();
  const { error } = await db.from('credential_reveals').insert({
    id, row_key: row.key, label: row.label, requested_by: viewer.who, code_hash: hashCode(code, id, secret),
    notified: recipients, silent: viewer.silent, expires_at: new Date(now.getTime() + CODE_TTL_MS).toISOString(),
  });
  if (error) return { ok: false, error: 'Not available right now.' };

  const by = NAME[viewer.who];
  const html = `<p>${esc(by)} asked to view the login for <b>${esc(row.label)}</b> on ${esc(dubaiTime(now))} (Dubai time).</p>
<p style="font-size:22px;letter-spacing:4px"><b>${code}</b></p>
<p>This code opens that one login, only for ${esc(by)}, within 10 minutes. ${viewer.silent ? '' : `This email goes to ${esc(ALERT_TO.map((w) => NAME[w]).join(', '))} so everyone knows a password was viewed. If you did not expect this, reply to all.`}</p>
<p><a href="https://reports.dentalnation.com/next/handover/credentials">Password credentials</a></p>`;
  const sent = await sendEmail({ to, subject: `Password view: ${row.label} (${by})`, html, from: OPS_ALERT_FROM });
  if (!sent.ok) return { ok: false, error: 'The code email could not be sent. Please try again.' };
  return { ok: true, requestId: id, sentTo: viewer.silent ? 'your inbox' : recipients.map((w) => NAME[w]).join(', ') };
}

export async function revealLogin(requestId: string, code: string): Promise<{ ok: true; login: { username: string; password: string; url: string; notes: string } } | { ok: false; error: string }> {
  const viewer = await credentialViewer();
  if (!viewer) return { ok: false, error: 'Your login cannot view credentials.' };
  const secret = process.env.AUTH_SESSION_SECRET;
  const db = getSupabaseAdmin();
  if (!db || !secret) return { ok: false, error: 'Not available right now.' };

  const { data: req } = await db.from('credential_reveals').select('id,row_key,requested_by,code_hash,attempts,expires_at,revealed_at').eq('id', requestId).maybeSingle();
  if (!req || req.requested_by !== viewer.who) return { ok: false, error: 'Request not found. Click View again.' };
  if (req.revealed_at) return { ok: false, error: 'This code was already used. Click View again.' };
  if (new Date(req.expires_at).getTime() < Date.now()) return { ok: false, error: 'The code has expired. Click View again.' };
  if (req.attempts >= MAX_ATTEMPTS) return { ok: false, error: 'Too many wrong codes. Click View again.' };

  if (!codeMatches(code, req.id, secret, req.code_hash)) {
    await db.from('credential_reveals').update({ attempts: req.attempts + 1 }).eq('id', req.id);
    const left = MAX_ATTEMPTS - req.attempts - 1;
    return { ok: false, error: left > 0 ? `Wrong code. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong codes. Click View again.' };
  }
  // Mark used first (single use even if two tabs submit together).
  const { data: claimed } = await db.from('credential_reveals').update({ revealed_at: new Date().toISOString() }).eq('id', req.id).is('revealed_at', null).select('id');
  if (!claimed?.length) return { ok: false, error: 'This code was already used. Click View again.' };

  const sheet = await readCredentials(db);
  if ('error' in sheet) return { ok: false, error: sheet.error };
  const row = sheet.rows.find((r) => r.key === req.row_key);
  if (!row) return { ok: false, error: 'This login has moved in the sheet. Please refresh the page.' };
  return { ok: true, login: { username: row.username, password: row.password, url: row.url, notes: row.notes } };
}
