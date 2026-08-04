'use client';

import { useState } from 'react';
import { PERIODS, type PeriodKey, type StageId } from '@/config/investor-funnel';
import { SAMPLE_FUNNEL } from '@/lib/investor/sample';
import { CHANNEL_IMPACTS, IMPACTS, PLAN_MONTHLY_PATIENTS, PLAN_MONTHLY_QLS, toPatients } from '@/config/impact-model';
import { BUDGET, PLAN_SCENARIOS, PLAN_RATES } from '@/config/plan-model';
import { CountUp, Reveal, ScrollProgress } from './Motion';
import { LuxFunnel } from './LuxFunnel';
import { LuxWaterfall } from './LuxWaterfall';
import { Footnotes } from './Footnotes';

/**
 * The investor viewer, paced as six acts.
 *
 * THE FLOW PROBLEM THIS FIXES
 *
 * The previous version had eight sections, each carrying its own caveats
 * inline. Everything argued at once and nothing landed — which is exactly what
 * "still confusing" meant. Density was the defect, not the content.
 *
 * So the page is now paced like print. One idea per act, alternating dark and
 * paper grounds so the reader can feel where they are, and every caveat moved
 * out of the body into collected footnotes at the end. Nothing was deleted —
 * the honesty is all still there, it is just no longer standing in front of
 * the story.
 *
 *   I    The machine            — cover, dark
 *   II   Where we are today     — three figures, paper
 *   III  The journey            — the funnel, interactive
 *   IV   What each action buys  — the waterfall, interactive
 *   V    The ask                — dark, one comparison
 *   VI   Who runs it            — the team and systems
 */
