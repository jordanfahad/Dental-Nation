'use client';

import { fact, formatFact } from '@/config/investor-facts';
import { platesFor, plateSrc, type EstateId, type Plate } from '@/config/investor-evidence';
import { Reveal } from './Motion';

/**
 * A plate — a photograph of something that exists, with its citation.
 *
 * The four lines beneath every image are the argument, not a caption. A
 * screenshot on its own proves a page was built; a screenshot with "measured:
 * usage not measured" printed under it proves something better, which is that
 * the person showing it to you is not choosing which parts to mention.
 *
 * The images are plain <img> rather than next/image on purpose: these are fixed
 * assets at a known intrinsic size, the width/height are declared so nothing
 * reflows after load (a reflow would break the ledger's scroll anchoring), and
 * the gated ones come from a route handler that next/image would try to
 * re-fetch and optimise through a second, unauthenticated request.
 */

export function LuxPlate({
  p,
  token,
  dark = false,
  overrides = {},
}: {
  p: Plate;
  token: string;
  dark?: boolean;
  /** live values for volatile facts — so a plate never disagrees with a register */
  overrides?: Record<string, number>;
}) {
  const measured = p.measured === 'usage not measured' ? null : fact(p.measured.factId);
  const measuredValue = measured && measured.id in overrides ? overrides[measured.id] : undefined;

  return (
    <figure className="w-[280px] shrink-0 sm:w-[380px]">
      {/* The plate is the door. A screenshot answers "does it exist"; a
          screenshot you can click answers "can I go and use it", which is the
          question a board member is actually asking. Every destination opens
          without a login. */}
      {p.openHref ? (
        <a
          href={p.openHref}
          target="_blank"
          rel="noreferrer"
          className={`focusable group/plate block overflow-hidden rounded-[2px] border transition-colors ${
            dark ? 'border-white/15 hover:border-[#D9B778]' : 'border-black/10 hover:border-[#B8873B]'
          }`}
        >
          <img
            src={plateSrc(p, token)}
            width={p.w}
            height={p.h}
            alt={`Screenshot of ${p.routeLabel} — opens the live page`}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full transition-transform duration-500 group-hover/plate:scale-[1.02]"
          />
          <span
            className={`flex items-center justify-between px-3 py-2 text-[11px] font-medium ${
              dark ? 'bg-white/8 text-[#D9B778]' : 'bg-black/4 text-[#B8873B]'
            }`}
          >
            Open it live — no login
            <span aria-hidden>↗</span>
          </span>
        </a>
      ) : (
        <div
          className={`overflow-hidden rounded-[2px] border ${dark ? 'border-white/15' : 'border-black/10'}`}
        >
          <img
            src={plateSrc(p, token)}
            width={p.w}
            height={p.h}
            alt={`Screenshot of ${p.routeLabel}`}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
        </div>
      )}

      <figcaption className="mt-3">
        <dl className="space-y-1">
          <Line k="Source" v={`${p.routeLabel} · ${p.capturedAt}`} dark={dark} />
          <Line k="Built by" v={p.builtBy === 'Zavis' ? 'Zavis' : 'In-house'} dark={dark} />
          <Line k="Does what" v={p.doesWhat} dark={dark} />
          <Line
            k="Measured"
            v={
              measured
                ? measured.kind === 'NOT_AVAILABLE'
                  ? `not available — ${measured.label}`
                  : `${formatFact(measured, measuredValue)} ${measured.label}`
                : 'usage not measured'
            }
            dark={dark}
            accent={!measured}
          />
        </dl>
        {p.note ? (
          <p className="mt-2 max-w-[42ch] text-[11px] leading-relaxed text-[#B8873B]">{p.note}</p>
        ) : null}
      </figcaption>
    </figure>
  );
}

function Line({
  k,
  v,
  dark,
  accent = false,
}: {
  k: string;
  v: string;
  dark: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex gap-3">
      {/* 82px, not 64: "MEASURED" at this size with 0.22em tracking is wider
          than 64px, so the value collided with its own label. */}
      <dt
        className={`eyebrow-lux w-[82px] shrink-0 pt-[2px] text-[9.5px] leading-tight ${dark ? 'text-white/35' : 'text-black/35'}`}
      >
        {k}
      </dt>
      <dd
        className={`min-w-0 text-[11.5px] leading-snug ${
          accent ? 'italic text-[#B8873B]' : dark ? 'text-white/65' : 'text-black/65'
        }`}
      >
        {v}
      </dd>
    </div>
  );
}

/**
 * A horizontal run of plates. One of only two horizontally scrolling things on
 * the page, using the scroll affordance the report already ships.
 */
export function LuxFilmstrip({
  belongsTo,
  token,
  dark = false,
  overrides = {},
}: {
  belongsTo: EstateId;
  token: string;
  dark?: boolean;
  overrides?: Record<string, number>;
}) {
  const plates = platesFor(belongsTo);
  if (!plates.length) return null;

  return (
    <Reveal className="mt-8">
      <div className="scroll-hint">
        <div className="scroll-x">
          <div className="flex gap-7 pb-2">
            {plates.map((p) => (
              <LuxPlate key={p.id} p={p} token={token} dark={dark} overrides={overrides} />
            ))}
          </div>
        </div>
      </div>
      <p
        className={`no-print mt-2 text-[10.5px] ${dark ? 'text-white/40' : 'text-black/40'}`}
      >
        {plates.length} photographs · swipe for the rest →
      </p>
    </Reveal>
  );
}
