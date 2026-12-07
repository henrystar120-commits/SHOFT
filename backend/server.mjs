import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(process.env.SHOFT_DATA_DIR || path.join(ROOT, 'data'));
const DB_FILE = path.join(DATA_DIR, 'shoft-db.json');
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';
const WEB_ORIGIN = process.env.SHOFT_WEB_ORIGIN || 'http://localhost:8081';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14;
const COMMISSION_RATE = 0.03;
const MAX_BODY = 1024 * 1024;
const sessions = new Map();
const attempts = new Map();
let writeQueue = Promise.resolve();

const emptyDb = () => ({ version: 1, users: [], stores: [], products: [], orders: [], ledger: [] });
const now = () => new Date().toISOString();
const id = (prefix) => `${prefix}_${crypto.randomUUID()}`;
const json = (res, status, data) => {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'x-frame-options': 'DENY',
  });
  res.end(JSON.stringify(data));
};
const safeUser = (user) => ({ id: user.id, email: user.email, name: user.name, phone: user.phone || '', role: user.role, createdAt: user.createdAt });
const cleanText = (value, max = 160) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const hashPassword = (password, salt = crypto.randomBytes(16).toString('hex')) => new Promise((resolve, reject) => {
  crypto.scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve({ salt, hash: key.toString('hex') }));
});
const verifyPassword = async (password, record) => {
  const derived = await hashPassword(password, record.salt);
  return crypto.timingSafeEqual(Buffer.from(derived.hash, 'hex'), Buffer.from(record.hash, 'hex'));
};

