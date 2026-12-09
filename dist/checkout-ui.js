let shippingQuote;
let gatewayEnabled = false;
let deliveryMap;
let quoteTimer;
let mapRevision = 0;
let receiptData;
let receiptTimer;
let receiptAttempts = 0;
let paymentAttempt;
const receiptKey = new URLSearchParams(location.search).get('receipt');

async function api(path, body) {
  const response = await fetch('/api/' + path, body === undefined ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function renderPaymentOptions() {
  const lima = shippingMethod() === 'lima';
  el('submit-checkout').textContent = word(lima && gatewayEnabled ? 'payOnline' : 'reviewOrder');
  el('payment-note').textContent = word(lima ? gatewayEnabled ? 'gatewayReady' : 'gatewayUnavailable' : 'provinceNotice');
  if (deliveryMap && lima && !el('map-picker').hidden) requestAnimationFrame(() => deliveryMap.invalidateSize());
  if (shippingQuote && shippingQuote.expires > Date.now()) showQuote();
}

function showQuote() {
  const km = new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(shippingQuote.meters / 1000);
  el('map-status').textContent = word('estimatedDelivery') + ' ' + money(shippingQuote.cents) + ' · ' + km + ' km ' + word('straightLine');
}

function resetQuote() {
  mapRevision += 1;
  clearTimeout(quoteTimer);
  if (shippingQuote) el('map-status').textContent = word('pinAgain');
  shippingQuote = undefined;
  paymentAttempt = undefined;
  renderTotals();
}

function validateMapAddress() {
  for (const input of [el('district'), el('address'), checkoutForm.elements.reference]) {
    input.setCustomValidity(input.value.trim() ? '' : word('requiredError'));
    if (!input.reportValidity()) return false;
  }
  return true;
}

function openDeliveryMap() {
  if (!validateMapAddress()) return;
  if (!window.L) {
    el('map-status').textContent = word('mapUnavailable');
    return;
  }
  el('map-picker').hidden = false;
  if (deliveryMap) {
    deliveryMap.invalidateSize();
    return;
  }
  deliveryMap = L.map('delivery-map', { scrollWheelZoom: false, minZoom: 10, maxZoom: 19,
    maxBounds: [[-12.52, -77.28], [-11.54, -76.48]] }).setView([-12.015498, -76.818739], 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(deliveryMap);
  deliveryMap.on('movestart', resetQuote);
  el('delivery-map').focus({ preventScroll: true });
}

async function confirmPin() {
  if (!deliveryMap || !validateMapAddress()) return;
  resetQuote();
  const revision = mapRevision;
  const center = deliveryMap.getCenter();
  const point = { lat: Number(center.lat.toFixed(6)), lng: Number(center.lng.toFixed(6)) };
  el('confirm-pin').disabled = true;
  el('map-status').textContent = word('calculating');
  try {
    const quote = await api('quote', point);
    if (revision !== mapRevision) return;
    shippingQuote = { ...quote, ...point };
    quoteTimer = setTimeout(resetQuote, Math.max(0, quote.expires - Date.now()));
    showQuote();
    renderTotals();
  } catch (error) {
    if (revision === mapRevision) el('map-status').textContent = word(error.message === 'out_of_area' ? 'outOfArea' : 'quoteUnavailable');
  } finally {
    el('confirm-pin').disabled = false;
  }
}

async function startPayment() {
  const button = el('submit-checkout');
  if (button.disabled) return;
  button.disabled = true;
  el('payment-status').textContent = word('openingGateway');
  const fields = new FormData(checkoutForm);
  const details = Object.fromEntries(['name', 'phone', 'email', 'district', 'address', 'reference'].map((key) =>
    [key, String(fields.get(key) ?? '').trim()]));
  const requestData = { items: [...cart].sort(), details, quoteId: shippingQuote.id, lang: language };
  const snapshot = JSON.stringify(requestData);
  if (paymentAttempt?.snapshot !== snapshot) paymentAttempt = { snapshot, key: crypto.randomUUID() };
  try {
    const result = await api('order', { ...requestData, key: paymentAttempt.key });
    location.assign(result.url);
  } catch (error) {
    if (error.message === 'quote_expired') resetQuote();
    el('payment-status').textContent = word(error.message === 'quote_expired' ? 'pinAgain' : 'payUnavailable');
    button.disabled = false;
  }
}

function renderReceipt(data) {
  const state = data?.state ?? 'unknown';
  el('receipt-status').textContent = word({ paid: 'paymentPaid', pending: 'paymentPending', rejected: 'paymentRejected',
    refunded: 'paymentRefunded', unknown: 'receiptUnavailable' }[state] ?? 'receiptUnavailable');
  el('receipt-order').textContent = data?.order ? data.order + ' · ' + money(data.total) : '';
  const resume = el('resume-payment');
  resume.hidden = !data?.resume;
  if (data?.resume) resume.href = data.resume;
  if (state === 'paid' && data.paid) {
    verifiedDelivery = { paid: data.paid, order: data.order };
    el('entrega-confirmada').hidden = false;
    scheduleForm.hidden = false;
    el('schedule-error').hidden = true;
    renderSchedule();
  } else if (!location.hash.startsWith('#entrega=')) {
    verifiedDelivery = undefined;
    el('entrega-confirmada').hidden = true;
  }
}

async function readReceipt() {
  const button = el('refresh-receipt');
  if (!receiptKey || button.disabled) return;
  clearTimeout(receiptTimer);
  button.disabled = true;
  try {
    receiptData = await api('receipt', { key: receiptKey });
    renderReceipt(receiptData);
    if (receiptData.state === 'pending' && receiptAttempts++ < 5) receiptTimer = setTimeout(readReceipt, 6500);
  } catch {
    el('receipt-status').textContent = word('receiptUnavailable');
  } finally {
    button.disabled = false;
  }
}

async function configurePayments() {
  el('open-map').addEventListener('click', openDeliveryMap);
  el('confirm-pin').addEventListener('click', confirmPin);
  el('use-location').addEventListener('click', () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => deliveryMap.setView([coords.latitude, coords.longitude], 17),
      () => { el('map-status').textContent = word('locationUnavailable'); }, { timeout: 8000, maximumAge: 0 }
    );
  });
  el('refresh-receipt').addEventListener('click', readReceipt);
  if (receiptKey) {
    const result = el('pago-resultado');
    result.hidden = false;
    el('receipt-status').textContent = word('checkingPayment');
    result.scrollIntoView();
    el('receipt-title').focus({ preventScroll: true });
    readReceipt();
  }
  try { gatewayEnabled = (await api('shop')).payments === true; } catch { gatewayEnabled = false; }
  renderPaymentOptions();
}
