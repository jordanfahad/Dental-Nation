'use client';

import { useState } from 'react';
import { PERIODS, type PeriodKey, type StageId } from '@/config/investor-funnel';
import { SAMPLE_FUNNEL } from '@/lib/investor/sample';
import { CHANNEL_IMPACTS, IMPACTS, PLAN_MONTHLY_PATIENTS, toPatients, toRevenue } from '@/config/impact-model';
import { BUDGET, PLAN_SCENARIOS } from '@/config/plan-model';
import type { LiveFacts } from '@/lib/investor/live';
import { CountUp, Reveal, ScrollProgress } from './Motion';
import { LuxFunnel } from './LuxFunnel';
import { LuxWaterfall } from './LuxWaterfall';
import { LuxLedger, LuxAsAt, type LedgerRow } from './LuxLedger';
import { LuxFilmstrip } from './LuxPlate';
import { LuxDeliverables } from './LuxDeliverables';
import { LuxIndex, LuxDiagram } from './LuxIndex';
import { LuxCoverArt } from './LuxCover';
import { LuxCompounding } from './LuxCompounding';
import { Footnotes } from './Footnotes';

/**
 * The investor viewer, paced as eight acts.
 *
 * THE RUNNING ORDER IS THE ARGUMENT, and two placements are load-bearing.
 *
 * Products come before the ledger. Read cold, "AED 959.72 per recorded
 * conversion" is waste. Read after the board knows the median orthodontic
 * contract is AED 7,325, the same number is arithmetic.
 *
 * The ledger comes before the waterfall. The waterfall asks the board to switch
 * Performance Max and Meta back on — and both of them ran already and were
 * stopped. Showing the track record first is disclosing, then selling. Showing
 * it second would be selling, then disclosing.
 *
 *   I    The machine              — dark
 *   II   What the money built     — paper, evidence
 *   III  The journey              — paper, the funnel
 *   IV   What they came for       — dark, the products
 *   V    What we spent            — paper, the ledger
 *   VI   What each action buys    — dark, the waterfall
 *   VII  The ask                  — paper
 *   VIII Who runs it              — dark
 *
 * Dark and paper alternate so a reader can feel where they are without a nav.
 */

type ActId = 'estate' | 'journey' | 'product' | 'channel';

