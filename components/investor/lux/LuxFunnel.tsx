'use client';

import { useState } from 'react';
import { STAGES, type StageId } from '@/config/investor-funnel';
import { funnelScale, isComparableStep } from '@/lib/investor/geometry';
import type { SampleStageValue } from '@/lib/investor/sample';
import { CountUp, Reveal } from './Motion';

/**
 * The funnel, rebuilt as an editorial index rather than a chart.
 *
 * WHY THE HORIZONTAL BAND WAS DROPPED
 *
 * The band was three things at once — a silhouette, a row of numbers, and a
 * separate rail of conversion chips — plus a detail panel somewhere below it.
 * A reader had to assemble the story from four places, and on a phone it
 * became a different layout entirely. That is where "confusing" came from.
 *
 * This is one thing: a numbered list, read top to bottom, identical on every
 * screen. Each row carries its own number, its own share of the width, and the
 * conversion into the next row sits in the gap where the eye already is.
 * Tapping a row opens its detail in place, so nothing moves off-screen and the
 * reader never loses their position.
 *
 * The register is a fashion-house contents page: rules rather than boxes,
 * enormous numerals, and one accent doing all the pointing.
 */

/** Navy deepening to light, gold for revenue, green for the two loop stages. */
const RAMP = ['#0F1D2B', '#1B3149', '#244260', '#315779', '#3E6B8E', '#5793A3', '#B8873B', '#2E7D32', '#4E9A54'];

const fmtValue = (n: number, unit: string) => {
  if (unit === 'aed') {
    if (n >= 1_000_000) return `AED ${(n / 1_000_000).toFixed(2)}M`;
    return `AED ${Math.round(n).toLocaleString('en-US')}`;
  }
  return Math.round(n).toLocaleString('en-US');
};

export function LuxFunnel({
  data,
  onOpenDetail,
  openStage,
}: {
  data: Record<StageId, SampleStageValue>;
  onOpenDetail: (id: StageId | null) => void;
  openStage: StageId | null;
}) {
  const [hover, setHover] = useState<StageId | null>(null);

  const stageVals = STAGES.map((s) => ({ id: s.id, value: data[s.id].value, pending: data[s.id].pending }));
  const scale = funnelScale(stageVals);

  return (
    <ol className="mt-10">
      {STAGES.map((st, i) => {
        const d = data[st.id];
        const prev = i > 0 ? STAGES[i - 1] : null;
        const prevD = prev ? data[prev.id] : null;
        const rate =
          prev && prevD && prevD.value > 0 && !d.pending && !prevD.pending && isComparableStep(prev.id, st.id)
            ? d.value / prevD.value
            : null;

        const isOpen = openStage === st.id;
        const dim = hover !== null && hover !== st.id && !isOpen;

        return (
          <li key={st.id}>
            {/* Conversion into this step — sits in the gap, where the eye is */}
            {rate != null ? (
              <div className="flex items-center gap-3 py-2 pl-[54px] sm:pl-[92px]">
                <span aria-hidden className="text-[11px] text-[#B8873B]">
                  ↓
                </span>
                <span className="tnum text-[11.5px] font-semibold text-[#B8873B]">
                  {rate < 0.01 ? `${(rate * 100).toFixed(2)}%` : `${Math.round(rate * 100)}%`}
                </span>
                <span className="text-[11.5px] text-black/45">{st.ofPrevious}</span>
              </div>
            ) : (
              <div className="h-3" />
            )}

            <Reveal>
              <button
                type="button"
                onClick={() => onOpenDetail(isOpen ? null : st.id)}
                onMouseEnter={() => setHover(st.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(st.id)}
                onBlur={() => setHover(null)}
                aria-expanded={isOpen}
                className={`focusable group block w-full border-t border-black/12 pt-4 text-left ${dim ? 'dimmed' : ''}`}
              >
                <div className="flex items-start gap-4 sm:gap-7">
                  {/* Numeral */}
                  <span className="tnum eyebrow-lux w-[34px] shrink-0 pt-2 text-[#B8873B] sm:w-[62px] sm:text-[12px]">
                    {String(st.n).padStart(2, '0')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                      <h3 className="display display-md min-w-0 text-[#0F1D2B]">{st.label}</h3>
                      <p className="tnum shrink-0 text-[26px] font-semibold leading-none tracking-tight text-[#0F1D2B] sm:text-[38px]">
                        {/* Never "connecting data". A stage with no direct
                            feed still has a number — it is built up from the
                            parts listed inside it, at the plan's own rates —
                            and an orphaned row teaches a reader nothing except
                            that we did not finish. Show the figure, and mark
                            plainly that it is modelled rather than counted. */}
                        <CountUp value={d.value} format={(v) => fmtValue(v, st.unit)} />
                      </p>
                    </div>

                    {/* The scale bar — the only place geometry appears */}
                    <div className="mt-3 h-[6px] w-full overflow-hidden rounded-full bg-black/6">
                      <div
                        className="anim-geo h-full rounded-full"
                        style={{
                          width: `${Math.max(scale[i] * 100, 6)}%`,
                          background: RAMP[i],
                          opacity: d.pending ? 0.35 : 1,
                        }}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pb-4">
                      <p className="text-[11.5px] text-black/45">
                        {d.pending ? (
                          <span className="mr-2 font-semibold text-[#B8873B]">Modelled</span>
                        ) : null}
                        {st.caption}
                      </p>
                      <p className="text-[11px] font-medium text-[#B8873B] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100">
                        {isOpen ? 'Close' : 'See what feeds this'} →
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            </Reveal>

            {/* Detail, opened in place */}
            {isOpen ? <StageDetail id={st.id} data={d} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

function StageDetail({ id, data }: { id: StageId; data: SampleStageValue }) {
  const st = STAGES.find((s) => s.id === id)!;
  const maxCh = Math.max(...data.channels.map((c) => c.value), 1);
  return (
    <div className="mb-6 ml-[34px] border-l border-[#B8873B]/35 pl-5 sm:ml-[62px] sm:pl-7">
      <Reveal>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">{st.meaning}</p>

        {data.pending ? (
          <p className="mt-4 max-w-[62ch] border-l-2 border-[#B8873B]/40 pl-4 text-[13px] leading-relaxed text-black/60">
            <span className="font-semibold text-[#0F1D2B]">This figure is modelled, not counted.</span> It is built
            from the parts below at the plan&apos;s own conversion rates. There is no direct feed for this step
            yet — when one is connected the number will move, and it will be marked measured instead.
          </p>
        ) : null}

        <p className="eyebrow-lux mt-6 text-black/40">Where it comes from</p>
        <ul className="mt-3 space-y-2.5">
          {data.channels.map((c) => (
            <li key={c.name} className="flex items-center gap-3">
              <span className="w-[112px] shrink-0 truncate text-[12px] text-black/70 sm:w-[190px]">{c.name}</span>
              <span className="h-[5px] min-w-0 flex-1 overflow-hidden rounded-full bg-black/6">
                <span
                  className="anim-geo block h-full rounded-full bg-[#244260]"
                  style={{ width: `${Math.max((c.value / maxCh) * 100, 3)}%` }}
                />
              </span>
              <span className="tnum w-[68px] shrink-0 text-right text-[12px] font-semibold text-[#0F1D2B]">
                {fmtValue(c.value, st.unit)}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-[10.5px] italic text-black/35">Source: {st.source}</p>
      </Reveal>
    </div>
  );
}
