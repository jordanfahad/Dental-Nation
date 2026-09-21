import { strict as assert } from 'node:assert';
import { test, type TestContext } from 'node:test';
import type { AdminClient } from '../lib/supabase/server';
import { syncMetaAds } from '../lib/sync/adapters/meta-adapter';

const row = { ad_id: 'ad-a', date_start: '2026-09-19', spend: '2', actions: [] };

/** Synthetic config and a fully intercepted transport; no live requests or writes. */
function setup(t: TestContext, responses: (unknown | Error)[], failWrite = false) {
  for (const [key, value] of Object.entries({ META_ACCESS_TOKEN: 'unused', META_AD_ACCOUNT_ID: 'account-a', META_API_VERSION: 'v21.0' })) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  const requests: string[] = [];
  const writes: unknown[][] = [];
  const pending = [...responses];
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    requests.push(String(input));
    assert.ok(pending.length > 0, 'unexpected request');
    const response = pending.shift();
    if (response instanceof Error) throw response;
    return response instanceof Response ? response : Response.json(response);
  });
  const client = {
    from(table: string) {
      assert.equal(table, 'meta_ad_insights_raw');
      return { async upsert(rows: unknown[], opts: { onConflict: string }) {
        assert.equal(opts.onConflict, 'key');
        writes.push(rows);
        return { error: failWrite ? { message: 'database detail is private' } : null };
      } };
    },
  } as unknown as AdminClient;
  return { client, requests, writes };
}

test('ad sync paginates daily insights and deduplicates before writing', async (t) => {
  const db = setup(t, [
    { data: [row], paging: { next: 'https://graph.facebook.com/next?access_token=unused' } },
    { data: [row, { ...row, ad_id: 'ad-b' }] },
  ]);
  const result = await syncMetaAds(db.client, { from: '2026-09-19', to: '2026-09-19' });
  assert.equal(result.ok, true);
  assert.equal(result.fetched, 3);
  assert.equal(result.stored, 2);
  assert.equal(db.writes[0].length, 2);
  const query = new URL(db.requests[0]).searchParams;
  assert.equal(query.get('level'), 'ad');
  assert.equal(query.get('time_increment'), '1');
  assert.equal(query.get('time_range'), JSON.stringify({ since: '2026-09-19', until: '2026-09-19' }));
});

test('bad pages and invalid rows cannot turn a partial fetch into a successful sync', async (t) => {
  for (const response of [null, {}, { data: [{ ...row, ad_id: '' }] }, new Response('unavailable', { status: 503 })]) {
    await t.test('unavailable or invalid response', async (sub) => {
      const db = setup(sub, [response]);
      const result = await syncMetaAds(db.client);
      assert.equal(result.ok, false);
      assert.deepEqual(db.writes, []);
    });
  }
});

test('pagination stays on Graph and upsert errors do not expose response details', async (t) => {
  await t.test('foreign pagination host', async (sub) => {
    const db = setup(sub, [{ data: [row], paging: { next: 'https://example.invalid/next' } }]);
    const result = await syncMetaAds(db.client);
    assert.equal(result.error, 'invalid_meta_ad_pagination');
    assert.equal(db.requests.length, 1);
    assert.deepEqual(db.writes, []);
  });
  await t.test('upsert failure', async (sub) => {
    const db = setup(sub, [{ data: [row] }], true);
    assert.equal((await syncMetaAds(db.client)).error, 'meta_ad_upsert_failed');
  });
  await t.test('transport failure', async (sub) => {
    const db = setup(sub, [new Error('request detail is private')]);
    assert.equal((await syncMetaAds(db.client)).error, 'meta_ad_sync_failed');
  });
});
