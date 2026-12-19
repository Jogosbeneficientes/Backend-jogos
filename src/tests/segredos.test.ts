import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requireSecret } from '../config/env';

test('JWT_SECRET is required and must have at least 32 bytes', () => {
  assert.throws(() => requireSecret('JWT_SECRET', undefined), /JWT_SECRET é obrigatório/);
  assert.throws(() => requireSecret('JWT_SECRET', 'short'), /pelo menos 32 bytes/);
  assert.equal(requireSecret('JWT_SECRET', 'a'.repeat(32)), 'a'.repeat(32));
});

test('PIX_WEBHOOK_SECRET is required and cannot fall back to a shared value', () => {
  assert.throws(() => requireSecret('PIX_WEBHOOK_SECRET', undefined), /PIX_WEBHOOK_SECRET é obrigatório/);
  assert.throws(() => requireSecret('PIX_WEBHOOK_SECRET', 'short'), /pelo menos 32 bytes/);
  assert.equal(requireSecret('PIX_WEBHOOK_SECRET', 'b'.repeat(32)), 'b'.repeat(32));
});

test('ADMIN_JWT_SECRET is required and must be separate, high-entropy material', () => {
  assert.throws(() => requireSecret('ADMIN_JWT_SECRET', undefined), /ADMIN_JWT_SECRET é obrigatório/);
  assert.throws(() => requireSecret('ADMIN_JWT_SECRET', 'short'), /pelo menos 32 bytes/);
  assert.equal(requireSecret('ADMIN_JWT_SECRET', 'c'.repeat(32)), 'c'.repeat(32));
});