export function LuxViewer({ recipientLabel }: { recipientLabel: string }) {
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [openStage, setOpenStage] = useState<StageId | null>(null);
  const [active, setActive] = useState<Set<string>>(
    () => new Set(CHANNEL_IMPACTS.filter((c) => c.state === 'LIVE').map((c) => c.id)),
  );
  const toggle = (id: string) =>
    setActive((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const data = SAMPLE_FUNNEL[period];
  const base = PLAN_SCENARIOS.find((s) => s.key === 'base')!;

  return (
    <div className="lux investor bg-[#F7F5EF] text-[#0F1D2B]">
      {/* Third and last guard on the reveal effect: the timers in Motion.tsx
          cover a browser whose observer never fires, but they are themselves
          JS. With scripting off, nothing would ever add `.in` and the document
          would be blank. This costs one tag and removes that possibility. */}
      <noscript>
        <style
          dangerouslySetInnerHTML={{
            __html:
              '.lux .reveal,.lux .reveal-stagger>*{opacity:1!important;transform:none!important}',
          }}
        />
      </noscript>

      <ScrollProgress />

      {/* Sample-data marker — quiet, but on every screen */}
      <div className="no-print sticky top-0 z-40 border-b border-[#B8873B]/25 bg-[#F7F5EF]/92 px-5 py-2 backdrop-blur">
        <p className="eyebrow-lux text-center text-[#B8873B]">Sample data · design review · no real figures</p>
      </div>

      {/* ══ ACT I — the machine ══════════════════════════════════════════ */}
      <section className="act-dark">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-32">
          <Reveal>
            <p className="eyebrow-lux text-[#D9B778]">Dental Nation</p>
            <h1 className="display display-xl mt-6 max-w-[14ch] text-white">How the growth machine works</h1>
            <div className="rule-gold mt-10 w-[180px]" />
            <p className="mt-8 max-w-[46ch] text-[15px] leading-relaxed text-white/65 sm:text-[17px]">
              How people find us, book, arrive, get treated — and what that produces. Every step opens.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ══ ACT II — where we are ════════════════════════════════════════ */}
      <section className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
        <Reveal>
          <p className="eyebrow-lux text-black/40">Act II · Where we are</p>
          <h2 className="display display-lg mt-5 max-w-[16ch]">Built in eight months, from nothing</h2>
        </Reveal>

        <Reveal className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-3" stagger>
          <Figure value={7} suffix="" label="projects live today" />
          <Figure value={6} suffix="" label="systems running" />
          <Figure value={3451} label="patient conversations" />
        </Reveal>

        <Reveal className="mt-14 max-w-[58ch] border-t border-black/12 pt-7">
          <p className="text-[15px] leading-relaxed text-black/70">
            Lead volume is not yet where the targets say it should be. What exists is the machine that gets it there —
            live, connected, and measuring itself.{' '}
            <span className="text-[#0F1D2B]">This page runs on it.</span>
          </p>
        </Reveal>
      </section>

      {/* ══ ACT III — the journey ════════════════════════════════════════ */}
      <section id="journey" className="mx-auto max-w-[1100px] scroll-mt-16 px-5 pb-24 sm:px-8">
        <Reveal>
          <div className="rule-gold w-full" />
          <p className="eyebrow-lux mt-8 text-black/40">Act III · The journey</p>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
            <h2 className="display display-lg max-w-[15ch]">From a name seen, to treatment paid for</h2>
            <div className="flex flex-wrap gap-2">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={`pill min-h-[38px] rounded-full border px-4 py-1.5 text-[12.5px] ${
                    period === p.key
                      ? 'border-[#0F1D2B] bg-[#0F1D2B] text-white'
                      : 'border-black/15 text-black/55 hover:border-black/35'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <LuxFunnel data={data} openStage={openStage} onOpenDetail={setOpenStage} />
      </section>

      {/* ══ ACT IV — what each action buys ═══════════════════════════════ */}
      <section id="worth" className="act-dark scroll-mt-16">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
          <Reveal>
            <p className="eyebrow-lux text-[#D9B778]">Act IV · What each action buys</p>
            <h2 className="display display-lg mt-5 max-w-[18ch] text-white">
              Every action, translated into patients
            </h2>
            <p className="mt-6 max-w-[52ch] text-[14.5px] leading-relaxed text-white/60">
              Start where we are. Switch an action on to see what it adds — switch it off and watch the target fail to
              arrive. That gap is what funding it buys.
            </p>
          </Reveal>

          <div className="mt-4 rounded-[3px] bg-[#F7F5EF] px-5 py-8 text-[#0F1D2B] sm:px-8 sm:py-10">
            <LuxWaterfall active={active} onToggle={toggle} />
          </div>
        </div>
      </section>

      {/* ══ ACT V — the ask ══════════════════════════════════════════════ */}
      <section id="ask" className="mx-auto max-w-[1100px] scroll-mt-16 px-5 py-20 sm:px-8 sm:py-28">
        <Reveal>
          <p className="eyebrow-lux text-black/40">Act V · The ask</p>
          <h2 className="display display-lg mt-5 max-w-[16ch]">What the plan costs, and what it returns</h2>
        </Reveal>

        <Reveal className="mt-14 grid items-end gap-10 sm:grid-cols-[1fr_auto_1fr]" stagger>
          <div>
            <p className="eyebrow-lux text-black/40">Spending today</p>
            <p className="display display-md mt-3 text-black/45">
              <CountUp value={BUDGET.currentMonthly.value} format={(v) => `AED ${Math.round(v).toLocaleString('en-US')}`} />
            </p>
            <p className="mt-2 text-[12px] text-black/45">a month</p>
          </div>
          <div className="hidden text-[26px] text-[#B8873B] sm:block">→</div>
          <div>
            <p className="eyebrow-lux text-[#B8873B]">The plan asks for</p>
            <p className="display display-lg mt-3 text-[#0F1D2B]">
              <CountUp value={3.49} format={(v) => `AED ${v.toFixed(2)}M`} />
            </p>
            <p className="mt-2 text-[12px] text-black/55">
              paid media across Year 1 · about AED {Math.round(BUDGET.y1PaidMedia.value / 12).toLocaleString('en-US')} a
              month
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-16 border-t border-black/12 pt-10">
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-3">
            <Figure value={base.newPatients} label="new patients in Year 1" gold />
            <Figure value={PLAN_MONTHLY_PATIENTS} label="patients every month" />
            <div>
              <p className="display display-md text-[#0F1D2B]">
                {base.roasLow.toFixed(2)}–{base.roasHigh.toFixed(2)}×
              </p>
              <p className="mt-3 max-w-[24ch] text-[12px] leading-relaxed text-black/45">
                returned on media, first visit only — before any repeat treatment
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-12 grid gap-3 sm:grid-cols-3">
          {PLAN_SCENARIOS.map((s) => (
            <div
              key={s.key}
              className={`rounded-[3px] px-5 py-5 ${
                s.key === 'base' ? 'bg-[#0F1D2B] text-white' : 'border border-black/12 bg-white'
              }`}
            >
              <p className={`eyebrow-lux ${s.key === 'base' ? 'text-[#D9B778]' : 'text-black/40'}`}>{s.label}</p>
              <p className={`tnum mt-3 text-[30px] font-semibold leading-none ${s.key === 'base' ? 'text-white' : 'text-[#0F1D2B]'}`}>
                {s.newPatients.toLocaleString('en-US')}
              </p>
              <p className={`mt-1.5 text-[11.5px] ${s.key === 'base' ? 'text-white/55' : 'text-black/45'}`}>
                new patients · {s.newPatientShare}
              </p>
              <p className={`mt-4 text-[11.5px] ${s.key === 'base' ? 'text-white/70' : 'text-black/55'}`}>
                Media {s.paidMedia >= 1e6 ? `AED ${(s.paidMedia / 1e6).toFixed(2)}M` : `AED ${s.paidMedia}`}
              </p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* ══ ACT VI — who runs it ═════════════════════════════════════════ */}
      <section id="team" className="act-dark scroll-mt-16">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
          <Reveal>
            <p className="eyebrow-lux text-[#D9B778]">Act VI · Who runs it</p>
            <h2 className="display display-lg mt-5 max-w-[20ch] text-white">The channels do not run themselves</h2>
            <p className="mt-6 max-w-[54ch] text-[14.5px] leading-relaxed text-white/60">
              Each person and system owns a part of the plan. These are not extra patients on top of the build-up —
              they are the patients inside it that stop arriving if the work is not done.
            </p>
          </Reveal>

          <Reveal className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3" stagger>
            {IMPACTS.filter((i) => i.kind === 'role' || i.kind === 'system').map((i) => (
              <div key={i.id} className="border-t border-white/15 pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[14px] font-semibold leading-snug text-white">{i.name}</p>
                  <span className="eyebrow-lux shrink-0 text-[9px] text-[#D9B778]">
                    {i.state === 'LIVE' ? 'In place' : i.state === 'PIPELINE' ? 'To hire' : 'Future'}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-white/55">{i.what}</p>
                {i.monthlyLeads > 0 ? (
                  <p className="tnum mt-3 text-[15px] font-semibold text-[#D9B778]">
                    Owns {toPatients(i.monthlyLeads).toLocaleString('en-US')} patients a month
                  </p>
                ) : null}
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Footnotes — everything that used to interrupt the story */}
      <Footnotes />

      <footer className="mx-auto max-w-[1100px] px-5 pb-16 sm:px-8">
        <div className="rule-gold w-full" />
        <p className="mt-5 text-[11px] leading-relaxed text-black/45">
          <span className="font-semibold text-[#B8873B]">Sample data · design review · no real figures</span> ·
          Prepared for <span className="text-black/70">{recipientLabel}</span>
        </p>
        <p className="mt-1 text-[11px] text-black/40">
          Dental Nation group growth platform · this page reads live data once the design is approved.
        </p>
      </footer>
    </div>
  );
}

function Figure({ value, label, suffix, gold }: { value: number; label: string; suffix?: string; gold?: boolean }) {
  return (
    <div>
      <p className={`display display-lg ${gold ? 'text-[#B8873B]' : 'text-[#0F1D2B]'}`}>
        <CountUp value={value} />
        {suffix}
      </p>
      <p className="mt-3 max-w-[22ch] text-[12px] leading-relaxed text-black/45">{label}</p>
    </div>
  );
}
