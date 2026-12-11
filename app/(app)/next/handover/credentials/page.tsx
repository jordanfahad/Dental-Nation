import type { Metadata } from 'next';
import { PreviewShell } from '@/components/next/PreviewShell';
import { HandoverTabs } from '@/components/next/handover/HandoverTabs';
import { CredentialsClient } from '@/components/next/handover/CredentialsClient';
import { getSupabaseAdmin } from '@/lib/supabase/server';
import { NAME, type Who } from '@/lib/smileclub/alerts';
import { ALERT_TO, credentialViewer } from '@/lib/credentials/access';
import { readCredentials } from '@/lib/credentials/sheet';

/**
 * Password credentials (/next/handover/credentials): the list of Dental Nation
 * logins by name only. Username and password are shown one at a time after a
 * one-time emailed code (actions.ts). Only Mr Akbar, Dr Luvi, Gautam, Ms Shadi
 * and Fahad can open this page.
 */
export const metadata: Metadata = {
  title: 'Password credentials',
  robots: { index: false, follow: false, nocache: true, noarchive: true },
};
export const dynamic = 'force-dynamic';

const card = 'my-4 rounded-[10px] border border-dn-line bg-white p-4 sm:p-5';

export default async function CredentialsPage() {
  const viewer = await credentialViewer();
  const db = getSupabaseAdmin();
  const sheet = viewer && db ? await readCredentials(db) : null;
  const log = viewer && db
    ? ((await db.from('credential_reveals').select('label,requested_by,created_at,revealed_at').order('created_at', { ascending: false }).limit(20)).data ?? [])
    : [];
  const when = (s: string) => new Date(s).toLocaleString('en-GB', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <PreviewShell active="Projects">
      <main className="mx-auto max-w-[1100px] px-4 pb-6 pt-6 sm:px-8 sm:pt-7">
        <HandoverTabs active="credentials" />
        {!viewer ? (
          <section className={card}><p className="m-0 text-[13px] text-dn-ink">Password credentials are available only to Mr Akbar, Dr Luvi, Gautam and Ms Shadi.</p></section>
        ) : (
          <>
            <section className={card}>
              <h1 className="m-0 mb-1 text-lg font-bold text-dn-navy">Password credentials</h1>
              <p className="m-0 mb-4 text-[12.5px] leading-relaxed text-dn-ink">
                Click View on a login. A 6 digit code is emailed{viewer.silent ? ' to you' : ` to ${ALERT_TO.map((w) => NAME[w]).join(', ')}, so everyone knows a password was viewed`}. Enter the code to see the username and password. Each code works once, for one login, for 10 minutes, and the login hides itself after a minute. To change a password, update the credentials sheet.
              </p>
              {sheet && 'error' in sheet ? (
                <p className="m-0 text-[13px] text-[#b42318]">{sheet.error}</p>
              ) : sheet && sheet.rows.length ? (
                <CredentialsClient items={sheet.rows.map((r) => ({ key: r.key, label: r.label }))} />
              ) : (
                <p className="m-0 text-[13px] text-dn-ink">No logins in the sheet yet.</p>
              )}
            </section>
            <section className={card}>
              <h2 className="m-0 mb-3 text-base font-bold text-dn-navy">Recent views</h2>
              {log.length ? (
                <ul className="m-0 list-none space-y-1 p-0 text-[12.5px] text-dn-ink">
                  {log.map((l, i) => (
                    <li key={i}>{when(l.created_at)}: {NAME[l.requested_by as Who] ?? l.requested_by}, {l.label}, {l.revealed_at ? 'opened' : 'code not used'}</li>
                  ))}
                </ul>
              ) : <p className="m-0 text-[12.5px] text-dn-ink">No views yet.</p>}
            </section>
          </>
        )}
      </main>
    </PreviewShell>
  );
}
