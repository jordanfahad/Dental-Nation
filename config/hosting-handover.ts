/**
 * Code and hosting handover (/next/handover/hosting): how Dental Nation's IT
 * team moves the dashboard from Vercel to their own Azure. Plain text only:
 * setting NAMES are listed, never their values (those are handed over in
 * person). Facts checked against the code on 12 Dec 2026: Next.js 15, Node 20,
 * pnpm, three schedules in vercel.json, database on Supabase.
 */
export const REPO_URL = 'https://github.com/jordanfahad/Dental-Nation';
export const ZIP_URL = 'https://github.com/jordanfahad/Dental-Nation/archive/refs/heads/main.zip';

export const SYSTEM = [
  { part: 'Code', what: 'One Next.js 15 web app (TypeScript, Node 20, pnpm). Public GitHub repository, so it can be downloaded or copied at any time.', after: 'Copy into a Dental Nation GitHub or Azure DevOps account' },
  { part: 'Hosting', what: 'Vercel today. Runs the website and three schedules (data sync, 9am emails, lead alerts).', after: 'Azure App Service' },
  { part: 'Database', what: 'Supabase (hosted Postgres). Holds all history: leads, ads, tasks, users, email logs. The app talks to it through Supabase\'s own API, so it must stay on Supabase.', after: 'Stays on Supabase; ownership moves to a Dental Nation account' },
  { part: 'Email', what: 'Sent through Dental Nation\'s own Microsoft 365 (alerts mailbox).', after: 'No change' },
  { part: 'Data sources', what: 'Google Sheets (read by a Google service account), Meta, Google Ads, Google Business Profile, Practo, Zavis.', after: 'No change; the same connections are reused' },
] as const;

export const SCHEDULES = [
  { path: '/api/cron/sync', every: 'Every 15 minutes', what: 'Pulls sheets, ads and Practo into the database' },
  { path: '/api/cron/alerts', every: 'Every 15 minutes', what: 'Sends the 9am report emails (only acts between 9 and 11am Dubai)' },
  { path: '/api/cron/lead-alerts', every: 'Every minute', what: 'Emails new ad leads to the front desk' },
] as const;

export interface Step { title: string; who: string; body: string[] }

export const STEPS: Step[] = [
  {
    title: 'Get the code',
    who: 'IT',
    body: [
      'Best: on GitHub, use Fork (or Import repository) to copy the repository into a Dental Nation account. Azure can then deploy every future change automatically.',
      'Or: download the ZIP with the button above and upload it to Azure DevOps or any Git service.',
    ],
  },
  {
    title: 'Get the settings (passwords and keys)',
    who: 'Fahad, before 22 December',
    body: [
      'The app needs about 80 private settings (database keys, Google and Meta connections, email, login secrets). Their names are listed at the bottom of this page; the values are not on any web page.',
      'Fahad exports them from Vercel (Project, Settings, Environment Variables) and hands the file to the Azure administrator in person or through a private OneDrive link. Never by email or WhatsApp.',
      'Keep AUTH_SESSION_SECRET exactly the same, so everyone stays signed in after the move.',
    ],
  },
  {
    title: 'Create the Azure Web App',
    who: 'IT',
    body: [
      'Azure Portal, Create, Web App: Publish Code, Runtime stack Node 20 LTS, Linux, region UAE North. Plan B1 works; P0v3 or higher is faster.',
      'Settings, Environment variables: add every setting from the file (Advanced edit accepts the whole list at once).',
      'Deployment Center: connect the GitHub (or DevOps) copy. In the build workflow Azure creates, use: corepack enable, then pnpm install --frozen-lockfile, then pnpm build.',
      'Configuration, Startup command: pnpm start. Next.js listens on the port Azure provides automatically.',
      'Open the temporary address Azure gives (name.azurewebsites.net) and sign in with any dashboard password to check it works.',
    ],
  },
  {
    title: 'Recreate the three schedules',
    who: 'IT',
    body: [
      'Vercel runs the schedules today; Azure needs its own. Create a Logic App (Consumption) with one workflow per schedule in the table above: a Recurrence trigger, then an HTTP action.',
      'HTTP action: method GET, address https://reports.dentalnation.com plus the path, and a header Authorization with the value Bearer followed by a space and the CRON_SECRET setting.',
      'A schedule answering 401 means the CRON_SECRET does not match the Web App setting.',
    ],
  },
  {
    title: 'Move the address reports.dentalnation.com',
    who: 'IT, with whoever manages the dentalnation.com DNS',
    body: [
      'Web App, Custom domains, Add: reports.dentalnation.com. Azure shows a TXT record (asuid.reports) and a CNAME.',
      'In the DNS for dentalnation.com, add the TXT record and change the CNAME for reports to the Azure address. Then add the free App Service managed certificate.',
      'Because the address does not change, the Zavis lead webhook, the email links and everyone\'s bookmarks keep working.',
    ],
  },
  {
    title: 'Check, then switch off Vercel',
    who: 'IT, with Gautam',
    body: [
      'Within 15 minutes the Projects page shows fresh figures; the next morning the 9am emails arrive; a test WhatsApp ad lead produces a lead alert; View on the Password credentials tab emails a code.',
      'When all four work, pause the Vercel project so the schedules do not run twice.',
    ],
  },
  {
    title: 'Move the remaining ownership',
    who: 'Fahad with IT, before 22 December',
    body: [
      'Supabase: invite the Dental Nation IT account to the organisation as Owner, then remove Fahad.',
      'Google Cloud project dental-nation-sync (the service account that reads the Google Sheets): add a Dental Nation owner.',
      'GitHub: transfer the repository, or keep the Dental Nation copy as the main one.',
    ],
  },
];

