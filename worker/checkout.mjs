// Market access near Óvalo Barrantes, from the MTC location table (UTM 18S).
const origin = { lat: -12.015498, lng: -76.818739 };
const baseCents = 700;
const includedMeters = 4500;
const extraCentsPerKm = 110;
const radiusMeters = 45000;
const quoteValidity = 15 * 60 * 1000;
const paymentRoot = 'https://api.mercadopago.com/v1/orders';
const shopOrigin = 'https://miaro-cacao.alfredbazan6.workers.dev';
const merchantEmail = 'alfredbaza6@gmail.com';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

class CheckoutError extends Error {
  constructor(code, status) {
    super(code);
    this.status = status;
  }
}

function fail(code, status) {
  throw new CheckoutError(code, status);
}

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function asset(path) {
  const file = webFiles[path === '/' ? '/index.html' : path];
  if (!file) return new Response('Not found', { status: 404 });
  return new Response(fromToken(file[1]), { headers: {
    'Content-Type': file[0],
    'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=86400' : 'no-cache',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Content-Type-Options': 'nosniff'
  } });
}

async function payload(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) fail('bad_request', 415);
  const body = await request.text();
  if (body.length > 9000) fail('bad_request', 413);
  try { return JSON.parse(body); } catch { return fail('bad_request', 400); }
}

function linearMeters(a, b) {
  const radians = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * radians / 2) ** 2
    + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin((b.lng - a.lng) * radians / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

function priceDelivery(meters) {
  return baseCents + Math.round(Math.max(0, meters - includedMeters) * extraCentsPerKm / 1000);
}

async function deliveryQuote(db, body) {
  const { lat, lng } = body ?? {};
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) fail('bad_pin', 400);
  if (lat < -12.46 || lat > -11.62 || lng < -77.22 || lng > -76.55) fail('out_of_area', 422);
  const meters = Math.round(linearMeters(origin, { lat, lng }));
  if (meters > radiusMeters) fail('out_of_area', 422);
  const id = crypto.randomUUID();
  const cents = priceDelivery(meters);
  const expires = Date.now() + quoteValidity;
  if (db) {
    await db.batch([
      db.prepare('DELETE FROM delivery_quotes WHERE expires <= ?').bind(Date.now()),
      db.prepare('INSERT INTO delivery_quotes (id, lat, lng, meters, cents, expires) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(id, lat, lng, meters, cents, expires)
    ]);
  }
  return { id, meters, cents, expires, validFor: Math.max(0, expires - Date.now()) };
}

function itemsFrom(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > Object.keys(checkoutPrices).length) fail('bad_cart', 400);
  const seen = new Set();
  return input.map((row) => {
    const [id, quantity] = Array.isArray(row) ? row : [];
    if (typeof id !== 'string' || !Object.hasOwn(checkoutPrices, id) || seen.has(id)
        || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) fail('bad_cart', 400);
    seen.add(id);
    return { id, quantity, ...checkoutPrices[id] };
  });
}

function detailsFrom(input) {
  const fields = { name: 90, phone: 24, email: 160, district: 100, address: 160, reference: 220 };
  const data = {};
  for (const [key, limit] of Object.entries(fields)) {
    const value = typeof input?.[key] === 'string' ? input[key].trim() : '';
    if (!value || value.length > limit) fail('bad_details', 400);
    data[key] = value;
  }
  const deliveryDate = typeof input?.deliveryDate === 'string' ? input.deliveryDate.trim() : '';
  const deliveryTime = typeof input?.deliveryTime === 'string' ? input.deliveryTime.trim() : '';
  if (deliveryDate && /^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) data.deliveryDate = deliveryDate;
  if (deliveryTime && /^\d{2}:\d{2}$/.test(deliveryTime)) data.deliveryTime = deliveryTime;
  if (!/^[+()\d .-]+$/.test(data.phone) || !/^\d{8,15}$/.test(data.phone.replace(/\D/g, ''))
      || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) fail('bad_details', 400);
  return data;
}

function peso(cents) { return (cents / 100).toFixed(2); }

