/**
 * Code and hosting handover tab: how to move the dashboard from Vercel to
 * Dental Nation's Azure. Static content from config/hosting-handover.ts.
 */
import { NOTES, REPO_URL, SCHEDULES, SETTING_NAMES, STEPS, SYSTEM, ZIP_URL } from '@/config/hosting-handover';

const card = 'my-4 min-w-0 rounded-[10px] border border-dn-line bg-white p-4 sm:p-5';
const h2 = 'm-0 mb-3 text-base font-bold tracking-[-0.3px] text-dn-navy sm:text-lg';
const th = 'bg-[#f4f7f5] px-3 py-2.5 text-left align-bottom text-[10px] font-semibold tracking-[0.025em] text-[#657275]';
const td = 'border-b border-[#e8eeea] px-3 py-2.5 align-top';

export function HostingView() {
  return (
    <div>
      <section className={card}>
        <h1 className="m-0 mb-1 text-lg font-bold text-dn-navy">Code and hosting: moving the dashboard to Azure</h1>
        <p className="m-0 text-[12.5px] leading-relaxed text-dn-ink">
          For Dental Nation&apos;s IT or Azure administrator. The dashboard can run on Dental Nation&apos;s own Azure with the same address, the same logins and all its history. The code is below; the private settings are handed over in person (step 2).
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={ZIP_URL} className="rounded-md bg-dn-navy px-3 py-2 text-[12.5px] font-semibold text-white no-underline">Download the code (ZIP)</a>
          <a href={REPO_URL} className="rounded-md border border-dn-line px-3 py-2 text-[12.5px] font-semibold text-dn-navy no-underline">Open on GitHub</a>
        </div>
      </section>

      <section className={card}>
        <h2 className={h2}>What the system is made of</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-[12.5px] text-dn-ink">
            <thead><tr><th className={th}>Part</th><th className={th}>Today</th><th className={th}>After the move</th></tr></thead>
            <tbody>{SYSTEM.map((s) => <tr key={s.part}><td className={`${td} font-semibold`}>{s.part}</td><td className={td}>{s.what}</td><td className={td}>{s.after}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className={card}>
        <h2 className={h2}>Step by step</h2>
        <ol className="m-0 list-none space-y-3 p-0">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-md border border-dn-line bg-[#fbfaf7] p-3">
              <p className="m-0 text-[13.5px] font-bold text-dn-navy">{i + 1}. {s.title}</p>
              <p className="m-0 mt-0.5 text-[11.5px] font-semibold text-[#657275]">Who: {s.who}</p>
              <ul className="m-0 mt-2 space-y-1 pl-5 text-[12.5px] leading-relaxed text-dn-ink">{s.body.map((b) => <li key={b}>{b}</li>)}</ul>
            </li>
          ))}
        </ol>
      </section>

      <section className={card}>
        <h2 className={h2}>The three schedules</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-[12.5px] text-dn-ink">
            <thead><tr><th className={th}>Address path</th><th className={th}>How often</th><th className={th}>What it does</th></tr></thead>
            <tbody>{SCHEDULES.map((s) => <tr key={s.path}><td className={`${td} font-mono`}>{s.path}</td><td className={`${td} whitespace-nowrap`}>{s.every}</td><td className={td}>{s.what}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className={card}>
        <h2 className={h2}>Good to know</h2>
        <ul className="m-0 space-y-1 pl-5 text-[12.5px] leading-relaxed text-dn-ink">{NOTES.map((n) => <li key={n}>{n}</li>)}</ul>
      </section>

      <section className={card}>
        <h2 className={h2}>Setting names ({SETTING_NAMES.length})</h2>
        <p className="m-0 mb-3 text-[12.5px] text-dn-ink">The names only, to check nothing is missed. Some are optional; the values come from the export in step 2.</p>
        <p className="m-0 break-words font-mono text-[11.5px] leading-relaxed text-dn-ink">{SETTING_NAMES.join('  ')}</p>
      </section>
    </div>
  );
}
