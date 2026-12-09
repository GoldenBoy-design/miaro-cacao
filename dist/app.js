const el = (id) => document.getElementById(id);
const storefront = el('products');
const cartDialog = el('cart');
const cartItems = el('cart-items');
const detailDialog = el('detail');
const reviewDialog = el('review-dialog');
const checkout = el('pedido');
const checkoutForm = el('checkout-form');
const scheduleForm = el('schedule-form');
const phoneInput = el('phone');
const navigation = el('navigation');
const menuToggle = document.querySelector('.nav-toggle');
const languageButton = el('language');
const storageKey = 'miaro-cart-v1';
const orderLimit = 99;
const variants = new Map(products.flatMap((product) => product.variants.map(([grams, cents]) => [
  product.id + '-' + grams, { product, grams, cents }
])));
const translations = [...document.querySelectorAll('[data-i], [data-alt]')].map((element) => {
  const attribute = element.hasAttribute('data-alt') ? 'alt' : null;
  return { element, attribute, key: element.dataset.i ?? element.dataset.alt,
    defaultValue: attribute ? element.getAttribute(attribute) : element.textContent };
});
const variantChoices = new Map();
let language = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'es';
let cart = restoreCart();
let currentDraft;
let verifiedDelivery;
let carouselIndex = 0;
let heroSlideIndex = 0;
let heroTimer;

function showHeroSlide(index) {
  const slides = document.querySelectorAll('#hero-slides .hero-slide');
  const dots = document.querySelectorAll('#hero-dots .hero-dot');
  if (!slides.length) return;
  heroSlideIndex = ((index % slides.length) + slides.length) % slides.length;
  slides.forEach((s, i) => s.classList.toggle('active', i === heroSlideIndex));
  dots.forEach((d, i) => {
    d.classList.toggle('active', i === heroSlideIndex);
    d.setAttribute('aria-selected', String(i === heroSlideIndex));
  });
}

function startHeroAutoplay() {
  clearInterval(heroTimer);
  heroTimer = setInterval(() => showHeroSlide(heroSlideIndex + 1), 5500);
}

function word(key) {
  return shopWords[language][key];
}

function money(cents) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(cents / 100);
}

function weight(grams) {
  return grams >= 1000 ? (grams / 1000) + ' kg' : grams + ' g';
}

function dateLabel(date) {
  return new Intl.DateTimeFormat(language, { timeZone: 'UTC', dateStyle: 'full' }).format(new Date(date + 'T00:00:00Z'));
}

function whatsApp(message) {
  return 'https://wa.me/' + shop.whatsapp + '?text=' + encodeURIComponent(message);
}

function restoreCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return new Map(Object.entries(saved).filter(([id, count]) =>
      variants.has(id) && Number.isInteger(count) && count > 0 && count <= orderLimit));
  } catch {
    return new Map();
  }
}

function changeCart(id, nextCount) {
  if (!variants.has(id)) return;
  if (nextCount <= 0) cart.delete(id);
  else cart.set(id, Math.min(nextCount, orderLimit));
  try { localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cart))); } catch { /* Cart remains available in this tab. */ }
  renderCart();
}

function bag(product, decorative = true) {
  const tub = product.id === 'pasta';
  return `<span class="pack-shot${tub ? ' tub-shot' : ''}">
    <img class="bag" src="assets/${tub ? 'taper-pasta' : 'bolsa-' + product.id}.webp" width="623" height="623" alt="${decorative ? '' : (tub ? word('tub') + ' · ' : '') + product[language][0]}" loading="lazy">
    <span class="sticker"><img src="assets/arte-${product.id}.webp" width="680" height="680" alt="" loading="lazy"></span>
  </span>`;
}

function productControls(product) {
  return `<label class="variant-label"><span>${word('size')}</span><select name="variant" data-variant-product="${product.id}">
    ${product.variants.map(([grams, cents]) => {
      const id = product.id + '-' + grams;
      return `<option value="${id}"${variantChoices.get(product.id) === id ? ' selected' : ''}>${weight(grams)} · ${money(cents)}</option>`;
    }).join('')}
    </select></label><button type="submit" class="button primary">${word('add')}</button>`;
}

function productDetails(product) {
  const [name, description, use] = product[language];
  el('detail-body').innerHTML = `<article class="dialog-product">
    ${bag(product, false)}
    <form class="product-info" data-add-to-cart><h2 id="detail-title">${name}</h2><p>${description}</p><p>${use}</p>${productControls(product)}</form>
  </article>`;
  detailDialog.showModal();
}

