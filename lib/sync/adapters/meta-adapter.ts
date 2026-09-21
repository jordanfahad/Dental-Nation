import 'server-only';
import type { AdminClient } from '@/lib/supabase/server';
import { getMetaConfig, META_LEAD_ACTION_TYPES, type MetaConfig } from '@/config/meta';
import { mapMetaAdInsight } from '../meta-ad-insights';

/**
 * Meta (Facebook/Instagram) Ads adapter — pulls campaign-level DAILY insights
 * from the Marketing API into the bronze table lane_e.meta_insights_raw.
 *
 *   GET /{ver}/act_{id}/insights?level=campaign&time_increment=1
 *       &fields=campaign_id,campaign_name,spend,impressions,clicks,actions
 *       &time_range={since,until}&limit=500&access_token=...
 *
 * Leads are summed best-effort from actions[] (incl. click-to-WhatsApp messaging
 * conversations); the full row is preserved so we can refine after the probe.
 * Paginates via paging.next. Never throws — returns a typed result.
 */

const fields = 'campaign_id,campaign_name,spend,impressions,clicks,actions,date_start,date_stop';

export interface MetaSyncResult {
  ok: boolean;
  fetched: number;
  stored: number;
  accounts: number;
  note?: string;
  error?: string;
}
export interface MetaSyncOpts {
  days?: number; // trailing window when from/to absent (default 30)
  from?: string;
  to?: string;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

function insightsUrl(cfg: MetaConfig, accountId: string, from: string, to: string, breakdowns?: string): string {
  const tr = encodeURIComponent(JSON.stringify({ since: from, until: to }));
  return (
    `https://graph.facebook.com/${cfg.version}/act_${accountId}/insights` +
    `?level=campaign&time_increment=1&fields=${fields}&time_range=${tr}&limit=500` +
    (breakdowns ? `&breakdowns=${encodeURIComponent(breakdowns)}` : '') +
    `&access_token=${encodeURIComponent(cfg.token)}`
  );
}

interface MetaRow {
  campaign_id?: string;
  campaign_name?: string;
  spend?: string;
  impressions?: string;
  clicks?: string;
  actions?: { action_type: string; value: string }[];
  date_start?: string;
  date_stop?: string;
  /** Present only on breakdowns=publisher_platform rows. */
  publisher_platform?: string;
}

/** Sum lead-ish actions for a row (incl. click-to-WhatsApp messaging starts). */
function leadsFromActions(actions: { action_type: string; value: string }[] | undefined): number {
  if (!Array.isArray(actions)) return 0;
  let n = 0;
  for (const a of actions) {
    if (META_LEAD_ACTION_TYPES.includes(a.action_type)) n += Number(a.value) || 0;
  }
  return n;
}

async function fetchAccount(cfg: MetaConfig, accountId: string, from: string, to: string, breakdowns?: string): Promise<MetaRow[]> {
  const rows: MetaRow[] = [];
  let url: string | null = insightsUrl(cfg, accountId, from, to, breakdowns);
  for (let guard = 0; url && guard < 200; guard++) {
    const res: Response = await fetch(url, { cache: 'no-store' });
    const body: unknown = await res.json().catch(() => null);
    if (!body || typeof body !== 'object') break;
    const obj = body as { data?: MetaRow[]; paging?: { next?: string }; error?: { message?: string } };
    if (obj.error) throw new Error(`Meta API: ${obj.error.message ?? 'unknown error'}`);
    if (Array.isArray(obj.data)) rows.push(...obj.data);
    url = obj.paging?.next ?? null;
  }
  return rows;
}

/** Pull Meta insights into the bronze table. Default: trailing `days`; pass
 *  {from,to} to backfill history. Upserts by account|campaign|date. */
export async function syncMeta(supabase: AdminClient, opts: MetaSyncOpts = {}): Promise<MetaSyncResult> {
  const cfg = getMetaConfig();
  if (!cfg) return { ok: false, fetched: 0, stored: 0, accounts: 0, error: 'not_configured' };
  try {
    const days = opts.days ?? 30;
    const to = opts.to ?? iso(new Date());
    const from = opts.from ?? iso(new Date(new Date(to).getTime() - (days - 1) * 86400_000));

    const all: { row: MetaRow; account: string }[] = [];
    for (const account of cfg.accountIds) {
      const rows = await fetchAccount(cfg, account, from, to);
      for (const row of rows) all.push({ row, account });
    }

    const records = all.map(({ row, account }) => {
      const date = row.date_start ?? null;
      return {
        key: `${account}|${row.campaign_id ?? 'acct'}|${date ?? 'na'}`,
        account_id: account,
        campaign_id: row.campaign_id ?? null,
        campaign_name: row.campaign_name ?? null,
        date,
        spend: row.spend != null ? Number(row.spend) || 0 : null,
        impressions: row.impressions != null ? Number(row.impressions) || 0 : null,
        clicks: row.clicks != null ? Number(row.clicks) || 0 : null,
        leads: leadsFromActions(row.actions),
        data: row as unknown as Record<string, unknown>,
        fetched_at: new Date().toISOString(),
      };
    });
    const byKey = new Map(records.map((r) => [r.key, r]));
    const deduped = [...byKey.values()];
    for (let i = 0; i < deduped.length; i += 500) {
      await supabase.from('meta_insights_raw').upsert(deduped.slice(i, i + 500), { onConflict: 'key' });
    }

    // Second pass — the SAME window broken down by publisher_platform
    // (instagram / facebook / audience_network), feeding the Paid Social
    // Instagram-vs-Facebook split. Best-effort: a breakdown failure must not
    // cost the campaign sync above.
    let note: string | undefined;
    try {
      const pAll: { row: MetaRow; account: string }[] = [];
      for (const account of cfg.accountIds) {
        const rows = await fetchAccount(cfg, account, from, to, 'publisher_platform');
        for (const row of rows) pAll.push({ row, account });
      }
      const pRecords = pAll.map(({ row, account }) => ({
        key: `${account}|${row.campaign_id ?? 'acct'}|${row.date_start ?? 'na'}|${row.publisher_platform ?? 'unknown'}`,
        account_id: account,
        campaign_id: row.campaign_id ?? null,
        campaign_name: row.campaign_name ?? null,
        date: row.date_start ?? null,
        platform: row.publisher_platform ?? 'unknown',
        spend: row.spend != null ? Number(row.spend) || 0 : null,
        impressions: row.impressions != null ? Number(row.impressions) || 0 : null,
        clicks: row.clicks != null ? Number(row.clicks) || 0 : null,
        leads: leadsFromActions(row.actions),
        data: row as unknown as Record<string, unknown>,
        fetched_at: new Date().toISOString(),
      }));
      const pByKey = new Map(pRecords.map((r) => [r.key, r]));
      const pDeduped = [...pByKey.values()];
      for (let i = 0; i < pDeduped.length; i += 500) {
        await supabase.from('meta_platform_insights_raw').upsert(pDeduped.slice(i, i + 500), { onConflict: 'key' });
      }
      note = `platforms: ${pDeduped.length}`;
    } catch (err) {
      note = `platform breakdown failed: ${(err as Error).message.slice(0, 200)}`;
    }

    return { ok: true, fetched: all.length, stored: deduped.length, accounts: cfg.accountIds.length, note };
  } catch (err) {
    return { ok: false, fetched: 0, stored: 0, accounts: 0, error: (err as Error).message };
  }
}

const AD_FIELDS = 'ad_id,ad_name,adset_name,campaign_id,campaign_name,spend,impressions,clicks,actions,date_start,date_stop';

function adInsightsUrl(cfg: MetaConfig, accountId: string, from: string, to: string): string {
  const tr = encodeURIComponent(JSON.stringify({ since: from, until: to }));
  return (
    `https://graph.facebook.com/${cfg.version}/act_${accountId}/insights` +
    `?level=ad&time_increment=1&fields=${AD_FIELDS}&time_range=${tr}&limit=500` +
    `&access_token=${encodeURIComponent(cfg.token)}`
  );
}

/**
 * AD-level daily insights → lane_e.meta_ad_insights_raw. This is the feed for
 * the "Running ads" view (the in-dashboard equivalent of the vendor's ads
 * page): every individual ad with its spend/leads by day, so recency and
 * per-creative performance are visible instead of only campaign aggregates.
 * Same guarantees as syncMeta: upsert by key, paginate, never throw.
 */
export async function syncMetaAds(supabase: AdminClient, opts: MetaSyncOpts = {}): Promise<MetaSyncResult> {
  const cfg = getMetaConfig();
  if (!cfg) return { ok: false, fetched: 0, stored: 0, accounts: 0, error: 'not_configured' };
  try {
    const days = opts.days ?? 30;
    const to = opts.to ?? iso(new Date());
    const from = opts.from ?? iso(new Date(new Date(to).getTime() - (days - 1) * 86400_000));

    const all: { row: unknown; account: string }[] = [];
    for (const account of cfg.accountIds) {
      let url: string | null = adInsightsUrl(cfg, account, from, to);
      for (let guard = 0; url && guard < 200; guard++) {
        const res: Response = await fetch(url, { cache: 'no-store' });
        const body: unknown = await res.json().catch(() => null);
        if (!res.ok || !body || typeof body !== 'object') throw new Error('meta_ad_response_unavailable');
        const obj = body as { data?: unknown[]; paging?: { next?: string }; error?: unknown };
        if (obj.error || !Array.isArray(obj.data)) throw new Error('invalid_meta_ad_response');
        for (const row of obj.data) all.push({ row, account });
        url = obj.paging?.next ?? null;
        if (url) {
          const next = new URL(url);
          if (next.origin !== 'https://graph.facebook.com' || next.username || next.password) {
            throw new Error('invalid_meta_ad_pagination');
          }
        }
      }
      if (url) throw new Error('meta_ad_pagination_limit');
    }

    const fetchedAt = new Date().toISOString();
    const records = all.map(({ row, account }) => mapMetaAdInsight(account, row, META_LEAD_ACTION_TYPES, fetchedAt));
    const byKey = new Map(records.map((r) => [r.key, r]));
    const deduped = [...byKey.values()];
    for (let i = 0; i < deduped.length; i += 500) {
      const { error } = await supabase.from('meta_ad_insights_raw').upsert(deduped.slice(i, i + 500), { onConflict: 'key' });
      if (error) throw new Error('meta_ad_upsert_failed');
    }
    return { ok: true, fetched: all.length, stored: deduped.length, accounts: cfg.accountIds.length };
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    const safeMessage = /^(invalid_meta_ad_\w+|meta_ad_\w+)$/.test(message) ? message : 'meta_ad_sync_failed';
    return { ok: false, fetched: 0, stored: 0, accounts: 0, error: safeMessage };
  }
}

/** Shape-discovery probe: fetch a small recent window for the first account and
 *  return a sample row + summary, so we can confirm the actions/lead mapping. */
export async function metaProbe(supabase: AdminClient): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const cfg = getMetaConfig();
  if (!cfg) return { ok: false, error: 'not_configured' };
  try {
    const to = iso(new Date());
    const from = iso(new Date(Date.now() - 6 * 86400_000));
    const rows = await fetchAccount(cfg, cfg.accountIds[0], from, to);
    const sample = rows[0] ?? null;
    return {
      ok: true,
      data: {
        account: cfg.accountIds[0],
        rowCount: rows.length,
        sampleRow: sample,
        sampleActionTypes: sample?.actions?.map((a) => a.action_type) ?? [],
      },
    };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
