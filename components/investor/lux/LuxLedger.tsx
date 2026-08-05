'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { fact, formatFact, type Fact } from '@/config/investor-facts';
import { CountUp, Reveal } from './Motion';
import { plate } from '@/config/investor-evidence';
import { LuxPlate } from './LuxPlate';

/**
 * The register — one primitive, used by every act that lists things.
 *
 * It is the funnel's editorial index generalised: a numbered list read top to
 * bottom, identical on every screen, each row opening in place. Using the same
 * shape for what we built, what patients bought and what we spent is the point.
 * A reader learns the interaction once, and the repetition of the form is what
 * lets the content vary without the page feeling like four different documents.
 *
 * THE ENFORCEMENT DETAIL: `figure` takes a factId, never a number. There is no
 * prop on this component capable of carrying a raw figure, so a number that is
 * not in the FACTS registry — with a source and a window attached — cannot be
 * rendered. Free text is allowed only as `{ text }`, which the type forces you
 * to write deliberately and which can never be mistaken for a measurement.
 */

export type MeasuredState =
  | 'LIVE'
  | 'LIVE_EARLY'
  | 'RAN_STOPPED'
  | 'BUILDING'
  | 'BLOCKED'
  | 'NOT_STARTED'
  | 'DELIVERED';

const STATE_LABEL: Record<MeasuredState, string> = {
  LIVE: 'Live',
  LIVE_EARLY: 'Live, early',
  RAN_STOPPED: 'Ran, then stopped',
  BUILDING: 'Being built',
  BLOCKED: 'Blocked',
  NOT_STARTED: 'Not started',
  DELIVERED: 'Delivered',
};

const STATE_COLOR: Record<MeasuredState, string> = {
  LIVE: '#2E7D32',
  LIVE_EARLY: '#5793A3',
  RAN_STOPPED: '#B8873B',
  BUILDING: '#5793A3',
  BLOCKED: '#B23A3A',
  NOT_STARTED: '#9AA5B1',
  DELIVERED: '#244260',
};

export interface LedgerRow {
  id: string;
  label: string;
  caption: string;
  /** a factId, or deliberate prose — never a bare number */
  figure: { factId: string } | { text: string };
  /** 0..1, the scale rule */
  bar?: number;
  state?: MeasuredState;
  owner?: 'In-house' | 'Zavis' | 'Partner' | 'To hire';
  /** how long it took to build — a factId, always ESTIMATED */
  buildTime?: string;
  /**
   * The noun under the number.
   *
   * A column of bare figures — 128, 19, 3,521 — is a quiz, not a report. The
   * caption underneath explains why the row matters; this says what the number
   * IS, in two or three words, right where the eye lands.
   */
  unit?: string;
  /** somewhere the reader can go and see it for themselves */
  link?: { href: string; label: string };
  /**
   * Plate ids to show inside this row when it opens.
   *
   * Evidence belongs next to the claim it supports. An earlier version parked
   * every screenshot in one filmstrip at the foot of the act, which meant a
   * reader interested in the website had to scroll past nine other systems to
   * find its photograph — and by then had forgotten what they were checking.
   */
  plates?: string[];
  detail?: ReactNode;
}

