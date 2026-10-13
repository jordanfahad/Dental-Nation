import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { TAG_RULES } from '../config/growth-channels';
import { leadTrackerChannel } from '../lib/growth/attribution';
import { GROUPS, buildPeriod, parseGrossRows, patientSplits, performanceChannel } from '../lib/performance/core';
import { growth } from './fixtures/dn015';

test('performance recognises observed WEBSTE in either source field and leaves Growth unchanged', () => {
  assert.equal(performanceChannel('WEBSTE', '', ''), 'website');
  assert.equal(performanceChannel('', 'via Webste enquiry', ''), 'website');
  assert.equal(performanceChannel('', '', 'WEBSTE'), null);
  assert.equal(performanceChannel('WEBSTE', '', '', 'Patient referral'), 'patient-referral');
  assert.equal(leadTrackerChannel('WEBSTE', '', ''), 'whatsapp');
  assert.equal(leadTrackerChannel('', 'WEBSTE', ''), 'whatsapp');
});

test('gross parsing uses only exact clinic labels and discloses headers, absent, invalid and future dates', () => {
  const row = (Date: unknown, clinic: unknown = 'Al Wasl', tab = '') => ({ data: { Date, 'Clinic / Branch': clinic, _source_tab: tab } });
  const source = [row('2026-10-12', 'TDC Al wasl 4 Jumeirah - Branch', 'TDC Campaign Leads'), row('2026-10-12', 'AMC BRANCH', 'Al Wasl'),
    row('2026-10-12', 'Tosun Clinic', 'Al Wasl'), row('2026-10-12', null, 'TDC Campaign Leads'), row('Date'),
    row('2026-10-12', 'Clinic / Branch'), row(null), row('31/02/2026'), row('2027-07-25')];
  const before = structuredClone(source);
  const parsed = parseGrossRows(source, '2026-10-13');
  assert.deepEqual(source, before);
  assert.deepEqual(parsed.rows.map((r) => r.clinic), ['dental-nation', 'al-maher', 'dr-tosun', null, 'dental-nation']);
  assert.equal(parsed.rows.at(-1)?.date, '2027-07-25');
  assert.equal(parsed.undated, 2); assert.equal(parsed.noDate, 1); assert.equal(parsed.invalidDate, 1);
  assert.equal(parsed.headerEchoRows, 2); assert.equal(parsed.futureDated, 1);
  const reports = { all: growth(), wasl: growth(), tosun: growth() };
  assert.equal(buildPeriod('2026-10-01', '2027-12-31', reports, parsed, []).total.gross, 4);
  assert.equal(buildPeriod('2027-07-25', '2027-07-25', reports, parsed, []).total.gross, 0);
});

test('TDC reassignment raises Al Wasl gross for last 30 days and MTD while preserving group and Growth totals', () => {
  // Synthetic dates only. The supplied evidence does not give the live last-30-day distribution.
  const rows = [
    ...Array.from({ length: 50 }, () => ['2026-09-01', 'TDC Al wasl 4 Jumeirah - Branch']),
    ...Array.from({ length: 12 }, () => ['2026-09-20', 'TDC Al wasl 4 Jumeirah - Branch']),
    ...Array.from({ length: 13 }, () => ['2026-10-12', 'TDC Al wasl 4 Jumeirah - Branch']),
    ['2026-09-20', 'Al Wasl'], ['2026-10-12', 'Al Wasl'],
  ].map(([Date, branch]) => ({ data: { Date, 'Clinic / Branch': branch } }));
  const after = parseGrossRows(rows, '2026-10-13');
  const before = { ...after, rows: after.rows.map((r, index) => index < 75 ? { ...r, clinic: null } : r) };
  const reports = { all: growth(), wasl: growth(), tosun: growth() };
  for (const [from, expectedBefore, expectedAfter] of [['2026-09-13', 2, 27], ['2026-10-01', 1, 14]] as const) {
    const oldPeriod = buildPeriod(from, '2026-10-12', reports, before, []);
    const newPeriod = buildPeriod(from, '2026-10-12', reports, after, []);
    const total = (p: typeof newPeriod) => p.rows.find((r) => r.clinic === 'Al Wasl' && r.group === 'Total')!;
    assert.equal(total(oldPeriod).gross, expectedBefore); assert.equal(total(newPeriod).gross, expectedAfter);
    assert.deepEqual({ ...total(oldPeriod), gross: null }, { ...total(newPeriod), gross: null });
    assert.deepEqual(oldPeriod.total, newPeriod.total);
    assert.deepEqual(oldPeriod.patients, newPeriod.patients);
  }
});

