'use client';

import { useMemo, useState } from 'react';
import { CHANNEL_IMPACTS, PLAN_MONTHLY_QLS, toPatients, toRevenue } from '@/config/impact-model';
import { CountUp, Reveal } from './Motion';

/**
 * The waterfall — every action, in patients.
 *
 * The previous version put twelve checkbox cards under the chart, which made
 * the control heavier than the thing it controlled. Here the controls are
 * pills: one line each, state carried by fill rather than by a box, and the
 * bars animate to their new height when one is touched. The whole point is
 * that switching something off should feel like removing it.
 */

type Metric = 'leads' | 'patients' | 'revenue';

const W = 1000;
const H = 300;
const PAD = { top: 34, right: 10, bottom: 62, left: 10 };
const PLOT_H = H - PAD.top - PAD.bottom;

const STATE_COLOR: Record<string, string> = { LIVE: '#244260', PIPELINE: '#5793A3', FUTURE: '#A9BCCE' };

const BASELINE_LEADS = 612;

const fmt = (v: number, m: Metric) =>
  m === 'revenue'
    ? v >= 1_000_000
      ? `AED ${(v / 1_000_000).toFixed(2)}M`
      : `AED ${Math.round(v / 1000)}K`
    : Math.round(v).toLocaleString('en-US');

