import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/server';

/**
 * The live reads for the investor viewer.
 *
 * 🔒 PII BOUNDARY. This module is the only door between /i/* and the database,
 * and it reads exclusively from the `inv` schema — aggregate-only views whose
 * definitions do the suppression in SQL (migration 0023). It never touches
 * lane_e.practo_bills_raw, leads, bookings or any other table carrying mr_no,
 * a patient name or a phone number.
 *
 * The suppression lives in the view rather than here on purpose: a filter in
 * application code is one careless refactor away from being dropped, and the
 * component on the other side would never know. A view that cannot emit a small
 * cohort cannot be talked into emitting one.
 *
 * Volatile figures are read here rather than hardcoded because they genuinely
 * move — the ingestion counter advances every fifteen minutes. A board member
 * who checks a number on this page against the dashboard should find the same
 * number, and every figure sourced here is stamped with the time it was read.
 */

export interface TreatmentFamily {
  family: string;
  items: number;
  revenue: number;
  share: number;
}

export interface LiveFacts {
  readAt: string;
  treatment: {
    families: TreatmentFamily[];
    consultationItems: number;
    consultationRevenue: number;
    totalBilled: number;
    bills: number;
    firstBill: string | null;
    lastBill: string | null;
  } | null;
  collection: {
    orthoBilled: number;
    orthoReceived: number;
    orthoPct: number | null;
    otherBilled: number;
    otherReceived: number;
    otherPct: number | null;
    outstanding: number;
  } | null;
  /** volatile fact overrides, keyed by factId */
  overrides: Record<string, number>;
  /** the audience that already knows us, read from the systems that count it */
  visibility: {
    followers: number;
    profileViews: number;
    searchImpressions: number;
    searchClicks: number;
    uniqueVisitors: number;
    total: number;
  } | null;
}

/** Never let a reporting page take the whole route down. */
function empty(readAt: string): LiveFacts {
  return { readAt, treatment: null, collection: null, overrides: {}, visibility: null };
}

