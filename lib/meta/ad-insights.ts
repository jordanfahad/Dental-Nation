import { isInsightDate } from '../marketing/recency';

export interface MetaAdDailyRow {
  account_id: string;
  ad_id: string;
  ad_name: string | null;
  adset_name: string | null;
  campaign_id: string | null;
  campaign_name: string | null;
  date: string;
  spend: number | null;
  leads: number | null;
}

export interface MetaAdSummary {
  key: string;
  campaignKey: string;
  campaign: string;
  ad: string;
  adSet: string;
  firstDate: string;
  lastDate: string;
  spend: number | null;
  leads: number | null;
  costPerLead: number | null;
}

function validMetric(value: number | null): boolean {
  return value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0);
}

/** Rows are already range-scoped. Missing daily metrics keep the aggregate unknown. */
export function aggregateMetaAds(rows: readonly MetaAdDailyRow[]): MetaAdSummary[] {
  const ads = new Map<string, MetaAdSummary>();
  for (const row of rows) {
    if (!row.account_id || !row.ad_id || !isInsightDate(row.date) || !validMetric(row.spend) || !validMetric(row.leads)) {
      throw new Error('invalid_stored_meta_ad_insight');
    }
    const key = JSON.stringify([row.account_id, row.ad_id]);
    const names = {
      campaignKey: JSON.stringify([row.account_id, row.campaign_id ?? row.campaign_name ?? '(unnamed)']),
      campaign: row.campaign_name || '(unnamed campaign)',
      ad: row.ad_name || '(unnamed ad)',
      adSet: row.adset_name || '—',
    };
    const ad = ads.get(key) ?? { key, ...names, firstDate: row.date, lastDate: row.date, spend: 0, leads: 0, costPerLead: null };
    ad.spend = ad.spend == null || row.spend == null ? null : ad.spend + row.spend;
    ad.leads = ad.leads == null || row.leads == null ? null : ad.leads + row.leads;
    if (row.date < ad.firstDate) ad.firstDate = row.date;
    if (row.date >= ad.lastDate) Object.assign(ad, names, { lastDate: row.date });
    ad.costPerLead = ad.spend != null && ad.leads != null && ad.leads > 0 ? ad.spend / ad.leads : null;
    ads.set(key, ad);
  }
  return [...ads.values()].sort((a, b) => b.firstDate.localeCompare(a.firstDate) || b.lastDate.localeCompare(a.lastDate) || a.ad.localeCompare(b.ad));
}