async function loadDb() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const parsed = JSON.parse(await fs.readFile(DB_FILE, 'utf8'));
    for (const key of Object.keys(emptyDb())) if (!Array.isArray(parsed[key]) && key !== 'version') parsed[key] = [];
    return { ...emptyDb(), ...parsed };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const initial = emptyDb();
    await fs.writeFile(DB_FILE, JSON.stringify(initial, null, 2), { mode: 0o600 });
    return initial;
  }
}
let db = await loadDb();
async function persist() {
  writeQueue = writeQueue.then(async () => {
    const temp = `${DB_FILE}.${process.pid}.tmp`;
    await fs.writeFile(temp, JSON.stringify(db, null, 2), { mode: 0o600 });
    await fs.rename(temp, DB_FILE);
  });
  return writeQueue;
}
function getSession(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) { sessions.delete(token); return null; }
  const user = db.users.find((item) => item.id === session.userId);
  return user ? { token, user } : null;
}
function rateLimit(req) {
  const key = `${req.socket.remoteAddress || 'unknown'}:${req.url?.split('?')[0]}`;
  const current = attempts.get(key) || { count: 0, resetAt: Date.now() + 60_000 };
  if (current.resetAt < Date.now()) { current.count = 0; current.resetAt = Date.now() + 60_000; }
  current.count += 1;
  attempts.set(key, current);
  return current.count <= 60;
}
async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw Object.assign(new Error('Corps de requête trop volumineux.'), { status: 413 });
  }
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw Object.assign(new Error('JSON invalide.'), { status: 400 }); }
}
function requireAuth(req, res) {
  const session = getSession(req);
  if (!session) { json(res, 401, { error: 'Authentification requise.' }); return null; }
  return session;
}
function ownedStore(userId) { return db.stores.find((store) => store.ownerId === userId); }
function publicProduct(product) { return { ...product }; }
function makeSlug(name) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'boutique';
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  const origin = req.headers.origin;
  if (origin && origin === WEB_ORIGIN) {
    res.setHeader('access-control-allow-origin', origin);
    res.setHeader('vary', 'Origin');
    res.setHeader('access-control-allow-headers', 'content-type, authorization, x-shoft-webhook-secret');
    res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (!rateLimit(req)) return json(res, 429, { error: 'Trop de requêtes. Réessaie dans une minute.' });
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const route = `${req.method} ${url.pathname}`;
  try {
    if (route === 'GET /' || route === 'GET /health') return json(res, 200, { ok: true, service: 'SHOFT API', version: 1, health: '/health', timestamp: now() });

    if (route === 'POST /api/auth/register') {
      const input = await body(req);
      const name = cleanText(input.name, 80);
      const email = cleanText(input.email, 180).toLowerCase();
      const password = typeof input.password === 'string' ? input.password : '';
      if (name.length < 2 || !isEmail(email) || password.length < 10 || password.length > 200) return json(res, 400, { error: 'Nom, e-mail valide et mot de passe de 10 caractères minimum requis.' });
      if (db.users.some((user) => user.email === email)) return json(res, 409, { error: 'Cette adresse e-mail est déjà utilisée.' });
      const credentials = await hashPassword(password);
      const role = input.accountType === 'buyer' ? 'buyer' : 'merchant';
      const user = { id: id('usr'), name, email, password: credentials, role, phone: cleanText(input.phone, 32), createdAt: now(), updatedAt: now() };
      const store = role === 'merchant' ? { id: id('sto'), ownerId: user.id, name: `${name} — Boutique`, slug: `${makeSlug(name)}-${crypto.randomBytes(3).toString('hex')}`, description: '', status: 'draft', currency: 'XAF', createdAt: now(), updatedAt: now() } : null;
      db.users.push(user); if (store) db.stores.push(store); await persist();
      const token = crypto.randomBytes(32).toString('base64url');
      sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
      return json(res, 201, { user: safeUser(user), store, token, expiresIn: SESSION_TTL_MS });
    }

    if (route === 'POST /api/auth/login') {
      const input = await body(req);
      const email = cleanText(input.email, 180).toLowerCase();
      const user = db.users.find((item) => item.email === email);
      if (!user || !(await verifyPassword(String(input.password || ''), user.password))) return json(res, 401, { error: 'Identifiants incorrects.' });
      const token = crypto.randomBytes(32).toString('base64url');
      sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
      return json(res, 200, { user: safeUser(user), store: ownedStore(user.id) || null, token, expiresIn: SESSION_TTL_MS });
    }

    if (route === 'POST /api/auth/logout') {
      const session = getSession(req);
      if (session) sessions.delete(session.token);
      return json(res, 200, { ok: true });
    }
    if (route === 'GET /api/auth/me') {
      const session = requireAuth(req, res); if (!session) return;
      return json(res, 200, { user: safeUser(session.user), store: ownedStore(session.user.id) || null });
    }

    if (route === 'PATCH /api/auth/profile') {
      const session = requireAuth(req, res); if (!session) return;
      const input = await body(req);
      const name = input.name === undefined ? session.user.name : cleanText(input.name, 80);
      const email = input.email === undefined ? session.user.email : cleanText(input.email, 180).toLowerCase();
      const phone = input.phone === undefined ? (session.user.phone || '') : cleanText(input.phone, 32);
      if (name.length < 2 || !isEmail(email)) return json(res, 400, { error: 'Nom et adresse e-mail valides requis.' });
      if (db.users.some((user) => user.id !== session.user.id && user.email === email)) return json(res, 409, { error: 'Cette adresse e-mail est déjà utilisée.' });
      session.user.name = name; session.user.email = email; session.user.phone = phone; session.user.updatedAt = now();
      await persist();
      return json(res, 200, { user: safeUser(session.user) });
    }

    if (route === 'POST /api/auth/change-password') {
      const session = requireAuth(req, res); if (!session) return;
      const input = await body(req);
      const currentPassword = String(input.currentPassword || '');
      const newPassword = String(input.newPassword || '');
      if (!(await verifyPassword(currentPassword, session.user.password))) return json(res, 400, { error: 'Mot de passe actuel incorrect.' });
      if (newPassword.length < 10 || newPassword.length > 200) return json(res, 400, { error: 'Le nouveau mot de passe doit contenir au moins 10 caractères.' });
      session.user.password = await hashPassword(newPassword); session.user.updatedAt = now();
      await persist();
      return json(res, 200, { ok: true });
    }

    if (route === 'GET /api/store') {
      const session = requireAuth(req, res); if (!session) return;
      return json(res, 200, { store: ownedStore(session.user.id) || null });
    }
    if (route === 'PUT /api/store') {
      const session = requireAuth(req, res); if (!session) return;
      const input = await body(req);
      const store = ownedStore(session.user.id);
      if (!store) return json(res, 404, { error: 'Boutique introuvable.' });
      const name = cleanText(input.name, 80);
      if (name.length < 2) return json(res, 400, { error: 'Le nom de boutique doit contenir au moins 2 caractères.' });
      store.name = name; store.description = cleanText(input.description, 500); store.updatedAt = now();
      await persist(); return json(res, 200, { store });
    }

    if (route === 'GET /api/public/products') {
      const products = db.products
        .filter((product) => product.status === 'active' && db.stores.some((store) => store.id === product.storeId))
        .map((product) => {
          const store = db.stores.find((item) => item.id === product.storeId);
          return {
            ...product,
            seller: store?.name || 'Boutique',
            location: store?.location || 'Gabon',
            category: product.category || 'Accessoires',
            emoji: '□',
            rating: 0,
            reviews: 0
          };
        });
      return json(res, 200, { products });
    }

    if (route === 'GET /api/public/stores') {
      const activeStoreIds = new Set(
        db.products.filter((product) => product.status === 'active').map((product) => product.storeId)
      );
      const stores = db.stores
        .filter((store) => activeStoreIds.has(store.id))
        .map((store) => ({
          name: store.name,
          initials: store.name.slice(0, 2).toUpperCase(),
          category: 'Boutique',
          rating: '—',
          location: store.location || 'Gabon'
        }));
      return json(res, 200, { stores });
    }
    if (req.method === 'DELETE' && route.startsWith('DELETE /api/products/')) {
      const session = requireAuth(req, res); if (!session) return;
      const productId = route.slice('DELETE /api/products/'.length);
      const store = ownedStore(session.user.id);
      if (!store) return json(res, 404, { error: 'Boutique introuvable.' });
      const index = db.products.findIndex(p => p.id === productId && p.storeId === store.id);
      if (index < 0) return json(res, 404, { error: 'Produit introuvable ou accès refusé.' });
      db.products.splice(index, 1);
      await persist();
      return json(res, 200, { ok: true });
    }
    if (route === 'GET /api/products') {
      const session = requireAuth(req, res); if (!session) return;
      const store = ownedStore(session.user.id);
      return json(res, 200, { products: db.products.filter((product) => product.storeId === store?.id).map(publicProduct) });
    }
    if (route === 'POST /api/products') {
      const session = requireAuth(req, res); if (!session) return;
      const store = ownedStore(session.user.id); if (!store) return json(res, 404, { error: 'Boutique introuvable.' });
      const input = await body(req);
      const name = cleanText(input.name, 120); const description = cleanText(input.description, 1000);
      const price = Number(input.price); const stock = Number(input.stock);
      if (name.length < 2 || !Number.isSafeInteger(price) || price < 1 || price > 1_000_000_000 || !Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000) return json(res, 400, { error: 'Nom, prix entier positif et stock entier valide requis.' });
      const product = { id: id('prd'), storeId: store.id, name, description, price, stock, status: 'active', createdAt: now(), updatedAt: now() };
      db.products.push(product); await persist(); return json(res, 201, { product });
    }
    const productMatch = url.pathname.match(/^\/api\/products\/([\w-]+)$/);
    if (productMatch && ['PATCH', 'DELETE'].includes(req.method)) {
      const session = requireAuth(req, res); if (!session) return;
      const store = ownedStore(session.user.id);
      const product = db.products.find((item) => item.id === productMatch[1] && item.storeId === store?.id);
      if (!product) return json(res, 404, { error: 'Produit introuvable.' });
      if (req.method === 'DELETE') { db.products = db.products.filter((item) => item.id !== product.id); await persist(); return json(res, 200, { ok: true }); }
      const input = await body(req);
      if (input.name !== undefined) product.name = cleanText(input.name, 120);
      if (input.description !== undefined) product.description = cleanText(input.description, 1000);
      if (input.price !== undefined && Number.isSafeInteger(Number(input.price)) && Number(input.price) > 0) product.price = Number(input.price);
      if (input.stock !== undefined && Number.isSafeInteger(Number(input.stock)) && Number(input.stock) >= 0) product.stock = Number(input.stock);
      product.updatedAt = now(); await persist(); return json(res, 200, { product });
    }

    if (route === 'GET /api/orders') {
      const session = requireAuth(req, res); if (!session) return;
      const store = ownedStore(session.user.id);
      const orders = db.orders
        .filter((order) => order.customerId === session.user.id || (store && order.storeId === store.id))
        .map((order) => ({
          ...order,
          role: order.customerId === session.user.id ? 'buyer' : 'seller'
        }))
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return json(res, 200, { orders });
    }

    if (route === 'POST /api/orders') {
      const session = requireAuth(req, res); if (!session) return;
      const input = await body(req);

      if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 50) {
        return json(res, 400, { error: 'Le panier doit contenir entre 1 et 50 lignes.' });
      }

      const grouped = new Map();

      for (const line of input.items) {
        const productId = cleanText(line.productId, 120);
        const quantity = Number(line.quantity);

        if (!productId || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
          return json(res, 400, { error: 'Une ligne du panier est invalide.' });
        }

        const product = db.products.find((item) =>
          item.id === productId && item.status === 'active'
        );

        if (!product) {
          return json(res, 400, { error: 'Un produit du panier est indisponible.' });
        }

        const store = db.stores.find((item) => item.id === product.storeId);

        if (!store) {
          return json(res, 400, { error: 'La boutique associée à un produit est introuvable.' });
        }

        const current = grouped.get(store.id) || { store, products: new Map() };
        const previous = current.products.get(product.id);
        const totalQuantity = (previous?.quantity || 0) + quantity;

        if (totalQuantity > 100 || product.stock < totalQuantity) {
          return json(res, 400, { error: 'Stock insuffisant pour : ' + product.name });
        }

        current.products.set(product.id, { product, quantity: totalQuantity });
        grouped.set(store.id, current);
      }

      const createdOrders = [];

      for (const group of grouped.values()) {
        const lines = [];
        let subtotal = 0;

        for (const entry of group.products.values()) {
          const product = entry.product;
          const quantity = entry.quantity;
          const lineTotal = product.price * quantity;

          if (!Number.isSafeInteger(lineTotal)) {
            return json(res, 400, { error: 'Montant de commande invalide.' });
          }

          lines.push({
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            quantity,
            lineTotal
          });

          subtotal += lineTotal;

          if (!Number.isSafeInteger(subtotal)) {
            return json(res, 400, { error: 'Montant total invalide.' });
          }
        }

        const commissionAmount = Math.floor(subtotal * COMMISSION_RATE);

        createdOrders.push({
          id: id('ord'),
          storeId: group.store.id,
          customerId: session.user.id,
          items: lines,
          currency: group.store.currency || 'XAF',
          subtotal,
          commissionRate: COMMISSION_RATE,
          commissionAmount,
          sellerNet: subtotal - commissionAmount,
          status: 'pending_payment',
          paymentStatus: 'unpaid',
          createdAt: now(),
          updatedAt: now()
        });
      }

      db.orders.push(...createdOrders);
      await persist();

      return json(res, 201, {
        orders: createdOrders,
        order: createdOrders.length === 1 ? createdOrders[0] : null,
        message: 'Commandes enregistrées en attente. Aucun paiement ni débit effectué.'
      });
    }
    if (route === 'GET /api/finance/summary') {
      const session = requireAuth(req, res); if (!session) return;
      const store = ownedStore(session.user.id);
      const entries = db.ledger.filter((entry) => entry.storeId === store?.id);
      const totals = entries.reduce((acc, entry) => { if (entry.type === 'sale_net') acc.available += entry.amount; if (entry.type === 'commission') acc.commission += entry.amount; if (entry.type === 'refund') acc.refunds += entry.amount; return acc; }, { available: 0, commission: 0, refunds: 0 });
      return json(res, 200, { currency: store?.currency || 'XAF', totals, ledger: entries, disclaimer: 'Les montants proviennent uniquement des événements de paiement confirmés reçus par le serveur. Aucun prestataire de paiement n’est configuré par défaut.' });
    }

    if (route === 'POST /api/payments/checkout') return json(res, 501, { error: 'Prestataire de paiement non configuré. Aucun débit n’est possible.', code: 'PAYMENT_PROVIDER_NOT_CONFIGURED' });

    if (route === 'POST /api/webhooks/payment-confirmed') {
      const secret = process.env.SHOFT_WEBHOOK_SECRET;
      const suppliedSecret = Buffer.from(String(req.headers['x-shoft-webhook-secret'] || ''));
      const expectedSecret = Buffer.from(secret || '');
      if (!secret || suppliedSecret.length !== expectedSecret.length || !crypto.timingSafeEqual(suppliedSecret, expectedSecret)) return json(res, 401, { error: 'Webhook non autorisé.' });
      const input = await body(req); const order = db.orders.find((item) => item.id === input.orderId);
      if (!order) return json(res, 404, { error: 'Commande introuvable.' });
      if (order.paymentStatus === 'paid') return json(res, 200, { ok: true, order, idempotent: true });
      if (input.status !== 'paid' || Number(input.amount) !== order.subtotal || input.currency !== order.currency) return json(res, 400, { error: 'Confirmation de paiement incohérente.' });
      for (const line of order.items) {
        const product = db.products.find((item) => item.id === line.productId);
        if (!product || product.stock < line.quantity) return json(res, 409, { error: 'Stock insuffisant au moment de la confirmation.' });
      }
      for (const line of order.items) { const product = db.products.find((item) => item.id === line.productId); product.stock -= line.quantity; product.updatedAt = now(); }
      order.paymentStatus = 'paid'; order.status = 'paid'; order.paidAt = now(); order.updatedAt = now();
      db.ledger.push({ id: id('led'), storeId: order.storeId, orderId: order.id, type: 'sale_net', amount: order.sellerNet, currency: order.currency, createdAt: now() });
      db.ledger.push({ id: id('led'), storeId: order.storeId, orderId: order.id, type: 'commission', amount: order.commissionAmount, currency: order.currency, createdAt: now() });
      await persist(); return json(res, 200, { ok: true, order });
    }

    return json(res, 404, { error: 'Route introuvable.' });
  } catch (error) {
    console.error('[SHOFT API]', error);
    return json(res, error.status || 500, { error: error.status ? error.message : 'Erreur interne du serveur.' });
  }
});

server.listen(PORT, HOST, () => console.log(`SHOFT API prête sur http://${HOST}:${PORT}`));
