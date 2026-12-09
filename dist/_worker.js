const checkoutPrices = {
  'tostado-sin-pelar-1000': { title: 'Cacao tostado sin pelar', grams: 1000, cents: 3000 },
  'tostado-sin-pelar-5000': { title: 'Cacao tostado sin pelar', grams: 5000, cents: 15000 },
  'tostado-sin-pelar-10000': { title: 'Cacao tostado sin pelar', grams: 10000, cents: 30000 },
  'nibs-50': { title: 'Nibs de cacao', grams: 50, cents: 500 },
  'nibs-250': { title: 'Nibs de cacao', grams: 250, cents: 1200 },
  'nibs-500': { title: 'Nibs de cacao', grams: 500, cents: 2200 },
  'nibs-1000': { title: 'Nibs de cacao', grams: 1000, cents: 3800 },
  'nibs-5000': { title: 'Nibs de cacao', grams: 5000, cents: 19000 },
  'pasta-100': { title: 'Pasta de cacao 100 %', grams: 100, cents: 800 },
  'pasta-200': { title: 'Pasta de cacao 100 %', grams: 200, cents: 1400 },
  'cascarilla-500': { title: 'Cascarilla de cacao', grams: 500, cents: 500 },
  'cascarilla-1000': { title: 'Cascarilla de cacao', grams: 1000, cents: 800 }
};

const origin = { lat: -12.015498, lng: -76.818739 };
const minCents = 500;
const centsPerKm = 100;
const radiusMeters = 45000;
const quoteValidity = 15 * 60 * 1000;
const merchantEmail = 'alfredbazan6@gmail.com';
const defaultAdminPin = 'miaro2026';

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function peso(cents) {
  return (Number(cents || 0) / 100).toFixed(2);
}

function linearMeters(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

function priceDelivery(meters) {
  return Math.max(minCents, Math.round(meters * centsPerKm / 1000));
}

async function sendResendEmail(env, to, subject, html, text) {
  if (!env.RESEND_API_KEY) return { sent: false, reason: 'missing_key' };
  const from = env.EMAIL_FROM || 'Miaro Cacao <onboarding@resend.dev>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + env.RESEND_API_KEY
      },
      body: JSON.stringify({ from, to: Array.isArray(to) ? to : [to], subject, html, text }),
      signal: AbortSignal.timeout(9000)
    });
    const data = await res.json().catch(() => ({}));
    return { sent: res.ok, status: res.status, id: data.id || null, error: res.ok ? null : data.message || res.statusText };
  } catch (err) {
    return { sent: false, error: err?.message || 'network_error' };
  }
}

function formatItemsHtml(items) {
  return items.map((i) => `<li><strong>${i.quantity} × ${i.title}</strong> (${i.grams >= 1000 ? i.grams / 1000 + ' kg' : i.grams + ' g'}) — S/ ${peso(i.cents * i.quantity)}</li>`).join('');
}

function formatItemsText(items) {
  return items.map((i) => `• ${i.quantity} × ${i.title} (${i.grams >= 1000 ? i.grams / 1000 + ' kg' : i.grams + ' g'}) — S/ ${peso(i.cents * i.quantity)}`).join('\n');
}

