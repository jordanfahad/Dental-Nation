import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { detectColumns, rowKey } from '../lib/credentials/columns';
import { codeMatches, hashCode, newCode } from '../lib/credentials/code';

test('credentials: header columns are recognised', () => {
  assert.deepEqual(detectColumns(['Platform', 'Username / Email', 'Password', 'Link', 'Notes']), { label: 0, username: 1, password: 2, url: 3, notes: 4 });
  assert.deepEqual(detectColumns(['Account', 'Login', 'Pwd']), { label: 0, username: 1, password: 2, url: null, notes: null });
  assert.deepEqual(detectColumns(['Website', 'Username', 'Password']), { label: 0, username: 1, password: 2, url: null, notes: null });
  assert.equal(detectColumns(['Dental Nation logins']), null, 'a title row is not a header');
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
