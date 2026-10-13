import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readOutcome, readTrackerRow, trackerBranch, trackerDay, trackerWindow } from '../lib/lead-tracker/branch';
import { dubaiDay } from '../lib/gbp/plan';

const today = '2026-10-13';
const input = (date: unknown, clinic: unknown = 'Al Wasl', rawRow: Record<string, unknown> = {}) => ({ date, clinic, rawRow });

test('tracker maps every supplied branch variant exactly, without tab or address inference', () => {
  for (const label of ['Al Wasl', 'AL Wasl', 'Al wasl', 'DN Al Wasl', 'Dental Nation - Al Badaa St.', 'TDC Al wasl 4 Jumeirah - Branch']) {
    assert.equal(trackerBranch(` ${label.toUpperCase()} `), 'dental-nation', label);
  }
  for (const label of ['Dr. Tosun Dental Clinic Brach', 'Tosun Clinic']) assert.equal(trackerBranch(label), 'dr-tosun');
  for (const label of ['AMC BRANCH', 'Al Wasl / Al Maher']) assert.equal(trackerBranch(label), 'al-maher');
  for (const label of [null, undefined, '', 'N/A', 'Clinic / Branch', 'Unknown', 'TDC Al wasl 4 Jumeirah', 'Al Wasl Rd', 'Villa, 886 Al Wasl Rd, Umm Suqeim 1', 'TDC Campaign Leads', '__proto__', 'constructor']) {
    assert.equal(trackerBranch(label), 'unassigned', String(label));
  }
});

test('supplied branch frequencies reconcile after excluding header echoes, without inventing dates', () => {
  const evidence: [unknown, number][] = [['Al Wasl', 524], ['Dr. Tosun Dental Clinic Brach', 136], ['TDC Al wasl 4 Jumeirah - Branch', 75],
    [null, 11], ['Clinic / Branch', 8], ['Dental Nation - Al Badaa St.', 8], ['Tosun Clinic', 7], ['DN Al Wasl', 3], ['AL Wasl', 2],
    ['Al Wasl / Al Maher', 1], ['AMC BRANCH', 1], ['N/A', 1], ['Al wasl', 1]];
  const counts = { 'dental-nation': 0, 'dr-tosun': 0, 'al-maher': 0, unassigned: 0, headerEchoRows: 0 };
  for (const [clinic, count] of evidence) {
    const row = readTrackerRow(input(null, clinic), today);
    counts[row.kind === 'header-echo' ? 'headerEchoRows' : row.branch] += count;
  }
  assert.deepEqual(counts, { 'dental-nation': 613, 'dr-tosun': 143, 'al-maher': 2, unassigned: 12, headerEchoRows: 8 });
  assert.equal(Object.values(counts).reduce((sum, n) => sum + n, 0), 778);
});

test('tracker accepts real calendar days and rejects rollovers, ambiguous text and timestamps', () => {
  for (const date of ['2026-10-12', '12/10/2026', '12.10.2026', '12-10-2026']) assert.equal(trackerDay(date), '2026-10-12');
  assert.equal(trackerDay('29/02/2024'), '2024-02-29');
  for (const date of ['29/02/2026', '31/04/2026', '2026-13-01', '2026-10-00', '12/10/26', '2026-10-12T00:00:00Z', '', null]) assert.equal(trackerDay(date), null);
});

test('headers in Date or branch are excluded, while Date inside a note is a real row', () => {
  for (const header of ['Date', 'Clinic / Branch', 'Lead Stage', 'Conversion', 'Conversion - Dr Luvi', 'Inquiry Platform', 'Source Type']) {
    const row = readTrackerRow(input(` ${header.toUpperCase()} `, 'Al Wasl', { Conversion: 'Recorded outcome' }), today);
    assert.equal(row.kind, 'header-echo'); assert.equal(row.branch, 'unassigned'); assert.equal(row.outcomeRecorded, false);
  }
  assert.equal(readTrackerRow(input('2026-10-12', 'Clinic / Branch'), today).kind, 'header-echo');
  const real = readTrackerRow(input('2026-10-12', 'Al Wasl', { 'Notes / Remarks': 'Date checked', Conversion: 'Recorded outcome' }), today);
  assert.equal(real.kind, 'valid'); assert.equal(real.outcomeRecorded, true);
});

