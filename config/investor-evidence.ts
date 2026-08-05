/**
 * The plates — photographs of things that exist.
 *
 * Every entry is a browser screenshot of a live URL taken on a stated date.
 * None is a mockup, a render or an illustration. The point of a plate is not
 * decoration: it is the difference between "we built a website" and "here is
 * the website, go and look".
 *
 * Each one carries the same four lines, in the same order, every time:
 *
 *   SOURCE     which page, and when it was photographed
 *   BUILT BY   Zavis, or in-house
 *   DOES WHAT  the one thing that was impossible before it existed
 *   MEASURED   a figure from our own data — or the literal words
 *              "usage not measured"
 *
 * That fourth line is the mechanism. Saying "usage not measured" out loud and
 * often is what makes the figures we do quote believable.
 *
 * NO `url` FIELD. The capture manifest originally recorded the full URL of each
 * page, which for two of them embedded a share token — and a share token is the
 * credential, with no password behind it. Plates carry a route label a reader
 * can navigate to themselves, never a link with a secret in it.
 *
 * NO `title` FIELD either: title was scraped from the target page's <title>,
 * which for a gated page leaks the name of something behind the gate.
 */

export type EstateId = 'website' | 'products' | 'dashboard';

export interface Plate {
  id: string;
  /** filename only; the directory is decided by `access` */
  file: string;
  /** intrinsic size — a plate that reflows after load destroys the scroll anchor */
  w: number;
  h: number;
  /** a route a reader can type, never a URL carrying a token */
  routeLabel: string;
  capturedAt: string;
  builtBy: 'Zavis' | 'In-house';
  doesWhat: string;
  /** a factId, or the literal admission */
  measured: { factId: string } | 'usage not measured';
  belongsTo: EstateId;
  /**
   * 'public'  — a page anyone can already visit. Served from /board-assets.
   * 'gated'   — contains real spend or lead figures. Served only through
   *             /i/<token>/plate/<id>, which validates the token first.
   */
  access: 'public' | 'gated';
  /**
   * Where clicking the plate takes you — the live thing, not the image.
   *
   * A screenshot answers "does it exist". A screenshot you can click answers
   * "can I go and use it", which is a different and much better question. Every
   * destination here opens without a login: public pages, or the read-only
   * board view of the dashboard.
   */
  openHref?: string;
  note?: string;
}

