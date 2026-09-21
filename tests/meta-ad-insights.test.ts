import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mapMetaAdInsight } from '../lib/sync/meta-ad-insights';
import { aggregateMetaAds, type MetaAdDailyRow } from '../lib/meta/ad-insights';
import { META_LEAD_ACTION_TYPES } from '../config/meta';

const fetchedAt = '2026-09-21T12:00:00Z';
const raw = {
  ad_id: 'ad-a', ad_name: 'Example creative', adset_name: 'Example ad set',
  campaign_id: 'campaign-a', campaign_name: 'Example campaign',
  date_start: '2026-09-19', date_stop: '2026-09-19', spend: '12.50', impressions: '100', clicks: '4',
  actions: [{ action_type: 'lead', value: '2' }, { action_type: 'onsite_conversion.messaging_conversation_started_7d', value: '3' }, { action_type: 'link_click', value: '4' }],
};
const map = (input: unknown, account = 'account-a') => mapMetaAdInsight(account, input, META_LEAD_ACTION_TYPES, fetchedAt);
const daily = (patch: Partial<MetaAdDailyRow> = {}): MetaAdDailyRow => ({ ...map(raw), ...patch });

test('ad mapping keeps identity, date, names and configured lead action counts', () => {
  const row = map(raw);
  assert.equal(row.key, 'account-a|ad-a|2026-09-19');
  assert.equal(row.ad_name, raw.ad_name);
  assert.equal(row.adset_name, raw.adset_name);
  assert.equal(row.campaign_name, raw.campaign_name);
  assert.equal(row.spend, 12.5);
  assert.equal(row.impressions, 100);
  assert.equal(row.clicks, 4);
  assert.equal(row.leads, 5);
  assert.equal(row.fetched_at, fetchedAt);
  assert.notEqual(map(raw, 'account-b').key, row.key);
});

test('missing metrics remain null; no reported actions means zero reported leads', () => {
  const row = map({ ad_id: 'ad-a', date_start: '2026-09-19' });
  assert.equal(row.spend, null);
  assert.equal(row.impressions, null);
  assert.equal(row.clicks, null);
  assert.equal(row.leads, 0);
  assert.equal(map({ ...raw, spend: '0', actions: [] }).spend, 0);
});

test('invalid identity, date, daily span, metrics and actions cannot produce stored rows', () => {
  for (const input of [null, [], {},
    { ...raw, ad_id: '' }, { ...raw, ad_id: 'ad|other' }, { ...raw, date_start: '2026-02-30' },
    { ...raw, date_stop: '2026-09-20' }, { ...raw, spend: 'bad' }, { ...raw, spend: '' },
    { ...raw, spend: -1 }, { ...raw, spend: Infinity }, { ...raw, clicks: '1.5' },
    { ...raw, actions: {} }, { ...raw, actions: [{ action_type: 'lead', value: 'bad' }] },
  ]) assert.throws(() => map(input), /invalid_meta_ad_insight/);
  assert.throws(() => map(raw, ''), /invalid_meta_ad_insight/);
});

test('unrequested response metadata is excluded from stored data', () => {
  assert.deepEqual(map({ ...raw, extra_metadata: 'unused' }).data, map(raw).data);
});

test('aggregation keeps accounts and duplicate names separate and uses newest names', () => {
  const ads = aggregateMetaAds([
    daily({ date: '2026-09-18', ad_name: 'Old name', spend: 10, leads: 0 }),
    daily({ date: '2026-09-19', ad_name: 'New name', spend: 20, leads: 4 }),
    daily({ account_id: 'account-b', spend: 7, leads: 1 }),
    daily({ ad_id: 'ad-b', campaign_id: 'campaign-b', spend: 8, leads: 0 }),
  ]);
  assert.equal(ads.length, 3);
  const ad = ads.find((a) => a.ad === 'New name')!;
  assert.equal(ad.firstDate, '2026-09-18');
  assert.equal(ad.lastDate, '2026-09-19');
  assert.equal(ad.spend, 30);
  assert.equal(ad.leads, 4);
  assert.equal(ad.costPerLead, 7.5);
  assert.equal(new Set(ads.map((a) => a.campaignKey)).size, 3);
});

test('aggregation preserves missing metrics and leaves zero-lead CPL unknown', () => {
  const [missing] = aggregateMetaAds([daily(), daily({ spend: null, leads: null, date: '2026-09-20' })]);
  assert.equal(missing.spend, null);
  assert.equal(missing.leads, null);
  assert.equal(missing.costPerLead, null);
  assert.equal(aggregateMetaAds([daily({ leads: 0 })])[0].costPerLead, null);
  assert.throws(() => aggregateMetaAds([daily({ date: '2026-02-30' })]), /invalid_stored/);
  assert.deepEqual(aggregateMetaAds([]), []);
});
