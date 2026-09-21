/**
 * Campaign recency — a PLAIN module (client-safe, no server imports) so the
 * channel tree's client view and the tests share one definition of "live".
 *
 * LIVE is a data fact, not a status guess: a campaign is live when it has
 * insight rows within the final seven dates of the selected range. The range
 * end stays fixed even when a feed is stale or a campaign filter changes.
 */

export interface DatedCampaign {
  firstDate: string | null;
  lastDate: string | null;
}

const DAY = 86400_000;

/** Strict calendar date validation; Date.parse alone normalizes invalid days. */
export function isInsightDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

/** The freshest lastDate across the set (ISO date), or null when none. */
export function maxLastDate(campaigns: readonly DatedCampaign[]): string | null {
  let max: string | null = null;
  for (const c of campaigns) if (c.lastDate && (!max || c.lastDate > max)) max = c.lastDate;
  return max;
}

/** Live = last insight falls on the range end or one of its six preceding dates. */
export function isLiveCampaign(c: DatedCampaign, anchor: string | null): boolean {
  if (!isInsightDate(c.lastDate) || !isInsightDate(anchor)) return false;
  if (c.firstDate != null && (!isInsightDate(c.firstDate) || c.firstDate > c.lastDate)) return false;
  const last = Date.parse(`${c.lastDate}T00:00:00Z`);
  const ref = Date.parse(`${anchor}T00:00:00Z`);
  return ref >= last && ref - last <= 6 * DAY;
}
