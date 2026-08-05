/**
 * The cover artwork.
 *
 * Drawn rather than photographed, for three reasons that all point the same way.
 * A stock clinic photograph carries a licence someone has to keep paying and a
 * model release someone has to keep on file — neither of which belongs in a
 * board document that will be forwarded. A photograph of a patient also puts a
 * stranger's face on a page about money, which reads as advertising rather than
 * reporting. And an SVG stays sharp on every screen at about two kilobytes,
 * where a hero photograph is half a megabyte before it has said anything.
 *
 * The form is a tooth in profile, rendered as an architectural line drawing
 * rather than a clinical illustration — no gums, no shading, no anatomy. It sits
 * behind the title at low contrast, so it reads as a watermark on good paper
 * rather than as a picture. The arcs radiating from it are the funnel stages of
 * this very document, which is a private joke that costs nothing and quietly
 * fits.
 *
 * Rendered as an inline SVG rather than a file: it needs the page's own colour
 * variables, and a background-image cannot inherit them.
 */
export function LuxCoverArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* A warm pool of light behind the type, so the title never sits on flat navy. */}
      <div
        className="absolute -right-[18%] top-1/2 h-[130%] w-[80%] -translate-y-1/2 rounded-full opacity-[0.16] blur-[90px]"
        style={{ background: 'radial-gradient(circle, #B8873B 0%, transparent 68%)' }}
      />

      <svg
        viewBox="0 0 600 600"
        className="absolute -right-[6%] top-1/2 h-[128%] w-auto -translate-y-1/2 opacity-[0.13] sm:opacity-[0.17]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="lux-tooth" x1="300" y1="90" x2="300" y2="520" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D9B778" />
            <stop offset="1" stopColor="#D9B778" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        {/* The tooth, as one continuous contour: crown, shoulders, two roots. */}
        <path
          d="M300 96c-58 0-104 26-118 62-11 29-6 63 6 104 9 31 14 62 16 96 2 34 6 68 14 96 5 18 14 30 24 30 12 0 19-14 22-34 5-33 8-66 12-96 2-15 10-24 24-24s22 9 24 24c4 30 7 63 12 96 3 20 10 34 22 34 10 0 19-12 24-30 8-28 12-62 14-96 2-34 7-65 16-96 12-41 17-75 6-104-14-36-60-62-118-62Z"
          stroke="url(#lux-tooth)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Nine arcs — one per stage of the journey this document describes. */}
        {Array.from({ length: 9 }, (_, i) => {
          const r = 168 + i * 26;
          return (
            <circle
              key={r}
              cx="300"
              cy="300"
              r={r}
              stroke="#D9B778"
              strokeWidth="0.75"
              strokeOpacity={0.4 - i * 0.035}
              strokeDasharray={i % 2 ? '3 9' : undefined}
            />
          );
        })}
      </svg>

      {/* A hairline horizon, so the artwork resolves into the act below it. */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#B8873B]/40 to-transparent" />
    </div>
  );
}