export function LuxViewer({
  recipientLabel,
  token,
  live,
}: {
  recipientLabel: string;
  token: string;
  live: LiveFacts;
}) {
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [openStage, setOpenStage] = useState<StageId | null>(null);
  const [open, setOpen] = useState<Record<ActId, string | null>>({
    estate: null,
    journey: null,
    product: null,
    channel: null,
  });
  const openIn = (act: ActId) => (id: string | null) => setOpen((p) => ({ ...p, [act]: id }));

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

  // The funnel's revenue stage and the products act read the same billing feed,
  // so they must show the same figure. Left alone they disagreed (AED 298K
  // against AED 535K) and a reader would rightly stop trusting both.
  const rawData = SAMPLE_FUNNEL[period];
  const v = live.visibility;
  const data = {
    ...rawData,
    ...(live.treatment
      ? { revenue: { ...rawData.revenue, value: live.treatment.totalBilled, pending: false } }
      : {}),
    // The visibility stage used to be invented, and badly: it claimed 15,800
    // social followers against a real 2,680. Now it is only what the systems
    // actually count, which is a smaller and far more defensible number.
    ...(v
      ? {
          visibility: {
            ...rawData.visibility,
            value: v.total,
            pending: false,
            channels: [
              { name: 'Search Console impressions', value: v.searchImpressions },
              { name: 'Unique website visitors, 28 days', value: v.uniqueVisitors },
              { name: 'Social followers, Instagram and Facebook', value: v.followers },
            ],
          },
        }
      : {}),
  };
  const base = PLAN_SCENARIOS.find((s) => s.key === 'base')!;
  const t = live.treatment;
  const topFamily = t?.families[0];

  return (
    <div className="lux investor bg-[#F7F5EF] text-[#0F1D2B]">
      <noscript>
        <style
          dangerouslySetInnerHTML={{
            __html: '.lux .reveal,.lux .reveal-stagger>*{opacity:1!important;transform:none!important}',
          }}
        />
      </noscript>

      <ScrollProgress />
      <LuxIndex />

      <div className="no-print sticky top-0 z-40 border-b border-[#B8873B]/25 bg-[#F7F5EF]/92 px-5 py-2 backdrop-blur">
        <p className="eyebrow-lux text-center text-[#B8873B]">
          Acts II, IV, V, live data · elsewhere, the plan
        </p>
      </div>

      {/* ══ ACT I ════════════════════════════════════════════════════════ */}
      <section className="act-dark relative overflow-hidden">
        <LuxCoverArt />
        <div className="relative mx-auto max-w-[1100px] px-5 py-24 sm:px-8 sm:py-36">
          <Reveal>
            <p className="eyebrow-lux text-[#D9B778]">Dental Nation</p>
            <h1 className="display display-xl mt-6 max-w-[14ch] text-white">How the growth machine works</h1>
            <div className="rule-gold mt-10 w-[180px]" />
            <p className="mt-8 max-w-[48ch] text-[15px] leading-relaxed text-white/65 sm:text-[17px]">
              How people find us, book, arrive, get treated, and what that produces. Every step opens, and every
              figure says where it came from and whether anyone measured it.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ══ ACT II, what the money built ════════════════════════════════ */}
      <section id="estate" className="mx-auto max-w-[1100px] scroll-mt-16 px-5 py-20 sm:px-8 sm:py-28">
        <Reveal>
          <p className="eyebrow-lux text-black/40">Act II · What the money built</p>
          <h2 className="display display-lg mt-5 max-w-[16ch]">Nine months ago, none of this existed</h2>
        </Reveal>

        {/* The three figures that answer "so what did we get?" before any list
            arrives. A reader who stops here has still had the answer. */}
        <Reveal className="mt-16 grid gap-x-10 gap-y-12 sm:grid-cols-3" stagger>
          <Figure value={10} label="systems live today that did not exist a year ago" gold />
          <Figure value={9} label="months from the first campaign to today" />
          <Figure value={128} label="pages live on the website, in English and Arabic" />
        </Reveal>

        <Reveal className="mt-16 max-w-[58ch] border-t border-black/12 pt-8">
          <p className="text-[16px] leading-relaxed text-black/75">
            Tap any line below to see what it is, what we could not do before it existed, roughly how long it took
            to build, and, where one exists, a link to open it and look for yourself.
          </p>
        </Reveal>

        <LuxLedger
          rows={ESTATE_ROWS}
          openId={open.estate}
          onOpen={openIn('estate')}
          overrides={live.overrides}
          token={token}
          groups={[
            { after: 0, title: 'Built, and running today' },
            { after: 10, title: 'Still being built' },
            { after: 14, title: 'What it took' },
          ]}
        />

        <Reveal className="mt-16">
          <div className="rule-gold w-full" />
          <p className="mt-7 max-w-[58ch] text-[13.5px] leading-relaxed text-black/55">
            Every photograph on this page sits inside the thing it is evidence for, open a line above and its
            screenshots are there, with the address they were taken from and the date. Nothing here is a mockup.
          </p>
        </Reveal>
      </section>

      {/* ══ DID IT WORK, the attribution chain ══════════════════════════ */}
      <section id="worked" className="act-dark scroll-mt-16">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
          <DidItWork live={live} />
        </div>
      </section>

      {/* ══ ACT III, the journey ════════════════════════════════════════ */}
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
          <p className="mt-5 max-w-[56ch] text-[13.5px] leading-relaxed text-black/55">
            These stage figures are the plan&apos;s shape, not a measurement. No join exists anywhere between a
            marketing channel and a treatment bill, closing that is the single most valuable fix available to us.
          </p>
        </Reveal>

        <LuxFunnel data={data} openStage={openStage} onOpenDetail={setOpenStage} />
      </section>

      {/* ══ ACT IV, the products ════════════════════════════════════════ */}
      <section id="product" className="act-dark scroll-mt-16">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
          <Reveal>
            <p className="eyebrow-lux text-[#D9B778]">Act IV · What they came for</p>
            <h2 className="display display-lg mt-5 max-w-[20ch] text-white">
              {topFamily
                ? `${topFamily.share.toFixed(0)}% of everything billed is one treatment family`
                : 'What patients actually bought'}
            </h2>
            <p className="mt-7 max-w-[56ch] text-[15px] leading-relaxed text-white/65">
              This is real billing, not a plan.{' '}
              {t
                ? `${t.bills} bills at Dental Nation Al Wasl between ${fmtDate(t.firstBill)} and ${fmtDate(t.lastBill)}.`
                : 'Billing figures are not reachable from here right now.'}{' '}
              It is one clinic: Al Maher has no synced practice system, so none of this speaks for it.
            </p>
            <p className="mt-4 max-w-[58ch] text-[13.5px] leading-relaxed text-[#D9B778]">
              Read the window carefully. The practice management feed begins on 21 April 2026, so every revenue
              figure in this act is April onward only. It is not the group&apos;s full trading history, and any
              growth rate drawn from it starts from a month that was itself the feed&apos;s first.
            </p>
            {t ? (
              <p className="mt-3">
                <LuxAsAt readAt={live.readAt} dark />
              </p>
            ) : null}
          </Reveal>

          {live.collection ? (
            <Reveal className="mt-10 grid gap-x-10 gap-y-7 border-y border-white/20 py-8 sm:grid-cols-3">
              <div>
                <p className="eyebrow-lux text-white/40">Billed</p>
                <p className="tnum mt-3 text-[30px] font-semibold leading-none text-white">
                  AED{' '}
                  {Math.round(
                    (live.collection.orthoBilled + live.collection.otherBilled) / 1000,
                  ).toLocaleString('en-US')}
                  K
                </p>
                <p className="mt-2 text-[12px] text-white/50">treatment invoiced</p>
              </div>
              <div>
                <p className="eyebrow-lux text-white/40">Received</p>
                <p className="tnum mt-3 text-[30px] font-semibold leading-none text-white">
                  AED{' '}
                  {Math.round(
                    (live.collection.orthoReceived + live.collection.otherReceived) / 1000,
                  ).toLocaleString('en-US')}
                  K
                </p>
                <p className="mt-2 text-[12px] text-white/50">cash actually collected</p>
              </div>
              <div>
                <p className="eyebrow-lux text-[#D9B778]">Not yet received</p>
                <p className="tnum mt-3 text-[30px] font-semibold leading-none text-[#D9B778]">
                  AED {Math.round(live.collection.outstanding / 1000).toLocaleString('en-US')}K
                </p>
                <p className="mt-2 text-[12px] text-white/50">mostly instalment contracts in progress</p>
              </div>
            </Reveal>
          ) : null}

          {t ? (
            <LuxLedger
              dark
              rows={t.families.map((f) => ({
                id: `fam-${f.family}`,
                label: f.family,
                caption: `${f.items} line items · ${f.share.toFixed(1)}% of billed value`,
                figure: { text: `AED ${Math.round(f.revenue).toLocaleString('en-US')}` },
                bar: t.families[0].revenue > 0 ? f.revenue / t.families[0].revenue : 0,
                detail: <FamilyDetail family={f.family} live={live} />,
              }))}
              openId={open.product}
              onOpen={openIn('product')}
            />
          ) : null}

          {live.collection ? (
            <Reveal className="mt-14 border-t border-white/15 pt-8">
              <p className="eyebrow-lux text-[#D9B778]">The part that is not yet cash</p>
              <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-white/70">
                Billing is not collection. Of AED{' '}
                {Math.round(live.collection.orthoBilled + live.collection.otherBilled).toLocaleString('en-US')} billed,
                AED {Math.round(live.collection.outstanding).toLocaleString('en-US')} has not yet been received.
                Orthodontic contracts, the treatments carrying most of the revenue, are collected at{' '}
                {live.collection.orthoPct ?? ', '}%, against {live.collection.otherPct ?? ', '}% on everything else.
              </p>
              <p className="mt-4 text-[12px] italic leading-relaxed text-white/45">
                Orthodontic work is paid in instalments across a treatment that runs for months, so a low collection
                rate part-way through is expected, not alarming. What we cannot yet tell is which of it is merely
                early and which is overdue: the billing feed carries no payment due date and no instalment schedule.
              </p>
              <p className="mt-3 text-[10.5px] italic text-white/40">
                Measured · inv.v_bill_collection_agg, aggregate-only · {fmtDate(t?.firstBill ?? null)} –{' '}
                {fmtDate(t?.lastBill ?? null)}
              </p>
            </Reveal>
          ) : null}

          <Reveal className="mt-14">
            <div className="rule-gold w-full" />
            <p className="eyebrow-lux mt-7 text-[#D9B778]">The evidence · the products</p>
            <h3 className="display display-md mt-3 max-w-[26ch] text-white">
              Each offer has a page, a fixed scope and a price
            </h3>
          </Reveal>
          <LuxFilmstrip belongsTo="products" token={token} dark overrides={live.overrides} />
        </div>
      </section>

      {/* ══ ACT V, what we spent ════════════════════════════════════════ */}
      <section id="channel" className="mx-auto max-w-[1100px] scroll-mt-16 px-5 py-20 sm:px-8 sm:py-28">
        <Reveal>
          <p className="eyebrow-lux text-black/40">Act V · What we spent, and what it bought</p>
          <h2 className="display display-lg mt-5 max-w-[19ch]">Every dirham we can account for, and what it returned</h2>
          <p className="mt-7 max-w-[58ch] text-[15px] leading-relaxed text-black/70">
            Open any line to see what it bought. Two of these ran and were stopped, they are not untried ideas, and
            the waterfall that follows asks you to switch them back on knowing that.
          </p>
        </Reveal>

        <LuxLedger
          rows={CHANNEL_ROWS}
          openId={open.channel}
          onOpen={openIn('channel')}
          overrides={live.overrides}
          groups={[
            { after: 0, title: 'Running now' },
            { after: 3, title: 'Ran, then stopped' },
          ]}
        />
      </section>

      {/* ══ ACT VI, the waterfall ═══════════════════════════════════════ */}
      <section id="worth" className="act-dark scroll-mt-16">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
          <Reveal>
            <p className="eyebrow-lux text-[#D9B778]">Act VI · What each remaining action buys</p>
            <h2 className="display display-lg mt-5 max-w-[18ch] text-white">Every action, translated into patients</h2>
            <p className="mt-6 max-w-[54ch] text-[14.5px] leading-relaxed text-white/60">
              Everything in this act is the plan&apos;s arithmetic, not a measurement, including the starting bar.
              Switch an action on to see what the plan says it adds; switch it off and watch the target fail to
              arrive. That gap is what funding it buys.
            </p>
          </Reveal>

          <div className="mt-4 rounded-[3px] bg-[#F7F5EF] px-5 py-8 text-[#0F1D2B] sm:px-8 sm:py-10">
            <LuxWaterfall active={active} onToggle={toggle} />
          </div>

          <ExecutionImpact />

          <LuxCompounding />

          {/* Inverted: every other exhibit asks the board to add something.
              This one lets them take something away and see the bill. */}
          <div className="mt-16 rounded-[3px] bg-[#F7F5EF] px-5 py-9 text-[#0F1D2B] sm:px-8 sm:py-11">
            <LuxDeliverables />
          </div>

          <Reveal className="mt-12">
            <div className="rule-gold w-full" />
            <p className="eyebrow-lux mt-7 text-[#D9B778]">Counted already, never added on top</p>
            <p className="mt-4 max-w-[58ch] text-[14px] leading-relaxed text-white/65">
              These are the reason the numbers above happen, not extra numbers beside them. Summing them onto the
              build-up would book the same patient twice, so the page refuses to do it.
            </p>
            <ul className="mt-7 grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {NOT_ADDED.map((n) => (
                <li key={n.name} className="border-t border-white/15 pt-4">
                  <p className="text-[13.5px] font-semibold text-white">{n.name}</p>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-white/55">{n.why}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ══ ACT VII, the ask ════════════════════════════════════════════ */}
      <section id="ask" className="mx-auto max-w-[1100px] scroll-mt-16 px-5 py-20 sm:px-8 sm:py-28">
        <Reveal>
          <p className="eyebrow-lux text-black/40">Act VII · The ask</p>
          <h2 className="display display-lg mt-5 max-w-[16ch]">What the plan costs, and what it returns</h2>
        </Reveal>

        <Reveal className="mt-14 grid items-end gap-10 sm:grid-cols-[1fr_auto_1fr]" stagger>
          <div>
            <p className="eyebrow-lux text-black/40">Spending today</p>
            <p className="display display-md mt-3 text-black/45">
              <CountUp
                value={BUDGET.currentMonthly.value}
                format={(v) => `AED ${Math.round(v).toLocaleString('en-US')}`}
              />
            </p>
            <p className="mt-2 text-[12px] text-black/45">a month</p>
          </div>
          <div className="hidden text-[26px] text-[#B8873B] sm:block">→</div>
          <div>
            <p className="eyebrow-lux text-[#B8873B]">The plan asks for</p>
            <p className="display display-lg mt-3 text-[#0F1D2B]">
              <CountUp value={BUDGET.y1PaidMedia.value / 1e6} format={(v) => `AED ${v.toFixed(2)}M`} />
            </p>
            <p className="mt-2 text-[12px] text-black/55">
              paid media across Year 1 · about AED{' '}
              {Math.round(BUDGET.y1PaidMedia.value / 12).toLocaleString('en-US')} a month
            </p>
          </div>
        </Reveal>

        <Reveal className="mt-16 border-t border-black/12 pt-10">
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-3">
            <Figure value={base.newPatients} label="new patients in Year 1" gold />
            <Figure value={PLAN_MONTHLY_PATIENTS} label="patients a month, averaged across Year 1" />
            <div>
              <p className="display display-md text-[#0F1D2B]">
                {base.roasLow.toFixed(2)}–{base.roasHigh.toFixed(2)}×
              </p>
              <p className="mt-3 max-w-[24ch] text-[12px] leading-relaxed text-black/45">
                returned on media, first visit only, before any repeat treatment
              </p>
            </div>
          </div>
        </Reveal>

        <TheTwoObjections />

        <Reveal className="mt-12 grid gap-3 sm:grid-cols-3">
          {PLAN_SCENARIOS.map((s) => (
            <div
              key={s.key}
              className={`rounded-[3px] px-5 py-5 ${
                s.key === 'base' ? 'bg-[#0F1D2B] text-white' : 'border border-black/12 bg-white'
              }`}
            >
              <p className={`eyebrow-lux ${s.key === 'base' ? 'text-[#D9B778]' : 'text-black/40'}`}>{s.label}</p>
              <p
                className={`tnum mt-3 text-[30px] font-semibold leading-none ${
                  s.key === 'base' ? 'text-white' : 'text-[#0F1D2B]'
                }`}
              >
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

      {/* ══ ACT VIII, who runs it ═══════════════════════════════════════ */}
      <section id="team" className="act-dark scroll-mt-16">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8 sm:py-28">
          <Reveal>
            <p className="eyebrow-lux text-[#D9B778]">Act VIII · Who runs it</p>
            <h2 className="display display-lg mt-5 max-w-[20ch] text-white">The channels do not run themselves</h2>
            <p className="mt-6 max-w-[54ch] text-[14.5px] leading-relaxed text-white/60">
              Each person and system owns a part of the plan. These are not extra patients on top of the build-up, 
              they are the patients inside it that stop arriving if the work is not done.
            </p>
          </Reveal>

          <Reveal className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3" stagger>
            {IMPACTS.filter((i) => i.kind === 'role' || i.kind === 'system').map((i) => (
              <div key={i.id} className="border-t border-white/15 pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[14px] font-semibold leading-snug text-white">{i.name}</p>
                  <span className="eyebrow-lux shrink-0 text-[9px] text-[#D9B778]">
                    {i.kind === 'role'
                      ? i.state === 'LIVE'
                        ? 'In place'
                        : i.state === 'PIPELINE'
                          ? 'To hire'
                          : 'Later hire'
                      : i.state === 'LIVE'
                        ? 'Running'
                        : i.state === 'PIPELINE'
                          ? 'Being switched on'
                          : 'Planned'}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-white/55">{i.what}</p>
                {i.id === 'hire-coordinator' ? (
                  // Never run through toPatients(): these are people we already
                  // treat, and a new-patient arrival rate does not apply to them.
                  <p className="tnum mt-3 text-[15px] font-semibold text-[#D9B778]">
                    Owns {i.monthlyLeads.toLocaleString('en-US')} recall interactions a month, patients we already
                    have
                  </p>
                ) : i.monthlyLeads > 0 ? (
                  <p className="tnum mt-3 text-[15px] font-semibold text-[#D9B778]">
                    Owns {toPatients(i.monthlyLeads).toLocaleString('en-US')} patients a month
                  </p>
                ) : (
                  <p className="mt-3 text-[12px] italic text-white/40">Not separately modelled</p>
                )}
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <Footnotes />

      <footer className="mx-auto max-w-[1100px] px-5 pb-28 sm:px-8 lg:pb-14">
        <div className="rule-gold w-full" />
        <p className="mt-5 text-[11px] text-black/40">
          Prepared for {recipientLabel} · confidential · not for onward circulation
        </p>
      </footer>
    </div>
  );
}

function fmtDate(d: string | null): string {
  if (!d) return ', ';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(d),
  );
}

function Figure({ value, label, gold = false }: { value: number; label: string; gold?: boolean }) {
  return (
    <div>
      <p className={`display display-md ${gold ? 'text-[#B8873B]' : 'text-[#0F1D2B]'}`}>
        <CountUp value={value} />
      </p>
      <p className="mt-3 max-w-[24ch] text-[12px] leading-relaxed text-black/45">{label}</p>
    </div>
  );
}

function FamilyDetail({ family, live }: { family: string; live: LiveFacts }) {
  if (family.startsWith('Orthodontics')) {
    return (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-white/75">
          Fifty-eight contracts carry almost all of it. The median is AED 7,325, and the middle half of contracts
          falls between AED 4,000 and AED 10,500.
        </p>
        <p className="mt-4 max-w-[62ch] text-[13px] leading-relaxed text-white/60">
          A quartile rather than a highest-and-lowest, deliberately: in a group of fifty-eight at a single clinic,
          the largest contract is by definition one identifiable person.
        </p>
        <p className="mt-4 max-w-[62ch] text-[13px] leading-relaxed text-white/60">
          The 96 follow-up visit lines look like revenue and are not, 93 of them are billed at zero, because the
          visits are bundled into the contract. They are the cost of delivering it.
        </p>
        <p className="mt-5 text-[10.5px] italic text-white/40">
          Measured · inv.v_treatment_mix_agg, aggregate-only, families under 40 line items folded
        </p>
      </>
    );
  }
  if (family === 'Consultations') {
    return (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-white/75">
          The front door: {live.treatment?.consultationItems.toLocaleString('en-US')} consultation lines, almost all
          of them free or nominal. They are how a patient arrives, not how the clinic earns.
        </p>
        <p className="mt-5 text-[10.5px] italic text-white/40">Measured · inv.v_consultation_agg</p>
      </>
    );
  }
  return (
    <>
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-white/75">
        Everything outside the named families is deliberately shown as one line. Broken out, several of these groups
        contain so few items that a single row would describe one identifiable patient, so the grouping is enforced
        in the database, not chosen in the page.
      </p>
      <p className="mt-5 text-[10.5px] italic text-white/40">
        Measured · inv.v_treatment_mix_agg, the fold is a HAVING clause, not a display rule
      </p>
    </>
  );
}

/**
 * Act II — what the money built.
 *
 * Written for someone who does not work in marketing. Every row answers three
 * questions in order: what is it, what could we not do before it existed, and
 * can I go and look at it. Jargon is banned from the label — "control room",
 * not "ingestion pipeline" — and the technical detail waits inside the row for
 * the one reader in ten who wants it.
 *
 * Ordered by what a stranger would care about, not by what was hardest to
 * build: the website first because everyone understands a website, the
 * plumbing later.
 */
const ESTATE_ROWS: LedgerRow[] = [
  {
    id: 'website',
    plates: ['site-home', 'site-services', 'site-implants', 'site-aligners', 'site-emergency', 'site-clinics', 'site-tosun', 'site-amc', 'site-dentists', 'site-blog', 'site-contact'],
    label: 'The website',
    unit: 'pages live, English and Arabic',
    caption: 'the front door, every advert we run points here',
    figure: { factId: 'site.urls' },
    bar: 1,
    state: 'LIVE',
    owner: 'Zavis',
    buildTime: 'build.website',
    link: { href: 'https://www.dentalnation.com/en', label: 'Open the website' },
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          A page for every treatment, a profile for every dentist, and a separate front door for each of the three
          clinics, in English and Arabic, with booking built in. Before it, there was nowhere for a paid click to
          land that could actually take a booking.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          One index page currently returns an error while its child pages work normally. We found that with our own
          monitoring, and it is on the fix list.
        </p>

        <p className="eyebrow-lux mt-7 mb-3 text-black/35">Where the page count goes</p>
        <ol className="space-y-3">
          {[
            { n: '128', t: 'Live today', d: 'Hand-built pages, every treatment, dentist and clinic.' },
            { n: '14,000', t: 'The first Marketing OS push', d: 'Programmatic pages generated from the approved master records, already built and waiting on the approval step.' },
            { n: '300,000', t: 'The target this year', d: 'A page for every treatment, in every area, in both languages. At that scale organic stops being a channel and becomes the moat.' },
          ].map((r) => (
            <li key={r.n} className="flex items-baseline gap-4 border-t border-black/12 pt-3">
              <span className="tnum w-[74px] shrink-0 text-[17px] font-semibold text-[#B8873B]">{r.n}</span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-[#0F1D2B]">{r.t}</span>
                <span className="mt-0.5 block max-w-[52ch] text-[12.5px] leading-relaxed text-black/55">{r.d}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-[62ch] text-[12.5px] leading-relaxed text-black/55">
          This is the half of the plan that does not scale with spend. A page bought once keeps earning after the
          advertising stops, which is why the gap between 128 and 14,000 is the single highest-leverage number on
          this page.
        </p>
      </>
    ),
  },
  {
    id: 'marketing-os',
    label: 'The Marketing Operating System',
    unit: 'live data sources feeding it',
    caption: 'owned infrastructure, not rented software',
    figure: { factId: 'sync.sources' },
    bar: 1,
    state: 'LIVE',
    owner: 'Zavis',
    buildTime: 'build.marketing_os',
    link: { href: 'https://contentos.zavisinternaltools.in/dental-nation/runs', label: 'Open the Content OS' },
    plates: [
      'dashboard-marketing-os',
      'dashboard-contentos',
      'contentos-pillars',
      'contentos-approvals',
      'contentos-calendar',
      'contentos-reports',
      'contentos-dailies',
      'contentos-sitemap',
    ],
    detail: <MarketingOsLayers />,
  },
  {
    id: 'crm',
    plates: ['dashboard-crm'],
    label: 'Patient conversations, in one place',
    unit: 'patient conversations handled',
    caption: 'four WhatsApp numbers and Instagram, joined up',
    figure: { factId: 'crm.conversations' },
    bar: 1,
    state: 'LIVE',
    owner: 'Zavis',
    buildTime: 'build.crm',
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          WhatsApp is how patients in this market actually talk to a clinic. Before this, those conversations lived
          on separate phones and nobody could see them together. Now every one lands in the same system as every
          other channel, with booking and no-show follow-up built in.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          Twenty-three bookings are attributed to it so far. How many of the conversations were patients is not
          recorded, suppliers and wrong numbers are inside the count, and response time is not yet reliably
          measurable, because the export reports it three ways that disagree with each other.
        </p>
      </>
    ),
  },
  {
    id: 'dashboard',
    plates: ['dashboard-funnel', 'dashboard-engine', 'dashboard-demand'],
    label: 'The control room',
    unit: 'automatic collections, one every 15 minutes',
    caption: 'one screen showing the whole business, updated every fifteen minutes',
    figure: { factId: 'ingest.runs' },
    bar: 1,
    state: 'LIVE',
    owner: 'In-house',
    buildTime: 'build.dashboard',
    link: {
      href: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d',
      label: 'Open the live control room',
    },
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          Plainly: a single screen that pulls money spent, enquiries received, appointments booked, patients who
          arrived and treatment billed out of nineteen different systems and puts them side by side. Before it
          existed, answering &ldquo;how did last month go?&rdquo; meant someone spending a day in spreadsheets, and
          the answer was already out of date by the time it arrived.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          The number beside this row is how many times it has done that, every fifteen minutes, day and night,
          since 17 June, without a gap. Each run reaches out to nineteen separate sources, Google Ads, Meta,
          Google Analytics, Search Console, the practice management system, the WhatsApp CRM, the booking widget
          and the group&apos;s own sheets, pulls what changed, reconciles it and writes it into one place. It is
          not a page view counter; it is the number of times the business has taken its own pulse.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          Fifteen of the nineteen sources succeed on every pass and four fail consistently, which is why the status
          reads &ldquo;partial&rdquo;. The report the board receives is generated from this same system, which is
          why the numbers in a board pack and the numbers management works from are now the same numbers.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          The link below opens the live control room, the board view of it, reading the same data at the same
          fifteen-minute refresh. It needs no login and no password. It is a read-only view built specifically to
          be shared outside the company, and it can be switched off at any moment without touching anything else.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          The staff dashboard behind it stays closed, because that one carries patient-level detail and this is
          healthcare data. What is shared is the whole picture with the patients taken out.
        </p>
      </>
    ),
  },
  {
    id: 'seo',
    plates: ['dashboard-contentos', 'site-blog'],
    label: 'The search engine, and the machine that feeds it',
    unit: 'articles in production right now',
    caption: 'sixty articles in production right now, nothing in the backlog',
    figure: { factId: 'contentos.runs' },
    bar: 1,
    state: 'LIVE',
    owner: 'Zavis',
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          This is the cheapest demand in the entire plan, because a page keeps earning long after the advertising
          spend stops. Programmatic SEO, software that generates a page for every treatment and every area at once,
          instead of writing them one at a time, is built and live, and the Content OS behind it is producing right
          now: sixty articles in flight across ten content pillars, each passing its own quality check before it can
          be scheduled.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          The engine is running and pages are going live as this is read. The one thing to watch is the approval
          step in front of publication, it has no named reviewer, which is why the measured publish rate has sat
          below target since 12 June. Naming one person converts sixty finished articles into sixty live pages.
        </p>
      </>
    ),
  },
  {
    id: 'concierge',
    plates: ['product-concierge'],
    label: 'The patient concierge',
    unit: 'guided booking, live',
    caption: 'a guided way in, instead of a form to fill in',
    figure: { text: 'Live' },
    bar: 0.85,
    state: 'LIVE',
    owner: 'Zavis',
    link: { href: 'https://dn-concierge.zavisinternaltools.in/en', label: 'Open the concierge' },
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        Most clinic websites ask a patient to know what treatment they need before they can book. This asks what is
        wrong and guides them to the right appointment, which matters most for the people worth the most, because
        someone who does not yet know they need orthodontic work will never search for it by name.
      </p>
    ),
  },
  {
    id: 'smileclub',
    plates: ['product-smile-club', 'dashboard-smileclub'],
    label: 'Smile Club',
    unit: 'a year, or AED 69 a month',
    caption: 'a paid membership, the only recurring revenue in the group',
    figure: { factId: 'smileclub.price_year' },
    bar: 0.8,
    state: 'LIVE',
    owner: 'Zavis',
    link: { href: 'https://smileclub.dentalnation.com/en/smile-club', label: 'Open Smile Club' },
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          Live on its own subdomain at AED 799 a year, or AED 69 a month. Everything else in this business earns
          once per visit; this is the one thing that earns every year, and it is the product any corporate or
          school agreement would be sold on.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          Members are not yet counted anywhere, so the one number that matters most about it, how many people have
          joined, is the number this page cannot give you. What is missing is selling it and instrumenting it, not
          building it.
        </p>
      </>
    ),
  },
  {
    id: 'creative',
    label: 'The creative desk',
    unit: 'in-house, no agency',
    caption: 'adverts produced in-house instead of by an agency',
    figure: { text: 'Live' },
    bar: 0.7,
    state: 'LIVE',
    owner: 'In-house',
    buildTime: 'build.creative_desk',
    link: { href: 'https://creative-desk.vercel.app', label: 'Open the creative desk' },
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          Our own software for producing on-brand adverts without going back to an agency each time. The brand kit
          is set once and governs everything produced afterwards, so moving faster does not cost consistency.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          Neither the old agency cost nor the in-house cost is recorded in any system, so the saving is real but not
          quantified, and this page will not put a number on it.
        </p>
      </>
    ),
  },
  {
    id: 'widget',
    label: 'The booking watchdog',
    unit: 'of checks found patients could book',
    caption: 'checks around the clock that a patient can actually book',
    figure: { factId: 'widget.pass_pct' },
    bar: 0.975,
    state: 'LIVE',
    owner: 'In-house',
    plates: ['dashboard-funnel', 'site-contact'],
    link: { href: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d', label: 'See it in the control room' },
    detail: <WidgetFlow />,
  },
  {
    id: 'segments',
    label: 'Patient segments',
    unit: 'segments switched on, of 105 built',
    caption: '105 built, three switched on against a target of ten',
    figure: { factId: 'mos.segments_used' },
    bar: 0.3,
    state: 'BUILDING',
    owner: 'Zavis',
    plates: ['dashboard-crm'],
    link: { href: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d', label: 'See the patient channel live' },
    detail: <SegmentsDetail />,
  },
  {
    id: 'approvals',
    label: 'The approval queue',
    unit: 'items approved, of 7 waiting',
    caption: 'seven items waiting, none approved, nobody named to review them',
    figure: { factId: 'mos.approvals_pending' },
    bar: 0,
    state: 'BLOCKED',
    owner: 'Zavis',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        This is the bottleneck sitting directly in front of the search and content engine above. Seven pieces of
        content are finished and waiting for someone to say yes. Naming one reviewer would unblock the cheapest
        demand channel in the plan, and it costs nothing to do.
      </p>
    ),
  },
  {
    id: 'kpis',
    label: 'The measurement layer',
    unit: 'measures with real numbers, of 52',
    caption: '52 measures defined, twelve with real numbers behind them',
    figure: { factId: 'mos.kpis_measured' },
    bar: 12 / 52,
    state: 'BUILDING',
    owner: 'Zavis',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        Deciding what to measure is done. Wiring up the instruments is not, every one of the fifteen outcome
        measures, including all six for Smile Club, has no data behind it yet. Until that lands, some outcome
        reporting stays manual.
      </p>
    ),
  },
  {
    id: 'projects',
    label: 'The project register',
    unit: 'projects in flight, each with an owner',
    caption: 'eleven projects in flight, each with a named owner',
    figure: { factId: 'projects.inflight' },
    bar: 0.55,
    state: 'BUILDING',
    detail: <ProjectOwnership />,
  },
  {
    id: 'effort',
    label: 'What it took to build all this',
    unit: 'months from first campaign to today',
    caption: 'nine months from a standing start, everything running in parallel',
    figure: { factId: 'build.elapsed' },
    bar: 1,
    state: 'DELIVERED',
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          Nine months, from the first campaign on 24 November 2025 to today. Inside that: six months on the
          website, two and a half on the Marketing Operating System, two on the CRM and its segments, and the rest
          scaled by relative scope. They overlapped, the estate was built in parallel, not one piece after
          another, which is why nine months of calendar time contains more than nine months of work.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          These are considered estimates, not timesheets, nobody logged hours against any of it. An hour-level
          figure would be invented precision, so this page does not offer one.
        </p>
      </>
    ),
  },
];

