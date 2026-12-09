const deliveryZone = 'America/Lima';
const deliveryHours = [9 * 60, 21 * 60];
const orderCodePattern = /^MIARO-[0-9A-F]{10}$/;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function limaClock(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: deliveryZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const part = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return {
    date: [part.year, part.month, part.day].join('-'),
    minutes: Number(part.hour) * 60 + Number(part.minute) + (Number(part.second) > 0 || now.getMilliseconds() > 0 ? 1 : 0)
  };
}

function nextDate(date) {
  const day = new Date(date + 'T00:00:00.000Z');
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

function isCalendarDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const day = new Date(date + 'T00:00:00.000Z');
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === date;
}

function normalizePayment(record) {
  if (!record || record.version !== 1 || !orderCodePattern.test(record.order)
      || !isCalendarDate(record.paid) || record.paid > limaClock().date) {
    throw new Error('Invalid payment confirmation');
  }
  return { version: 1, order: record.order, paid: record.paid };
}

function toToken(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromToken(part) {
  return Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));
}

async function signPayment(record, privateKey, publicKey) {
  if (privateKey.x !== publicKey.x || privateKey.y !== publicKey.y) throw new Error('Wrong merchant key');
  const payment = normalizePayment(record);
  const key = await crypto.subtle.importKey('jwk', privateKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const payload = encoder.encode(JSON.stringify(payment));
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, payload);
  return toToken(payload) + '.' + toToken(signature);
}

async function verifyPayment(token, publicKey) {
  if (typeof token !== 'string' || !/^[a-zA-Z0-9_-]{40,180}\.[a-zA-Z0-9_-]{86}$/.test(token)) {
    throw new Error('Invalid link');
  }
  const [payload, signature] = token.split('.').map(fromToken);
  const key = await crypto.subtle.importKey('jwk', publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, signature, payload)) throw new Error('Invalid signature');
  return normalizePayment(JSON.parse(decoder.decode(payload)));
}

function firstDeliveryDay(paid, now = new Date()) {
  const first = nextDate(paid);
  const today = limaClock(now);
  const current = today.minutes > deliveryHours[1] ? nextDate(today.date) : today.date;
  return first > current ? first : current;
}

function deliverySlots(date, paid, now = new Date()) {
  if (!isCalendarDate(date) || date < firstDeliveryDay(paid, now)) return [];
  const today = limaClock(now);
  const [opening, closing] = deliveryHours;
  const start = date === today.date ? Math.max(opening, Math.ceil(today.minutes / 30) * 30) : opening;
  const slots = [];
  for (let minutes = start; minutes <= closing; minutes += 30) {
    slots.push([Math.floor(minutes / 60), minutes % 60].map((value) => String(value).padStart(2, '0')).join(':'));
  }
  return slots;
}