function renderProducts() {
  storefront.innerHTML = products.map((product) => {
    const [name, description] = product[language];
    return `<article>
      <form class="product-card" data-add-to-cart>
        <button type="button" class="image-trigger" data-product="${product.id}" tabindex="-1" aria-label="${word('view')} · ${name}">${bag(product)}</button>
        <h3><button type="button" class="product-heading" data-product="${product.id}">${name}</button></h3>
        <p>${description}</p>
        ${productControls(product)}
      </form>
    </article>`;
  }).join('');
}

function syncCarouselDots() {
  const dots = el('carousel-dots');
  if (!dots) return;
  [...dots.children].forEach((dot, idx) => {
    const active = idx === carouselIndex;
    dot.classList.toggle('active', active);
    dot.setAttribute('aria-selected', String(active));
  });
}

function scrollCarouselTo(index) {
  const track = el('gallery');
  if (!track || !track.children.length) return;
  const maxIndex = track.children.length - 1;
  carouselIndex = ((index % (maxIndex + 1)) + (maxIndex + 1)) % (maxIndex + 1);
  const slide = track.children[carouselIndex];
  if (slide) {
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: 'smooth' });
  }
  syncCarouselDots();
}

function renderVideos() {
  const grid = el('video-grid');
  if (!grid) return;
  const list = cacaoVideos[language] ?? cacaoVideos.es;
  grid.innerHTML = list.map((video) => `<article class="video-card">
    <div class="video-frame" data-video-id="${video.id}" data-video-title="${video.title}">
      <button type="button" class="video-poster" aria-label="${word('playVideo')}: ${video.title}">
        <img src="https://i.ytimg.com/vi/${video.id}/hqdefault.jpg" alt="${video.title}" width="480" height="360" loading="lazy">
        <span class="video-play-btn" aria-hidden="true">▶</span>
      </button>
    </div>
    <div class="video-meta">
      <span class="video-tag">${video.tag}</span>
      <h3>${video.title}</h3>
      <p>${video.summary}</p>
    </div>
  </article>`).join('');
}

function renderReading() {
  el('gallery').innerHTML = gallery.map((photo, i) => `<button type="button" class="gallery-item carousel-slide" data-gallery="${i}">
    <img src="assets/${photo.image}.webp" alt="${photo[language]}" width="640" height="480" loading="lazy">
    <span>${photo[language]}</span>
  </button>`).join('');
  const dots = el('carousel-dots');
  if (dots) {
    dots.innerHTML = gallery.map((photo, i) => `<button type="button" class="carousel-dot${i === carouselIndex ? ' active' : ''}" data-slide="${i}" role="tab" aria-selected="${i === carouselIndex}" aria-label="${photo[language]}"></button>`).join('');
  }
  el('carousel-prev')?.setAttribute('aria-label', word('prevSlide'));
  el('carousel-next')?.setAttribute('aria-label', word('nextSlide'));

  const exportBtn = el('export-whatsapp');
  if (exportBtn) {
    const exportMsg = language === 'en'
      ? 'Hello Miaro, I am interested in wholesale / export Peruvian cacao from Chanchamayo for North America (USA / Canada). Please share product specs and sample kit details.'
      : 'Hola, Miaro. Me interesa cotizar exportación o compra mayorista de cacao peruano de Chanchamayo (muestras y fichas técnicas).';
    exportBtn.href = whatsApp(exportMsg);
  }

  el('journal').innerHTML = journal.map((article, i) => {
    const [title, summary] = article[language];
    return `<article class="journal-card"><h3>${title}</h3><p>${summary}</p>
      <button type="button" class="text-link" data-article="${i}" aria-label="${word('read')} · ${title}">${word('read')}</button></article>`;
  }).join('');
  renderVideos();
  el('faq-list').innerHTML = faq[language].map(([question, answer]) =>
    `<details><summary>${question}</summary><p>${answer}</p></details>`).join('');
}

function subtotal() {
  return [...cart].reduce((sum, [id, count]) => sum + variants.get(id).cents * count, 0);
}