function emailShell(title, bodyHtml) {
  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;background:#faf6ee;border:1px solid #e4dccb;border-radius:14px;overflow:hidden;color:#1d241c">
    <div style="background:#13281c;color:#f5e2b8;padding:20px 24px">
      <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.85">Miaro · Cacao Artesanal de Chanchamayo</div>
      <h1 style="margin:6px 0 0;font-size:21px;color:#ffffff">${title}</h1>
    </div>
    <div style="padding:22px 24px;line-height:1.55;font-size:15px">${bodyHtml}</div>
    <div style="padding:14px 24px;background:#edf2e8;font-size:12px;color:#4e5749;text-align:center">
      Miaro Cacao · San José de Anapiari, Chanchamayo, Perú · WhatsApp +51 916 262 868
    </div>
  </div>`;
}

async function handleQuote(body) {
  const { lat, lng } = body ?? {};
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return json({ error: 'bad_pin' }, 400);
  if (lat < -12.46 || lat > -11.62 || lng < -77.22 || lng > -76.55) return json({ error: 'out_of_area' }, 422);
  const meters = Math.round(linearMeters(origin, { lat, lng }));
  if (meters > radiusMeters) return json({ error: 'out_of_area' }, 422);
  const cents = priceDelivery(meters);
  const expires = Date.now() + quoteValidity;
  return json({ id: crypto.randomUUID(), meters, cents, expires, validFor: quoteValidity });
}

async function handleYapeOrder(env, body) {
  if (!env.DB) return json({ error: 'db_unavailable' }, 503);
  const rawItems = Array.isArray(body?.items) ? body.items : [];
  if (!rawItems.length) return json({ error: 'bad_cart' }, 400);
  const items = [];
  for (const row of rawItems) {
    const [id, qty] = Array.isArray(row) ? row : [];
    if (!Object.hasOwn(checkoutPrices, id) || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      return json({ error: 'bad_cart' }, 400);
    }
    items.push({ id, quantity: qty, ...checkoutPrices[id] });
  }
  const d = body?.details ?? {};
  const name = String(d.name ?? '').trim();
  const phone = String(d.phone ?? '').trim();
  const email = String(d.email ?? '').trim();
  const district = String(d.district ?? '').trim();
  const address = String(d.address ?? '').trim();
  const referenceNote = String(d.reference ?? '').trim();
  const yapeCode = String(d.yapeCode ?? '').trim();
  if (!name || !phone || !email || !district || !address || !referenceNote) {
    return json({ error: 'bad_details' }, 400);
  }
  const method = body?.method === 'provincias' ? 'provincias' : 'lima';
  const subtotalCents = items.reduce((s, i) => s + i.cents * i.quantity, 0);
  let shippingCents = 0;
  let lat = null;
  let lng = null;
  if (method === 'lima' && Number.isFinite(body?.lat) && Number.isFinite(body?.lng)) {
    lat = Number(body.lat);
    lng = Number(body.lng);
    shippingCents = priceDelivery(Math.round(linearMeters(origin, { lat, lng })));
  } else if (method === 'lima' && Number.isFinite(body?.shippingCents)) {
    shippingCents = Math.max(0, Math.round(body.shippingCents));
  }
  const totalCents = subtotalCents + shippingCents;
  const id = crypto.randomUUID();
  const reference = 'MIARO-' + id.replace(/-/g, '').slice(0, 6).toUpperCase();
  const now = Date.now();

  await env.DB.prepare(
    `INSERT INTO yape_orders (id, reference, status, method, customer_name, customer_phone, customer_email, district, address, reference_note, lat, lng, items_json, subtotal_cents, shipping_cents, total_cents, yape_code, created_at)
     VALUES (?, ?, 'pending_yape', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, reference, method, name, phone, email, district, address, referenceNote, lat, lng, JSON.stringify(items), subtotalCents, shippingCents, totalCents, yapeCode || null, now).run();

  const mapUrl = lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : '';
  const adminHtml = emailShell(
    `Nuevo pedido Yape · ${reference}`,
    `<p><strong>Cliente:</strong> ${name}<br>
     <strong>Teléfono:</strong> ${phone}<br>
     <strong>Correo:</strong> ${email}<br>
     <strong>Modalidad:</strong> ${method === 'lima' ? 'Lima · Delivery' : 'Provincias · Shalom'}<br>
     <strong>Dirección:</strong> ${address}, ${district} (${referenceNote})<br>
     ${mapUrl ? `<strong>Mapa:</strong> <a href="${mapUrl}">Ver ubicación en Google Maps</a><br>` : ''}
     <strong>Código / Titular Yape:</strong> ${yapeCode || 'No especificado'}</p>
     <ul>${formatItemsHtml(items)}</ul>
     <p><strong>Subtotal:</strong> S/ ${peso(subtotalCents)}<br>
     <strong>Envío:</strong> S/ ${peso(shippingCents)}<br>
     <strong>Total a verificar:</strong> <span style="color:#742284;font-size:18px"><strong>S/ ${peso(totalCents)}</strong></span></p>
     <p><a href="https://miaro-cacao.pages.dev/admin.html" style="display:inline-block;padding:12px 18px;background:#13281c;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700">Abrir Dashboard Admin</a></p>`
  );
  const customerHtml = emailShell(
    `¡Recibimos tu pedido ${reference}!`,
    `<p>¡Hola <strong>${name}</strong>!</p>
     <p>Hemos registrado tu pedido en <strong>Miaro Cacao</strong> y estamos verificando tu pago por Yape.</p>
     <ul>${formatItemsHtml(items)}</ul>
     <p><strong>Envío:</strong> S/ ${peso(shippingCents)}<br>
     <strong>Total:</strong> S/ ${peso(totalCents)}</p>
     <p><strong>Dirección:</strong> ${address}, ${district}</p>
     <p>Te enviaremos un nuevo correo en cuanto verifiquemos tu Yape, cuando tu pedido salga en camino y cuando sea entregado. 🍫✨</p>`
  );

  const [adminMail, customerMail] = await Promise.all([
    sendResendEmail(env, env.MERCHANT_EMAIL || merchantEmail, `🟣 Nuevo pedido Yape · ${reference} (S/ ${peso(totalCents)})`, adminHtml, `Nuevo pedido ${reference} de ${name} por S/ ${peso(totalCents)}.\n${formatItemsText(items)}`),
    sendResendEmail(env, email, `✅ Pedido recibido · ${reference} · Miaro Cacao`, customerHtml, `Hola ${name}, recibimos tu pedido ${reference} por S/ ${peso(totalCents)}. Estamos verificando tu Yape.`)
  ]);

  return json({ ok: true, id, reference, totalCents, adminEmailSent: adminMail.sent, customerEmailSent: customerMail.sent });
}

