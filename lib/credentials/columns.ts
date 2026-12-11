/**
 * Pure helpers for the credentials sheet (no secrets, no network), so the
 * header matching and row keys are unit tested. Nothing is guessed: each
 * login shows every column under the sheet's own heading.
 */
export interface CredentialHeader { label: number; columns: { i: number; name: string }[] }

/**
 * The header row is the first row with a cell that starts with "Password" (or
 * "Pass", "Pwd") and at least three filled cells, so a title row above it or a
 * data cell such as "Pasword changed" is never taken for it. The login is named
 * by the Platform / System / Account / Name column, else the first filled column.
 */
export function detectHeader(row: string[]): CredentialHeader | null {
  const h = row.map((x) => x.trim());
  if (h.filter(Boolean).length < 3 || !h.some((x) => /^(pass|pwd)/i.test(x))) return null;
  const named = h.findIndex((x) => /^(platform|system|service|account name|app|tool|name|website|site)\b/i.test(x));
  const label = named >= 0 ? named : h.findIndex(Boolean);
  const columns = h.flatMap((name, i) => (name && i !== label ? [{ i, name }] : []));
  return { label, columns };
}

/** Stable key for a row: its sheet row number plus its label, so a re-sorted sheet never shows the wrong login. */
export const rowKey = (rowNumber: number, label: string) => `${rowNumber}:${label.trim().toLowerCase()}`;