async function mp(env, path = '', init = {}) {
  const response = await fetch(paymentRoot + path, {
    ...init, headers: { accept: 'application/json', 'Content-Type': 'application/json',
      Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN, ...init.headers },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) fail('provider_error', 502);
  return response.json();
}

function providerUrl(url) {
  try { const parsed = new URL(url); return parsed.protocol === 'https:' && parsed.hostname === 'www.mercadopago.com.pe' && !parsed.username && !parsed.password; }
  catch { return false; }
}

async function orderKey(key) {
  if (typeof key !== 'string' || !uuid.test(key)) fail('bad_request', 400);
  const hashed = await crypto.subtle.digest('SHA-256', encoder.encode(key));
  return Array.from(new Uint8Array(hashed), (value) => value.toString(16).padStart(2, '0')).join('');
}

async function newOrder(env, body, host) {
  if (!env.MP_ACCESS_TOKEN) fail('payments_unavailable', 503);
  const key = await orderKey(body?.key);
  let row = await env.DB.prepare('SELECT * FROM checkout_orders WHERE id = ?').bind(key).first();
  if (!row) {
    const items = itemsFrom(body.items);
    const details = detailsFrom(body.details);
    if (typeof body.quoteId !== 'string' || !uuid.test(body.quoteId)) fail('quote_expired', 409);
    const quote = await env.DB.prepare('SELECT * FROM delivery_quotes WHERE id = ? AND expires > ?').bind(body.quoteId, Date.now()).first();
    if (!quote) fail('quote_expired', 409);
    const total = items.reduce((sum, item) => sum + item.quantity * item.cents, quote.cents);
    Object.assign(details, { lat: quote.lat, lng: quote.lng });
    await env.DB.prepare('INSERT INTO checkout_orders (id, reference, details, items, shipping, total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
      .bind(key, 'MIARO-' + key.slice(0, 10).toUpperCase(), JSON.stringify(details), JSON.stringify(items), quote.cents, total, Date.now()).run();
    row = await env.DB.prepare('SELECT * FROM checkout_orders WHERE id = ?').bind(key).first();
  }
  if (row.checkout_url) return { url: row.checkout_url, total: row.total };
  const returnUrl = new URL('/', host);
  returnUrl.searchParams.set('receipt', body.key);
  if (body.lang === 'en') returnUrl.searchParams.set('lang', 'en');
  const items = JSON.parse(row.items).map((item) => ({
    external_code: item.id, title: item.title + ' · ' + item.grams + ' g', quantity: item.quantity, unit_price: peso(item.cents)
  }));
  items.push({ external_code: 'delivery-lima', title: 'Entrega en Lima', quantity: 1, unit_price: peso(row.shipping) });
  const returnPage = returnUrl.href;
  const order = await mp(env, '', { method: 'POST', headers: { 'X-Idempotency-Key': body.key }, body: JSON.stringify({
    type: 'online', processing_mode: 'manual', capture_mode: 'automatic', expiration_time: 'PT30M',
    external_reference: row.reference, total_amount: peso(row.total),
    payer: { email: JSON.parse(row.details).email }, items,
    config: { online: { success_url: returnPage, failure_url: returnPage, pending_url: returnPage, auto_return: 'all' } }
  }) });
  if (!providerUrl(order.checkout_url) || !/^ORD[A-Z0-9]+$/.test(order.id) || order.currency !== 'PEN'
      || order.external_reference !== row.reference || Number(order.total_amount) !== row.total / 100) fail('provider_error', 502);
  await env.DB.prepare('UPDATE checkout_orders SET provider_id = ?, checkout_url = ? WHERE id = ? AND provider_id IS NULL')
    .bind(order.id, order.checkout_url, key).run();
  return { url: order.checkout_url, total: row.total };
}

async function sendEmail(env, to, subject, text) {
  if (!env.RESEND_API_KEY) return;
  const from = env.EMAIL_FROM || 'Miaro Cacao <onboarding@resend.dev>';
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.RESEND_API_KEY },
    body: JSON.stringify({ from, to: [to], subject, text }),
    signal: AbortSignal.timeout(8000)
  });
}