export const NOTES = [
  'Azure ends a web request after about 4 minutes. The schedules finish well within that; only a rare manual backfill of many months could take longer.',
  'Do not move the database to Azure SQL or Azure Postgres: the app is written for Supabase and would stop working.',
  'Estimated effort for an Azure administrator: half a day, plus waiting for DNS (usually under an hour).',
];

/** Setting names the code reads (values are never shown here). */
export const SETTING_NAMES: readonly string[] = ['ANTHROPIC_API_KEY','ARABY_LEADS_SHEET_GID','ARABY_LEADS_SHEET_ID','ARABY_LEADS_SHEET_TAB','ARABY_REPORTS_PASSWORD','AUTH_SESSION_SECRET','CLARITY_API_TOKEN','CLARITY_PROJECT_ID','CRON_SECRET','DASHBOARD_PASSWORD','DATAFORSEO_LOGIN','DATAFORSEO_PASSWORD','GA4_BOOKING_COMPLETED_EVENT','GA4_BOOKING_CONFIRMED_EVENT','GA4_BOOKING_INTENT_EVENT','GA4_CALL_EVENT','GA4_LEAD_CHANNEL_DIMENSION','GA4_LEAD_EVENT','GA4_MARKETING_LEAD_EVENTS','GA4_OTP_VERIFIED_EVENT','GA4_PROPERTY_ID','GA4_QUALIFIED_LEAD_EVENT','GA4_QUALIFIED_LEAD_EVENTS','GA4_VALUE_METRIC','GA4_WHATSAPP_EVENT','GMB_CLIENT_ID','GMB_CLIENT_SECRET','GMB_LOCATION_CLINICS','GMB_LOCATION_IDS','GMB_LOCATION_LABELS','GMB_REFRESH_TOKEN','GOOGLE_ADS_API_VERSION','GOOGLE_ADS_CLIENT_ID','GOOGLE_ADS_CLIENT_SECRET','GOOGLE_ADS_CUSTOMER_ID','GOOGLE_ADS_DEVELOPER_TOKEN','GOOGLE_ADS_LOGIN_CUSTOMER_ID','GOOGLE_ADS_REFRESH_TOKEN','GOOGLE_PRIVATE_KEY','GOOGLE_SERVICE_ACCOUNT_EMAIL','LEAD_ALERT_ALWASL','LEAD_ALERT_AMC','LEAD_ALERT_FALLBACK','LEAD_ALERT_TOSUN','LEAVE_INGEST_SECRET','META_ACCESS_TOKEN','META_AD_ACCOUNT_ID','META_API_VERSION','META_FB_PAGE_ID','META_IG_USER_ID','META_ORGANIC_TOKEN','MS_GRAPH_CLIENT_ID','MS_GRAPH_CLIENT_SECRET','MS_GRAPH_SENDER','MS_GRAPH_TENANT_ID','NEXT_PUBLIC_SUPABASE_URL','OPENPAGERANK_API_KEY','OPS_ALERT_EMAILS','OPS_ALERT_FROM','PAGESPEED_API_KEY','PRACTO_AUTH','PRACTO_BASE_URL','PRACTO_HOSPITAL','RESEND_API_KEY','SEARCH_CONSOLE_SITE','SITE_SPEED_URL','SITE_URL','SLOTS_RESOURCES','SMTP_FROM','SMTP_HOST','SMTP_PASS','SMTP_PORT','SMTP_SECURE','SMTP_USER','SUPABASE_SERVICE_ROLE_KEY','UPTIME_ALERT_EMAILS','VIEWER_LINK_TOKEN','VIEWER_PASSWORD','WIDGET_HEALTH_SECRET','ZAVIS_WEBHOOK_TOKEN'];