export function LuxWaterfall({ active, onToggle }: { active: Set<string>; onToggle: (id: string) => void }) {
  const [metric, setMetric] = useState<Metric>('patients');

  const convert = (leads: number) => {
    if (metric === 'leads') return leads;
    const p = toPatients(leads);
    if (metric === 'patients') return p;
    const r = toRevenue(p);
    return (r.low + r.high) / 2;
  };

  const { steps, total, target, baseVal } = useMemo(() => {
    const chosen = CHANNEL_IMPACTS.filter((c) => active.has(c.id));
    // Live channels contribute only what they add ABOVE today, since today's
    // volume already comes from them — see the note in the original waterfall.
    const livePlan = CHANNEL_IMPACTS.filter((c) => c.state === 'LIVE').reduce((a, c) => a + c.monthlyLeads, 0);
    const todayOf = (c: (typeof CHANNEL_IMPACTS)[number]) =>
      c.state === 'LIVE' && livePlan > 0 ? (BASELINE_LEADS * c.monthlyLeads) / livePlan : 0;

    const b = convert(BASELINE_LEADS);
    let cum = b;
    const st = chosen.map((c) => {
      const delta = convert(Math.max(c.monthlyLeads - todayOf(c), 0));
      const from = cum;
      cum += delta;
      return { item: c, from, to: cum, delta };
    });
    return { steps: st, total: cum, target: convert(PLAN_MONTHLY_QLS), baseVal: b };
  }, [active, metric]);

  const max = Math.max(total, target) * 1.1;
  const y = (v: number) => PAD.top + PLOT_H - (v / max) * PLOT_H;
  const cols = steps.length + 2;
  const colW = (W - PAD.left - PAD.right) / cols;
  const barW = Math.min(colW * 0.56, 54);
  const cx = (i: number) => PAD.left + colW * i + colW / 2;
  const pct = Math.round((total / target) * 100);

  return (
    <>
      {/* Metric switch — three words, not a control panel */}
      <Reveal className="mt-8 flex flex-wrap items-center gap-2">
        {(
          [
            ['leads', 'People who ask'],
            ['patients', 'Patients'],
            ['revenue', 'Revenue'],
          ] as [Metric, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setMetric(k)}
            className={`pill min-h-[38px] rounded-full border px-4 py-1.5 text-[12.5px] ${
              metric === k
                ? 'border-[#B8873B] bg-[#B8873B] text-white'
                : 'border-black/15 bg-transparent text-black/60 hover:border-black/35'
            }`}
          >
            {label}
          </button>
        ))}
        <span className="ml-1 text-[11.5px] text-black/40">per month, at full run rate</span>
      </Reveal>

      {/* The chart */}
      <Reveal className="mt-6">
        <div className="scroll-hint">
          <div className="scroll-x">
            <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[760px]" role="img" aria-label="What each action contributes">
              {/* target line */}
              <line x1={PAD.left} x2={W - PAD.right} y1={y(target)} y2={y(target)} stroke="#B8873B" strokeDasharray="4 5" strokeWidth={1.25} />
              <text x={W - PAD.right} y={y(target) - 9} textAnchor="end" fontSize={10.5} fontWeight={700} fill="#B8873B" letterSpacing="0.08em">
                PLAN TARGET · {fmt(target, metric)}
              </text>

              {/* today */}
              <rect className="anim-geo" x={cx(0) - barW / 2} y={y(baseVal)} width={barW} height={Math.max(y(0) - y(baseVal), 2)} fill="#0F1D2B" rx={2} />
              <text x={cx(0)} y={y(baseVal) - 9} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#0F1D2B">
                {fmt(baseVal, metric)}
              </text>
              <text x={cx(0)} y={PAD.top + PLOT_H + 20} textAnchor="middle" fontSize={10} fill="#0F1D2B" letterSpacing="0.1em">
                TODAY
              </text>

              {/* steps */}
              {steps.map((s, i) => {
                const k = i + 1;
                const top = y(s.to);
                const bot = y(s.from);
                return (
                  <g key={s.item.id}>
                    <line x1={cx(k - 1) + barW / 2} x2={cx(k) - barW / 2} y1={bot} y2={bot} stroke="#0F1D2B" strokeOpacity={0.18} strokeDasharray="2 3" />
                    <rect
                      className="anim-geo"
                      x={cx(k) - barW / 2}
                      y={top}
                      width={barW}
                      height={Math.max(bot - top, 2)}
                      fill={s.item.state === 'FUTURE' ? 'transparent' : STATE_COLOR[s.item.state]}
                      stroke={STATE_COLOR[s.item.state]}
                      strokeWidth={s.item.state === 'LIVE' ? 0 : 1.5}
                      strokeDasharray={s.item.state === 'FUTURE' ? '4 3' : undefined}
                      rx={2}
                    />
                    <text x={cx(k)} y={top - 8} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#244260">
                      +{fmt(s.delta, metric)}
                    </text>
                  </g>
                );
              })}

              {/* total */}
              <line x1={cx(cols - 2) + barW / 2} x2={cx(cols - 1) - barW / 2} y1={y(total)} y2={y(total)} stroke="#0F1D2B" strokeOpacity={0.18} strokeDasharray="2 3" />
              <rect className="anim-geo" x={cx(cols - 1) - barW / 2} y={y(total)} width={barW} height={Math.max(y(0) - y(total), 2)} fill="#B8873B" rx={2} />
              <text x={cx(cols - 1)} y={y(total) - 9} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#B8873B">
                {fmt(total, metric)}
              </text>
              <text x={cx(cols - 1)} y={PAD.top + PLOT_H + 20} textAnchor="middle" fontSize={10} fill="#0F1D2B" letterSpacing="0.1em">
                TOTAL
              </text>

              <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + PLOT_H} y2={PAD.top + PLOT_H} stroke="#0F1D2B" strokeOpacity={0.2} />
            </svg>
          </div>
        </div>
        <p className="no-print mt-1.5 text-[10.5px] text-black/40 sm:hidden">Swipe for the full build-up →</p>
      </Reveal>

      {/* Verdict — one enormous number */}
      <Reveal className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-1 border-t border-black/12 pt-5">
        <p className="display display-lg text-[#0F1D2B]">
          <CountUp value={pct} format={(v) => `${Math.round(v)}%`} />
        </p>
        <p className="max-w-[46ch] text-[13.5px] leading-relaxed text-black/60">
          of the plan target, with what you have selected.{' '}
          {pct < 100 ? (
            <>
              The missing <span className="font-semibold text-[#0F1D2B]">{fmt(target - total, metric)}</span> is what
              the unselected actions are worth.
            </>
          ) : (
            <>Everything the plan asks for is switched on.</>
          )}
        </p>
      </Reveal>

      {/* Pills */}
      <Reveal className="mt-8" stagger>
        <p className="eyebrow-lux mb-3 text-black/40">Tap to add or remove</p>
        <div className="flex flex-wrap gap-2">
          {CHANNEL_IMPACTS.map((c) => {
            const on = active.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onToggle(c.id)}
                aria-pressed={on}
                title={`${c.what} — ${toPatients(c.monthlyLeads).toLocaleString('en-US')} patients a month`}
                className={`pill flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] ${
                  on
                    ? 'border-transparent bg-[#0F1D2B] text-white'
                    : 'border-dashed border-black/25 bg-transparent text-black/45 hover:border-black/45'
                }`}
              >
                <span
                  aria-hidden
                  className="h-[7px] w-[7px] shrink-0 rounded-full"
                  style={{ background: on ? STATE_COLOR[c.state] : 'transparent', boxShadow: on ? 'none' : 'inset 0 0 0 1px rgba(0,0,0,.25)' }}
                />
                {c.name}
                <span className={`tnum text-[11px] ${on ? 'text-white/60' : 'text-black/30'}`}>
                  +{toPatients(c.monthlyLeads).toLocaleString('en-US')}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>
    </>
  );
}
