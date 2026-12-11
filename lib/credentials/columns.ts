/**
 * Pure helpers for the credentials sheet (no secrets, no network), so the
 * column matching and row keys are unit tested.
 */
export interface CredentialColumns { label: number; username: number | null; password: number; url: number | null; notes: number | null }

const norm = (h: string) => h.trim().toLowerCase();

/** Finds the columns from the header row. null when no label or password column is recognised. */
export function detectColumns(header: string[]): CredentialColumns | null {
  const h = header.map(norm);
  const find = (re: RegExp, skip: number[] = []) => {
    const i = h.findIndex((x, j) => x && re.test(x) && !skip.includes(j));
    return i < 0 ? null : i;
  };
  const password = find(/pass|pwd|\bpin\b/);
  if (password == null) return null;
  const username = find(/user|login|e-?mail|\bid\b/, [password]);
  let url = find(/url|link|website|web site|portal|address/, [password, ...(username != null ? [username] : [])]);
  const taken = [password, username, url].filter((x): x is number => x != null);
  let label: number | null = find(/system|platform|service|account|tool|app|software|name|item|description|title|site/, taken);
  if (label == null) { const i = h.findIndex((x, j) => x && !taken.includes(j)); label = i < 0 ? null : i; }
  // A sheet laid out as "Website | Username | Password" names each login by its website.
  if (label == null && url != null) { label = url; url = null; }
  if (label == null) return null;
  const notes = find(/note|comment|remark|2fa|recovery|backup|hint/, [...taken, label]);
  return { label, username, password, url, notes };
}

/** Stable key for a row: its sheet row number plus its label, so a re-sorted sheet never shows the wrong login. */
export const rowKey = (rowNumber: number, label: string) => `${rowNumber}:${label.trim().toLowerCase()}`;