function renderCart() {
  const count = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  el('cart-count').textContent = count;
  el('cart-toggle').setAttribute('aria-label', (language === 'es' ? 'Carrito' : 'Cart') + ' (' + count + ')');
  el('checkout-button').disabled = !count;
  el('cart-subtotal').textContent = money(subtotal());
  cartItems.innerHTML = count ? [...cart].map(([id, qty]) => {
    const { product, grams, cents } = variants.get(id);
    const name = product[language][0];
    const line = name + ' · ' + weight(grams);
    return `<article class="cart-line">${bag(product)}
      <div class="line-main">
        <p class="cart-name">${name}</p><p class="small">${weight(grams)} · ${money(cents)}</p>
        <footer>
          <div class="qty">
            <button type="button" data-id="${id}" data-qty="${qty - 1}" aria-label="${word('decrease')} · ${line}">−</button>
            <span>${qty}</span>
            <button type="button" data-id="${id}" data-qty="${qty + 1}" aria-label="${word('increase')} · ${line}"${qty === orderLimit ? ' disabled' : ''}>+</button>
          </div>
          <button type="button" class="text-link" data-id="${id}" data-qty="0" aria-label="${word('remove')} · ${line}">${word('remove')}</button>
          <span class="line-price">${money(cents * qty)}</span>
        </footer>
      </div>
    </article>`;
  }).join('') : `<p>${word('empty')}</p>`;
  el('summary-products').innerHTML = [...cart].map(([id, qty]) => {
    const { product, grams, cents } = variants.get(id);
    return `<div class="summary-line"><span>${qty} × ${product[language][0]} · ${weight(grams)}</span><span>${money(cents * qty)}</span></div>`;
  }).join('');
  if (!count) checkout.hidden = true;
  renderTotals();
}

function shippingMethod() {
  return checkoutForm.elements.delivery.value;
}

function quoteCents() {
  return shippingMethod() === 'lima' && shippingQuote?.validUntil > performance.now() ? shippingQuote.cents : null;
}

function renderTotals() {
  const shipping = quoteCents();
  const sub = subtotal();
  el('subtotal').textContent = money(sub);
  el('shipping').textContent = shipping === null ? word('pending') : money(shipping);
  const totalText = shipping === null ? money(sub) + ' + ' + (language === 'es' ? 'envío' : 'delivery') : money(sub + shipping);
  el('total').textContent = totalText;
  const yapeAmt = el('yape-amount');
  if (yapeAmt) yapeAmt.textContent = shipping === null ? money(sub) : money(sub + shipping);
}

function renderDeliveryCalendar() {
  const container = el('delivery-calendar');
  if (!container) return;
  let date = limaClock().date;
  const chips = [];
  const shortFmt = new Intl.DateTimeFormat(language, { timeZone: 'UTC', day: 'numeric', month: 'short' });
  const weekdayFmt = new Intl.DateTimeFormat(language, { timeZone: 'UTC', weekday: 'short' });
  for (let i = 0; i < 5; i++) {
    const d = new Date(date + 'T00:00:00Z');
    const unavailable = i < 2;
    const label = i === 0 ? (language === 'es' ? 'Hoy' : 'Today')
      : i === 1 ? (language === 'es' ? 'Mañana' : 'Tomorrow')
      : weekdayFmt.format(d);
    const num = shortFmt.format(d);
    chips.push(`<div class="day-chip ${unavailable ? 'unavailable' : 'available'}" aria-label="${label} ${num} · ${unavailable ? (language === 'es' ? 'No disponible' : 'Unavailable') : (language === 'es' ? 'Disponible' : 'Available')}">
      <span class="day-label">${label}</span>
      <span class="day-date">${num}</span>
    </div>`);
    date = nextDate(date);
  }
  container.innerHTML = chips.join('');
}

function updateShalomWhatsApp() {
  const link = el('shalom-whatsapp');
  if (!link) return;
  const inputs = new FormData(checkoutForm);
  const value = (key) => String(inputs.get(key) ?? '').trim();
  const lines = [...cart].map(([id, qty]) => {
    const { product, grams, cents } = variants.get(id);
    return `• ${qty} × ${product[language][0]} (${weight(grams)}) · ${money(cents * qty)}`;
  });
  const msg = [
    language === 'es' ? 'Hola, Miaro. Quiero coordinar un envío a provincias por Shalom.' : 'Hello, Miaro. I would like to arrange a Shalom shipment outside Lima.',
    ...(lines.length ? ['', ...lines, '', word('subtotal') + ': ' + money(subtotal())] : []),
    ...(value('name') ? ['', word('recipient') + ': ' + value('name')] : []),
    ...(value('phone') ? [word('phone') + ': ' + value('phone')] : []),
    ...(value('district') ? [word('region') + ': ' + value('district')] : []),
    ...(value('address') ? [word('address') + ': ' + value('address')] : []),
    ...(value('reference') ? [word('reference') + ': ' + value('reference')] : [])
  ].join('\n');
  link.href = whatsApp(msg);
}

