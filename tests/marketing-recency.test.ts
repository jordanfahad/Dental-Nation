import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { isInsightDate, isLiveCampaign, maxLastDate } from '../lib/marketing/recency';

test('maxLastDate picks the freshest date and survives nulls', () => {
  assert.equal(maxLastDate([]), null);
  assert.equal(maxLastDate([{ firstDate: null, lastDate: null }]), null);
  assert.equal(
    maxLastDate([
      { firstDate: '2026-09-01', lastDate: '2026-09-10' },
      { firstDate: null, lastDate: null },
      { firstDate: '2025-11-24', lastDate: '2026-09-19' },
    ]),
    '2026-09-19',
  );
});

test('live means rows within 7 days of the anchor — a data fact, not a guess', () => {
  const anchor = '2026-09-19';
  assert.equal(isLiveCampaign({ firstDate: '2026-09-16', lastDate: '2026-09-19' }, anchor), true);
  assert.equal(isLiveCampaign({ firstDate: '2026-09-01', lastDate: '2026-09-13' }, anchor), true); // exactly 6 days
  assert.equal(isLiveCampaign({ firstDate: '2026-08-01', lastDate: '2026-09-12' }, anchor), false); // 7 days
  assert.equal(isLiveCampaign({ firstDate: '2025-11-24', lastDate: '2026-02-01' }, anchor), false);
  assert.equal(isLiveCampaign({ firstDate: null, lastDate: null }, anchor), false);
  assert.equal(isLiveCampaign({ firstDate: '2026-09-18', lastDate: '2026-09-19' }, null), false);
  assert.equal(isLiveCampaign({ firstDate: 'bad', lastDate: 'bad' }, anchor), false);
});

test('the selected range end does not move to match stale or future data', () => {
  const campaign = { firstDate: '2026-09-01', lastDate: '2026-09-19' };
  assert.equal(isLiveCampaign(campaign, '2026-09-26'), false);
  assert.equal(isLiveCampaign(campaign, '2026-09-18'), false);
  assert.equal(isLiveCampaign(campaign, '2026-09-19'), true);
  assert.equal(isLiveCampaign({ firstDate: '2026-09-20', lastDate: '2026-09-19' }, '2026-09-19'), false);
});

test('date bounds use calendar dates and work across month and leap-year boundaries', () => {
  assert.equal(isInsightDate('2026-02-30'), false);
  assert.equal(isInsightDate('2026-9-01'), false);
  assert.equal(isInsightDate('2024-02-29'), true);
  assert.equal(isLiveCampaign({ firstDate: null, lastDate: '2026-08-31' }, '2026-09-06'), true);
  assert.equal(isLiveCampaign({ firstDate: null, lastDate: '2026-08-30' }, '2026-09-06'), false);
  assert.equal(isLiveCampaign({ firstDate: null, lastDate: '2026-02-30' }, '2026-03-02'), false);
  assert.equal(isLiveCampaign({ firstDate: null, lastDate: '2026-03-01' }, '2026-02-30'), false);
});
