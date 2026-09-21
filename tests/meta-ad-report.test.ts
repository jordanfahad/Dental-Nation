import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { AdminClient } from '../lib/supabase/server';
import { readMetaAdReport } from '../lib/meta/ad-report';
import type { MetaAdDailyRow } from '../lib/meta/ad-insights';

const range = { from: '2026-09-01', to: '2026-09-21' };
const row: MetaAdDailyRow = {
  account_id: 'account-a', ad_id: 'ad-a', ad_name: 'Example ad', adset_name: 'Example set',
  campaign_id: 'campaign-a', campaign_name: 'Example campaign', date: '2026-09-19', spend: 2, leads: 1,
};

function database(rows: MetaAdDailyRow[], options: { exists?: boolean; failureAt?: number; errorCode?: string; campaign?: string } = {}) {
  const pages: number[] = [];
  return {
    pages,
    client: {
      from(table: string) {
        assert.equal(table, 'meta_ad_insights_raw');
        const filters = new Map<string, unknown>();
        const query = {
          select() { return query; },
          gte(column: string, value: string) { filters.set(`gte:${column}`, value); return query; },
          lte(column: string, value: string) { filters.set(`lte:${column}`, value); return query; },
          eq(column: string, value: string) { filters.set(`eq:${column}`, value); return query; },
          order(column: string) { assert.equal(column, 'key'); return query; },
          async range(from: number, to: number) {
            assert.equal(filters.get('gte:date'), range.from);
            assert.equal(filters.get('lte:date'), range.to);
            assert.equal(filters.get('eq:campaign_name'), options.campaign);
            assert.equal(to - from, 999);
            pages.push(from);
            return options.failureAt === from
              ? { data: null, error: { code: options.errorCode ?? 'unavailable' } }
              : { data: rows.slice(from, to + 1), error: null };
          },
          async limit(n: number) { assert.equal(n, 1); return { data: options.exists ? [{ key: 'example' }] : [], error: null }; },
        };
        return query;
      },
    } as unknown as AdminClient,
  };
}

test('range reads paginate beyond 1000 rows and retain the campaign filter', async () => {
  const db = database(Array.from({ length: 1001 }, (_, i) => ({ ...row, ad_id: `ad-${i}` })), { campaign: 'Example campaign' });
  const result = await readMetaAdReport(db.client, range, 'Example campaign');
  assert.equal(result.available, true);
  assert.equal(result.ads.length, 1001);
  assert.deepEqual(db.pages, [0, 1000]);
});

test('a later-page error never exposes an incomplete aggregate as available', async () => {
  const db = database(Array.from({ length: 1000 }, () => row), { failureAt: 1000 });
  const result = await readMetaAdReport(db.client, range);
  assert.equal(result.available, false);
  assert.deepEqual(result.ads, []);
  assert.equal(result.note, 'ad-level data unavailable');
});

test('missing migration and an empty table show the sync gap', async () => {
  for (const errorCode of ['42P01', 'PGRST205']) {
    const db = database([], { failureAt: 0, errorCode });
    assert.equal((await readMetaAdReport(db.client, range)).note, 'ad-level sync not yet run');
  }
  assert.equal((await readMetaAdReport(database([]).client, range)).note, 'ad-level sync not yet run');
});

test('empty selected windows differ from unavailable data and missing sync', async () => {
  const empty = await readMetaAdReport(database([], { exists: true }).client, range);
  assert.equal(empty.note, 'No ad-level insight rows in this selected range or campaign.');
  assert.equal((await readMetaAdReport(null, range)).note, 'ad-level data unavailable');
  assert.equal((await readMetaAdReport(database([{ ...row, date: 'bad' }]).client, range)).available, false);
});
