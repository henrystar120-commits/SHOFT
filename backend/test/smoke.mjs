import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir = await mkdtemp(path.join(os.tmpdir(), 'shoft-api-'));
const port = 43179 + Math.floor(Math.random() * 1000);
const child = spawn(process.execPath, ['backend/server.mjs'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', SHOFT_DATA_DIR: dir, SHOFT_WEB_ORIGIN: 'http://localhost:8081', SHOFT_WEBHOOK_SECRET: 'test-secret' },
  stdio: 'ignore',
});
const base = `http://127.0.0.1:${port}`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function request(route, options = {}, token) {
  return fetch(`${base}${route}`, { ...options, headers: { ...(options.body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } });
}
try {
  let ready = false;
  for (let i = 0; i < 50; i++) { try { if ((await request('/health')).ok) { ready = true; break; } } catch {} await wait(100); }
  assert.equal(ready, true, 'API démarrée');
  const root = await request('/');
  assert.equal(root.status, 200, 'Route racine disponible');
  assert.equal((await root.json()).ok, true, 'État API OK');
  const register = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Marchand Test', email: 'test@shoft.local', password: 'motdepasse-solide-123' }) });
  assert.equal(register.status, 201);
  const account = await register.json(); const token = account.token;
  const productResponse = await request('/api/products', { method: 'POST', body: JSON.stringify({ name: 'Produit test', price: 10000, stock: 5 }) }, token);
  assert.equal(productResponse.status, 201);
  const product = (await productResponse.json()).product;
  const orderResponse = await request('/api/orders', { method: 'POST', body: JSON.stringify({ items: [{ productId: product.id, quantity: 2 }] }) }, token);
  assert.equal(orderResponse.status, 201);
  const order = (await orderResponse.json()).order;
  assert.equal(order.status, 'pending_payment');
  assert.equal(order.commissionAmount, 600);
  const before = await (await request('/api/finance/summary', {}, token)).json();
  assert.equal(before.totals.available, 0);
  const paid = await request('/api/webhooks/payment-confirmed', { method: 'POST', headers: { 'x-shoft-webhook-secret': 'test-secret' }, body: JSON.stringify({ orderId: order.id, status: 'paid', amount: 20000, currency: 'XAF' }) });
  assert.equal(paid.status, 200);
  const after = await (await request('/api/finance/summary', {}, token)).json();
  assert.equal(after.totals.available, 19400);
  assert.equal(after.totals.commission, 600);
  const repeat = await request('/api/webhooks/payment-confirmed', { method: 'POST', headers: { 'x-shoft-webhook-secret': 'test-secret' }, body: JSON.stringify({ orderId: order.id, status: 'paid', amount: 20000, currency: 'XAF' }) });
  assert.equal((await repeat.json()).idempotent, true);
  console.log('SHOFT API smoke test: OK (auth, produit, commande, commission, journal, idempotence)');
} finally {
  child.kill('SIGTERM');
  await rm(dir, { recursive: true, force: true });
}