function renderMethod() {
  const isLima = shippingMethod() === 'lima';
  el('lima-panel').hidden = !isLima;
  el('provinces-panel').hidden = isLima;
  el('district-caption').textContent = word(isLima ? 'district' : 'region');
  renderDeliveryCalendar();
  updateShalomWhatsApp();
  renderPaymentOptions();
  renderTotals();
}

function renderLanguage() {
  document.documentElement.lang = language;
  document.title = word('title');
  languageButton.textContent = language === 'es' ? 'EN' : 'ES';
  languageButton.lang = language === 'es' ? 'en' : 'es';
  languageButton.setAttribute('aria-label', language === 'es' ? 'View in English' : 'Ver en español');
  navigation.setAttribute('aria-label', word('nav'));
  el('footer-nav').setAttribute('aria-label', word('footerNav'));
  for (const { element, attribute, key, defaultValue } of translations) {
    const value = language === 'es' ? defaultValue : english[key] ?? defaultValue;
    if (attribute) element.setAttribute(attribute, value);
    else element.textContent = value;
  }
  renderProducts();
  renderReading();
  renderCart();
  renderMethod();
  if (verifiedDelivery) renderSchedule();
  else if (!el('schedule-error').hidden) el('schedule-error').textContent = word('scheduleBad');
  if (receiptData) renderReceipt(receiptData);
}

function toggleMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  navigation.toggleAttribute('data-open', open);
}

function showCart() {
  cartDialog.showModal();
}

function showCheckout() {
  if (!cart.size) return;
  cartDialog.close();
  checkout.hidden = false;
  renderMethod();
  checkout.scrollIntoView();
  el('checkout-title').focus({ preventScroll: true });
}

function validateInputs() {
  for (const field of checkoutForm.querySelectorAll('[required]:not([type="radio"])')) {
    field.setCustomValidity(field.value.trim() ? '' : word('requiredError'));
  }
  if (!/^[+()\d .-]+$/.test(phoneInput.value) || !/^\d{8,15}$/.test(phoneInput.value.replace(/\D/g, ''))) {
    phoneInput.setCustomValidity(word('phoneError'));
  }
  return checkoutForm.reportValidity();
}

