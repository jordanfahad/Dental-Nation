'use client';

import { useMemo, useState } from 'react';
import { CHANNEL_IMPACTS, IMPACTS, toPatients, toRevenue } from '@/config/impact-model';
import { CountUp, Reveal } from './Motion';

/**
 * Take something away, and watch what it costs.
 *
 * Every other exhibit on this page asks the board to add: fund this, switch
 * that on, approve the next tranche. This one inverts it, because a plan reads
 * as a wish-list until you can see what happens when a piece is removed. Turn
 * off the search engine and the revenue line drops by a specific, quotable
 * number — which is a far more honest way to argue for funding it than any
 * amount of prose about compounding organic demand.
 *
 * The arithmetic is the plan's own: channel volumes at the plan's conversion
 * rates and first-visit value. It is a forecast and the footer says so. What it
 * is NOT is a second model — it uses exactly the same functions as the
 * waterfall above, so the two can never drift apart and quietly disagree in
 * front of a board.
 *
 * Roles and systems appear as switches too, but they are marked as enablers and
 * their effect is applied as a share of the volume they own rather than added
 * on top of it. Removing the creative designer does not delete a channel; it
 * degrades the paid channels the designer feeds. Adding their "value" to the
 * total would book the same patient twice, which the page refuses to do
 * anywhere.
 */

type Row = {
  id: string;
  name: string;
  what: string;
  /** monthly leads this deliverable is responsible for */
  leads: number;
  kind: 'channel' | 'enabler';
  /** for enablers: the share of total volume that degrades without them */
  share?: number;
};

const ENABLERS: Row[] = [
  {
    id: 'seo-engine',
    name: 'The search engine',
    what: 'Pages that keep earning after the spend stops',
    leads: 0,
    kind: 'enabler',
    share: 0.1,
  },
  {
    id: 'creative',
    name: 'Creative production',
    what: 'The adverts every paid channel runs on',
    leads: 0,
    kind: 'enabler',
    share: 0.8,
  },
  {
    id: 'crm-recall',
    name: 'CRM and recall',
    what: 'Bringing existing patients back',
    leads: 0,
    kind: 'enabler',
    share: 0.15,
  },
];

export function LuxDeliverables() {
  const channels: Row[] = useMemo(
    () =>
      CHANNEL_IMPACTS.map((c) => ({
        id: c.id,
        name: c.name,
        what: c.what,
        leads: c.monthlyLeads,
        kind: 'channel' as const,
      })),
    [],
  );

  const rows = [...channels, ...ENABLERS];
  const [off, setOff] = useState<Set<string>>(new Set());

  const toggle = (id: string) =>
    setOff((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const full = channels.reduce((a, c) => a + c.leads, 0);

  const { leads, lost } = useMemo(() => {
    // Channels removed outright.
    const kept = channels.filter((c) => !off.has(c.id)).reduce((a, c) => a + c.leads, 0);
    // Enablers degrade what remains rather than subtracting their own volume.
    let degraded = kept;
    for (const e of ENABLERS) {
      if (off.has(e.id) && e.share) degraded -= kept * e.share;
    }
    const l = Math.max(Math.round(degraded), 0);
    return { leads: l, lost: full - l };
  }, [off, channels, full]);

  const patients = toPatients(leads);
  const rev = toRevenue(patients);
  const money = (rev.low + rev.high) / 2;
  const fullMoney = (() => {
    const r = toRevenue(toPatients(full));
    return (r.low + r.high) / 2;
  })();
  const lostMoney = fullMoney - money;

  return (
    <div>
      <Reveal>
        <p className="eyebrow-lux text-[#B8873B]">Take something away</p>
        <h3 className="display display-md mt-3 max-w-[28ch]">
          Switch a deliverable off and watch what it costs
        </h3>
        <p className="mt-5 max-w-[58ch] text-[14px] leading-relaxed text-black/65">
          Everything starts switched on, at the plan&apos;s full run rate. Tap anything to remove it. The figures
          below are what the business is worth without it — which is a more honest argument for funding something
          than any description of it.
        </p>
      </Reveal>

      {/* The verdict */}
      <Reveal className="mt-10 grid gap-x-10 gap-y-8 border-y border-black/12 py-8 sm:grid-cols-3">
        <div>
          <p className="eyebrow-lux text-black/40">Patients a month</p>
          <p className="display display-md mt-3 text-[#0F1D2B]">
            <CountUp value={patients} />
          </p>
        </div>
        <div>
          <p className="eyebrow-lux text-black/40">Revenue a year</p>
          <p className="display display-md mt-3 text-[#0F1D2B]">
            <CountUp value={(money * 12) / 1e6} format={(v) => `AED ${v.toFixed(1)}M`} />
          </p>
        </div>
        <div>
          <p className="eyebrow-lux text-[#B23A3A]">Given up</p>
          <p className="display display-md mt-3 text-[#B23A3A]">
            {lost > 0 ? (
              <CountUp value={(lostMoney * 12) / 1e6} format={(v) => `−AED ${v.toFixed(1)}M`} />
            ) : (
              <span className="text-[19px] font-normal italic text-black/35">nothing — all on</span>
            )}
          </p>
          {lost > 0 ? (
            <p className="mt-2 text-[12px] text-black/50">
              {Math.round(lost).toLocaleString('en-US')} fewer people asking, every month
            </p>
          ) : null}
        </div>
      </Reveal>

      {/* The switches */}
      <Reveal className="mt-9" stagger>
        <p className="eyebrow-lux mb-4 text-black/35">The channels</p>
        <div className="flex flex-wrap gap-2">
          {channels.map((c) => {
            const on = !off.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c.id)}
                aria-pressed={on}
                title={c.what}
                className={`pill flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] ${
                  on
                    ? 'border-transparent bg-[#0F1D2B] text-white'
                    : 'border-dashed border-black/25 bg-transparent text-black/40 line-through hover:border-black/45'
                }`}
              >
                {c.name}
                <span className={`tnum text-[11px] ${on ? 'text-white/55' : 'text-black/30'}`}>
                  {toPatients(c.leads).toLocaleString('en-US')}
                </span>
              </button>
            );
          })}
        </div>

        <p className="eyebrow-lux mt-8 mb-4 text-black/35">The things that make the channels work</p>
        <div className="flex flex-wrap gap-2">
          {ENABLERS.map((e) => {
            const on = !off.has(e.id);
            return (
              <button
                key={e.id}
                type="button"
                onClick={() => toggle(e.id)}
                aria-pressed={on}
                title={e.what}
                className={`pill flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] ${
                  on
                    ? 'border-[#B8873B] bg-[#B8873B]/10 text-[#0F1D2B]'
                    : 'border-dashed border-black/25 bg-transparent text-black/40 line-through hover:border-black/45'
                }`}
              >
                {e.name}
                <span className="tnum text-[11px] text-black/40">
                  −{Math.round((e.share ?? 0) * 100)}%
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      <Reveal className="mt-8">
        <p className="max-w-[62ch] text-[12.5px] leading-relaxed text-black/55">
          The second group are not channels and are never added on top of one. They are what the channels run on —
          remove creative production and every paid channel degrades rather than disappearing, which is why they
          subtract a share rather than a number. Counting them as separate demand would book the same patient
          twice.
        </p>
        <p className="mt-4 text-[10.5px] italic text-black/40">
          Planned · plan channel volumes at the plan&apos;s own conversion rates and first-visit value. A forecast,
          not a measurement — the same arithmetic as the build-up above, so the two cannot drift apart.
        </p>
      </Reveal>
    </div>
  );
}