test('performance gross parser leaves Paid / Google unclassified and preserves explicit paid, walk-in and referral groups', () => {
  const rows = [
    { 'Source Type': 'Paid', 'Inquiry Platform': 'Google' },
    { 'Source Type': 'Lead form', 'Inquiry Platform': 'Google' },
    { 'Inquiry Platform': 'Walk-in' },
    { 'Source Type': 'Paid', 'Notes / Remarks': 'Patient referral' },
    { 'Inquiry Platform': 'WhatsApp' },
    { 'Follow-up Remarks': 'Doctor referral' },
    { 'Follow up Remarks': 'Smile Club' },
    {},
  ].map((data) => ({ data: { Date: '2026-10-11', 'Clinic / Branch': 'Al Wasl', ...data } }));
  const parsed = parseGrossRows(rows);
  assert.deepEqual(parsed.rows.map((r) => r.group), [
    'Unclassified', 'Paid digital', 'Direct & walk-in', 'Referral', 'Organic digital', 'Referral', 'Referral', 'Unclassified',
  ]);
  assert.equal(parsed.undated, 0);
  assert.deepEqual(GROUPS.slice(-2), ['Existing patients', 'Unclassified']);
});

test('leadTrackerChannel representative snapshot stays unchanged for DN-016', () => {
  const inputs: [string, string, string][] = [
    ['Paid', 'Google', ''], ['', '', ''], ['', '', 'WhatsApp'],
    ['Lead form', 'Google', ''], ['', '', 'ADS WhatsApp'],
    ['Facebook', 'WhatsApp', ''], ['Instagram', 'Instagram', ''],
    ['Website inquiry', '', ''], ['', '', 'Website'],
    ['', 'Walk-in', ''], ['Walk in', '', ''], ['', 'Telephone', ''], ['Redirect call', '', ''],
    ['Organic leads', 'Instagram', ''], ['Organic leads', 'Facebook', ''],
    ['WhatsApp', '', ''], ['', 'WhatsApp', ''], ['', 'Zavis', ''], ['Zavis', 'Google', ''],
  ];
  assert.deepEqual(inputs.map((args) => leadTrackerChannel(...args)), [
    'whatsapp', 'whatsapp', 'whatsapp', 'paid-social', 'paid-social', 'paid-social', 'paid-social',
    'website', 'website', 'direct-walkin', 'direct-walkin', 'direct-walkin', 'direct-walkin',
    'social-organic', 'social-organic', 'whatsapp', 'whatsapp', 'whatsapp', 'whatsapp',
  ]);
  assert.deepEqual(inputs.map((args) => performanceChannel(...args)), [
    null, null, null, 'paid-social', 'paid-social', 'paid-social', 'paid-social',
    'website', 'website', 'direct-walkin', 'direct-walkin', 'direct-walkin', 'direct-walkin',
    'social-organic', 'social-organic', 'whatsapp', 'whatsapp', 'whatsapp', null,
  ]);
});

test('performance classifier preserves existing tag coverage, field scope and precedence', () => {
  for (const rule of TAG_RULES) {
    for (const keyword of rule.keywords) {
      assert.equal(performanceChannel('Lead form', 'WhatsApp', '', keyword.toUpperCase()), rule.channel, keyword);
    }
  }
  assert.equal(performanceChannel('Patient referral', 'WhatsApp', ''), 'patient-referral');
  assert.equal(performanceChannel('', 'WhatsApp', 'Google ads'), 'paid-search');
  assert.equal(performanceChannel('Lead form', 'WhatsApp', '', 'Walk-in and Smile Club'), 'partnership');
  assert.equal(performanceChannel('Lead form', 'Walk-in', ''), 'paid-social');
  assert.equal(performanceChannel('Paid', 'Google ads', ''), null); // Inquiry Platform was never tag-scanned.
});

test('billing-file totals count distinct non-cancelled files per clinic and window while preserving unavailable splits', () => {
  const bill = (mr: string, day: string, center = 'Dental Nation', status = '') => ({ bill_date: day, amount: 100, data: { mr_no: mr, center_name: center, bill_status: status } });
  const patients = patientSplits([
    bill('DN-SYN-A', '2026-09-01'), bill('DN-SYN-A', '2026-10-11'), bill(' DN-SYN-A ', '2026-10-11'),
    bill('DN-SYN-B', '2026-10-11'), bill('DNJ-SYN-C', '2026-10-11'),
    bill('DN-SYN-D', '2026-10-11', 'Dental Nation', 'CANCELLED'), bill('', '2026-10-11'),
    bill('DN-SYN-FUTURE', '2026-10-12'),
    bill('DNJ-SYN-C', '2026-10-11', 'Dr Tosun'), bill('DNJ-SYN-T', '2026-10-11', 'Dr Tosun'),
    bill('DNJ-SYN-T', '2026-10-11', 'Dr Tosun'), bill('DNJ-SYN-OLD', '2026-10-10', 'Dr Tosun'),
    bill('DNJ-SYN-CANCELLED', '2026-10-11', 'Dr Tosun', 'cancelled'),
  ], '2026-10-11', '2026-10-11');
  assert.deepEqual(patients.map((p) => [p.clinic, p.total, p.new, p.existing, p.unclassified]), [
    ['Al Wasl', 3, 1, 1, 1], ['Dr Tosun', 2, null, null, null], ['Al Maher', null, null, null, null],
  ]);
});
