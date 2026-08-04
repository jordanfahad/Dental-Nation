'use client';

import { useState } from 'react';
import { PLAN_RATES, ROAS_BASIS_NOTE, PLAN_SCENARIOS_SOURCE } from '@/config/plan-model';
import { AOV_DISCREPANCY_NOTE } from '@/config/impact-model';
import { GEOMETRY_NOTE } from '@/lib/investor/geometry';
import { Reveal } from './Motion';

/**
 * Every caveat, collected.
 *
 * These notes used to sit inline, one under each exhibit. Individually each was
 * right; together they meant a reader met four disclaimers before reaching the
 * second number, and the argument drowned. Moving them here is a change of
 * placement, not of candour — nothing has been softened or dropped, and the
 * section is open by default in print so a board pack always carries it.
 *
 * The rule this respects: a caveat belongs wherever it changes a decision. A
 * reader deciding whether to trust the return figure needs it — and that is
 * exactly who scrolls to the bottom of a document like this.
 */

const NOTES: { q: string; a: string }[] = [
  {
    q: 'What the return figure does and does not include',
    a: ROAS_BASIS_NOTE,
  },
  {
    q: 'Why the two plans assume different value per patient',
    a: AOV_DISCREPANCY_NOTE,
  },
  {
    q: 'How the step sizes are drawn',
    a: GEOMETRY_NOTE,
  },
  {
    q: 'An inconsistency between two sheets of the plan',
    a: 'The channel-mix sheet implies 80% of leads come from paid, while the acquisition sheet tapers paid share from 65% to 50% across the year. Both are internally consistent but they have not been reconciled with each other. This page uses the channel-mix figures for the build-up and quotes the plan’s own return figures unchanged, rather than deriving a second, different return.',
  },
  {
    q: 'Why people and systems are not added to the totals',
    a: 'No honest plan says a designer produces a given number of leads. Roles and systems are shown as the volume they OWN — the patients inside the build-up that stop arriving if the work is not done — and are never summed on top of it, so no patient is counted twice.',
  },
  {
    q: 'How a person who asks becomes a patient',
    a: `The plan's own rates: ${Math.round(PLAN_RATES.leadToBooking.value * 100)}% of people who ask go on to book, ${Math.round(PLAN_RATES.showRate.value * 100)}% of bookings arrive, and overall one patient arrives for every five people who ask. First-visit value is AED ${PLAN_RATES.aovLow.value}–${PLAN_RATES.aovHigh.value} per patient.`,
  },
  {
    q: 'Where these numbers come from',
    a: `The Year-1 Comprehensive Plan and the Revenue Rescue Plan of 23 March 2026. Scenario figures are quoted unchanged from ${PLAN_SCENARIOS_SOURCE}. Live measurement comes from the group's own data pipeline, refreshed every fifteen minutes.`,
  },
];

export function Footnotes() {
  const [open, setOpen] = useState(false);

  return (
    <section className="mx-auto max-w-[1100px] px-5 pb-16 sm:px-8">
      <Reveal>
        <div className="rule-gold w-full" />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="no-print mt-6 flex min-h-[38px] w-full items-center justify-between gap-4 text-left"
        >
          <span>
            <span className="eyebrow-lux block text-black/40">The small print</span>
            <span className="mt-1 block text-[15px] text-[#0F1D2B]">
              What these numbers mean, and what they leave out
            </span>
          </span>
          <span className={`shrink-0 text-[18px] text-[#B8873B] transition-transform duration-300 ${open ? 'rotate-45' : ''}`}>
            +
          </span>
        </button>

        {/* Always visible in print — a board pack must carry its own caveats. */}
        <div className={`${open ? 'block' : 'hidden'} print:!block`}>
          <dl className="mt-7 grid gap-x-12 gap-y-7 sm:grid-cols-2">
            {NOTES.map((n) => (
              <div key={n.q}>
                <dt className="text-[12.5px] font-semibold text-[#0F1D2B]">{n.q}</dt>
                <dd className="mt-1.5 text-[12px] leading-relaxed text-black/60">{n.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 max-w-[70ch] text-[11.5px] italic leading-relaxed text-black/45">
            Illustrative model built on the Year-1 Comprehensive Plan. Actual results depend on execution, clinical
            capacity and market conditions.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
