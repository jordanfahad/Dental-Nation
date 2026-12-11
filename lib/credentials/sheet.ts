import 'server-only';
import { getSheetsClient, isGoogleConfigured } from '@/lib/sync/google-auth';
import type { AdminClient } from '@/lib/supabase/server';
import { detectColumns, rowKey } from './columns';

/**
 * Live reads of the Dental Nation credentials Google Sheet (shared read-only
 * with the dashboard service account). The sheet id lives in lane_e.app_secrets
 * (credentials_sheet_id), not in this public repo. Usernames and passwords are
 * read only on a verified reveal and never cached or stored.
 */
export const SHEET_KEY = 'credentials_sheet_id';

export interface CredentialRow { key: string; label: string; username: string; password: string; url: string; notes: string }

async function sheetId(db: AdminClient): Promise<string | null> {
  const { data } = await db.from('app_secrets').select('value').eq('key', SHEET_KEY).maybeSingle();
  return (data?.value as string | undefined)?.trim() || null;
}

/** Every row of the first tab, or an error message safe to show (no sheet contents). */
export async function readCredentials(db: AdminClient): Promise<{ rows: CredentialRow[] } | { error: string }> {
  if (!isGoogleConfigured()) return { error: 'Google access is not configured.' };
  const id = await sheetId(db);
  if (!id) return { error: 'The credentials sheet is not linked yet.' };
  try {
    const sheets = getSheetsClient();
    const meta = await sheets.spreadsheets.get({ spreadsheetId: id, fields: 'sheets(properties(sheetId,title))' });
    const tab = (meta.data.sheets ?? []).find((s) => s.properties?.sheetId === 0) ?? meta.data.sheets?.[0];
    const title = tab?.properties?.title;
    if (!title) return { error: 'The credentials sheet has no tabs.' };
    const res = await sheets.spreadsheets.values.get({ spreadsheetId: id, range: `'${title.replace(/'/g, "''")}'!A1:Z1000`, majorDimension: 'ROWS' });
    const values = (res.data.values ?? []).map((r) => r.map((c) => String(c ?? '').trim()));
    // The header is the first row that has a password column (allows a title row above it).
    const hi = values.findIndex((r) => detectColumns(r) != null);
    if (hi < 0) return { error: 'No password column found in the sheet header.' };
    const cols = detectColumns(values[hi])!;
    const at = (r: string[], i: number | null) => (i == null ? '' : r[i] ?? '');
    const rows = values.slice(hi + 1).flatMap((r, i) => {
      const label = at(r, cols.label);
      if (!label || (!at(r, cols.password) && !at(r, cols.username))) return [];
      return [{ key: rowKey(hi + 2 + i, label), label, username: at(r, cols.username), password: at(r, cols.password), url: at(r, cols.url), notes: at(r, cols.notes) }];
    });
    return { rows };
  } catch {
    return { error: 'The credentials sheet could not be read. Check it is still shared with the dashboard service account.' };
  }
}