export function LuxLedger({
  rows,
  openId,
  onOpen,
  overrides = {},
  groups = [],
  dark = false,
  token = '',
}: {
  rows: LedgerRow[];
  openId: string | null;
  onOpen: (id: string | null) => void;
  /** live values for volatile facts, keyed by factId */
  overrides?: Record<string, number>;
  /** hairline sub-heads, inserted after the given 1-based row number */
  groups?: { after: number; title: string }[];
  dark?: boolean;
  /** needed to resolve gated plate sources */
  token?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const anchor = useRef<{ el: HTMLElement; top: number } | null>(null);

  /**
   * Scroll anchoring. Expanding is safe; collapsing is where a reader gets
   * lost, because everything below jumps up by the height of the panel that
   * just vanished. Record the tapped row's position before the toggle and
   * correct by the delta afterwards, so that row stays at the same pixel
   * height through both. Arithmetic, not a breakpoint — identical on a phone.
   */
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!a) return;
    anchor.current = null;
    const delta = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' as ScrollBehavior });
  }, [openId]);

  const ink = dark ? '#fff' : '#0F1D2B';
  const muted = dark ? 'text-white/50' : 'text-black/45';
  const rule = dark ? 'border-white/15' : 'border-black/12';

  return (
    <ol className="mt-10">
      {rows.map((row, i) => {
        const isOpen = openId === row.id;
        const dim = hover !== null && hover !== row.id && !isOpen;
        const group = groups.find((g) => g.after === i);
        const f: Fact | null = 'factId' in row.figure ? fact(row.figure.factId) : null;
        const shown = f && f.id in overrides ? overrides[f.id] : (f?.value ?? null);

        return (
          <li key={row.id}>
            {group ? (
              <p className={`eyebrow-lux mt-12 mb-4 ${dark ? 'text-white/40' : 'text-black/35'}`}>
                {group.title}
              </p>
            ) : null}

            <Reveal>
              <button
                type="button"
                onClick={(e) => {
                  anchor.current = {
                    el: e.currentTarget,
                    top: e.currentTarget.getBoundingClientRect().top,
                  };
                  onOpen(isOpen ? null : row.id);
                }}
                onMouseEnter={() => setHover(row.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(row.id)}
                onBlur={() => setHover(null)}
                aria-expanded={isOpen}
                className={`focusable group block w-full border-t ${rule} pt-4 text-left ${dim ? 'dimmed' : ''}`}
              >
                <div className="flex items-start gap-4 sm:gap-7">
                  <span className="tnum eyebrow-lux w-[34px] shrink-0 pt-2 text-[#B8873B] sm:w-[62px]">
                    {String(i + 1).padStart(2, '0')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                      <h3 className="display display-md min-w-0" style={{ color: ink }}>
                        {row.label}
                      </h3>
                      <p
                        className="tnum shrink-0 text-[22px] font-semibold leading-none tracking-tight sm:text-[34px]"
                        style={{ color: ink }}
                      >
                        {f ? (
                          f.kind === 'NOT_AVAILABLE' || shown == null ? (
                            <span
                              className={`text-[14px] font-normal italic sm:text-[17px] ${dark ? 'text-white/40' : 'text-black/35'}`}
                            >
                              not available
                            </span>
                          ) : (
                            <CountUp value={shown} format={(v) => formatFact(f, v)} />
                          )
                        ) : (
                          <span
                            className={`text-[14px] font-normal italic sm:text-[17px] ${dark ? 'text-white/55' : 'text-black/45'}`}
                          >
                            {'text' in row.figure ? row.figure.text : ''}
                          </span>
                        )}
                      </p>
                    </div>

                    {row.unit ? (
                      <p
                        className={`mt-1.5 text-right text-[11.5px] ${dark ? 'text-white/45' : 'text-black/40'}`}
                      >
                        {row.unit}
                      </p>
                    ) : null}

                    {row.bar != null ? (
                      <div
                        className={`mt-3 h-[6px] w-full overflow-hidden rounded-full ${dark ? 'bg-white/12' : 'bg-black/6'}`}
                      >
                        <div
                          className="anim-geo h-full rounded-full"
                          style={{
                            width: `${Math.max(row.bar * 100, 2)}%`,
                            background: row.state ? STATE_COLOR[row.state] : '#244260',
                          }}
                        />
                      </div>
                    ) : (
                      <div className="mt-3" />
                    )}

                    {/* One quiet line, not three competing ones.
                        An earlier version printed a coloured status word, the
                        owner and the caption side by side on every row. Thirteen
                        rows of that is a wall — the eye has nowhere to rest and
                        the page reads as a database export. Status is now a
                        single dot, ownership moves inside the row where it is
                        actually being asked about, and the caption gets the line
                        to itself. */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pb-7">
                      <p className={`flex items-center gap-2.5 text-[12.5px] ${muted}`}>
                        {row.state ? (
                          <span
                            aria-label={STATE_LABEL[row.state]}
                            title={STATE_LABEL[row.state]}
                            className="inline-block h-[7px] w-[7px] shrink-0 rounded-full"
                            style={{ background: STATE_COLOR[row.state] }}
                          />
                        ) : null}
                        {row.caption}
                      </p>
                      <p className="text-[11px] font-medium text-[#B8873B] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100">
                        {isOpen ? 'Close' : 'Open'} →
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            </Reveal>

            {isOpen ? (
              <div
                className={`mb-8 ml-[34px] border-l border-[#B8873B]/35 pl-5 sm:ml-[62px] sm:pl-7 ${dark ? 'text-white/70' : 'text-black/70'}`}
              >
                <Reveal>
                  {/* Status and owner in words, here, where a reader has asked
                      for detail — rather than shouted on a row they are only
                      scanning. */}
                  {row.state || row.owner ? (
                    <p className="eyebrow-lux mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                      {row.state ? (
                        <span style={{ color: STATE_COLOR[row.state] }}>{STATE_LABEL[row.state]}</span>
                      ) : null}
                      {row.owner ? (
                        <span className={dark ? 'text-white/40' : 'text-black/35'}>
                          Built by {row.owner}
                        </span>
                      ) : null}
                    </p>
                  ) : null}

                  {row.detail}

                  {row.plates?.length ? (
                    <div className="mt-7">
                      <p className={`eyebrow-lux mb-3 ${dark ? 'text-white/40' : 'text-black/35'}`}>
                        See it
                      </p>
                      <div className="scroll-hint">
                        <div className="scroll-x">
                          <div className="flex gap-7 pb-2">
                            {row.plates.map((id) => (
                              <LuxPlate
                                key={id}
                                p={plate(id)}
                                token={token}
                                dark={dark}
                                overrides={overrides}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {row.buildTime ? <BuildTime factId={row.buildTime} dark={dark} /> : null}

                  {row.link ? (
                    <a
                      href={row.link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="focusable mt-5 inline-flex min-h-[38px] items-center gap-2 border-b border-[#B8873B]/50 pb-1 text-[13px] font-medium text-[#B8873B] transition-colors hover:border-[#B8873B]"
                    >
                      {row.link.label}
                      <span aria-hidden>↗</span>
                    </a>
                  ) : null}

                  {f ? <FactSource f={f} dark={dark} /> : null}
                </Reveal>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/** Every figure carries where it came from. This is not optional anywhere. */
export function FactSource({ f, dark = false }: { f: Fact; dark?: boolean }) {
  return (
    <div className={`mt-5 border-t pt-3 ${dark ? 'border-white/12' : 'border-black/10'}`}>
      {f.note ? (
        <p className={`mb-2 max-w-[62ch] text-[12px] leading-relaxed ${dark ? 'text-white/60' : 'text-black/60'}`}>
          {f.note}
        </p>
      ) : null}
      <p className={`text-[10.5px] italic ${dark ? 'text-white/40' : 'text-black/40'}`}>
        {f.kind === 'MEASURED'
          ? 'Measured'
          : f.kind === 'PLANNED'
            ? 'Planned'
            : f.kind === 'ESTIMATED'
              ? 'Estimated, not measured'
              : 'Not available'}{' '}
        ·{' '}
        {f.source}
        {f.window ? ` · ${f.window}` : ''}
      </p>
    </div>
  );
}

/**
 * How long it took to build. Rendered in its own frame rather than as another
 * figure in the row, because it is an estimate sitting on a page where
 * everything else is measured, and the reader deserves to see which is which
 * without hunting for a footnote.
 */
function BuildTime({ factId, dark }: { factId: string; dark: boolean }) {
  const f = fact(factId);
  if (f.value == null) return null;
  return (
    <div
      className={`mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-l-2 border-[#B8873B]/40 pl-4`}
    >
      <span className={`tnum text-[19px] font-semibold ${dark ? 'text-white' : 'text-[#0F1D2B]'}`}>
        {formatFact(f)}
      </span>
      <span className={`text-[12.5px] ${dark ? 'text-white/60' : 'text-black/55'}`}>{f.label}</span>
      <span className={`text-[10.5px] italic ${dark ? 'text-white/40' : 'text-black/40'}`}>
        estimated — no time log exists
      </span>
    </div>
  );
}

/** Stamped beside anything read live, so a reader can check it against the clock. */
export function LuxAsAt({ readAt, dark = false }: { readAt: string; dark?: boolean }) {
  const d = new Date(readAt);
  const stamp = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Dubai',
  }).format(d);
  return (
    <span className={`text-[10.5px] italic ${dark ? 'text-white/40' : 'text-black/40'}`}>
      read from the database at {stamp} GST
    </span>
  );
}