test('outcome reader skips placeholders and headers in priority order without interpreting booking status', () => {
  assert.equal(readOutcome({ 'Conversion - Dr Luvi': 'First outcome', Conversion: 'Second outcome', 'Lead Stage': 'Third outcome' }), 'First outcome');
  assert.equal(readOutcome({ 'Conversion - Dr Luvi': ' n/a ', Conversion: ' Second outcome ', 'Lead Stage': 'Third outcome' }), 'Second outcome');
  assert.equal(readOutcome({ 'Conversion - Dr Luvi': 'Conversion - Dr Luvi', Conversion: 'conversion', 'Lead Stage': 'Third outcome' }), 'Third outcome');
  assert.equal(readOutcome({ 'Lead Stage': 'Lead Stage', booking_status: 'booked', Revenue: 100 }), null);
  assert.equal(readOutcome({ 'Conversion - Dr Luvi': null, Conversion: '', 'Lead Stage': 'N/A' }), null);
  assert.equal(readOutcome(null), null);
  assert.equal(readOutcome({ Conversion: 'Not booked' }), 'Not booked');
});

test('tracker windows count recorded outcomes and unassigned rows while retaining excluded dates unchanged', () => {
  const source = [input('2026-10-12', 'Al Wasl', { Conversion: 'Recorded outcome' }), input('12/10/2026', 'Unknown'),
    input('2026-10-01', 'Tosun Clinic', { 'Lead Stage': 'Recorded stage' }), input('2026-09-30'), input(null), input('31/02/2026'),
    input('Date'), input('2027-07-25', 'AMC BRANCH', { Conversion: 'Recorded outcome' }), input('2026-10-13')];
  const before = structuredClone(source);
  const rows = source.map((row) => readTrackerRow(row, today));
  assert.deepEqual(source, before);
  assert.deepEqual(rows[7], { branch: 'al-maher', date: '2027-07-25', kind: 'future-dated', outcomeRecorded: true });
  const day = trackerWindow(rows, '2026-10-12', '2026-10-12');
  const month = trackerWindow(rows, '2026-10-01', '2026-10-12');
  assert.equal(day.logged, 2); assert.equal(day.label, 'Outcome recorded: 1 of 2 logged');
  assert.equal(month.logged, 3); assert.equal(month.label, 'Outcome recorded: 2 of 3 logged');
  assert.deepEqual(day.byBranch.map((r) => [r.branch, r.logged, r.outcomeRecorded]), [
    ['dental-nation', 1, 1], ['dr-tosun', 0, 0], ['al-maher', 0, 0], ['unassigned', 1, 0],
  ]);
  assert.equal(month.noDate, 1); assert.equal(month.invalidDate, 1); assert.equal(month.headerEchoRows, 1); assert.equal(month.futureDated, 1);
  assert.equal(trackerWindow(rows, '2027-07-25', '2027-07-25').logged, 0);
  assert.doesNotMatch(JSON.stringify(day), /Recorded outcome|Recorded stage/);
});

test('future-date boundary is today in Dubai, with invalid reporting windows rejected', () => {
  const boundary = dubaiDay(new Date('2026-10-12T20:00:00Z'));
  assert.equal(boundary, today);
  assert.equal(readTrackerRow(input(today), boundary).kind, 'valid');
  assert.equal(readTrackerRow(input('2026-10-14'), boundary).kind, 'future-dated');
  assert.throws(() => readTrackerRow(input(today), '2026-02-30'), /calendar date/);
  assert.throws(() => trackerWindow([], '2026-10-13', '2026-10-12'), /window/);
});
