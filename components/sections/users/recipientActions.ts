'use server';

import { revalidatePath } from 'next/cache';
import { currentUser, isAdmin } from '@/lib/auth/role';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { ALL_ALERTS } from '@/lib/alerts/registry';
import { cleanLists } from '@/lib/alerts/recipients';

/**
 * Users tab > Email recipients (admin only). Saves the To and Cc lists for one
 * 09:00 report email in lane_e.alert_recipients; the next 09:00 run uses them.
 * Saving the default lists, or Reset, removes the row so the code default applies.
 */
export interface RecipientResult { ok: boolean; error?: string }

export async function saveRecipients(kind: string, to: string[], cc: string[]): Promise<RecipientResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Admin only.' };
  const alert = ALL_ALERTS.find((a) => a.kind === kind);
  if (!alert) return { ok: false, error: 'Unknown email.' };
  const c = cleanLists({ to, cc });
  if (!c.ok) return c;
  const db = getSupabaseAdmin();
  if (!db) return { ok: false, error: 'Database not configured.' };
  const same = (a: readonly string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  if (same(alert.to, c.lists.to) && same(alert.cc, c.lists.cc)) return resetRecipients(kind);
  const me = await currentUser();
  const { error } = await db.from('alert_recipients').upsert(
    { kind, to_list: c.lists.to, cc_list: c.lists.cc, updated_by: me?.name ?? 'Admin', updated_at: new Date().toISOString() },
    { onConflict: 'kind' },
  );
  if (error) return { ok: false, error: 'Could not save. Please try again.' };
  revalidatePath('/');
  return { ok: true };
}

export async function resetRecipients(kind: string): Promise<RecipientResult> {
  if (!(await isAdmin())) return { ok: false, error: 'Admin only.' };
  const db = getSupabaseAdmin();
  if (!db) return { ok: false, error: 'Database not configured.' };
  const { error } = await db.from('alert_recipients').delete().eq('kind', kind);
  if (error) return { ok: false, error: 'Could not reset. Please try again.' };
  revalidatePath('/');
  return { ok: true };
}
