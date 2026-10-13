import { validDay } from '@/lib/gbp/plan';

export const TRACKER_BRANCHES = ['dental-nation', 'dr-tosun', 'al-maher', 'unassigned'] as const;
export type TrackerBranch = typeof TRACKER_BRANCHES[number];
const BRANCH_VARIANTS: Record<string, TrackerBranch> = {
  'al wasl': 'dental-nation',
  'dn al wasl': 'dental-nation',
  'dental nation - al badaa st.': 'dental-nation',
  'tdc al wasl 4 jumeirah - branch': 'dental-nation',
  'dr. tosun dental clinic brach': 'dr-tosun',
  'tosun clinic': 'dr-tosun',
  'amc branch': 'al-maher',
  'al wasl / al maher': 'al-maher',
};
const HEADERS = new Set(['date', 'clinic / branch', 'lead stage', 'conversion', 'conversion - dr luvi', 'inquiry platform', 'source type']);
const cell = (value: unknown) => String(value ?? '').trim();

/** Exact desk labels only. Addresses, tab names and partial matches are not branch evidence. */
export function trackerBranch(value: unknown): TrackerBranch {
  const label = cell(value).toLowerCase();
  return Object.hasOwn(BRANCH_VARIANTS, label) ? BRANCH_VARIANTS[label] : 'unassigned';
}

export function trackerDay(value: unknown): string | null {
  let date = cell(value);
  const match = date.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);
  if (match) date = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  return validDay(date) ? date : null;
}

/** Outcome text is not evidence of a booking, show or loss. Consumers report its presence only. */
export function readOutcome(rawRow: Record<string, unknown> | null | undefined): string | null {
  for (const key of ['Conversion - Dr Luvi', 'Conversion', 'Lead Stage']) {
    const value = cell(rawRow?.[key]);
    if (value && value.toLowerCase() !== 'n/a' && !HEADERS.has(value.toLowerCase())) return value;
  }
  return null;
}

export interface TrackerInput {
  clinic: unknown;
  date: unknown;
  rawRow?: Record<string, unknown> | null;
}
export interface TrackerRow {
  branch: TrackerBranch;
  date: string | null;
  kind: 'valid' | 'header-echo' | 'no-date' | 'invalid-date' | 'future-dated';
  outcomeRecorded: boolean;
}

/** Pure read-time cleanup. Dates and outcome presence are retained without copying private row text. */
export function readTrackerRow(input: TrackerInput, today: string): TrackerRow {
  if (!validDay(today)) throw new Error('Tracker reporting day must be a valid Dubai calendar date');
  const date = trackerDay(input.date);
  const header = cell(input.clinic).toLowerCase() === 'clinic / branch' ||
    (!date && HEADERS.has(cell(input.date).toLowerCase()));
  const kind = header ? 'header-echo' : !cell(input.date) ? 'no-date' : !date ? 'invalid-date' : date > today ? 'future-dated' : 'valid';
  return { branch: header ? 'unassigned' : trackerBranch(input.clinic), date, kind,
    outcomeRecorded: !header && readOutcome(input.rawRow) !== null };
}

/** Ready for the reception section: duplicates count as logged rows, never inferred bookings. */
export function trackerWindow(rows: TrackerRow[], from: string, to: string) {
  if (!validDay(from) || !validDay(to) || from > to) throw new Error('Invalid tracker reporting window');
  const logged = rows.filter((row) => row.kind === 'valid' && row.date! >= from && row.date! <= to);
  const outcomeRecorded = logged.filter((row) => row.outcomeRecorded).length;
  return { logged: logged.length, outcomeRecorded, label: `Outcome recorded: ${outcomeRecorded} of ${logged.length} logged`,
    byBranch: TRACKER_BRANCHES.map((branch) => {
      const branchRows = logged.filter((row) => row.branch === branch);
      return { branch, logged: branchRows.length, outcomeRecorded: branchRows.filter((row) => row.outcomeRecorded).length };
    }),
    headerEchoRows: rows.filter((row) => row.kind === 'header-echo').length,
    noDate: rows.filter((row) => row.kind === 'no-date').length,
    invalidDate: rows.filter((row) => row.kind === 'invalid-date').length,
    futureDated: rows.filter((row) => row.kind === 'future-dated').length,
  };
}
