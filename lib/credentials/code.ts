import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

/** One-time view codes: 6 digits, 10 minutes, 5 tries, bound to one request. */
export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const MAX_REQUESTS_PER_HOUR = 10;

export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

export const hashCode = (code: string, requestId: string, secret: string) =>
  createHash('sha256').update(`${secret}:${requestId}:${code.trim()}`).digest('hex');

export function codeMatches(entered: string, requestId: string, secret: string, stored: string): boolean {
  if (!/^\d{6}$/.test(entered.trim())) return false;
  const a = Buffer.from(hashCode(entered, requestId, secret), 'hex');
  const b = Buffer.from(stored, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