function orderCode() {
  return 'MIARO-' + Array.from(crypto.getRandomValues(new Uint8Array(5)),
    (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function prepareReview() {
  const inputs = new FormData(checkoutForm);
  const value = (key) => String(inputs.get(key) ?? '').trim();
  const isLima = shippingMethod() === 'lima';
  const shipping = quoteCents();
  const district = value('district');
  const address = value('address');
  const snapshot = JSON.stringify([[...cart].sort(), shippingMethod(), shippingQuote?.id, ...Array.from(inputs.values())]);
  if (currentDraft?.snapshot !== snapshot) currentDraft = { snapshot, order: orderCode() };
  const lines = [...cart].map(([id, qty]) => {
    const { product, grams, cents } = variants.get(id);
    return `• ${qty} × ${product[language][0]} (${weight(grams)}) · ${money(cents * qty)}`;
  });
  const freight = shipping === null ? word(isLima ? 'limaPending' : 'shalomPending') : word('quoted') + ': ' + money(shipping);
  const total = shipping === null ? word('totalPending') : money(subtotal() + shipping);
  const message = [
    word('hello') + ' ' + currentDraft.order + '.', '', ...lines, '',
    word('subtotal') + ': ' + money(subtotal()), freight, word('total') + ': ' + total, '',
    word(isLima ? 'lima' : 'provinces'),
    word('recipient') + ': ' + value('name'), word('phone') + ': ' + value('phone'), word('email') + ': ' + value('email'),
    word('address') + ': ' + address + ', ' + district, word('reference') + ': ' + value('reference'),
    ...(isLima && shipping !== null ? [word('pinLink') + ': https://www.google.com/maps?q=' + shippingQuote.lat + ',' + shippingQuote.lng] : []), '', word('pay')
  ].join('\n');
  el('handoff-note').textContent = word(isLima ? 'noteLima' : 'noteProvinces');
  const handoff = el('whatsapp');
  handoff.textContent = word(isLima ? 'requestLima' : 'requestProvinces');
  handoff.href = whatsApp(message);
  el('order-message').value = message;
  el('order-status').textContent = '';
  reviewDialog.showModal();
}

function renderSchedule() {
  if (!verifiedDelivery) return;
  const minimum = firstDeliveryDay(verifiedDelivery.paid);
  const date = el('delivery-date');
  date.min = minimum;
  if (!date.value || date.value < minimum) date.value = minimum;
  el('schedule-info').textContent = word('scheduleIntro') + ' ' + verifiedDelivery.order + '.';
  renderTimes();
}

function renderTimes() {
  const time = el('delivery-time');
  const previous = time.value;
  const slots = deliverySlots(el('delivery-date').value, verifiedDelivery.paid);
  time.replaceChildren(new Option(word('chooseTime'), ''), ...slots.map((slot) => new Option(slot, slot)));
  if (slots.includes(previous)) time.value = previous;
}

async function openDeliveryLink() {
  const section = el('entrega-confirmada');
  const hash = location.hash;
  if (!hash.startsWith('#entrega=')) {
    if (receiptData?.state === 'paid') return;
    section.hidden = true;
    verifiedDelivery = undefined;
    return;
  }
  try {
    const payment = await verifyPayment(hash.slice('#entrega='.length), shop.deliveryKey);
    if (location.hash !== hash) return;
    verifiedDelivery = payment;
    el('schedule-error').hidden = true;
    scheduleForm.hidden = false;
    renderSchedule();
  } catch {
    if (location.hash !== hash) return;
    verifiedDelivery = undefined;
    scheduleForm.hidden = true;
    el('schedule-error').textContent = word('scheduleBad');
    el('schedule-error').hidden = false;
  }
  section.hidden = false;
  section.scrollIntoView();
  el('delivery-title').focus({ preventScroll: true });
}

languageButton.addEventListener('click', () => {
  language = language === 'es' ? 'en' : 'es';
  const url = new URL(location.href);
  if (language === 'en') url.searchParams.set('lang', 'en');
  else url.searchParams.delete('lang');
  try { history.replaceState(null, '', url); } catch { /* Local files may restrict history changes. */ }
  renderLanguage();
});
menuToggle.addEventListener('click', () => toggleMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menuToggle.focus();
  }
});
document.addEventListener('change', (event) => {
  const select = event.target.closest('[data-variant-product]');
  if (!select) return;
  variantChoices.set(select.dataset.variantProduct, select.value);
  for (const matching of document.querySelectorAll('[data-variant-product="' + select.dataset.variantProduct + '"]')) {
    matching.value = select.value;
  }
});
document.addEventListener('submit', (event) => {
  if (!event.target.matches('[data-add-to-cart]')) return;
  event.preventDefault();
  const id = event.target.elements.variant.value;
  const entry = variants.get(id);
  if (!entry) return;
  changeCart(id, (cart.get(id) ?? 0) + 1);
  el('store-status').textContent = word('added') + ': ' + entry.product[language][0];
  if (detailDialog.open) detailDialog.close();
  showCart();
});
storefront.addEventListener('click', (event) => {
  const button = event.target.closest('[data-product]');
  if (button) productDetails(products.find((product) => product.id === button.dataset.product));
});
el('cart-toggle').addEventListener('click', showCart);
el('edit-cart').addEventListener('click', showCart);
el('checkout-button').addEventListener('click', showCheckout);
cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('[data-qty]');
  if (!button) return;
  const { id, qty } = button.dataset;
  const action = [...button.parentElement.children].indexOf(button);
  const wasQty = button.parentElement.classList.contains('qty');
  changeCart(id, Number(qty));
  const controls = [...cartItems.querySelectorAll('button')].filter((control) => control.dataset.id === id);
  const focus = wasQty ? controls[action === 0 ? 0 : 1] : controls[2];
  (focus && !focus.disabled ? focus : controls[0] ?? cartDialog.querySelector('.drawer-header button')).focus();
});
checkoutForm.addEventListener('change', (event) => {
  if (event.target.name === 'delivery') {
    deliveryAddressChanged();
    renderMethod();
  }
  if (['address', 'district'].includes(event.target.name)) deliveryAddressChanged();
});
checkoutForm.addEventListener('input', (event) => {
  event.target.setCustomValidity?.('');
  if (['address', 'district'].includes(event.target.name)) deliveryAddressChanged(320);
  if (shippingMethod() === 'provincias') updateShalomWhatsApp();
});
checkoutForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!cart.size || !validateInputs()) return;
  if (shippingMethod() === 'lima' && quoteCents() === null) {
    openDeliveryMap();
    if (!el('map-picker').hidden) {
      if (!quoteRequest && !mapStatus) setMapStatus('pinRequired');
      el('map-picker').scrollIntoView({ block: 'nearest' });
      el('delivery-map').focus({ preventScroll: true });
    }
    return;
  }
  await submitYapeOrder();
});
el('whatsapp-fallback-btn')?.addEventListener('click', () => {
  if (!cart.size || !validateInputs()) return;
  prepareReview();
});
el('copy-order').addEventListener('click', async () => {
  const message = el('order-message');
  try {
    await navigator.clipboard.writeText(message.value);
    el('order-status').textContent = word('orderCopied');
  } catch {
    message.focus();
    message.select();
    el('order-status').textContent = word('orderSelected');
  }
});
el('gallery').addEventListener('click', (event) => {
  const button = event.target.closest('[data-gallery]');
  if (!button) return;
  const photo = gallery[button.dataset.gallery];
  el('detail-body').innerHTML = `<figure class="dialog-photo"><figcaption><h2 id="detail-title">${photo[language]}</h2></figcaption>
    <img src="assets/${photo.image}.webp" alt="${photo[language]}"></figure>`;
  detailDialog.showModal();
});
el('carousel-prev')?.addEventListener('click', () => scrollCarouselTo(carouselIndex - 1));
el('carousel-next')?.addEventListener('click', () => scrollCarouselTo(carouselIndex + 1));
el('carousel-dots')?.addEventListener('click', (event) => {
  const dot = event.target.closest('[data-slide]');
  if (dot) scrollCarouselTo(Number(dot.dataset.slide));
});
el('hero-prev')?.addEventListener('click', () => { showHeroSlide(heroSlideIndex - 1); startHeroAutoplay(); });
el('hero-next')?.addEventListener('click', () => { showHeroSlide(heroSlideIndex + 1); startHeroAutoplay(); });
el('hero-dots')?.addEventListener('click', (event) => {
  const dot = event.target.closest('[data-hero-slide]');
  if (dot) { showHeroSlide(Number(dot.dataset.heroSlide)); startHeroAutoplay(); }
});
el('hero-carousel')?.addEventListener('mouseenter', () => clearInterval(heroTimer));
el('hero-carousel')?.addEventListener('mouseleave', startHeroAutoplay);
startHeroAutoplay();
el('video-grid')?.addEventListener('click', (event) => {
  const poster = event.target.closest('.video-poster');
  if (!poster) return;
  const frame = poster.closest('.video-frame');
  const id = frame?.dataset.videoId;
  const title = frame?.dataset.videoTitle || 'YouTube Video';
  if (!id) return;
  frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
});
el('journal').addEventListener('click', (event) => {
  const button = event.target.closest('[data-article]');
  if (!button) return;
  const [title, , ...paragraphs] = journal[button.dataset.article][language];
  el('detail-body').innerHTML = `<article class="dialog-article"><h2 id="detail-title">${title}</h2>
    ${paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('')}</article>`;
  detailDialog.showModal();
});
el('delivery-date').addEventListener('change', renderTimes);
scheduleForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const date = el('delivery-date').value;
  const time = el('delivery-time').value;
  if (!verifiedDelivery || !deliverySlots(date, verifiedDelivery.paid).includes(time)) {
    if (verifiedDelivery) renderSchedule();
    el('delivery-time').setCustomValidity(word('slotError'));
    el('delivery-time').reportValidity();
    return;
  }
  const message = [
    word('slotMessage') + ' ' + verifiedDelivery.order + '.',
    word('slotDate') + ': ' + dateLabel(date),
    word('slotTime') + ': ' + time + ' (Lima)'
  ];
  const delivery = receiptData?.state === 'paid' && receiptData.order === verifiedDelivery.order ? receiptData.delivery : null;
  if (delivery) message.push('', word('recipient') + ': ' + delivery.name, word('phone') + ': ' + delivery.phone,
    word('address') + ': ' + delivery.address + ', ' + delivery.district, word('reference') + ': ' + delivery.reference,
    word('pinLink') + ': https://www.google.com/maps?q=' + delivery.lat + ',' + delivery.lng);
  window.open(whatsApp(message.join('\n')), '_blank', 'noopener,noreferrer');
});
el('delivery-time').addEventListener('change', (event) => event.target.setCustomValidity(''));
el('delivery-date').addEventListener('change', () => el('delivery-time').setCustomValidity(''));
window.addEventListener('hashchange', openDeliveryLink);
window.addEventListener('storage', (event) => {
  if (event.key === storageKey) {
    cart = restoreCart();
    renderCart();
  }
});

renderLanguage();
openDeliveryLink();
configurePayments();
