import { getSupabaseAdmin } from '@/lib/supabase/server';
import { ALL_ALERTS } from '@/lib/alerts/registry';
import { PEOPLE, applyOverrides, loadRecipientOverrides, recipientName } from '@/lib/alerts/recipients';
import { Card, SectionHeader } from '@/components/ui/Card';
import { RecipientsClient, type RecipientRow } from './RecipientsClient';

const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];

/**
 * Users tab > Email recipients (admin only): who receives each 09:00 report
 * email. Edits are stored in lane_e.alert_recipients and used from the next
 * 09:00 run; an email without saved edits uses its default list.
 */
export async function EmailRecipients() {
  const db = getSupabaseAdmin();
  const saved = db ? await loadRecipientOverrides(db).catch(() => []) : [];
  const current = applyOverrides(ALL_ALERTS, saved);
  const rows: RecipientRow[] = current.map((a, i) => {
    const row = saved.find((s) => s.kind === a.kind);
    return {
      kind: a.kind,
      label: a.label.replace(/\s*\(Mondays\)$/, ''),
      when: a.weekday != null ? `${DAYS[a.weekday]}, 9am` : 'Daily, 9am',
      to: [...a.to],
      cc: [...a.cc],
      edited: row ? `Changed by ${row.updated_by ?? 'an admin'} on ${new Date(row.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dubai' })}` : null,
      defaults: { to: [...ALL_ALERTS[i].to], cc: [...ALL_ALERTS[i].cc] },
    };
  });
  const people = PEOPLE.map((p) => ({ key: p, name: recipientName(p) }));

  return (
    <div id="email-recipients" className="scroll-mt-4">
    <Card>
      <SectionHeader eyebrow="Admin" title="Email recipients" right={<span className="text-[11px] text-ink-faint">{rows.length} report emails</span>} />
      <div className="px-5 pb-5 pt-4">
        <p className="text-[12.5px] leading-snug text-ink-soft">
          Who receives each 9am report email (Dubai time). Add or remove people, or type any other email address. Changes apply from the next 9am send.
        </p>
        <RecipientsClient rows={rows} people={people} />
      </div>
    </Card>
    </div>
  );
}
