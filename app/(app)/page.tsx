import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getRangeReport } from '@/lib/report';
import { lastFullMonth } from '@/lib/analytics/demandToDesk';
import { TABS, effectiveVisibleTabs, resolveTabInSet } from '@/components/tabs';
import { currentUser } from '@/lib/auth/role';
import { resolveClinic } from '@/config/clinics';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { TabBar } from '@/components/TabBar';
import { BackFrom } from '@/components/BackFrom';
import { ClinicFilter } from '@/components/ClinicFilter';
import { TabSkeleton } from '@/components/TabSkeleton';
import { DailyControlReport } from '@/components/sections/daily/DailyControlReport';
import { WeeklyReview } from '@/components/sections/weekly/WeeklyReview';
import { CrmReport } from '@/components/sections/crm/CrmReport';
import { ExecutiveDashboard } from '@/components/sections/executive/ExecutiveDashboard';
import { PractoReport } from '@/components/sections/practo/PractoReport';
import { BookingsReport } from '@/components/sections/bookings/BookingsReport';
import { ArabyAdsReport } from '@/components/sections/arabyads/ArabyAdsReport';
import { DataDrop } from '@/components/sections/drop/DataDrop';
import { MarketingReport } from '@/components/sections/marketing/MarketingReport';
import { SocialReport } from '@/components/sections/social/SocialReport';
import { SmileClubPlan } from '@/components/sections/smileclub/SmileClubPlan';
import { GoogleAnalyticsReport } from '@/components/sections/analytics/GoogleAnalyticsReport';
import { ClarityReport } from '@/components/sections/clarity/ClarityReport';
import { StatusReport } from '@/components/sections/status/StatusReport';
import { ClinicalOps } from '@/components/sections/ops/ClinicalOps';
import { BoardReport } from '@/components/sections/report/BoardReport';
import { DigitalReport } from '@/components/sections/digital/DigitalReport';
import { GroupRevenue } from '@/components/sections/clinics/GroupRevenue';
import { UserManagement } from '@/components/sections/users/UserManagement';
import { EmailRecipients } from '@/components/sections/users/EmailRecipients';
import { OpsReport } from '@/components/sections/opsreport/OpsReport';
import { MarketingPerformance } from '@/components/sections/opsreport/MarketingPerformance';
import { GbpPlan } from '@/components/sections/opsreport/GbpPlan';
import { CeoIntelligence } from '@/components/sections/opsreport/CeoIntelligence';
import { ClinicalPortal, DailyReportPortal, DoctorPortal, OrthoPortal, PractoPortal, ProcurementPortal, ZavisPortal } from '@/components/sections/opsreport/Portals';

export const dynamic = 'force-dynamic';
// The Marketing deep-dive sub-tabs make several live Meta/Google ad-API calls,
// and the "Refresh now" server action runs the full sync (~60–70s, like the
// cron) from this route — so give it the same headroom as /api/cron/sync (300s)
// rather than the 60s that was killing the manual refresh mid-run.
export const maxDuration = 300;