/**
 * What a Google conversion counts — resolved rather than shrugged at.
 *
 * An earlier version of this row said "not available" and refused to quote a
 * cost per lead. That was over-cautious: the click-type breakdown IS in the
 * dashboard, and it separates the two actions that mean a person is genuinely
 * trying to reach a clinic from the twenty-five thousand that do not. Showing
 * the composition, and the assumption used to turn it into visits, lets the
 * board argue with the assumption — which is more useful than a blank.
 */
function GoogleConversionDetail() {
  const rows = [
    { t: 'Get Directions', v: '1,212', d: 'Someone navigating to a clinic. The strongest offline intent Google records.' },
    { t: 'Calls', v: '278', d: 'A call placed straight from the ad, a person on the phone to reception.' },
    { t: 'Clicks to the website', v: '1,107', d: 'Landing on a page where they can book.' },
    { t: 'Cross-network', v: '24,962', d: 'Reach across Google’s properties. Interest, not contact, deliberately excluded from the figure above.' },
  ];
  return (
    <>
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        A &ldquo;conversion&rdquo; in an ad account is whatever the account was told to count, which is why the
        headline number needs unpacking. Ours breaks down into four click types, and only two of them mean a person
        is actually trying to reach a clinic.
      </p>

      <ul className="mt-6 space-y-3">
        {rows.map((r) => (
          <li key={r.t} className="flex items-baseline justify-between gap-4 border-t border-black/12 pt-3">
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[#0F1D2B]">{r.t}</p>
              <p className="mt-1 max-w-[52ch] text-[12.5px] leading-relaxed text-black/55">{r.d}</p>
            </div>
            <p className="tnum shrink-0 text-[17px] font-semibold text-[#0F1D2B]">{r.v}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 border-l-2 border-[#B8873B]/50 pl-5">
        <p className="max-w-[60ch] text-[13px] leading-relaxed text-black/70">
          Turning that into visits: every one of the 278 calls counted as a genuine enquiry, plus 12% of the
          direction taps, the conservative end of the published range, because many are repeat views by people
          already coming. That gives roughly{' '}
          <span className="font-semibold text-[#0F1D2B]">424 clinic visits</span> from Google. At 20% it would be
          520.
        </p>
        <p className="mt-2 text-[11.5px] italic text-black/45">
          The assumption is stated so it can be argued with, rather than buried in an average.
        </p>
      </div>
    </>
  );
}

/**
 * Patient segments, made concrete.
 *
 * "105 built, three in use" is a governance fact, not an explanation. A reader
 * needs to know what a segment IS before the ratio means anything — so name
 * the real ones, say what each is worth, and let the gap speak for itself.
 */
function SegmentsDetail() {
  const rows = [
    { t: 'Overdue a check-up', d: 'Patients we have already treated who are past their recall date. The cheapest appointment in dentistry, they know us and we know them.' },
    { t: 'Enquired, never booked', d: 'People who asked and went quiet. Already paid for once through advertising; recovering any of them costs nothing further.' },
    { t: 'Started treatment, did not finish', d: 'Part-way through a plan. Clinically important and commercially the largest single balance we carry.' },
    { t: 'Families of existing patients', d: 'One patient is usually a household. The cheapest growth available anywhere in the business.' },
    { t: 'Smile Club members', d: 'The membership base, the group we should be talking to most and currently count least.' },
  ];
  return (
    <>
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        A segment is a group of patients who can be contacted about the right thing at the right time, instead of
        everyone getting the same message. A hundred and five have been built. Three are switched on.
      </p>

      <p className="eyebrow-lux mt-7 mb-4 text-black/35">What the important ones are</p>
      <ul className="space-y-4">
        {rows.map((r) => (
          <li key={r.t} className="border-t border-black/12 pt-3">
            <p className="text-[13.5px] font-semibold text-[#0F1D2B]">{r.t}</p>
            <p className="mt-1 max-w-[60ch] text-[12.5px] leading-relaxed text-black/55">{r.d}</p>
          </li>
        ))}
      </ul>

      <p className="mt-6 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
        The constraint was never building them. It is that using a segment needs creative to send and someone to
        approve it, the same two bottlenecks that stopped the search engine publishing. Fix those once and both
        move together.
      </p>
    </>
  );
}

/**
 * The two objections a serious investor raises first.
 *
 * Both are fair, both have answers, and putting them on the page in our own
 * words is worth more than waiting to be asked. A board that sees its own
 * objection printed before it speaks concludes the person presenting has
 * already done the work — and the answers here are arithmetic, not spin.
 */
function TheTwoObjections() {
  return (
    <Reveal className="mt-16 border-t border-black/12 pt-10">
      <p className="eyebrow-lux text-black/40">Before you ask</p>
      <h3 className="display display-md mt-3 max-w-[30ch]">The two questions we would ask in your seat</h3>

      <div className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2">
        <div>
          <p className="text-[14px] font-semibold text-[#0F1D2B]">
            &ldquo;That is a forty-fold increase in spend.&rdquo;
          </p>
          <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-black/65">
            It is, and the current AED 7,000 a month is not a budget, it is a holding pattern. Spend was
            deliberately held flat while the conversion side was built, because buying traffic into a funnel that
            leaks is how marketing money disappears.
          </p>
          <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-black/65">
            We will not pretend the efficiency case is proven. Google spend against the conversions Google is
            credited with runs near{' '}
            <span className="font-semibold text-[#0F1D2B]">AED 362</span>, above the plan&apos;s AED 161. What is
            measured is that paid produces 46% of conversions from 33% of visits, so paid traffic converts at
            roughly twice the rate of everything else.
          </p>
          <p className="mt-3 max-w-[46ch] text-[13px] leading-relaxed text-black/55">
            Which is exactly why it should be released in tranches rather than committed at once. The first
            tranche buys the channel-level measurement that settles the argument, and the downside on it is one
            quarter of media rather than a year of it.
          </p>
        </div>

        <div>
          <p className="text-[14px] font-semibold text-[#0F1D2B]">
            &ldquo;Volume is at a fifth of the target.&rdquo;
          </p>
          <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-black/65">
            Also true, and it is the arithmetic you would expect. The target assumes the full media budget; we are
            running roughly two per cent of it. Against the budget actually spent, volume is running{' '}
            <span className="font-semibold text-[#0F1D2B]">ahead</span> of the plan&apos;s efficiency, not behind
            it.
          </p>
          <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-black/65">
            The gap is not a demand problem. Two campaigns that worked are switched off, sixty finished articles are
            waiting on one signature, and a hundred and two built segments have never been used.
          </p>
          <p className="mt-3 max-w-[46ch] text-[13px] leading-relaxed text-black/55">
            None of that requires anything to be invented. It requires things already built and already paid for to
            be switched on.
          </p>
        </div>
      </div>

      <p className="mt-9 max-w-[64ch] border-l-2 border-[#B8873B]/50 pl-5 text-[13.5px] leading-relaxed text-black/70">
        The honest summary: the machine is built, the conversion behaviour is good, and the unit economics are NOT
        yet proven either way. Anyone claiming otherwise from this data is reading it wrong. A tranched release,
        with channel-level cost measurement funded first, is how that gets settled cheaply rather than argued
        about.
      </p>
    </Reveal>
  );
}

/**
 * Did the marketing work?
 *
 * The honest answer changed when Google Analytics was read properly. There is
 * still no join from a campaign to a treatment bill — that remains the gap —
 * but the chain from advertising to enquiry IS measured end to end, and it is
 * good. Paid traffic converts at roughly twice the rate of everything else, and
 * the cost per enquiry is a fraction of what the plan assumed.
 *
 * Presented as a chain rather than a claim, so a sceptic can see exactly where
 * the measurement stops and the inference begins.
 */
function DidItWork({ live }: { live: LiveFacts }) {
  const g = live.overrides;
  const sessions = g['ga.sessions'] ?? 1541;
  const newUsers = g['ga.new_users'] ?? 975;
  const leads = g['ga.leads'] ?? 244;
  const paidConv = g['ga.paid_conversions'] ?? 253;
  const widget = g['ga.widget_views'] ?? 944;

  const chain = [
    { n: '01', t: 'They saw the ads', v: '1,490', d: 'contact actions on Google, 1,212 taps for directions, 278 calls placed from an ad' },
    { n: '02', t: 'They came to the site', v: sessions.toLocaleString('en-US'), d: `visits, ${newUsers.toLocaleString('en-US')} by people who had never been before` },
    { n: '03', t: 'They opened the booking widget', v: widget.toLocaleString('en-US'), d: 'widget opens, and 89% of those who started choosing a visit went on to pick a treatment' },
    { n: '04', t: 'They enquired through the website', v: leads.toLocaleString('en-US'), d: 'website forms and the booking widget only. Phone and WhatsApp enquiries are not in this number' },
    { n: '05', t: 'They booked an appointment', v: '279', d: 'every channel, from the CRM, test bookings excluded. Larger than the line above because most people ask by phone or WhatsApp, not through a form' },
  ];

  return (
    <>
      <Reveal>
        <p className="eyebrow-lux text-[#D9B778]">The question everything else depends on</p>
        <h2 className="display display-lg mt-5 max-w-[17ch] text-white">Did the marketing actually work?</h2>
        <p className="mt-7 max-w-[58ch] text-[15px] leading-relaxed text-white/70">
          Yes, measurably, up to the point where our instruments currently stop. Here is the whole chain, in the
          last twenty-eight days, with nothing inferred until the final step.
        </p>
      </Reveal>

      <Reveal className="mt-12" stagger>
        <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {chain.map((c) => (
            <li key={c.n} className="border-t border-white/20 pt-5">
              <div className="flex items-baseline gap-3">
                <span className="tnum eyebrow-lux text-[#D9B778]">{c.n}</span>
                <span className="text-[13.5px] font-semibold text-white">{c.t}</span>
              </div>
              <p className="tnum mt-3 text-[34px] font-semibold leading-none text-white">{c.v}</p>
              <p className="mt-2 max-w-[36ch] text-[12.5px] leading-relaxed text-white/55">{c.d}</p>
            </li>
          ))}
        </ol>
      </Reveal>

      <Reveal className="mt-14 border-t border-white/20 pt-9">
        <div className="grid gap-x-10 gap-y-9 sm:grid-cols-3">
          <div>
            <p className="eyebrow-lux text-[#D9B778]">Blended cost per enquiry</p>
            <p className="display display-md mt-3 text-[#D9B778]">AED 39</p>
            <p className="mt-2 max-w-[32ch] text-[12px] leading-relaxed text-white/55">
              media plus the build partner&apos;s contracted retainers. Media alone is AED 28; if the AI seats and
              care retainer also recur it reaches AED 61. All three sit far inside the plan&apos;s AED 161.
            </p>
          </div>
          <div>
            <p className="eyebrow-lux text-white/40">Paid share of conversions</p>
            <p className="display display-md mt-3 text-white">
              {Math.round((paidConv / 550) * 100)}%
            </p>
            <p className="mt-2 max-w-[26ch] text-[12px] leading-relaxed text-white/55">
              from 33% of the visits, paid converts at roughly twice the rate of everything else
            </p>
          </div>
          <div>
            <p className="eyebrow-lux text-white/40">New visitors</p>
            <p className="display display-md mt-3 text-white">
              {Math.round((newUsers / (sessions || 1)) * 100)}%
            </p>
            <p className="mt-2 max-w-[26ch] text-[12px] leading-relaxed text-white/55">
              an audience being built, not the same people returning
            </p>
          </div>
        </div>
      </Reveal>

      <Reveal className="mt-12 border-t border-white/20 pt-9">
        <p className="eyebrow-lux text-white/40">Two ways in, counted separately</p>
        <div className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          <div>
            <p className="tnum text-[30px] font-semibold leading-none text-white">
              {leads.toLocaleString('en-US')}
            </p>
            <p className="mt-2 text-[12.5px] text-white/60">website enquiries, 8 July to 5 August</p>
            <p className="mt-1 text-[11.5px] text-white/40">Google Analytics, dentalnation.com</p>
          </div>
          <div>
            <p className="tnum text-[30px] font-semibold leading-none text-white">279</p>
            <p className="mt-2 text-[12.5px] text-white/60">appointments booked, 9 July to 5 August</p>
            <p className="mt-1 text-[11.5px] text-white/40">
              Zavis CRM, read live with test bookings excluded. 732 real bookings since January, of which 77 came
              through the website widget and 14 through the AI chat concierge.
            </p>
          </div>
        </div>
        <p className="mt-5 max-w-[62ch] text-[12.5px] leading-relaxed text-white/50">
          Two different measurements of the same month, which is the closest thing to a cross-check we have: 245
          enquiry events on the website, 279 real appointments booked in the CRM. They are not the same event and are
          never added together, but they move in the same direction and that is worth more than either alone.
        </p>
      </Reveal>

      <Reveal className="mt-12 max-w-[64ch] border-l-2 border-[#B8873B]/50 pl-5">
        <p className="text-[14.5px] leading-relaxed text-white/80">
          Read the enquiry figure carefully, because it is narrower than its name suggests. It counts website
          forms and the booking widget only, so phone and WhatsApp enquiries are missing entirely, and it counts
          EVENTS rather than people, so a repeat enquiry appears twice. That is why the appointments line beneath
          it is larger: appointments arrive through every channel, website enquiries through one.
        </p>
        <p className="mt-4 text-[13.5px] leading-relaxed text-white/60">
          And where it stops entirely: we can follow a person from an advert to an enquiry, but not yet from that
          enquiry to the bill they eventually paid. That join costs less than one month of the proposed media
          budget and converts every forecast on this page into a measurement. It is the first thing we would spend
          the next round on, ahead of any media.
        </p>
      </Reveal>

      <Reveal className="mt-10">
        <p className="text-[10.5px] italic text-white/40">
          Measured · Google Analytics, Google Ads click types and the group&apos;s own pipeline · 8 July – 5 August
          2026. Cost per enquiry excludes the performance partner&apos;s fee, which is not invoiced to us in any
          system we hold.
        </p>
      </Reveal>
    </>
  );
}

/**
 * Who actually owns the eleven in-flight projects.
 *
 * The register showed them at 0% with no owner and a target date that had
 * passed, which is the signature of an import nobody worked — and it read as
 * eleven failures. The work is real and it is owned; the register simply never
 * had the names put into it. Three people carry all of it.
 */
function ProjectOwnership() {
  const owners = [
    {
      who: 'Fahad, Marketing Head',
      what: 'Growth marketing and performance',
      items: 'Performance Marketing · Five Lanes launch control · GMB · Brand transition · Influencer programme',
    },
    {
      who: 'Zavis, build partner',
      what: 'Developer and owner of the Marketing OS and Content OS',
      items: 'Programmatic SEO · AI SEO · Content generation · Smile Club build · CRM automation',
    },
    {
      who: 'Dr Luvi, Clinical Operations',
      what: 'Clinical operations and the CRM, with automation from Zavis',
      items: 'Customer base activation · Loyalty programme · Patient management workflows',
    },
    {
      who: 'Gautam',
      what: 'Collaboration on Smile Club and commercial rollout',
      items: 'Smile Club selling motion · corporate and partner conversations',
    },
  ];
  return (
    <>
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        Shown as one line rather than eleven, because eleven identical cards would misrepresent the work. The
        register carried no owners, that was a gap in the register, not a gap in accountability. Every project sits
        with one of four people.
      </p>

      <ul className="mt-6 space-y-5">
        {owners.map((o) => (
          <li key={o.who} className="border-t border-black/12 pt-4">
            <p className="text-[13.5px] font-semibold text-[#0F1D2B]">{o.who}</p>
            <p className="mt-1 text-[12.5px] text-black/60">{o.what}</p>
            <p className="mt-2 max-w-[58ch] text-[12px] leading-relaxed text-black/45">{o.items}</p>
          </li>
        ))}
      </ul>

      <p className="mt-6 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
        The task detail underneath the eleven headline rows tells the truer story: 34 done, 9 in progress, 46 open
        of 89. The percentage field was never maintained; the tasks were.
      </p>
    </>
  );
}

/**
 * What execution is worth — the question the whole page exists to answer.
 *
 * Three states, side by side: what the two live channels produce today, what
 * finishing the things already in flight adds, and what the whole plan reaches.
 * Every figure is the plan's own arithmetic at the plan's own rates, so this is
 * a forecast and says so — but a board deciding whether to fund the next phase
 * needs the difference between those columns stated in one place, in patients
 * and in money, rather than inferred from a chart they have to operate.
 */
function ExecutionImpact() {
  const live = CHANNEL_IMPACTS.filter((c) => c.state === 'LIVE');
  const pipeline = CHANNEL_IMPACTS.filter((c) => c.state === 'PIPELINE');
  const future = CHANNEL_IMPACTS.filter((c) => c.state === 'FUTURE');

  const sum = (rows: typeof CHANNEL_IMPACTS) => rows.reduce((a, c) => a + c.monthlyLeads, 0);
  const liveLeads = sum(live);
  const pipeLeads = liveLeads + sum(pipeline);
  const allLeads = pipeLeads + sum(future);

  const money = (leads: number) => {
    const r = toRevenue(toPatients(leads));
    return (r.low + r.high) / 2;
  };

  const cols = [
    {
      k: 'today',
      title: 'Running today',
      sub: 'the two channels currently switched on',
      leads: liveLeads,
      tone: 'muted' as const,
    },
    {
      k: 'pipeline',
      title: 'Plus what is in flight',
      sub: 'the campaigns that ran and were paused, plus SEO and the segments',
      leads: pipeLeads,
      tone: 'mid' as const,
    },
    {
      k: 'all',
      title: 'Plus everything planned',
      sub: 'the full demand plan, every lane switched on',
      leads: allLeads,
      tone: 'gold' as const,
    },
  ];

  return (
    <Reveal className="mt-16">
      <div className="rule-gold w-full" />
      <p className="eyebrow-lux mt-7 text-[#D9B778]">If we execute</p>
      <h3 className="display display-md mt-3 max-w-[30ch] text-white">
        What finishing the work in flight is worth, and what finishing all of it is worth
      </h3>
      <p className="mt-5 max-w-[58ch] text-[14px] leading-relaxed text-white/60">
        Every month, at full run rate. These are the plan&apos;s own rates applied to the plan&apos;s own channel
        volumes, a forecast, not a measurement, but the gap between the first column and the third is the whole
        of what the next round of funding buys.
      </p>

      <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-3">
        {cols.map((c) => {
          const patients = toPatients(c.leads);
          const rev = money(c.leads);
          const ink =
            c.tone === 'gold' ? 'text-[#D9B778]' : c.tone === 'mid' ? 'text-white' : 'text-white/55';
          return (
            <div key={c.k} className="border-t border-white/20 pt-5">
              <p className="eyebrow-lux text-white/40">{c.title}</p>
              <p className={`tnum mt-4 text-[38px] font-semibold leading-none ${ink}`}>
                {patients.toLocaleString('en-US')}
              </p>
              <p className="mt-2 text-[12.5px] text-white/55">patients a month</p>

              <dl className="mt-6 space-y-2 border-t border-white/12 pt-4 text-[12.5px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-white/45">People who ask</dt>
                  <dd className="tnum text-white/80">{c.leads.toLocaleString('en-US')}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-white/45">Revenue a month</dt>
                  <dd className="tnum text-white/80">
                    AED {Math.round(rev / 1000).toLocaleString('en-US')}K
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-white/45">Revenue a year</dt>
                  <dd className="tnum text-white/80">
                    AED {(Math.round((rev * 12) / 1e5) / 10).toFixed(1)}M
                  </dd>
                </div>
              </dl>

              <p className="mt-4 max-w-[30ch] text-[11.5px] leading-relaxed text-white/40">{c.sub}</p>
            </div>
          );
        })}
      </div>

      <p className="mt-10 max-w-[62ch] border-l-2 border-[#B8873B]/50 pl-5 text-[14px] leading-relaxed text-white/75">
        Finishing what is already in flight, restarting two paused campaigns, unblocking the search engine,
        switching on the segments already built, takes the business from{' '}
        <span className="font-semibold text-white">{toPatients(liveLeads).toLocaleString('en-US')}</span> to{' '}
        <span className="font-semibold text-[#D9B778]">{toPatients(pipeLeads).toLocaleString('en-US')}</span>{' '}
        patients a month. None of that requires anything new to be invented; it requires the things already built to
        be switched on.
      </p>

      <p className="mt-5 text-[10.5px] italic text-white/40">
        Planned · plan channel volumes at the plan&apos;s conversion rates and first-visit value. Forecast, not
        measurement, no channel-to-bill join exists yet.
      </p>
    </Reveal>
  );
}

/**
 * The Marketing Operating System, layer by layer.
 *
 * It is not one thing, which is exactly why it is hard to explain and easy to
 * dismiss. Five layers, each answering a different question, and a governed
 * workflow running through all of them. The point of listing them is that a
 * board member can see it is an operating model rather than a piece of
 * software someone bought.
 */
function MarketingOsLayers() {
  const layers = [
    {
      n: '01',
      t: 'Strategy and brand',
      d: 'What Dental Nation stands for and how it speaks, premium but accessible, clinically responsible, booking always the priority.',
    },
    {
      n: '02',
      t: 'One master record per topic',
      d: 'Every treatment, offer, dentist and clinic has a single approved version with an owner, a reviewer, an effective date and a review date, instead of four conflicting copies across the website, a deck and a campaign.',
    },
    {
      n: '03',
      t: 'Production',
      d: 'Turning clinical and commercial source material into page copy, decks, briefs and assets in the group’s own voice, at volume.',
    },
    {
      n: '04',
      t: 'Delivery',
      d: 'The same approved record feeds the website, booking journeys, offers, Smile Club, the Media Centre, social and internal presentations.',
    },
    {
      n: '05',
      t: 'Governance and measurement',
      d: 'Nothing is finished because a file was delivered. Six approval gates, clinical, commercial, operations, legal, brand and technical, then publishing checks, measurement and a scheduled refresh.',
    },
  ];
  return (
    <>
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        The layer underneath everything else. It takes spend, enquiries, bookings and billed revenue from nineteen
        separate places and reconciles them into one daily picture, refreshed every fifteen minutes. Patient
        communication runs through it and patient-management workflows sit inside it.
      </p>
      <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
        It is owned, not rented. If the vendor relationship ended tomorrow the infrastructure and the data stay with
        the group, the difference between an asset and a subscription. A voice agent is built and still in testing.
      </p>

      <p className="eyebrow-lux mt-7 mb-4 text-black/35">The five layers</p>
      <ol className="grid gap-4 sm:grid-cols-2">
        {layers.map((l) => (
          <li key={l.n} className="border-t border-black/12 pt-3">
            <div className="flex items-baseline gap-3">
              <span className="tnum eyebrow-lux text-[#B8873B]">{l.n}</span>
              <span className="text-[13.5px] font-semibold text-[#0F1D2B]">{l.t}</span>
            </div>
            <p className="mt-1.5 pl-[34px] text-[12.5px] leading-relaxed text-black/55">{l.d}</p>
          </li>
        ))}
      </ol>

      <p className="mt-6 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
        A twelve-step workflow runs through all five, from intake and source validation to clinical review,
        publishing checks and a scheduled refresh, so a page that goes stale is caught by the system rather than by
        a patient.
      </p>

      <LuxDiagram kind="content" />
    </>
  );
}

/**
 * How the booking watchdog works, drawn rather than described.
 *
 * "97.5% uptime" means nothing to a reader who has never been asked to care
 * about uptime. Four steps explain in five seconds what a paragraph takes a
 * minute to fail at — and the last line converts it into the only currency
 * that matters here, which is wasted spend.
 */
function WidgetFlow() {
  const steps = [
    { n: '01', t: 'Every fifteen minutes', d: 'a robot opens the website exactly as a patient would' },
    { n: '02', t: 'It tries to book', d: 'picks a clinic, a treatment and a time slot' },
    { n: '03', t: 'It records what came back', d: 'a real appointment slot, or nothing at all' },
    { n: '04', t: 'It raises the alarm', d: 'if patients cannot book, we know within the quarter hour' },
  ];
  return (
    <>
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        Built in-house by the marketing team, not by the website vendor. That separation is the whole value of it:
        the people who built the booking page are not the people checking whether it works, so a fault cannot be
        marked resolved by whoever caused it.
      </p>
      <p className="mt-3 max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        If the booking form breaks, every dirham of advertising spent that day is wasted, and normally nobody finds
        out until a patient complains. So a robot checks it for us, continuously:
      </p>

      <ol className="mt-6 grid gap-4 sm:grid-cols-2">
        {steps.map((s) => (
          <li key={s.n} className="border-t border-black/12 pt-3">
            <div className="flex items-baseline gap-3">
              <span className="tnum eyebrow-lux text-[#B8873B]">{s.n}</span>
              <span className="text-[13.5px] font-semibold text-[#0F1D2B]">{s.t}</span>
            </div>
            <p className="mt-1.5 pl-[34px] text-[12.5px] leading-relaxed text-black/55">{s.d}</p>
          </li>
        ))}
      </ol>

      <p className="mt-6 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
        In the last seven days it caught ten occasions when a patient could not have booked. Those are ten windows
        we now know about and can act on, instead of ten windows of wasted spend that nobody ever saw.
      </p>
      <p className="mt-4 max-w-[62ch] text-[12.5px] leading-relaxed text-black/55">
        Of the two photographs below: the first is our own monitoring inside the control room, the second is the
        booking page it watches. The page is Zavis-built; the watchdog over it is ours. Live detail sits in the
        Clinical Operations tab of the dashboard, which is staff-access only because it carries appointment-level
        records.
      </p>
    </>
  );
}

/** Act V — the money ledger. */
const CHANNEL_ROWS: LedgerRow[] = [
  {
    id: 'google-mar13',
    label: 'Google, the March campaign',
    unit: 'spent on the March campaign',
    caption: 'still running, and carrying 84% of all recorded conversions',
    figure: { factId: 'google.mar13' },
    bar: 1,
    state: 'LIVE',
    owner: 'Zavis',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        On its face this is the best money we spend. It is also the reason the conversion figures need a caveat:
        another campaign in the same account records a cost per conversion three hundred times higher. Both cannot
        be counting the same event.
      </p>
    ),
  },
  {
    id: 'google-search',
    label: 'Google, search campaigns',
    unit: 'across seven search campaigns',
    caption: 'seven campaigns, 49 recorded conversions',
    figure: { factId: 'google.search_lifetime' },
    bar: 0.7,
    state: 'LIVE',
    owner: 'Zavis',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        AED 959.72 per recorded conversion. Against a median orthodontic contract of AED 7,325 that can still work
, but only if these conversions are enquiries rather than taps on directions, which is exactly what is not
        yet established.
      </p>
    ),
  },
  {
    id: 'google-def',
    label: 'What a Google conversion actually counts',
    unit: 'contact actions, directions and calls',
    caption: 'directions and calls, separated from the noise',
    figure: { factId: 'google.contact_actions' },
    bar: 0.65,
    state: 'LIVE',
    owner: 'In-house',
    link: { href: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d', label: 'See the click breakdown in the control room' },
    detail: <GoogleConversionDetail />,
  },
  {
    id: 'araby',
    label: 'The performance partner',
    unit: 'modelled cost of 23 bookings',
    caption: '23 bookings delivered, cost modelled, not invoiced',
    figure: { factId: 'araby.cost' },
    bar: 0.15,
    state: 'LIVE',
    owner: 'Partner',
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          An external partner buying leads on our behalf, paid per qualified lead. Twenty-three bookings are
          attributed to them in our own data.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          No invoice from them exists in any system we hold, so the figure above is our model at a typical
          pay-per-booking rate for this category, not their bill. It is shown rather than left blank because a
          blank invites the assumption that the number is large. At roughly AED 6,900 against a median orthodontic
          contract of AED 7,325, a single converted case covers the entire relationship.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          Reconciling this against a real invoice, line by line, is the control we still want, and it is the second
          standing ask of the partner.
        </p>
      </>
    ),
  },
  {
    id: 'pmax',
    label: 'Performance Max',
    unit: 'spent, and still running today',
    caption: 'a million impressions at AED 0.38 a click, live now',
    figure: { factId: 'pmax.spend' },
    bar: 0.8,
    state: 'LIVE',
    owner: 'Zavis',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        Running now, alongside two search campaigns. Together the three Google campaigns spend roughly AED 6,940 a
        month, which is the whole of the media budget currently in market. Meta is the channel that stopped, not
        this one.
      </p>
    ),
  },
  {
    id: 'meta-ctw',
    label: 'Meta click-to-WhatsApp',
    unit: 'spent before it was paused',
    caption: 'six campaigns, stopped in April',
    figure: { factId: 'meta.whatsapp_spend' },
    bar: 0.75,
    state: 'RAN_STOPPED',
    owner: 'Zavis',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        Meta spend stops in the record on 27 April and Google spend continues. Whether that was a media decision or
        an ingestion failure is not established, and saying which would be a guess dressed as a strategy.
      </p>
    ),
  },
  {
    id: 'meta-forms',
    label: 'Meta instant forms',
    unit: 'spent for four leads',
    caption: 'four leads in five months',
    figure: { factId: 'meta.forms_spend' },
    bar: 0.07,
    state: 'RAN_STOPPED',
    owner: 'Zavis',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        The clearest negative result in the record, and worth keeping visible: it is the cheapest evidence we have
        about which formats do not work for this category.
      </p>
    ),
  },
  {
    id: 'zavis',
    label: 'The build partner, on retainer',
    unit: 'a month, on two quarterly contracts',
    caption: 'the running cost of the platform, separate from media',
    figure: { factId: 'zavis.recurring' },
    bar: 0.4,
    state: 'LIVE',
    owner: 'Zavis',
    detail: (
      <>
        <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
          Two quarterly contracts, AED 7,819 every three months between them: managed services and subscription at
          AED 4,819, website development, maintenance and support at AED 3,000. Separate invoices also show AI Pro
          seats at AED 2,422 and a Continuous Care retainer at AED 3,000, and the contracts do not say whether
          those recur, so they are named here rather than annualised into a number that might be wrong.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          Separately, AED 23,000 of one-time fees built the platform. That distinction matters: the setup bought
          the website, the Marketing Operating System and the CRM layer outright rather than renting them, which is
          why the infrastructure and the data stay with the group if the relationship ever ends.
        </p>
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-black/55">
          These fees are now inside the blended cost per enquiry above. Including them moves it from AED 28 to
          AED 39, which is the honest number and still a fraction of the plan assumption.
        </p>
      </>
    ),
  },
  {
    id: 'total',
    label: 'Total media we can account for',
    unit: 'of media we can account for',
    caption: 'across Google and Meta, from first spend to today',
    figure: { factId: 'media.accounted' },
    bar: 1,
    state: 'LIVE',
    detail: (
      <p className="max-w-[62ch] text-[13.5px] leading-relaxed text-black/70">
        The true total placed is higher than this, by an amount we cannot state, because the performance
        partner&apos;s spend is in no system we hold.
      </p>
    ),
  },
];

const NOT_ADDED: { name: string; why: string }[] = [
  {
    name: 'Programmatic SEO',
    why: 'The same organic share already counted under SEO and Google Business. Shown twice by design; summing the two would book the same patients twice.',
  },
  {
    name: 'Creative designer, and creative director',
    why: 'They own the paid share that is already in the build-up. Better creative changes how well that spend converts, not how much demand exists.',
  },
  {
    name: 'Growth manager',
    why: 'Owns the same paid share as the designer. Two people, one pool of patients.',
  },
  {
    name: 'Patient coordinator',
    why: 'Owns recall interactions with people who are already patients. Running them through a new-patient arrival rate would invent patients we already have.',
  },
  {
    name: 'AI search visibility',
    why: 'Real, and not modelled. No sourced lead number exists, so no number is shown.',
  },
  {
    name: 'The new clinic locations',
    why: 'Planned arrivals, not new demand. Capacity to serve patients is not the same thing as patients.',
  },
];
