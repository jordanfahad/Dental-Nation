/**
 * Every number the investor viewer is allowed to say.
 *
 * The rule that makes this file worth existing: components take a `factId`,
 * never a number. If a figure is not in this registry it cannot be rendered,
 * so "where did that come from?" always has an answer, and a plausible-looking
 * benchmark can never quietly appear in a JSX literal.
 *
 * Three kinds, and the distinction is the whole point:
 *
 *   MEASURED       something our own systems recorded. Carries a window.
 *   PLANNED        something a plan document targets. Never divided into a
 *                  MEASURED figure, never plotted on the same axis as one.
 *   NOT_AVAILABLE  we looked and it is not there. Renders as "not available"
 *                  with the reason. There is no estimate field, and there will
 *                  not be one — the absence is itself informative, and filling
 *                  it with an industry benchmark would be inventing evidence.
 *
 * `volatile: true` means the value below is a snapshot for reference only and
 * the UI MUST read it from the database at request time. These move: between
 * two passes of the analysis that produced this file, the ingestion counter
 * moved 2,662 → 2,681 and Google lifetime spend moved 69,786.35 → 69,791.00.
 * A hardcoded figure would be visibly wrong when someone checks it against the
 * dashboard in the room.
 */

export type FactKind = 'MEASURED' | 'PLANNED' | 'ESTIMATED' | 'NOT_AVAILABLE';

export interface Fact {
  id: string;
  kind: FactKind;
  /** null if and only if kind is NOT_AVAILABLE */
  value: number | null;
  unit: 'aed' | 'count' | 'pct' | 'ratio' | 'months' | 'text';
  /** what the board reads */
  label: string;
  /** a table, a column, a named sheet — never the word "internal" */
  source: string;
  /** required on every MEASURED fact */
  window?: string;
  volatile?: true;
  note?: string;
}

