import 'server-only';
import { getSupabaseAdmin, type AdminClient } from '@/lib/supabase/server';
import { aggregateMetaAds, type MetaAdDailyRow, type MetaAdSummary } from './ad-insights';

export interface MetaAdReport {
  available: boolean;
  ads: MetaAdSummary[];
  note: string | null;
}

const gap = (note: string): MetaAdReport => ({ available: false, ads: [], note });
const notSynced = 'ad-level sync not yet run';
const missingTable = (code: string) => code === '42P01' || code === 'PGRST205';

/** Reads only persisted insights; the running-ads view does not make Graph API calls. */
export async function readMetaAdReport(supabase: AdminClient | null, range: { from: string; to: string }, campaign?: string): Promise<MetaAdReport> {
  if (!supabase) return gap('ad-level data unavailable');
  try {
    const rows: MetaAdDailyRow[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      let query = supabase.from('meta_ad_insights_raw')
        .select('account_id, ad_id, ad_name, adset_name, campaign_id, campaign_name, date, spend, leads')
        .gte('date', range.from).lte('date', range.to).order('key', { ascending: true });
      if (campaign) query = query.eq('campaign_name', campaign);
      const { data, error } = await query.range(offset, offset + pageSize - 1);
      if (error) return gap(missingTable(error.code) ? notSynced : 'ad-level data unavailable');
      if (!Array.isArray(data)) return gap('ad-level data unavailable');
      rows.push(...data as MetaAdDailyRow[]);
      if (data.length < pageSize) break;
    }
    if (rows.length === 0) {
      const { data, error } = await supabase.from('meta_ad_insights_raw').select('key').limit(1);
      if (error || !Array.isArray(data)) return gap('ad-level data unavailable');
      return gap(data.length === 0 ? notSynced : 'No ad-level insight rows in this selected range or campaign.');
    }
    return { available: true, ads: aggregateMetaAds(rows), note: null };
  } catch {
    return gap('ad-level data unavailable');
  }
}

export async function getMetaAdReport(range: { from: string; to: string }, campaign?: string): Promise<MetaAdReport> {
  return readMetaAdReport(getSupabaseAdmin(), range, campaign);
}
