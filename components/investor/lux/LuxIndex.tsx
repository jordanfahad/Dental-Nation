'use client';

import { useEffect, useState } from 'react';

/**
 * The contents index, and the way back up.
 *
 * A document this long needs a way to move around it that does not feel like a
 * website. So: a hairline column of dots down the right edge on desktop, each
 * one a section, the current one filled — closer to the page-edge marks on a
 * printed book than to a navigation bar. On a phone there is no room for that,
 * so it collapses to a single tap target that opens the list and a return to
 * the top, both anchored to the bottom edge where a thumb already is.
 *
 * It hides itself on the cover. An index is only useful once you are inside
 * something, and showing it immediately would announce "this is long" before
 * the reader has decided to care.
 */

const SECTIONS = [
  { id: 'estate', label: 'What the money built' },
  { id: 'worked', label: 'Did it work' },
  { id: 'journey', label: 'The journey' },
  { id: 'product', label: 'What they came for' },
  { id: 'channel', label: 'What we spent' },
  { id: 'worth', label: 'What each action buys' },
  { id: 'ask', label: 'The ask' },
  { id: 'team', label: 'Who runs it' },
];

export function LuxIndex() {
  const [active, setActive] = useState<string>('');
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShown(window.scrollY > 520);
      // The section whose top has most recently passed the upper third is the
      // one being read. Cheaper and steadier than an observer per section, and
      // it never flickers between two adjacent headings.
      const line = window.innerHeight * 0.34;
      let current = '';
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) current = s.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setOpen(false);
  };

  const top = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setOpen(false);
  };

  return (
    <>
      {/* Desktop — a column of marks down the edge */}
      <nav
        aria-label="Contents"
        className={`no-print fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-500 lg:block ${
          shown ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <ul className="space-y-3">
          {SECTIONS.map((s) => {
            const on = active === s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => go(s.id)}
                  className="focusable group flex min-h-[36px] w-full items-center justify-end gap-3 py-1.5"
                >
                  <span
                    className={`whitespace-nowrap text-[11px] transition-all duration-300 ${
                      on
                        ? 'text-[#B8873B] opacity-100'
                        : 'text-black/45 opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {s.label}
                  </span>
                  <span
                    className={`block h-[7px] rounded-full transition-all duration-300 ${
                      on ? 'w-[18px] bg-[#B8873B]' : 'w-[7px] bg-black/20 group-hover:bg-black/45'
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={top}
          className="focusable mt-6 flex w-full items-center justify-end gap-2 text-[10px] tracking-[0.18em] text-black/35 uppercase hover:text-[#B8873B]"
        >
          Top ↑
        </button>
      </nav>

      {/* Phone — one thumb-reachable control at the bottom edge */}
      <div
        className={`no-print fixed inset-x-0 bottom-0 z-40 transition-transform duration-300 lg:hidden ${
          shown ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {open ? (
          <div className="border-t border-black/12 bg-[#F7F5EF]/97 px-5 pt-4 pb-3 backdrop-blur">
            <ul className="space-y-1">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => go(s.id)}
                    className={`focusable flex min-h-[40px] w-full items-center justify-between border-b border-black/8 text-left text-[14px] ${
                      active === s.id ? 'font-semibold text-[#B8873B]' : 'text-[#0F1D2B]'
                    }`}
                  >
                    {s.label}
                    <span aria-hidden className="text-[11px] text-black/25">
                      →
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex items-stretch border-t border-black/12 bg-[#F7F5EF]/97 backdrop-blur">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="focusable flex min-h-[52px] flex-1 items-center justify-center gap-2 text-[12px] tracking-[0.16em] text-[#0F1D2B] uppercase"
          >
            {open ? 'Close' : 'Contents'}
            <span aria-hidden className="text-[#B8873B]">
              {open ? '×' : '☰'}
            </span>
          </button>
          <button
            type="button"
            onClick={top}
            className="focusable flex min-h-[52px] w-[92px] items-center justify-center border-l border-black/12 text-[12px] tracking-[0.16em] text-black/50 uppercase"
          >
            Top ↑
          </button>
        </div>
      </div>
    </>
  );
}

/**
 * The two operating diagrams, drawn rather than screenshotted.
 *
 * They arrived as images. Rebuilt as SVG because a picture of a diagram goes
 * soft on a retina phone, cannot be read by a screen reader, and cannot take
 * the page's own colours — and because these two are the clearest explanation
 * of how the machine actually fits together that exists anywhere in the
 * material.
 */
export function LuxDiagram({ kind }: { kind: 'content' | 'seo' }) {
  const content = {
    title: 'One content engine feeds everything',
    sub: 'Organic, paid, WhatsApp and reporting all draw on the same approved source.',
    top: 'Content Engine',
    second: 'Patient Segmentation',
    branches: ['Organic', 'Paid'],
    leaves: ['Reports', 'LinkedIn', 'WhatsApp Broadcast', 'Performance Ads'],
    foot: 'Content OS pipeline',
    footSub: 'Brief → produce → QA → publish → measure → refresh',
  };
  const seo = {
    title: 'From infrastructure to leads',
    sub: 'How programmatic SEO becomes ranking, and ranking becomes patients.',
    top: 'Programmatic SEO',
    second: 'Hosting & migration',
    branches: ['Keyword matrix', 'Templates'],
    leaves: ['Build & deploy', 'Indexation', 'Ranking', 'Leads'],
    foot: 'AI search visibility',
    footSub: 'Begins once page structure and templates are stable',
  };
  const d = kind === 'content' ? content : seo;

  const Box = ({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'accent' }) => (
    <div
      className={`rounded-[3px] border px-4 py-2.5 text-center text-[12.5px] font-semibold ${
        tone === 'accent'
          ? 'border-[#B8873B]/40 bg-[#B8873B]/10 text-[#0F1D2B]'
          : 'border-black/15 bg-white text-[#0F1D2B]'
      }`}
    >
      {children}
    </div>
  );
  const Down = () => <div aria-hidden className="mx-auto h-5 w-px bg-black/20" />;

  return (
    <figure className="mt-8">
      <figcaption className="mb-5">
        <p className="text-[13.5px] font-semibold text-[#0F1D2B]">{d.title}</p>
        <p className="mt-1 text-[12.5px] text-black/55">{d.sub}</p>
      </figcaption>

      <div className="mx-auto max-w-[460px]">
        <Box tone="accent">{d.top}</Box>
        <Down />
        <Box>{d.second}</Box>
        <Down />
        <div className="grid grid-cols-2 gap-3">
          {d.branches.map((b) => (
            <Box key={b}>{b}</Box>
          ))}
        </div>
        <Down />
        <div className="grid grid-cols-2 gap-3">
          {d.leaves.map((l) => (
            <Box key={l}>{l}</Box>
          ))}
        </div>
        <Down />
        <div className="rounded-[3px] bg-[#0F1D2B] px-4 py-3 text-center">
          <p className="text-[12.5px] font-semibold text-white">{d.foot}</p>
          <p className="mt-1 text-[11px] text-white/60">{d.footSub}</p>
        </div>
      </div>
    </figure>
  );
}
