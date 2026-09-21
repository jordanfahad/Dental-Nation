import { z } from 'zod';
import { isInsightDate } from '../marketing/recency';

const identity = z.string().trim().min(1).regex(/^[^|]+$/);
const metric = z.union([z.number(), z.string().trim().regex(/^\d+(?:\.\d+)?$/)])
  .transform(Number).refine((n) => Number.isFinite(n) && n >= 0);
const count = metric.refine(Number.isSafeInteger);
const date = z.string().refine(isInsightDate);
const adInsight = z.object({
  ad_id: identity,
  ad_name: z.string().nullish(),
  adset_name: z.string().nullish(),
  campaign_id: identity.nullish(),
  campaign_name: z.string().nullish(),
  date_start: date,
  date_stop: date.optional(),
  spend: metric.nullish(),
  impressions: count.nullish(),
  clicks: count.nullish(),
  actions: z.array(z.object({ action_type: z.string(), value: count })).optional(),
}).refine((row) => row.date_stop == null || row.date_stop === row.date_start);

/** Validate daily rows before generating keys; malformed values never become zeros. */
export function mapMetaAdInsight(account: string, input: unknown, leadActionTypes: readonly string[], fetchedAt: string) {
  const parsed = adInsight.safeParse(input);
  const accountResult = identity.safeParse(account);
  if (!parsed.success || !accountResult.success) throw new Error('invalid_meta_ad_insight');
  const row = parsed.data;
  const leads = (row.actions ?? []).reduce((sum, action) =>
    sum + (leadActionTypes.includes(action.action_type) ? action.value : 0), 0);
  if (!Number.isSafeInteger(leads)) throw new Error('invalid_meta_ad_leads');
  return {
    key: `${accountResult.data}|${row.ad_id}|${row.date_start}`,
    account_id: accountResult.data,
    ad_id: row.ad_id,
    ad_name: row.ad_name ?? null,
    adset_name: row.adset_name ?? null,
    campaign_id: row.campaign_id ?? null,
    campaign_name: row.campaign_name ?? null,
    date: row.date_start,
    spend: row.spend ?? null,
    impressions: row.impressions ?? null,
    clicks: row.clicks ?? null,
    leads,
    // Only requested insight fields are stored; arbitrary response metadata is excluded.
    data: row,
    fetched_at: fetchedAt,
  };
}