/**
 * The single server-rendered route. Reads searchParams (from/to/preset/compare/
 * tab), assembles the range-aware report once (for the Header date control + sync
 * footer), then renders the active tab:
 *  - daily  → the canonical Daily Control Report (§A–G) for the selected date
 *  - weekly → the Weekly All Lanes Performance Review (§A–E), 7-day window
 * The selected daily report date is `?from` (a single day); default = latest.
 * For weekly, `?from` anchors the week's end (default = latest data date).
 */
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    preset?: string;
    compare?: string;
    tab?: string;
    mtab?: string;
    ccamp?: string;
    btab?: string;
    ptab?: string;
    gtab?: string;
    gchan?: string;
    gclinic?: string;
    mpipe?: string;
    mscope?: string;
    mgrp?: string;
    mchan?: string;
    mcamp?: string;
    gcamp?: string;
    rdate?: string;
    rcad?: string;
    rcmp?: string;
    otab?: string;
    gbpbranch?: string;
    dtab?: string;
    comp?: string;
    clinic?: string;
    bpclinic?: string;
    sc?: string;
  }>;
}) {
  const sp = await searchParams;
  // The bare address opens the new leadership Overview (DN-032 design, made the
  // default on 29 Oct 2026). Every ?tab= link, including every proof link in
  // the 09:00 emails, still opens the detailed dashboard below. Reception, and
  // anyone without the Executive tab, keeps their usual landing tab.
  if (Object.keys(sp).length === 0) {
    const who = await currentUser();
    if (who?.role !== 'receptionist' && effectiveVisibleTabs(who?.role ?? null, who?.extraTabs, who?.removedTabs).includes('executive')) {
      redirect('/next');
    }
  }
  const defaultDemandRange = sp.tab === 'marketing' && sp.mtab === 'demand' && !sp.from && !sp.to && !sp.preset ? lastFullMonth() : undefined;
  // Lightweight SHELL read: range control + sync footer only. It skips the live
  // GA4 fetch (the shell never shows GA4) so the header, tab bar and footer paint
  // fast on every tab click. The active tab's own (heavier) data streams in below
  // behind a <Suspense> boundary, so navigation is never blocked on it.
  const shell = await getRangeReport({
    from: sp.from ?? defaultDemandRange?.from,
    to: sp.to ?? defaultDemandRange?.to,
    preset: sp.preset,
    compare: sp.compare,
    skipGa4: true,
  });
  const me = await currentUser();
  const role = me?.role ?? null;
  const isAdmin = role === 'admin';
  // Per-user access: base role's tabs, plus any individual grants / removals from
  // the Users directory. The active tab resolves within THAT effective set.
  const visibleTabs = effectiveVisibleTabs(role, me?.extraTabs, me?.removedTabs);
  const tab = resolveTabInSet(sp.tab, visibleTabs, role);
  const clinic = resolveClinic(sp.clinic);
  const query = { from: sp.from, to: sp.to, preset: sp.preset, compare: sp.compare, clinic };
  const range = { from: shell.range.from, to: shell.range.to };
  // Clinic-aware tabs: Executive / CRM / Practo split by clinic. Acquisition
  // tabs (bookings/araby/marketing/analytics) are shared across both clinics.
  const clinicAware = tab === 'executive' || tab === 'crm' || tab === 'practo';

  return (
    <main className="mx-auto max-w-[1180px] px-4 py-6 md:px-8">
      <Header range={shell.range} source={shell.source} />
      <TabBar role={role} visibleTabs={visibleTabs} />
      {clinicAware ? <ClinicFilter active={clinic} /> : null}

      {/* A link asked for a tab this SESSION can't see (e.g. an old Viewer
          cookie opening ?tab=group after the person was granted access on
          their own login). Falling back silently reads as "the old view" —
          say what happened and how to fix it instead. */}
      {sp.tab && sp.tab !== tab && TABS.some((t) => t.key === sp.tab) ? (
        <div className="mb-4 rounded-card border border-watch/50 bg-watch/5 px-4 py-3 text-[12.5px] leading-snug text-ink-soft">
          <span className="font-medium text-ink">
            This link opens “{TABS.find((t) => t.key === sp.tab)?.label}”, but your current login
            {role ? ` (${role})` : ''} doesn&apos;t include that tab.
          </span>{' '}
          If you were recently given access under your own name, you are probably still signed in on an older shared
          session — click <span className="font-medium text-ink">Sign out</span> (top right), then sign in with your
          personal password and open the link again.
        </div>
      ) : null}

      {/* Stream the active tab. Keying on tab+params re-arms the boundary on
          navigation so the skeleton shows immediately instead of the shell
          hanging on the tab's data. */}
      <Suspense
        key={`${tab}|${sp.tab ?? ''}|${sp.from ?? ''}|${sp.to ?? ''}|${sp.preset ?? ''}|${sp.compare ?? ''}|${sp.mtab ?? ''}|${sp.mscope ?? ''}|${sp.mgrp ?? ''}|${sp.mchan ?? ''}|${sp.mcamp ?? ''}|${sp.gcamp ?? ''}|${sp.btab ?? ''}|${sp.ptab ?? ''}|${sp.gtab ?? ''}|${sp.gchan ?? ''}|${sp.gclinic ?? ''}|${sp.mpipe ?? ''}|${sp.rdate ?? ''}|${sp.rcad ?? ''}|${sp.rcmp ?? ''}|${sp.otab ?? ''}|${sp.dtab ?? ''}|${sp.comp ?? ''}|${sp.ccamp ?? ''}|${clinic}|${sp.bpclinic ?? ''}|${sp.gbpbranch ?? ''}|${sp.sc ?? ''}`}
        fallback={<TabSkeleton />}
      >
        {tab === 'executive' ? <ExecutiveDashboard query={query} gclinic={sp.gclinic} /> : null}
        {tab === 'clinical-ops' ? <ClinicalOps range={range} /> : null}
        {tab === 'daily' ? <DailyControlReport reportDate={sp.from} /> : null}
        {tab === 'weekly' ? <WeeklyReview weekOf={sp.from} /> : null}
        {tab === 'crm' ? <CrmReport range={{ ...range, clinic }} /> : null}
        {tab === 'practo' ? <PractoReport range={{ ...range, clinic }} sub={sp.ptab} /> : null}
        {tab === 'bookings' ? <BookingsReport report={shell} sub={sp.btab} /> : null}
        {tab === 'arabyads' ? <ArabyAdsReport range={range} /> : null}
        {tab === 'marketing' ? <MarketingReport sub={sp.mtab} range={range} mscope={sp.mscope} mgrp={sp.mgrp} mchan={sp.mchan} mcamp={sp.mcamp} gcamp={sp.gcamp} ccamp={sp.ccamp} /> : null}
        {tab === 'social' ? <SocialReport range={range} branch={sp.bpclinic} /> : null}
        {tab === 'analytics' ? <GoogleAnalyticsReport range={range} /> : null}
        {tab === 'digital' ? <DigitalReport range={range} sub={sp.dtab} comp={sp.comp} /> : null}
        {tab === 'clarity' ? <ClarityReport /> : null}
        {tab === 'drop' ? <DataDrop /> : null}
        {/* Grantable per-user window onto the Smile Club plan (primary home:
            /impact#smileclub). resolveTabInSet already limits `tab` to the
            viewer's effective set, so membership alone gates it. */}
        {tab === 'smileclub' ? <SmileClubPlan initial={sp.sc === 'team' || sp.sc === 'scripts' ? sp.sc : undefined} /> : null}
        {/* Group Revenue + Board Report are grantable per-user: resolveTabInSet
            already restricts `tab` to the viewer's effective set, so membership
            alone gates them (no extra isAdmin check). Status + Users stay hard
            admin-only (ungrantable — see UNGRANTABLE_TABS). */}
        {tab === 'group' ? (
          <GroupRevenue range={{ from: shell.range.from, to: shell.range.to, preset: shell.range.preset }} sub={sp.gtab} gchan={sp.gchan} gclinic={sp.gclinic} mpipe={sp.mpipe} compare={shell.range.compare === 'prev'} />
        ) : null}
        {tab === 'report' ? <BoardReport date={sp.rdate} cadence={sp.rcad} compare={sp.rcmp === '1'} clinic={clinic} /> : null}
        {/* The operations tab grant IS the edit right — that is how the
            Operations Director owns the document without other admin power. */}
        {tab === 'operations' ? (
          <>
            {/* Sub-nav: the editable live report (default) vs the CEO
                Intelligence executive view — Dr Luvi's layout on live data. */}
            <nav className="no-print mb-1 mt-1 flex flex-wrap gap-1.5">
              {([
                ['', 'Live Report'],
                ['ceo', 'CEO Intelligence'],
                ['marketing', 'Marketing performance'],
                ['gbp', 'GBP plan'],
                ['clinical', 'Clinical Performance'],
                ['doctors', 'Doctor Performance'],
                ['ortho', 'DN Ortho'],
                ['practo', 'Practo Live'],
                ['zavis', 'CRM-DN Operations'],
                ['procurement', 'Procurement'],
                ['daily', 'Daily Appointment Report'],
              ] as [string, string][]).map(([k, label]) => {
                const active = (sp.otab ?? '') === k;
                return (
                  <a
                    key={label}
                    href={k ? `?tab=operations&otab=${k}` : '?tab=operations'}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-block rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition ${active ? 'border-accent bg-accent text-white' : 'border-line bg-card text-ink-soft hover:border-accent/40 hover:text-ink'}`}
                  >
                    {label}
                  </a>
                );
              })}
            </nav>
            {sp.otab === 'ceo' ? <CeoIntelligence /> : null}
            {sp.otab === 'marketing' ? <MarketingPerformance /> : null}
            {sp.otab === 'gbp' ? <GbpPlan branch={sp.gbpbranch} /> : null}
            {sp.otab === 'clinical' ? <ClinicalPortal /> : null}
            {sp.otab === 'doctors' ? <DoctorPortal /> : null}
            {sp.otab === 'ortho' ? <OrthoPortal /> : null}
            {sp.otab === 'practo' ? <PractoPortal /> : null}
            {sp.otab === 'zavis' ? <ZavisPortal /> : null}
            {sp.otab === 'procurement' ? <ProcurementPortal /> : null}
            {sp.otab === 'daily' ? <DailyReportPortal /> : null}
            {!sp.otab ? (
              <OpsReport editable={isAdmin || (me?.extraTabs ?? []).includes('operations')} editorName={me?.name} />
            ) : null}
          </>
        ) : null}
        {tab === 'status' && isAdmin ? <StatusReport /> : null}
        {tab === 'users' && isAdmin ? (
          <div className="flex flex-col gap-5">
            <UserManagement />
            <EmailRecipients />
          </div>
        ) : null}
      </Suspense>

      <BackFrom />
      <Footer ingestion={shell.ingestion} />
      <p className="mt-2 text-center text-[9.5px] text-ink-faint/70">
        build {(process.env.VERCEL_GIT_COMMIT_SHA ?? 'dev').slice(0, 7)}
      </p>
    </main>
  );
}
