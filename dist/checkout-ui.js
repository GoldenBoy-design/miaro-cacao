let shippingQuote;
let gatewayEnabled = false;
let deliveryMap;
let deliveryPin;
let mapTimer;
let quoteTimer;
let quoteRequest;
let mapStatus;
let receiptData;
let receiptTimer;
let receiptAttempts = 0;
let paymentAttempt;
let lastCenteredDistrict = '';
const receiptKey = new URLSearchParams(location.search).get('receipt');

const deliveryOrigin = { lat: -12.015498, lng: -76.818739 };
const deliveryMinCents = 500;
const deliveryCentsPerKm = 100;
const deliveryRadiusMeters = 45000;
const deliveryQuoteValidity = 15 * 60 * 1000;

const limaDistricts = {
  'ate': [-12.0265, -76.9182],
  'huaycan': [-12.0155, -76.8187],
  'barranco': [-12.1491, -77.0218],
  'brena': [-12.0574, -77.0531],
  'callao': [-12.0566, -77.1181],
  'bellavista': [-12.0631, -77.1135],
  'la perla': [-12.0717, -77.1211],
  'la punta': [-12.0715, -77.1628],
  'cercado de lima': [-12.0464, -77.0428],
  'lima': [-12.0464, -77.0428],
  'chaclacayo': [-11.9765, -76.7689],
  'chorrillos': [-12.1746, -77.0151],
  'cieneguilla': [-12.1133, -76.8169],
  'comas': [-11.9367, -77.0469],
  'el agustino': [-12.0419, -77.0003],
  'independencia': [-11.9922, -77.0561],
  'jesus maria': [-12.0736, -77.0486],
  'la molina': [-12.0835, -76.9422],
  'la victoria': [-12.0686, -77.0197],
  'lince': [-12.0842, -77.0342],
  'los olivos': [-11.9750, -77.0714],
  'lurigancho': [-11.9361, -76.6975],
  'chosica': [-11.9431, -76.7094],
  'lurin': [-12.2739, -76.8689],
  'magdalena': [-12.0908, -77.0706],
  'magdalena del mar': [-12.0908, -77.0706],
  'miraflores': [-12.1191, -77.0290],
  'pachacamac': [-12.2292, -76.8594],
  'pueblo libre': [-12.0772, -77.0631],
  'rimac': [-12.0258, -77.0314],
  'san borja': [-12.0972, -76.9994],
  'san isidro': [-12.0977, -77.0365],
  'san juan de lurigancho': [-11.9908, -76.9986],
  'sjl': [-11.9908, -76.9986],
  'san juan de miraflores': [-12.1628, -76.9636],
  'sjm': [-12.1628, -76.9636],
  'san luis': [-12.0744, -76.9964],
  'san martin de porres': [-12.0056, -77.0819],
  'smp': [-12.0056, -77.0819],
  'san miguel': [-12.0775, -77.0928],
  'santa anita': [-12.0442, -76.9711],
  'santiago de surco': [-12.1356, -76.9922],
  'surco': [-12.1356, -76.9922],
  'surquillo': [-12.1139, -77.0128],
  'villa el salvador': [-12.2128, -76.9392],
  'ves': [-12.2128, -76.9392],
  'villa maria del triunfo': [-12.1622, -76.9436],
  'vmt': [-12.1622, -76.9436]
};