async function notifyOrderPaid(env, row) {
  try {
    const details = JSON.parse(row.details);
    const items = JSON.parse(row.items);
    const itemLines = items.map((i) => `• ${i.quantity} × ${i.title} (${i.grams} g) — S/ ${peso(i.cents * i.quantity)}`).join('\n');
    const scheduleLine = details.deliveryDate
      ? `Fecha y hora elegida: ${details.deliveryDate}${details.deliveryTime ? ' · ' + details.deliveryTime + ' (Lima)' : ''}`
      : 'Fecha y hora: Por coordinar';
    const mapLine = details.lat && details.lng ? `Ubicación en mapa: https://www.google.com/maps?q=${details.lat},${details.lng}` : '';
    const adminBody = [
      `Nuevo pedido pagado: ${row.reference}`,
      '',
      itemLines,
      '',
      `Envío: S/ ${peso(row.shipping)}`,
      `Total pagado: S/ ${peso(row.total)}`,
      '',
      `Cliente: ${details.name}`,
      `Teléfono: ${details.phone}`,
      `Correo: ${details.email}`,
      `Dirección: ${details.address}, ${details.district}`,
      `Referencia: ${details.reference}`,
      scheduleLine,
      mapLine
    ].filter(Boolean).join('\n');

    const customerBody = [
      `¡Hola ${details.name}!`,
      '',
      `Hemos recibido tu pago para el pedido ${row.reference} en Miaro Cacao.`,
      '',
      'Resumen de tu pedido:',
      itemLines,
      `Envío: S/ ${peso(row.shipping)}`,
      `Total pagado: S/ ${peso(row.total)}`,
      '',
      `Dirección de entrega: ${details.address}, ${details.district}`,
      scheduleLine,
      '',
      'Gracias por elegir Miaro · Cacao artesanal de Chanchamayo.'
    ].join('\n');

    await Promise.allSettled([
      sendEmail(env, env.MERCHANT_EMAIL || merchantEmail, `Nuevo pedido pagado · ${row.reference}`, adminBody),
      sendEmail(env, details.email, `Confirmación de tu pedido Miaro · ${row.reference}`, customerBody)
    ]);
  } catch (err) {
    console.error('Email notification error', err?.name);
  }
}

async function syncReceipt(env, row) {
  if (!row.provider_id || !env.MP_ACCESS_TOKEN) return row;
  const order = await mp(env, '/' + encodeURIComponent(row.provider_id));
  if (order.id !== row.provider_id || order.external_reference !== row.reference
      || order.currency !== 'PEN' || Number(order.total_amount) !== row.total / 100) fail('provider_error', 502);
  let state = 'pending';
  if (order.status === 'processed' && order.status_detail === 'accredited' && Number(order.total_paid_amount) === row.total / 100) state = 'paid';
  if (['failed', 'canceled', 'expired'].includes(order.status)) state = 'rejected';
  if (['refunded', 'charged_back'].includes(order.status)) state = 'refunded';
  const updated = Date.parse(order.last_updated_date);
  const paidOn = state === 'paid' ? row.paid_on ?? limaClock(Number.isFinite(updated) && updated <= Date.now() ? new Date(updated) : new Date()).date : null;
  await env.DB.prepare('UPDATE checkout_orders SET state = ?, paid_on = ? WHERE id = ?').bind(state, paidOn, row.id).run();
  if (state === 'paid' && row.state !== 'paid') {
    await notifyOrderPaid(env, { ...row, state, paid_on: paidOn });
  }
  return { ...row, state, paid_on: paidOn };
}

async function receipt(env, body) {
  const key = await orderKey(body?.key);
  const order = await env.DB.prepare('SELECT * FROM checkout_orders WHERE id = ?').bind(key).first();
  if (!order) fail('receipt_missing', 404);
  const live = await syncReceipt(env, order);
  return { state: live.state, order: live.reference, total: live.total, paid: live.paid_on,
    resume: live.state === 'pending' ? live.checkout_url : null,
    delivery: live.state === 'paid' ? JSON.parse(live.details) : null };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return asset(url.pathname);
    }
    try {
      if (request.method === 'GET' && url.pathname === '/api/shop') return json({ payments: Boolean(env.DB && env.MP_ACCESS_TOKEN) });
      if (request.method !== 'POST') return json({ error: 'not_found' }, 404);
      const caller = request.headers.get('origin');
      if (caller && caller !== url.origin && caller !== (env.SHOP_ORIGIN ?? shopOrigin)) fail('bad_request', 403);
      const data = await payload(request);
      if (url.pathname === '/api/quote') return json(await deliveryQuote(env.DB, data));
      if (!env.DB) fail('service_unavailable', 503);
      if (url.pathname === '/api/order') return json(await newOrder(env, data, env.SHOP_ORIGIN ?? shopOrigin));
      if (url.pathname === '/api/receipt') return json(await receipt(env, data));
      return json({ error: 'not_found' }, 404);
    } catch (error) {
      if (error instanceof CheckoutError) return json({ error: error.message }, error.status);
      console.error('Checkout error', error?.name);
      return json({ error: 'service_unavailable' }, 503);
    }
  }
};
