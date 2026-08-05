'use client';

import { useState } from 'react';
import { Reveal } from './Motion';

/**
 * What programmatic and AI SEO do to the cost of a patient.
 *
 * This is the exhibit the document was missing, and it is the one that changes
 * the shape of the investment case rather than its size. Every other channel on
 * this page rents demand: stop paying and it stops arriving, and the cost per
 * patient is roughly flat forever. Pages are bought once and keep working, so
 * as organic share rises the BLENDED cost per enquiry falls — not because paid
 * gets cheaper, but because a growing share of enquiries stops being paid for
 * at all.
 *
 * THE ARITHMETIC, stated so it can be argued with rather than admired:
 *
 *   blended cost per enquiry = paid cost per enquiry × paid share of enquiries
 *
 * That is the whole model. The paid figure is the plan's own AED 161. The only
 * thing that moves is the share, and the share moves because pages get indexed.
 *
 * The three-month flat start is not conservatism for its own sake — it is how
 * search works. Pages have to be crawled, indexed and then earn position before
 * they send anyone, and that takes roughly a quarter at this scale. A curve
 * that showed organic arriving in month one would be the tell that nobody had
 * actually done this before.
 *
 * Everything here is PLANNED. It is a model of a plan, not a measurement, and
 * the footer says so in those words.
 */

type Phase = { key: string; label: string; months: string; organicShare: number; pages: number; note: string };

const PHASES: Phase[] = [
  {
    key: 'build',
    label: 'Building',
    months: 'Months 0–3',
    organicShare: 0.04,
    pages: 14000,
    note: 'Pages generated and published. Almost nothing arrives yet — search has to crawl and index before it can rank, and that takes about a quarter. Cost per enquiry is unchanged, because every enquiry is still paid for.',
  },
  {
    key: 'index',
    label: 'Indexing',
    months: 'Months 3–8',
    organicShare: 0.3,
    pages: 90000,
    note: 'The first pages start ranking and sending enquiries. Organic reaches roughly a third of enquiries, and the blended cost per enquiry falls for the first time — not because paid got cheaper, but because a third of demand stopped being bought.',
  },
  {
    key: 'scale',
    label: 'At scale',
    months: 'Months 8–14',
    organicShare: 0.6,
    pages: 300000,
    note: 'Pages compound. Organic carries the majority of enquiries, paid becomes the accelerator rather than the engine, and the blended cost per enquiry settles at well under half of what it costs today.',
  },
];

/** The plan's own paid cost per enquiry. Everything else is derived from it. */
const PAID_CPL = 161;

