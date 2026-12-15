import test from 'node:test';
import assert from 'node:assert/strict';
import { signAdminToken, verifyAdminCredentials, verifyAdminToken } from './auth.ts';

test('verifyAdminCredentials accepts valid admin credentials and rejects wrong password', () => {
  assert.equal(verifyAdminCredentials('admin', 'admin1234'), true);
  assert.equal(verifyAdminCredentials('admin', 'wrongpass'), false);
  assert.equal(verifyAdminCredentials('other', 'admin1234'), false);
  assert.equal(verifyAdminCredentials('', ''), false);
});

test('signAdminToken and verifyAdminToken round-trip and reject tampered tokens', () => {
  const { token, expiresAt } = signAdminToken('admin');
  assert.ok(expiresAt > Date.now());

  const verified = verifyAdminToken(token);
  assert.ok(verified);
  assert.equal(verified?.sub, 'admin');
  assert.equal(verified?.role, 'admin');

  const tampered = token.slice(0, -2) + 'xx';
  assert.equal(verifyAdminToken(tampered), null);
  assert.equal(verifyAdminToken('invalid.token.parts'), null);
});
