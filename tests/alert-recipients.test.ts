import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { applyOverrides, cleanLists } from '../lib/alerts/recipients';
import { ALL_ALERTS, namesOf, recipientsLine } from '../lib/alerts/registry';
import { resolveRecipients } from '../lib/alerts/delivery';

test('recipients: known people and email addresses are accepted, bad entries refused', () => {
  const ok = cleanLists({ to: [' akbar ', 'New.Person@Example.invalid'], cc: ['gautam', ''] });
  assert.deepEqual(ok, { ok: true, lists: { to: ['akbar', 'new.person@example.invalid'], cc: ['gautam'] } });
  assert.equal(cleanLists({ to: ['not an email'], cc: [] }).ok, false);
  assert.equal(cleanLists({ to: [], cc: ['akbar'] }).ok, false, 'To cannot be empty');
  assert.equal(cleanLists({ to: ['akbar'], cc: ['akbar'] }).ok, false, 'no one twice');
});

test('recipients: a saved row replaces the default; no row or a bad row keeps it', () => {
  const rows = [
    { kind: 'am:snapshot', to_list: ['shadi', 'luvi', 'gautam'], cc_list: ['x@example.invalid'] },
    { kind: 'am:gbp-daily', to_list: [], cc_list: [] },
  ];
  const out = applyOverrides(ALL_ALERTS, rows);
  const snap = out.find((a) => a.kind === 'am:snapshot')!;
  assert.deepEqual([snap.to, snap.cc], [['shadi', 'luvi', 'gautam'], ['x@example.invalid']]);
  assert.deepEqual(out.find((a) => a.kind === 'am:gbp-daily')!.to, ALL_ALERTS.find((a) => a.kind === 'am:gbp-daily')!.to);
  assert.equal(out.length, ALL_ALERTS.length);
  assert.equal(recipientsLine(snap), 'To Ms Shadi, Dr Luvi and Gautam; copied to x@example.invalid.');
  assert.equal(namesOf(['akbar']), 'Mr Akbar');
});

test('recipients: typed addresses are sent to as they are', () => {
  const address = (w: string) => (w.includes('@') ? w : `${w}@example.invalid`);
  assert.deepEqual(resolveRecipients({ to: ['akbar', 'y@example.invalid'], cc: [] }, address), { to: ['akbar@example.invalid', 'y@example.invalid'], cc: [] });
});