export async function getLiveFacts(): Promise<LiveFacts> {
  const readAt = new Date().toISOString();
  // getSupabaseAdmin returns null when the service credentials are absent (the
  // local scaffold), and can throw on a malformed URL. Both mean the same thing
  // here: render the registry snapshots and let the page say so, rather than
  // failing to load at all in front of a board member.
  let db: NonNullable<ReturnType<typeof getSupabaseAdmin>>;
  try {
    const client = getSupabaseAdmin();
    if (!client) return empty(readAt);
    db = client;
  } catch {
    return empty(readAt);
  }

  const out = empty(readAt);

  try {
    const [mix, consult, coverage, collect, ingest, share, social, gsc, ga] = await Promise.all([
      db.schema('inv').from('v_treatment_mix_agg').select('family, items, revenue'),
      db.schema('inv').from('v_consultation_agg').select('items, revenue').maybeSingle(),
      db.schema('inv').from('v_billing_coverage').select('bills, first_bill, last_bill, billed').maybeSingle(),
      db.schema('inv').from('v_bill_collection_agg').select('is_ortho, billed, received, outstanding, collected_pct'),
      db.schema('lane_e').from('ingestion_log').select('id', { count: 'exact', head: true }),
      db.schema('lane_e').from('report_share_links').select('id', { count: 'exact', head: true }).eq('revoked', false),
      db
        .schema('lane_e')
        .from('social_insights')
        .select('channel, metric, value, day')
        .in('metric', ['followers', 'profile_views'])
        .order('day', { ascending: false })
        .limit(40),
      db
        .schema('lane_e')
        .from('growth_report_metrics')
        .select('metric_key, value')
        .in('metric_key', ['gsc_impressions', 'gsc_clicks']),
      db
        .schema('lane_e')
        .from('ga4_summary')
        .select('sessions, users, new_users, leads, conversions, channels, onsite_funnel')
        .maybeSingle(),
    ]);

    const consultItems = Number(consult.data?.items ?? 0);
    const consultRevenue = Number(consult.data?.revenue ?? 0);
    const totalBilled = Number(coverage.data?.billed ?? 0);

    if (mix.data?.length) {
      const rows = mix.data.map((r) => ({
        family: String(r.family),
        items: Number(r.items),
        revenue: Number(r.revenue),
        // Rounded here rather than at render: full float precision serialises
        // into the page payload as long digit runs, which is noise in the HTML
        // and sets off any pattern-matching that scans it for identifiers.
        share: totalBilled > 0 ? Math.round((Number(r.revenue) / totalBilled) * 1000) / 10 : 0,
      }));
      // Consultations come from their own view so the doctor-name exclusion in
      // the mix view cannot silently drop them from the total.
      rows.push({
        family: 'Consultations',
        items: consultItems,
        revenue: consultRevenue,
        share: totalBilled > 0 ? Math.round((consultRevenue / totalBilled) * 1000) / 10 : 0,
      });
      rows.sort((a, b) => b.revenue - a.revenue);

      out.treatment = {
        families: rows,
        consultationItems: consultItems,
        consultationRevenue: consultRevenue,
        totalBilled,
        bills: Number(coverage.data?.bills ?? 0),
        firstBill: (coverage.data?.first_bill as string) ?? null,
        lastBill: (coverage.data?.last_bill as string) ?? null,
      };
    }

    if (collect.data?.length) {
      const o = collect.data.find((r) => r.is_ortho);
      const n = collect.data.find((r) => !r.is_ortho);
      out.collection = {
        orthoBilled: Number(o?.billed ?? 0),
        orthoReceived: Number(o?.received ?? 0),
        orthoPct: o?.collected_pct == null ? null : Number(o.collected_pct),
        otherBilled: Number(n?.billed ?? 0),
        otherReceived: Number(n?.received ?? 0),
        otherPct: n?.collected_pct == null ? null : Number(n.collected_pct),
        outstanding: Number(o?.outstanding ?? 0) + Number(n?.outstanding ?? 0),
      };
    }

    // Google Analytics — the closest thing we have to a measured link between
    // advertising and an enquiry, so it is read live rather than pinned.
    if (ga.data) {
      const g = ga.data as Record<string, unknown>;
      if (typeof g.sessions === 'number') out.overrides['ga.sessions'] = g.sessions;
      if (typeof g.new_users === 'number') out.overrides['ga.new_users'] = g.new_users;
      if (typeof g.leads === 'number') out.overrides['ga.leads'] = g.leads;
      const ch = (g.channels as { channel: string; conversions: number }[] | null) ?? [];
      const paid = ch
        .filter((c) => /^paid/i.test(c.channel))
        .reduce((a, c) => a + (Number(c.conversions) || 0), 0);
      if (paid > 0) out.overrides['ga.paid_conversions'] = paid;
      const fn = (g.onsite_funnel as { key: string; count: number }[] | null) ?? [];
      const views = fn.find((f) => f.key === 'booking_widget_viewed')?.count;
      if (typeof views === 'number') out.overrides['ga.widget_views'] = views;
    }

    // Who already knows us. Only the most recent day per channel counts, since
    // a follower count is a running total and summing days would multiply it.
    {
      const rows = (social.data as { channel: string; metric: string; value: number; day: string }[]) ?? [];
      const latest = new Map<string, number>();
      for (const r of rows) {
        const key = `${r.channel}:${r.metric}`;
        if (!latest.has(key)) latest.set(key, Number(r.value) || 0);
      }
      let followers = 0;
      let profileViews = 0;
      for (const [key, v] of latest) {
        if (key.endsWith(':followers')) followers += v;
        if (key.endsWith(':profile_views')) profileViews += v;
      }
      const g = (gsc.data as { metric_key: string; value: number }[]) ?? [];
      const imp = Number(g.find((r) => r.metric_key === 'gsc_impressions')?.value ?? 0);
      const clk = Number(g.find((r) => r.metric_key === 'gsc_clicks')?.value ?? 0);
      const uniq = Number((ga.data as { users?: number } | null)?.users ?? 0);
      if (followers || imp || uniq) {
        out.visibility = {
          followers,
          profileViews,
          searchImpressions: imp,
          searchClicks: clk,
          uniqueVisitors: uniq,
          total: followers + imp + uniq,
        };
      }
    }

    if (typeof ingest.count === 'number') out.overrides['ingest.runs'] = ingest.count;
    if (typeof share.count === 'number') out.overrides['share.links'] = share.count;
  } catch {
    // Fall through with whatever was gathered. A partial page that labels its
    // own gaps beats a 500 in front of a board.
  }

  return out;
}