function normalizeDistrict(text) {
  return String(text ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function districtCoords(district) {
  const key = normalizeDistrict(district);
  if (!key) return null;
  if (limaDistricts[key]) return limaDistricts[key];
  for (const [name, coords] of Object.entries(limaDistricts)) {
    if (key.includes(name) || name.includes(key)) return coords;
  }
  return null;
}

function linearMeters(a, b) {
  const radians = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * radians / 2) ** 2
    + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin((b.lng - a.lng) * radians / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

function calculateLocalQuote(point) {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) throw new Error('bad_pin');
  if (point.lat < -12.46 || point.lat > -11.62 || point.lng < -77.22 || point.lng > -76.55) throw new Error('out_of_area');
  const meters = Math.round(linearMeters(deliveryOrigin, point));
  if (meters > deliveryRadiusMeters) throw new Error('out_of_area');
  const cents = Math.max(deliveryMinCents, Math.round(meters * deliveryCentsPerKm / 1000));
  return { id: null, meters, cents, validFor: deliveryQuoteValidity, local: true };
}

async function api(path, body, signal) {
  const response = await fetch('/api/' + path, body === undefined ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function renderPaymentOptions() {
  const lima = shippingMethod() === 'lima';
  el('submit-checkout').textContent = language === 'es'
    ? 'Ya hice mi Yape · Confirmar pedido'
    : 'I Paid via Yape · Confirm Order';
  el('payment-note').textContent = lima
    ? (language === 'es'
      ? 'Escanea el código QR, realiza tu Yape y confirma tu pedido. Recibirás tu correo de confirmación y seguimiento.'
      : 'Scan the QR code, complete your Yape payment, and confirm your order to receive email tracking.')
    : word('provinceNotice');
  el('delivery-map').setAttribute('aria-label', word('mapAlt'));
  if (deliveryPin) deliveryPin.getElement()?.setAttribute('aria-label', word('pinAlt'));
  syncDeliveryMap();
  if (quoteCents() !== null) showQuote();
  else if (mapStatus) setMapStatus(mapStatus);
}

function showQuote() {
  const km = new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(shippingQuote.meters / 1000);
  el('map-status').textContent = word('estimatedDelivery') + ' ' + money(shippingQuote.cents) + ' · ' + km + ' km ' + word('straightLine');
}

function setMapStatus(key) {
  mapStatus = key;
  el('map-status').textContent = key ? word(key) : '';
}

function resetQuote(status) {
  quoteRequest?.abort();
  quoteRequest = undefined;
  clearTimeout(quoteTimer);
  shippingQuote = undefined;
  paymentAttempt = undefined;
  setMapStatus(status);
  renderTotals();
}

function mapAddressReady() {
  return !checkout.hidden && shippingMethod() === 'lima' && !el('lima-panel').hidden
    && Boolean(el('district').value.trim() && el('address').value.trim());
}

function syncDeliveryMap(delay = 0) {
  clearTimeout(mapTimer);
  if (!mapAddressReady()) {
    el('map-picker').hidden = true;
    return;
  }
  if (delay && el('map-picker').hidden) mapTimer = setTimeout(openDeliveryMap, delay);
  else openDeliveryMap();
}

function deliveryAddressChanged(delay) {
  const hadPin = Boolean(deliveryPin);
  deliveryPin?.remove();
  deliveryPin = undefined;
  resetQuote(hadPin && mapAddressReady() ? 'pinAgain' : undefined);
  syncDeliveryMap(delay);
}

function openDeliveryMap() {
  if (!mapAddressReady()) return;
  if (!window.L) {
    setMapStatus('mapUnavailable');
    return;
  }
  const picker = el('map-picker');
  const wasHidden = picker.hidden;
  picker.hidden = false;
  const districtValue = normalizeDistrict(el('district').value);
  const targetCoords = districtCoords(districtValue);
  if (deliveryMap) {
    setTimeout(() => {
      deliveryMap.invalidateSize({ pan: false });
      if (!deliveryPin && targetCoords && districtValue !== lastCenteredDistrict) {
        lastCenteredDistrict = districtValue;
        deliveryMap.setView(targetCoords, 15, { animate: true });
      }
    }, 80);
    if (wasHidden) picker.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }
  const initialCenter = targetCoords ?? [deliveryOrigin.lat, deliveryOrigin.lng];
  const initialZoom = targetCoords ? 15 : 13;
  lastCenteredDistrict = targetCoords ? districtValue : '';
  deliveryMap = L.map('delivery-map', {
    scrollWheelZoom: true,
    touchZoom: true,
    doubleClickZoom: true,
    boxZoom: true,
    dragging: true,
    zoomSnap: 0.5,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 80,
    wheelDebounceTime: 30,
    minZoom: 10,
    maxZoom: 19,
    maxBounds: [[-12.52, -77.28], [-11.54, -76.48]]
  }).setView(initialCenter, initialZoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(deliveryMap);
  deliveryMap.on('click', ({ latlng }) => placePin(latlng));
  setTimeout(() => deliveryMap.invalidateSize({ pan: false }), 120);
  if (wasHidden) picker.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function placePin(location) {
  if (!mapAddressReady() || el('submit-checkout').disabled) return;
  if (deliveryPin) deliveryPin.setLatLng(location);
  else {
    deliveryPin = L.marker(location, {
      draggable: true, autoPan: true, title: word('pinAlt'),
      icon: L.divIcon({ className: 'map-pin', iconSize: [26, 28], iconAnchor: [13, 28] })
    }).addTo(deliveryMap);
    deliveryPin.getElement()?.setAttribute('aria-label', word('pinAlt'));
    deliveryPin.on('dragstart', () => resetQuote());
    deliveryPin.on('dragend', () => calculateDelivery(deliveryPin.getLatLng()));
    deliveryPin.on('click', () => {
      if (!quoteRequest && quoteCents() === null) calculateDelivery(deliveryPin.getLatLng());
    });
  }
  calculateDelivery(location);
}

async function calculateDelivery(location) {
  resetQuote('calculating');
  const controller = new AbortController();
  quoteRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 8000);
  const point = { lat: Number(location.lat.toFixed(6)), lng: Number(location.lng.toFixed(6)) };
  try {
    let quote;
    try {
      quote = await api('quote', point, controller.signal);
    } catch (apiError) {
      if (apiError.message === 'out_of_area') throw apiError;
      quote = calculateLocalQuote(point);
    }
    if (quoteRequest !== controller) return;
    if (!(quote.validFor > 0)) throw new Error('quote_expired');
    shippingQuote = { ...quote, ...point, validUntil: performance.now() + quote.validFor };
    quoteTimer = setTimeout(() => resetQuote('pinAgain'), quote.validFor);
    showQuote();
    renderTotals();
  } catch (error) {
    if (quoteRequest === controller) setMapStatus(error.message === 'out_of_area' ? 'outOfArea' : 'quoteUnavailable');
  } finally {
    clearTimeout(timeout);
    if (quoteRequest === controller) quoteRequest = undefined;
  }
}

async function submitYapeOrder() {
  const button = el('submit-checkout');
  if (button.disabled) return;
  button.disabled = true;
  el('payment-status').textContent = language === 'es' ? 'Registrando tu pedido y verificando Yape…' : 'Registering your order…';
  const fields = new FormData(checkoutForm);
  const details = Object.fromEntries(['name', 'phone', 'email', 'district', 'address', 'reference', 'yapeCode'].map((key) =>
    [key, String(fields.get(key) ?? '').trim()]));
  const isLima = shippingMethod() === 'lima';
  const shipping = quoteCents() ?? 0;
  const payload = {
    method: shippingMethod(),
    items: [...cart].sort(),
    details,
    shippingCents: isLima ? shipping : 0,
    lat: isLima && shippingQuote ? shippingQuote.lat : null,
    lng: isLima && shippingQuote ? shippingQuote.lng : null,
    lang: language
  };
  try {
    const result = await api('yape-order', payload);
    el('payment-status').textContent = '';
    const box = el('yape-success');
    if (box) {
      el('yape-success-title').textContent = language === 'es'
        ? `¡Pedido ${result.reference} registrado con éxito!`
        : `Order ${result.reference} received!`;
      el('yape-success-text').textContent = language === 'es'
        ? `Hemos enviado un correo a ${details.email} y notificamos a Miaro para verificar tu Yape de ${money(result.totalCents)}. También te avisaremos por correo cuando tu pedido sea enviado y entregado.`
        : `We sent a confirmation email to ${details.email} and notified Miaro to verify your Yape of ${money(result.totalCents)}. You will also receive email updates when shipped and delivered.`;
      const waMsg = [
        `Hola Miaro, acabo de registrar mi pedido ${result.reference} con Yape por ${money(result.totalCents)}.`,
        details.yapeCode ? `Operación / Titular: ${details.yapeCode}` : '',
        `Nombre: ${details.name}`,
        `Dirección: ${details.address}, ${details.district}`
      ].filter(Boolean).join('\n');
      el('yape-success-wa').href = whatsApp(waMsg);
      box.hidden = false;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    cart.clear();
    try { localStorage.removeItem(storageKey); } catch {}
    el('cart-count').textContent = '0';
  } catch (error) {
    el('payment-status').textContent = language === 'es'
      ? 'No se pudo registrar el pedido automáticamente. Puedes enviarlo por WhatsApp.'
      : 'Could not register automatically. You can send your order via WhatsApp.';
    button.disabled = false;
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
    if (error.message === 'quote_expired') resetQuote('pinAgain');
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
  el('confirm-pin').addEventListener('click', () => placePin(deliveryMap.getCenter()));
  el('use-location').addEventListener('click', () => {
    if (!navigator.geolocation) {
      setMapStatus('locationUnavailable');
      return;
    }
    const address = [el('district').value, el('address').value].join('\n');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!mapAddressReady() || address !== [el('district').value, el('address').value].join('\n')) return;
        const point = L.latLng(coords.latitude, coords.longitude);
        deliveryMap.setView(point, 17);
        placePin(point);
      },
      () => { if (mapAddressReady() && !shippingQuote && !quoteRequest) setMapStatus('locationUnavailable'); },
      { timeout: 8000, maximumAge: 0 }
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