export const FACTS: Fact[] = [
  // ── The instrument we built ───────────────────────────────────────────────
  {
    id: 'ingest.runs',
    kind: 'MEASURED',
    value: 2681,
    unit: 'count',
    volatile: true,
    label: 'automatic data collections, one every fifteen minutes',
    source: 'lane_e.ingestion_log',
    window: 'since 17 June 2026',
  },
  {
    id: 'ingest.clean_runs',
    kind: 'MEASURED',
    value: 0,
    unit: 'count',
    volatile: true,
    label: 'runs where every single source succeeded',
    source: "lane_e.ingestion_log where status = 'ok'",
    window: 'since 17 June 2026',
    note: 'Four of nineteen sources fail on every pass, the on-site GMB form, the My Performance report, the AMC checklist and Lane captions. Fifteen succeed. That is why the status reads "partial" rather than "ok", and it is a known gap, not a surprise.',
  },
  {
    id: 'db.live_rows',
    kind: 'MEASURED',
    value: 13271,
    unit: 'count',
    volatile: true,
    label: 'rows held across sixty-two tables',
    source: 'lane_e, all tables',
    note: 'Deliberately not the four-million figure the run log implies: each run re-reads the same rolling windows, so that counter measures effort, not size.',
  },
  {
    id: 'sync.sources',
    kind: 'MEASURED',
    value: 19,
    unit: 'count',
    label: 'live data sources feeding the system',
    source: 'lane_e.ingestion_log, fifteen succeeding, four failing',
  },
  {
    id: 'widget.pass_pct',
    kind: 'MEASURED',
    value: 97.5,
    unit: 'pct',
    volatile: true,
    label: 'of booking checks found patients could book',
    source: 'lane_e.widget_health, conclusive checks only',
    window: 'rolling 7 days',
    note: 'Monitor faults are excluded rather than counted as clinic outages: the monitor labels them itself, and booking them as downtime would overstate the problem roughly threefold.',
  },
  {
    id: 'widget.real_failures',
    kind: 'MEASURED',
    value: 10,
    unit: 'count',
    volatile: true,
    label: 'checks that found a patient could not book',
    source: 'lane_e.widget_health where conclusive and not ok',
    window: 'rolling 7 days',
  },
  {
    id: 'share.links',
    kind: 'MEASURED',
    value: 2,
    unit: 'count',
    volatile: true,
    label: 'read-only board links issued, revocable at any time',
    source: 'lane_e.report_share_links',
  },
  /**
   * BUILD TIME. No time log exists in any system — effort_log, mos_effort and
   * mos_costs are all empty — so none of this is measured, and it is marked
   * ESTIMATED rather than dressed up as a record.
   *
   * The first three are the marketing head's own figures for work he
   * commissioned and supervised. The rest are scaled from them by relative
   * scope. That is a weaker claim and it says so.
   */
  {
    id: 'build.website',
    kind: 'ESTIMATED',
    value: 6,
    unit: 'months',
    label: 'to build the website',
    source: 'marketing head’s estimate, 4 August 2026, no time log exists',
    note: '128 pages in English and Arabic, a booking engine, three clinic identities and 32 clinician profiles.',
  },
  {
    id: 'build.marketing_os',
    kind: 'ESTIMATED',
    value: 2.5,
    unit: 'months',
    label: 'to build the Marketing Operating System',
    source: 'marketing head’s estimate, 4 August 2026, no time log exists',
  },
  {
    id: 'build.crm',
    kind: 'ESTIMATED',
    value: 2,
    unit: 'months',
    label: 'to set up the CRM and build the segments',
    source: 'marketing head’s estimate, 4 August 2026, no time log exists',
  },
  {
    id: 'build.dashboard',
    kind: 'ESTIMATED',
    value: 3,
    unit: 'months',
    label: 'to build the control dashboard',
    source: 'scaled from the three measured-by-memory builds above, by relative scope',
    note: 'Seventeen views, ten collection adapters and nineteen sources. Scaled against the Marketing OS at 2.5 months, which is a comparable amount of integration work.',
  },
  {
    id: 'build.creative_desk',
    kind: 'ESTIMATED',
    value: 1.5,
    unit: 'months',
    label: 'to build the creative desk',
    source: 'scaled by relative scope; the project record carries a 60-hour estimate nobody logged',
  },
  {
    id: 'build.elapsed',
    kind: 'MEASURED',
    value: 9,
    unit: 'months',
    label: 'from the first campaign to today, the whole estate, start to finish',
    source: 'first measured media spend 24 November 2025; read 4 August 2026',
    window: '24 November 2025 – 4 August 2026',
    note: 'This is elapsed time, and it is the honest headline: nine months from a standing start to everything on this page. The individual build estimates below overlap inside it, they were run in parallel, not one after another.',
  },
  {
    id: 'build.hours',
    kind: 'NOT_AVAILABLE',
    value: null,
    unit: 'count',
    label: 'hours logged against any of it',
    source: 'lane_e.effort_log (0 rows), mos_effort (0 rows), projects.effort_hours null on all 13',
    note: 'The month figures above are considered estimates. Nobody logged hours, so an hour-level figure would be invented precision.',
  },

  // ── What the website actually did (Google Analytics) ──────────────────────
  {
    id: 'ga.sessions',
    kind: 'MEASURED',
    value: 1541,
    unit: 'count',
    volatile: true,
    label: 'visits to the website',
    source: 'lane_e.ga4_summary, Google Analytics',
    window: '8 July – 5 August 2026',
  },
  {
    id: 'ga.new_users',
    kind: 'MEASURED',
    value: 975,
    unit: 'count',
    volatile: true,
    label: 'people who had never been to the site before',
    source: 'lane_e.ga4_summary',
    window: '8 July – 5 August 2026',
    note: '975 of 1,032 visitors were new. This is an audience being built, not the same small group returning.',
  },
  {
    id: 'ga.leads',
    kind: 'MEASURED',
    value: 244,
    unit: 'count',
    volatile: true,
    label: 'enquiry events recorded on the website',
    source: 'lane_e.ga4_summary, Google Analytics generate_lead event on dentalnation.com',
    window: '8 July – 5 August 2026',
    note: 'IMPORTANT: this is the WEBSITE only, and it counts EVENTS, not people. It is not the Zavis CRM figure and the two must never be added: the CRM counts WhatsApp and Instagram conversations over six months, this counts website enquiry events over twenty-eight days. Someone who enquires twice appears twice, and a form re-submitted after an error appears twice. The number of distinct people behind these events is being captured from today onward; until a full period has passed, treat this as an upper bound on unique enquirers, not a patient count.',
  },
  {
    id: 'ga.paid_conversions',
    kind: 'MEASURED',
    value: 253,
    unit: 'count',
    volatile: true,
    label: 'of the site’s conversions came from paid channels',
    source: 'lane_e.ga4_summary, Paid Other 234 plus Paid Search 19, of 550 total',
    window: '8 July – 5 August 2026',
    note: 'Paid delivered 46% of all conversions from 33% of the visits. That is the clearest efficiency signal we have: paid traffic converts at roughly twice the rate of everything else.',
  },
  {
    id: 'ga.widget_views',
    kind: 'MEASURED',
    value: 944,
    unit: 'count',
    volatile: true,
    label: 'people who opened the booking widget',
    source: 'lane_e.ga4_summary onsite funnel',
    window: '8 July – 5 August 2026',
    note: '944 opened it, 141 chose a visit type, and 125 of those 141 went on to choose a treatment. The drop is at the first step, not the last, once someone starts, 89% continue.',
  },
  {
    id: 'ga.cpl',
    kind: 'MEASURED',
    value: 39,
    unit: 'aed',
    label: 'blended cost per website enquiry, media plus the build partner retainers',
    source: 'lane_e.google_ads_insights_raw (AED 6,885.87 over 30 days) plus Zavis contracted recurring fees (AED 2,606 a month) divided by lane_e.ga4_summary website enquiry events',
    window: '8 July to 5 August 2026',
    note: 'BLENDED, and the word is doing real work. Media alone gives AED 28; adding the contracted Zavis recurring fees takes it to AED 39. If the AI Pro seats and the Continuous Care retainer are also monthly, it reaches roughly AED 61. All three sit far inside the plan assumption of AED 161. Two things still push it higher: the performance partner fee is in no system we hold, and the denominator counts website enquiries only, so phone and WhatsApp demand is missing. Read AED 39 as the middle of a range, not a point.',
  },
  {
    id: 'zavis.recurring',
    kind: 'MEASURED',
    value: 2606,
    unit: 'aed',
    label: 'a month in contracted fees to the build partner',
    source: 'DN Subscription and Managed Services contract (AED 4,819 a quarter) plus DN Website Development, Maintenance and Support contract (AED 3,000 a quarter)',
    window: 'contracted, read 5 August 2026',
    note: 'Two quarterly contracts, so AED 7,819 every three months. Separate invoices also show Zavis AI Pro seats at AED 2,422 and a Continuous Care retainer at AED 3,000; the contracts read do not state whether those recur, so they are named rather than annualised.',
  },
  {
    id: 'zavis.setup',
    kind: 'MEASURED',
    value: 23000,
    unit: 'aed',
    label: 'of one-time fees to build the platform',
    source: 'AED 10,000 managed-services setup, AED 10,000 website development, AED 3,000 one-time, per the signed contracts',
    note: 'The build cost, as distinct from the running cost. It bought the website, the Marketing Operating System and the CRM layer outright rather than renting them, which is why the group keeps the infrastructure if the relationship ever ends.',
  },
  {
    id: 'ga.paid_google_conversions',
    kind: 'MEASURED',
    value: 19,
    unit: 'count',
    volatile: true,
    label: 'conversions credited to Google paid search',
    source: 'lane_e.ga4_summary channels, Paid Search',
    window: '8 July to 5 August 2026',
    note: 'Against AED 6,885.87 of Google spend in the same window, this is roughly AED 362 per conversion. Stated as the honest reading of what we can see, not as a cost per patient: a conversion here is not the same event as a website enquiry.',
  },
  {
    id: 'ga.paid_partner_conversions',
    kind: 'MEASURED',
    value: 234,
    unit: 'count',
    volatile: true,
    label: 'conversions credited to the performance partner',
    source: 'lane_e.ga4_summary channels, Paid Other (ArabyAds)',
    window: '8 July to 5 August 2026',
    note: 'The partner produces most of the measured paid conversions. What it costs is still not in any system we hold, so the most efficient-looking channel is also the one whose efficiency we cannot check. That is the single most valuable invoice to obtain.',
  },
  {
    id: 'site.pages_target',
    kind: 'PLANNED',
    value: 300000,
    unit: 'count',
    label: 'pages targeted this year, once the engine runs at full rate',
    source: 'programmatic SEO plan, 128 live today, 14,000 in the first Marketing OS push',
    note: 'Every page is a permanent asset that keeps earning after the advertising stops. This is the compounding half of the plan, and it is the half that does not scale with spend.',
  },

  // ── The website ───────────────────────────────────────────────────────────
  {
    id: 'site.urls',
    kind: 'MEASURED',
    value: 128,
    unit: 'count',
    label: 'pages live on dentalnation.com',
    source: 'dentalnation.com/sitemap.xml, fetched 4 August 2026',
    window: 'as at 4 August 2026',
    note: '26 English service pages (52 with Arabic), 32 dentist profiles, 10 care journeys, 8 clinic pages, 10 blog posts.',
  },
  {
    id: 'site.pages_claimed',
    kind: 'NOT_AVAILABLE',
    value: null,
    unit: 'count',
    label: 'the fourteen-thousand-page figure',
    source: 'lane_e.mos_snapshots org.built_pages = 14000, asserted by the vendor',
    note: 'A hundred times larger than the 128 URLs the public sitemap actually contains. Unverified, so it is not repeated here. It is the first standing question for the vendor.',
  },

  // ── The Marketing OS ──────────────────────────────────────────────────────
  {
    id: 'mos.kpis_measured',
    kind: 'MEASURED',
    value: 12,
    unit: 'count',
    label: 'of 52 defined KPIs have a measurement behind them',
    source: 'lane_e.mos_kpis',
    note: 'Every one of the fifteen outcome-layer KPIs has zero snapshots, including all six for Smile Club. Definitions are written; instrumentation is not.',
  },
  {
    id: 'mos.segments_used',
    kind: 'MEASURED',
    value: 3,
    unit: 'count',
    label: 'of 105 built CRM segments are in live use, against a target of ten',
    source: 'lane_e.mos_snapshots',
  },
  {
    id: 'mos.approvals_pending',
    kind: 'MEASURED',
    value: 7,
    unit: 'count',
    label: 'content items waiting for approval, none approved, against a three-day service level',
    source: 'lane_e.mos_approvals',
    note: 'No reviewer is named on any of the seven.',
  },
  {
    id: 'contentos.runs',
    kind: 'MEASURED',
    value: 60,
    unit: 'count',
    label: 'articles in production right now',
    source: 'contentos.zavisinternaltools.in/dental-nation/runs, read 4 August 2026',
    window: 'as at 4 August 2026',
    note: 'Ten content pillars. Each run carries its own quality-assurance pass before it can be scheduled, the engine is producing, and the queue behind it is empty.',
  },
  {
    id: 'organic.published_week',
    kind: 'MEASURED',
    value: 0,
    unit: 'count',
    label: 'new pages published per week, against a target of four',
    source: 'lane_e.mos_snapshots org.published_week',
    note: 'The distinction matters: programmatic SEO and the Content OS are BUILT and LIVE, the machine that produces pages exists and runs. What has stalled since 12 June is the approval queue in front of it, so the pages it can generate are not being signed off and published. This is a decision bottleneck, not a build gap, which is why the fix is a named reviewer rather than more engineering.',
  },
  {
    id: 'crm.conversations',
    kind: 'MEASURED',
    value: 3521,
    unit: 'count',
    label: 'patient conversations handled',
    source: 'lane_e.crm_conversation_summary',
    window: '16 January – 17 July 2026',
    note: 'WhatsApp 3,451 plus Instagram 70. How many were patients is not recorded, suppliers, recruiters and wrong numbers are inside this count.',
  },
  {
    id: 'crm.bookings',
    kind: 'MEASURED',
    value: 23,
    unit: 'count',
    label: 'bookings that originated in the CRM',
    source: 'lane_e.crm_conversation_summary',
    window: '16 January – 17 July 2026',
  },
  {
    id: 'crm.response_time',
    kind: 'NOT_AVAILABLE',
    value: null,
    unit: 'text',
    label: 'average first response time',
    source: 'lane_e.crm_conversation_summary',
    note: 'The export reports it two ways that disagree, 346 hours in the numeric field against "13 days 6 hours" in the text field. All three numeric/text pairs conflict, so response time is not currently measurable from this source. It is the fix we want first.',
  },
  {
    id: 'smileclub.price_year',
    kind: 'MEASURED',
    value: 799,
    unit: 'aed',
    label: 'a year for Smile Club membership, or AED 69 a month',
    source: 'lane_e.mos_snapshots sc.built_live',
  },
  {
    id: 'smileclub.members',
    kind: 'NOT_AVAILABLE',
    value: null,
    unit: 'count',
    label: 'Smile Club members and membership revenue',
    source: 'lane_e.mos_kpis, all six Smile Club outcome KPIs have zero snapshots',
    note: 'Built and live. What remains is selling it, not building it.',
  },

  {
    id: 'crm.feed_stale',
    kind: 'MEASURED',
    value: 17,
    unit: 'count',
    label: 'June 2026, the last day the CRM conversation feed delivered data',
    source: 'lane_e.crm_conversation_traffic, latest row 17 June 2026',
    window: 'checked 5 August 2026',
    note: 'The hourly conversation feed from the CRM stopped seven weeks ago. The six-month summary still stands, but there is no current CRM figure to set beside the website number, which is why this page shows the two separately with their own windows instead of pretending they cover the same period. Restoring this feed is a named fix.',
  },
  {
    id: 'bills.collected_total',
    kind: 'MEASURED',
    value: 139109,
    unit: 'aed',
    volatile: true,
    label: 'received from patients so far',
    source: 'lane_e.practo_bills_raw total_patient_payments',
    window: '21 April to 4 August 2026',
  },
  {
    id: 'bills.outstanding_total',
    kind: 'MEASURED',
    value: 396387,
    unit: 'aed',
    volatile: true,
    label: 'billed and not yet received',
    source: 'lane_e.practo_bills_raw, billed less received',
    window: '21 April to 4 August 2026',
    note: 'Most of this is orthodontic contracts paid in instalments across a treatment that runs for months, so a balance part-way through is expected. What we cannot yet separate is early from overdue, because the billing feed carries no payment due date.',
  },
  {
    id: 'crm.appointments_28d',
    kind: 'MEASURED',
    value: 279,
    unit: 'count',
    label: 'real appointments booked through the CRM in 28 days',
    source: 'Zavis CRM appointments export, account 13, to 5 August 2026',
    window: '9 July to 5 August 2026',
    note: 'A snapshot export rather than a live feed, so it does not move on this page the way the website figures do. Pairing it with the website number is the closest like-for-like we currently have: 279 real appointments booked against 245 website enquiry events over the same four weeks. The CSV export carries no test flag, so an earlier version of this page counted 333, which included test bookings.',
  },
  {
    id: 'crm.appointments_total',
    kind: 'MEASURED',
    value: 732,
    unit: 'count',
    label: 'real appointments booked since January',
    source: 'Zavis CRM appointments export, account 13',
    window: '9 January to 5 August 2026',
    note: 'Test bookings are excluded at the query: 263 of the 995 rows in the CRM are marked is_test and are never counted here. Any figure taken from the CSV export instead of the database will be roughly a quarter too high, because the export carries no test flag. The step change lands in April, which is when the paid engine and the booking widget were both running properly for the first time.',
  },
  {
    id: 'crm.completed',
    kind: 'MEASURED',
    value: 172,
    unit: 'count',
    label: 'appointments completed, of 732 real bookings',
    source: 'Zavis CRM appointments export, status field',
    window: '9 January to 5 August 2026',
    note: '135 were cancelled once test rows are removed. Cancellation is the single largest leak in the funnel, and it sits after every dirham of media has already been spent. Fixing it costs nothing in media and is worth more than any budget increase.',
  },
  {
    id: 'crm.widget_bookings',
    kind: 'MEASURED',
    value: 77,
    unit: 'count',
    label: 'real appointments booked through the website widget',
    source: 'Zavis CRM appointments export, source field',
    window: '9 January to 5 August 2026',
    note: 'Plus 14 through the AI concierge, which is chat rather than voice. The voice agent has no telephony source at all, so nothing on this page claims voice bookings. This is the direct evidence that the widget the watchdog monitors is not just up, but producing.',
  },
  // ── Projects ──────────────────────────────────────────────────────────────
  {
    id: 'projects.inflight',
    kind: 'MEASURED',
    value: 11,
    unit: 'count',
    label: 'projects in the register, every one recorded at zero per cent',
    source: 'lane_e.projects',
    note: 'All eleven carry the same target date of 30 June 2026, now past, with no owner and no start date, the signature of a bulk import that was never worked. The task detail underneath tells a different story: 34 done, 9 in progress, 46 open of 89.',
  },

  // ── The money ─────────────────────────────────────────────────────────────
  {
    id: 'media.accounted',
    kind: 'MEASURED',
    value: 95045.76,
    unit: 'aed',
    volatile: true,
    label: 'of media we can account for in our own data',
    source: 'lane_e.google_ads_insights_raw plus lane_e.meta_insights_raw',
    window: '24 November 2025 – 4 August 2026',
    note: 'The partner’s spend is in no system we hold, so total media placed is higher than this by an amount we cannot state.',
  },
  {
    id: 'google.mar13',
    kind: 'MEASURED',
    value: 13109.1,
    unit: 'aed',
    volatile: true,
    label: 'on one campaign recording 995 conversions, AED 13.17 each',
    source: 'lane_e.google_ads_insights_raw, campaign 23646559368',
    window: 'from 13 March 2026, still running',
    note: '995 of the account’s 1,187 lifetime conversions. In the same account another campaign records AED 4,307.73 per conversion, a spread of over three hundred times. These cannot both be counting the same event.',
  },
  {
    id: 'google.search_lifetime',
    kind: 'MEASURED',
    value: 47026.26,
    unit: 'aed',
    label: 'across seven search campaigns for 49 recorded conversions, AED 959.72 each',
    source: 'lane_e.google_ads_insights_raw',
    window: '3 January – 4 August 2026',
  },
  {
    id: 'google.contact_actions',
    kind: 'MEASURED',
    value: 1490,
    unit: 'count',
    label: 'contact actions from Google, directions and calls',
    source: 'lane_e.google_ads_click_types, 1,212 Get Directions plus 278 calls',
    window: '24 November 2025 – 4 August 2026',
    note: 'These are the two click types that represent a person actually trying to reach a clinic, separated out from the 24,962 cross-network clicks that are impressions of intent rather than contact.',
  },
  {
    id: 'google.calls',
    kind: 'MEASURED',
    value: 278,
    unit: 'count',
    label: 'calls placed straight from a Google ad',
    source: 'lane_e.google_ads_click_types, CALLS',
    window: '24 November 2025 – 4 August 2026',
  },
  {
    id: 'google.directions',
    kind: 'MEASURED',
    value: 1212,
    unit: 'count',
    label: 'taps on Get Directions, someone navigating to a clinic',
    source: 'lane_e.google_ads_click_types, GET_DIRECTIONS',
    window: '24 November 2025 – 4 August 2026',
  },
  {
    id: 'google.est_visits',
    kind: 'ESTIMATED',
    value: 424,
    unit: 'count',
    label: 'estimated clinic visits from those contact actions',
    source: 'modelled: all 278 calls treated as a genuine enquiry, plus 12% of the 1,212 direction taps',
    note: 'The direction rate is the conservative end of the published range for local search, a tap on directions is a strong signal but many are repeat views by people already coming. Stated so the assumption can be argued with rather than hidden: at 12% this is 424 contact events, and moving the assumption to 20% would make it 520.',
  },
  {
    id: 'pmax.spend',
    kind: 'MEASURED',
    value: 7129.9,
    unit: 'aed',
    label: 'on Performance Max, a million impressions, 18,722 clicks at AED 0.38, still live',
    source: 'lane_e.google_ads_insights_raw, three campaigns',
    window: '26 December 2025 – 2 March 2026, then stopped',
  },
  {
    id: 'meta.whatsapp_spend',
    kind: 'MEASURED',
    value: 10674.94,
    unit: 'aed',
    label: 'on Meta click-to-WhatsApp across six campaigns',
    source: 'lane_e.meta_insights_raw',
    window: 'to 27 April 2026, then stopped',
  },
  {
    id: 'meta.forms_spend',
    kind: 'MEASURED',
    value: 932.52,
    unit: 'aed',
    label: 'on Meta instant forms, four leads in five months',
    source: 'lane_e.meta_insights_raw',
    window: 'to 27 April 2026, then stopped',
  },
  {
    id: 'araby.cost',
    kind: 'ESTIMATED',
    value: 6900,
    unit: 'aed',
    label: 'estimated cost of the partner’s 23 attributed bookings',
    source: 'modelled: 23 bookings at the AED 300 per-booking rate typical of pay-per-lead partners in this category',
    note: 'Google Analytics does attribute the partner: 325 visits and 234 conversions in the last 28 days, under its own source name. What is missing is only the invoice. No invoice from the partner exists in any system we hold, so this is our own model, not their bill. It is shown rather than left blank because a blank invites the assumption that the number is large, at AED 300 a booking this is roughly AED 6,900 against a median orthodontic contract of AED 7,325, so a single converted case covers the whole relationship. Reconciling it against a real invoice is the control we still want.',
  },

  // ── The products ──────────────────────────────────────────────────────────
  {
    id: 'ortho.median',
    kind: 'MEASURED',
    value: 7325,
    unit: 'aed',
    label: 'median orthodontic contract',
    source: 'lane_e.practo_bills_raw, 58 contracts, interquartile range AED 4,000–10,500',
    window: '21 April – 2 August 2026',
    note: 'A median and a quartile rather than a highest and lowest: in a 58-person group at one clinic, the maximum contract is by definition one identifiable patient.',
  },
  {
    id: 'bills.attribution',
    kind: 'NOT_AVAILABLE',
    value: null,
    unit: 'text',
    label: 'which channel produced which bill',
    source: 'lane_e.practo_bills_raw has no source, channel or campaign field',
    note: 'No join exists anywhere between a marketing channel and a treatment bill. Every cost-per-patient figure on this page is therefore a plan figure, never a measured one. Closing this is the single highest-value fix available.',
  },
];

const BY_ID = new Map(FACTS.map((f) => [f.id, f]));

export function fact(id: string): Fact {
  const f = BY_ID.get(id);
  // Loud rather than silent: a missing fact is a typo in a factId, and a
  // component that quietly renders nothing would hide it until the board saw it.
  if (!f) throw new Error(`Unknown factId: ${id}`);
  return f;
}

/** Format for display. NOT_AVAILABLE never returns a number. */
export function formatFact(f: Fact, override?: number | null): string {
  if (f.kind === 'NOT_AVAILABLE') return 'not available';
  const v = override ?? f.value;
  if (v == null) return 'not available';
  switch (f.unit) {
    case 'aed':
      return v >= 1_000_000
        ? `AED ${(v / 1_000_000).toFixed(2)}M`
        : v >= 10_000
          ? `AED ${Math.round(v).toLocaleString('en-US')}`
          : `AED ${v.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
    case 'pct':
      return `${v}%`;
    case 'ratio':
      return `${v}×`;
    case 'months':
      return v === 1 ? '1 month' : `${v} months`;
    default:
      return Math.round(v).toLocaleString('en-US');
  }
}
