import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { detectHeader, rowKey } from '../lib/credentials/columns';
import { codeMatches, hashCode, newCode } from '../lib/credentials/code';

test('credentials: every column shows under its own heading', () => {
  const head = ['Platform', 'Account / Email / Number', 'Username', 'Password', 'Status', 'Note - Yasamin Access', 'New password'];
  assert.deepEqual(detectHeader(head), { label: 0, columns: head.slice(1).map((name, j) => ({ i: j + 1, name })) });
  assert.equal(detectHeader(['Digital Platform Credentials Tracker']), null, 'title row');
  assert.equal(detectHeader(['TikTok', 'x', 'y', 'z', 'Active', 'Pasword Changed']), null, 'data row');
  assert.equal(detectHeader(['', 'Website', 'Login', 'Password'])!.label, 1);
  assert.equal(rowKey(5, ' Meta Business '), '5:meta business');
});

test('credentials: codes are 6 digits, single request, constant compare', () => {
  for (let i = 0; i < 50; i++) assert.match(newCode(), /^\d{6}$/);
  const h = hashCode('012345', 'req-1', 's');
  assert.ok(codeMatches('012345', 'req-1', 's', h));
  assert.ok(!codeMatches('012345', 'req-2', 's', h), 'bound to its request');
  assert.ok(!codeMatches('12345', 'req-1', 's', h));
  assert.ok(!codeMatches('abcdef', 'req-1', 's', h));
});