/** Public marketing pages. Nothing here is confidential — it is the shop window. */
const WEBSITE: Plate[] = [
  {
    id: 'site-home',
    file: 'site-home.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Booking, treatment browsing and WhatsApp contact in one place, in English and Arabic.',
    measured: { factId: 'site.urls' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en',
  },
  {
    id: 'site-services',
    file: 'site-services.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/services',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Gives every treatment its own page, so a paid search can land on the thing that was searched for.',
    measured: { factId: 'site.urls' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/services',
    note: '26 English service pages, 52 including Arabic.',
  },
  {
    id: 'site-implants',
    file: 'site-implants.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/services/dental-implants',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The landing page behind the highest-value treatment we advertise.',
    measured: { factId: 'ga.sessions' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/services/dental-implants',
  },
  {
    id: 'site-aligners',
    file: 'site-aligners.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/services/clear-aligners',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The page behind the treatment family that is currently nine tenths of billed revenue.',
    measured: { factId: 'ortho.median' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/services/clear-aligners',
  },
  {
    id: 'site-emergency',
    file: 'site-emergency.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/services/24-7-emergency-dental-care',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Catches the highest-intent search there is — someone in pain, right now.',
    measured: { factId: 'ga.sessions' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/services/24-7-emergency-dental-care',
  },
  {
    id: 'site-clinics',
    file: 'site-clinics.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/clinics',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Presents three separate clinics as one group, so demand can be pointed at whichever has capacity.',
    measured: 'usage not measured',
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/clinics',
  },
  {
    id: 'site-tosun',
    file: 'site-tosun.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/clinics/dr-tosun',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Gives Dr Tosun its own front door inside the group, in Umm Suqeim.',
    measured: 'usage not measured',
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/clinics/dr-tosun',
  },
  {
    id: 'site-amc',
    file: 'site-amc.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/clinics/amc',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Gives Al Maher its own front door inside the group, in Jumeirah 1.',
    measured: 'usage not measured',
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/clinics/amc',
    note: 'Al Maher has no channel data source yet — its practice system is not synced, so nothing on this page is measured for it.',
  },
  {
    id: 'site-dentists',
    file: 'site-dentists.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/dentists',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Thirty-two clinician profiles — the trust layer a considered booking needs.',
    measured: { factId: 'ga.sessions' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/dentists',
  },
  {
    id: 'site-blog',
    file: 'site-blog.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/blog',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The surface that is supposed to earn search traffic without paying for it.',
    measured: { factId: 'organic.published_week' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/blog',
    note: 'Ten posts. Publishing has been stalled since 12 June against a target of four a week.',
  },
  {
    id: 'site-contact',
    file: 'site-contact.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/contact',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Where an enquiry turns into a booking.',
    measured: { factId: 'widget.pass_pct' },
    belongsTo: 'website',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/contact',
  },
];

/** The productised offers — fixed scope, fixed price, their own pages. */
const PRODUCTS: Plate[] = [
  {
    id: 'product-glow-up',
    file: 'product-glow-up.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/glow-up',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Turns whitening into a fixed-price, fixed-duration product a person can simply buy.',
    measured: 'usage not measured',
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/glow-up',
    note: 'Advertised at AED 1,699 for a 60-minute laser session.',
  },
  {
    id: 'product-sos',
    file: 'product-sos.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/sos',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'A same-day urgent-care protocol, which is what converts an emergency search into an arrival.',
    measured: 'usage not measured',
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/sos',
  },
  {
    id: 'product-scan',
    file: 'product-scan.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/scan',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Shows a patient their outcome before they commit — the entry point to the aligner business.',
    measured: { factId: 'ortho.median' },
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/scan',
  },
  {
    id: 'product-first-look',
    file: 'product-first-look.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/first-look',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'A low-commitment first appointment — the top of the funnel made concrete.',
    measured: 'usage not measured',
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/first-look',
  },
  {
    id: 'product-plan',
    file: 'product-plan.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/plan',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Structures a course of treatment, which is how a single visit becomes a contract.',
    measured: { factId: 'ortho.median' },
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/plan',
  },
  {
    id: 'site-journey-align',
    file: 'site-journey-align.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/care-journeys/align',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Guides someone from "my teeth are crooked" to an orthodontic consultation.',
    measured: { factId: 'ortho.median' },
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/care-journeys/align',
    note: 'The care-journeys index page itself returns a 404 while these child pages resolve. Found by our own monitoring; on the fix list.',
  },
  {
    id: 'site-journey-restore',
    file: 'site-journey-restore.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/care-journeys/restore',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The route into implants and full-arch work — the highest-value care we offer.',
    measured: 'usage not measured',
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/care-journeys/restore',
  },
  {
    id: 'product-concierge',
    file: 'product-concierge.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dn-concierge.zavisinternaltools.in/en',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'A concierge front end for patients — guided booking rather than a form to fill in.',
    measured: 'usage not measured',
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://dn-concierge.zavisinternaltools.in/en',
  },
  {
    id: 'product-smile-club',
    file: 'product-smile-club.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'smileclub.dentalnation.com/en/smile-club',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'A paid membership — the only thing here that turns a one-off visit into recurring revenue.',
    measured: { factId: 'smileclub.price_year' },
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://smileclub.dentalnation.com/en/smile-club',
    note: 'Live on its own subdomain. Members are not yet counted anywhere, so the number of members is the one thing this page cannot tell you.',
  },
  {
    id: 'site-journey-family',
    file: 'site-journey-family.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'dentalnation.com/en/care-journeys/family',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Turns one patient into a household — the cheapest growth there is.',
    measured: 'usage not measured',
    belongsTo: 'products',
    access: 'public',
    openHref: 'https://www.dentalnation.com/en/care-journeys/family',
  },
];

/**
 * The control system. GATED — these frames carry real spend and lead figures,
 * so they are stored outside public/ and served only after the viewer token has
 * been validated.
 */
const DASHBOARD: Plate[] = [
  {
    id: 'dashboard-marketing-os',
    file: 'dashboard-marketing-os.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'the board report — what was built',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The Marketing Operating System: owned infrastructure rather than rented software, reconciling every source into one daily control layer.',
    measured: { factId: 'sync.sources' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d',
    note: 'WhatsApp and patient management are live in it. The voice agent is built and still in R&D.',
  },
  {
    id: 'contentos-pillars',
    file: 'contentos-pillars.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'Content OS — pillars',
    capturedAt: '5 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The ten content pillars — the subject areas every article is generated against.',
    measured: { factId: 'contentos.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://contentos.zavisinternaltools.in/dental-nation/pillars',
  },
  {
    id: 'contentos-approvals',
    file: 'contentos-approvals.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'Content OS — approvals',
    capturedAt: '5 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The approval queue: the single step between sixty finished articles and sixty live pages.',
    measured: { factId: 'contentos.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://contentos.zavisinternaltools.in/dental-nation/approvals',
  },
  {
    id: 'contentos-calendar',
    file: 'contentos-calendar.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'Content OS — calendar',
    capturedAt: '5 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'What publishes when — the schedule the engine works to.',
    measured: { factId: 'contentos.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://contentos.zavisinternaltools.in/dental-nation/calendar',
  },
  {
    id: 'contentos-reports',
    file: 'contentos-reports.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'Content OS — reports',
    capturedAt: '5 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'What the engine produced, and how each piece performed.',
    measured: { factId: 'contentos.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://contentos.zavisinternaltools.in/dental-nation/reports',
  },
  {
    id: 'contentos-dailies',
    file: 'contentos-dailies.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'Content OS — dailies',
    capturedAt: '5 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The daily production run — what was briefed, built and checked today.',
    measured: { factId: 'contentos.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://contentos.zavisinternaltools.in/dental-nation/dailies',
  },
  {
    id: 'contentos-sitemap',
    file: 'contentos-sitemap.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'Content OS — sitemap',
    capturedAt: '5 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Every page the engine has generated, and where it sits in the site.',
    measured: { factId: 'contentos.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://contentos.zavisinternaltools.in/dental-nation/sitemap',
  },
  {
    id: 'dashboard-contentos',
    file: 'dashboard-contentos.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'the Content OS — production runs',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'The SEO engine actually producing: articles written, quality-checked and queued for publication.',
    measured: { factId: 'contentos.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://contentos.zavisinternaltools.in/dental-nation/runs',
    note: 'Sixty runs active, nothing in the backlog. This is the machine behind the search strategy, mid-production.',
  },
  {
    id: 'dashboard-crm',
    file: 'dashboard-crm.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'the board report — the patient channel',
    capturedAt: '4 August 2026',
    builtBy: 'Zavis',
    doesWhat: 'Shows WhatsApp carrying almost every patient conversation, reconciled into the same funnel as every other channel.',
    measured: { factId: 'crm.conversations' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d',
  },
  {
    id: 'dashboard-smileclub',
    file: 'dashboard-smileclub.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'the board report — Smile Club',
    capturedAt: '4 August 2026',
    builtBy: 'In-house',
    doesWhat: 'Tracks the membership product from the same control layer as everything else.',
    measured: { factId: 'smileclub.price_year' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d',
  },
  {
    id: 'dashboard-demand',
    file: 'dashboard-demand.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'the board report — demand generation',
    capturedAt: '4 August 2026',
    builtBy: 'In-house',
    doesWhat: 'The thirteen demand lanes and what each is expected to contribute.',
    measured: 'usage not measured',
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d',
  },
  {
    id: 'dashboard-funnel',
    file: 'dashboard-funnel.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'the board growth report — Exhibit 2',
    capturedAt: '4 August 2026',
    builtBy: 'In-house',
    doesWhat: 'Shows the whole funnel from ad impressions to billed treatment, refreshed every fifteen minutes.',
    measured: { factId: 'ingest.runs' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d',
  },
  {
    id: 'dashboard-engine',
    file: 'dashboard-engine.jpg',
    w: 2160,
    h: 1350,
    routeLabel: 'the board growth report — the operating system',
    capturedAt: '4 August 2026',
    builtBy: 'In-house',
    doesWhat: 'Documents the architecture the campaigns plug into, so the plan survives any one person leaving.',
    measured: { factId: 'share.links' },
    belongsTo: 'dashboard',
    access: 'gated',
    openHref: 'https://dental-nation-one.vercel.app/share/growth/9b9ef177-3493-43e3-89df-3e072d69230d',
  },
];

export const PLATES: Plate[] = [...WEBSITE, ...PRODUCTS, ...DASHBOARD];

const BY_ID = new Map(PLATES.map((p) => [p.id, p]));

export function plate(id: string): Plate {
  const p = BY_ID.get(id);
  if (!p) throw new Error(`Unknown plate: ${id}`);
  return p;
}

export function platesFor(estate: EstateId): Plate[] {
  return PLATES.filter((p) => p.belongsTo === estate);
}

/** Where the bytes actually live. Gated plates never resolve to a public path. */
export function plateSrc(p: Plate, token: string): string {
  return p.access === 'public'
    ? `/board-assets/projects/${p.file}`
    : `/i/${encodeURIComponent(token)}/plate/${p.id}`;
}