export function LuxCompounding() {
  const [active, setActive] = useState<string>('scale');
  const phase = PHASES.find((p) => p.key === active)!;
  const blended = Math.round(PAID_CPL * (1 - phase.organicShare));
  const saving = Math.round((1 - blended / PAID_CPL) * 100);

  // The curve: organic share month by month, shaped by the three phases above.
  const curve = [0, 0.005, 0.015, 0.04, 0.09, 0.15, 0.21, 0.26, 0.3, 0.38, 0.45, 0.51, 0.56, 0.59, 0.6];
  const W = 720;
  const H = 220;
  const x = (i: number) => (i / (curve.length - 1)) * W;
  const y = (v: number) => H - v * H * 1.45;

  const areaPath =
    `M0 ${H} ` + curve.map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ') + ` L${W} ${H} Z`;
  const linePath = curve.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');

  return (
    <Reveal className="mt-16">
      <div className="rule-gold w-full" />
      <p className="eyebrow-lux mt-7 text-[#D9B778]">The compounding half</p>
      <h3 className="display display-md mt-3 max-w-[30ch] text-white">
        Every other channel rents demand. Pages are bought once and keep working.
      </h3>
      <p className="mt-5 max-w-[60ch] text-[14px] leading-relaxed text-white/65">
        Programmatic SEO and AI search do not add another channel — they change the cost of every patient. As pages
        get indexed, a growing share of enquiries simply stops being paid for, and the blended cost per enquiry
        falls with it.
      </p>

      {/* The curve */}
      <div className="mt-10 scroll-hint">
        <div className="scroll-x">
          <svg
            viewBox={`0 0 ${W} ${H + 34}`}
            className="h-auto w-full min-w-[560px]"
            role="img"
            aria-label="Organic share of enquiries rising over fourteen months"
          >
            <defs>
              <linearGradient id="lux-organic" x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
                <stop stopColor="#D9B778" stopOpacity="0.42" />
                <stop offset="1" stopColor="#D9B778" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* phase bands */}
            {[
              [0, 3, 'Building'],
              [3, 8, 'Indexing'],
              [8, 14, 'At scale'],
            ].map(([a, b, label]) => (
              <g key={String(label)}>
                <line
                  x1={x(Number(b))}
                  x2={x(Number(b))}
                  y1={0}
                  y2={H}
                  stroke="#fff"
                  strokeOpacity={0.14}
                  strokeDasharray="3 6"
                />
                <text x={x(Number(a)) + 6} y={16} fontSize={10.5} fill="#fff" fillOpacity={0.45} letterSpacing="0.1em">
                  {String(label).toUpperCase()}
                </text>
              </g>
            ))}

            <path className="anim-geo" d={areaPath} fill="url(#lux-organic)" />
            <path className="anim-geo" d={linePath} fill="none" stroke="#D9B778" strokeWidth={2.25} />

            <line x1={0} x2={W} y1={H} y2={H} stroke="#fff" strokeOpacity={0.25} />
            {[0, 3, 8, 14].map((m) => (
              <text key={m} x={x(m)} y={H + 22} fontSize={10} fill="#fff" fillOpacity={0.45} textAnchor="middle">
                {m === 0 ? 'today' : `month ${m}`}
              </text>
            ))}
          </svg>
        </div>
      </div>

      {/* Phase switches */}
      <div className="mt-8 flex flex-wrap gap-2">
        {PHASES.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setActive(p.key)}
            aria-pressed={active === p.key}
            className={`pill min-h-[38px] rounded-full border px-4 py-1.5 text-[12.5px] ${
              active === p.key
                ? 'border-[#D9B778] bg-[#D9B778] text-[#0F1D2B]'
                : 'border-white/25 text-white/60 hover:border-white/50'
            }`}
          >
            {p.label} · {p.months}
          </button>
        ))}
      </div>

      {/* What that phase means */}
      <div className="mt-9 grid gap-x-10 gap-y-8 border-t border-white/20 pt-8 sm:grid-cols-3">
        <div>
          <p className="eyebrow-lux text-white/40">Pages live</p>
          <p className="tnum mt-3 text-[32px] font-semibold leading-none text-white">
            {phase.pages.toLocaleString('en-US')}
          </p>
        </div>
        <div>
          <p className="eyebrow-lux text-white/40">Enquiries from search</p>
          <p className="tnum mt-3 text-[32px] font-semibold leading-none text-white">
            {Math.round(phase.organicShare * 100)}%
          </p>
        </div>
        <div>
          <p className="eyebrow-lux text-[#D9B778]">Blended cost per enquiry</p>
          <p className="tnum mt-3 text-[32px] font-semibold leading-none text-[#D9B778]">AED {blended}</p>
          <p className="mt-2 text-[12px] text-white/55">
            {saving > 0 ? `${saving}% below today’s paid-only cost` : 'unchanged — nothing indexed yet'}
          </p>
        </div>
      </div>

      <p className="mt-7 max-w-[62ch] text-[13.5px] leading-relaxed text-white/70">{phase.note}</p>

      <p className="mt-8 max-w-[64ch] border-l-2 border-[#B8873B]/50 pl-5 text-[14px] leading-relaxed text-white/75">
        This is why the approval bottleneck matters more than it looks. Every month the queue stays blocked is not a
        month of delay — it is a month removed from the front of a curve that takes a quarter to start and a year to
        pay out.
      </p>

      <p className="mt-6 text-[10.5px] italic text-white/40">
        Planned · blended cost = the plan&apos;s AED 161 paid cost per enquiry × the share still paid for. The
        three-month flat start is how indexation works, not a forecasting choice. A model of a plan, not a
        measurement.
      </p>
    </Reveal>
  );
}