function checkAdmin(request, env) {
  const pin = request.headers.get('x-admin-pin') || '';
  const expected = env.ADMIN_PIN || defaultAdminPin;
  return pin === expected;
}

async function handleAdminList(request, env) {
  if (!checkAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'db_unavailable' }, 503);
  const { results } = await env.DB.prepare('SELECT * FROM yape_orders ORDER BY created_at DESC LIMIT 200').all();
  return json({ ok: true, orders: results || [] });
}

async function handleAdminStatus(request, env, body) {
  if (!checkAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'db_unavailable' }, 503);
  const { id, status } = body ?? {};
  const allowed = ['pending_yape', 'verified', 'shipped', 'delivered'];
  if (!id || !allowed.includes(status)) return json({ error: 'bad_request' }, 400);

  const order = await env.DB.prepare('SELECT * FROM yape_orders WHERE id = ?').bind(id).first();
  if (!order) return json({ error: 'not_found' }, 404);

  const now = Date.now();
  const timeCol = status === 'verified' ? 'verified_at' : status === 'shipped' ? 'shipped_at' : status === 'delivered' ? 'delivered_at' : null;
  if (timeCol) {
    await env.DB.prepare(`UPDATE yape_orders SET status = ?, ${timeCol} = ? WHERE id = ?`).bind(status, now, id).run();
  } else {
    await env.DB.prepare('UPDATE yape_orders SET status = ? WHERE id = ?').bind(status, id).run();
  }

  const items = JSON.parse(order.items_json || '[]');
  let mailResult = { sent: false };

  if (status === 'verified') {
    const html = emailShell(
      `¡Yape verificado! Pedido ${order.reference}`,
      `<p>¡Hola <strong>${order.customer_name}</strong>!</p>
       <p>Confirmamos que recibimos tu pago por Yape de <strong>S/ ${peso(order.total_cents)}</strong> correctamente. Ya estamos preparando tu cacao artesanal de Chanchamayo.</p>
       <ul>${formatItemsHtml(items)}</ul>
       <p>Te avisaremos por correo apenas tu pedido salga en camino.</p>`
    );
    mailResult = await sendResendEmail(env, order.customer_email, `✅ Pago Yape verificado · Pedido ${order.reference}`, html, `Hola ${order.customer_name}, tu pago Yape por S/ ${peso(order.total_cents)} fue verificado.`);
  } else if (status === 'shipped') {
    const html = emailShell(
      `🚚 ¡Tu pedido ${order.reference} ya fue enviado!`,
      `<p>¡Buenas noticias, <strong>${order.customer_name}</strong>!</p>
       <p>Tu pedido de <strong>Miaro Cacao</strong> ya salió hacia tu dirección: <strong>${order.address}, ${order.district}</strong>.</p>
       <ul>${formatItemsHtml(items)}</ul>
       <p>Ten tu teléfono (${order.customer_phone}) a la mano para coordinar la entrega. ¡Disfruta el aroma del cacao puro de Chanchamayo!</p>`
    );
    mailResult = await sendResendEmail(env, order.customer_email, `🚚 ¡Tu pedido Miaro ${order.reference} está en camino!`, html, `Hola ${order.customer_name}, tu pedido ${order.reference} ya fue enviado a ${order.address}, ${order.district}.`);
    await sendResendEmail(env, env.MERCHANT_EMAIL || merchantEmail, `🚚 Pedido marcado como ENVIADO · ${order.reference}`, emailShell(`Pedido enviado · ${order.reference}`, `<p>Se notificó a ${order.customer_name} (${order.customer_email}) que su pedido ya salió en camino.</p>`), `Pedido ${order.reference} marcado como enviado.`);
  } else if (status === 'delivered') {
    const html = emailShell(
      `🎉 ¡Pedido ${order.reference} entregado con éxito!`,
      `<p>¡Hola <strong>${order.customer_name}</strong>!</p>
       <p>Confirmamos que tu pedido <strong>${order.reference}</strong> de <strong>Miaro Cacao</strong> ha sido entregado con éxito.</p>
       <ul>${formatItemsHtml(items)}</ul>
       <p>¡Muchas gracias por apoyar el cacao artesanal de San José de Anapiari, Chanchamayo! Si tienes consultas o deseas pedir nuevamente, escríbenos por WhatsApp al +51 916 262 868.</p>`
    );
    mailResult = await sendResendEmail(env, order.customer_email, `🎉 ¡Tu pedido Miaro ${order.reference} fue entregado!`, html, `Hola ${order.customer_name}, tu pedido ${order.reference} ha sido entregado con éxito. ¡Gracias por tu compra!`);
    await sendResendEmail(env, env.MERCHANT_EMAIL || merchantEmail, `🎉 Pedido RECIBIDO / ENTREGADO · ${order.reference}`, emailShell(`Pedido entregado · ${order.reference}`, `<p>El pedido de ${order.customer_name} (${order.customer_email}) por S/ ${peso(order.total_cents)} fue marcado como entregado con éxito.</p>`), `Pedido ${order.reference} entregado con éxito.`);
  }

  return json({ ok: true, id, status, emailSent: mailResult.sent, emailError: mailResult.error || null });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }
    try {
      if (request.method === 'GET' && url.pathname === '/api/shop') {
        return json({ payments: true, yape: true, resendConfigured: Boolean(env.RESEND_API_KEY) });
      }
      if (request.method === 'GET' && url.pathname === '/api/admin/orders') {
        return handleAdminList(request, env);
      }
      if (request.method === 'POST') {
        const body = await request.json().catch(() => null);
        if (url.pathname === '/api/quote') return handleQuote(body);
        if (url.pathname === '/api/yape-order') return handleYapeOrder(env, body);
        if (url.pathname === '/api/admin/order-status') return handleAdminStatus(request, env, body);
      }
      return json({ error: 'not_found' }, 404);
    } catch (err) {
      console.error('API error:', err?.message);
      return json({ error: 'server_error' }, 500);
    }
  }
};
