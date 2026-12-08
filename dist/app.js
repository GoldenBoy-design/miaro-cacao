const selectors = (selector) => document.querySelector(selector);
const filters = selectors('#filters');
const productGrid = selectors('#products');
const order = selectors('#order-form');
const productSelect = selectors('#order-product');
const amount = selectors('#order-amount');
const notes = selectors('#order-notes');
const draft = selectors('#draft');
const draftText = selectors('#draft-text');
const copyStatus = selectors('#copy-status');
const dialog = selectors('#detail');
const detailBody = selectors('#detail-body');
const navigation = selectors('#navigation');
const menu = selectors('.menu-toggle');
const languageButton = selectors('#language');
const whatsapp = selectors('#whatsapp');

// Set the business WhatsApp number here, including its country code and digits only.
const whatsappNumber = '';

const translated = {
  skip: 'Skip to content', menu: 'Menu', navProducts: 'Products', navStory: 'Tree to cup',
  navGallery: 'Gallery', navJournal: 'Journal', navContact: 'Orders', heroTag: 'Cacao from Peru',
  heroTitle: 'Pure craft<br> cacao.', heroIntro: 'From whole beans to hot chocolate. Explore cacao for cooking, steeping, and sipping.',
  heroProducts: 'Explore products', heroStory: 'Get to know cacao', productsTitle: 'Find your cacao',
  productsIntro: 'Choose a format for whatever you want to make.', storyTitle: 'From tree to cup',
  storyIntro: 'Cacao flavor starts inside the pod. Fermentation and drying help develop its aroma, and roasting brings out familiar chocolate notes.',
  storyMore: 'The same beans can become nibs, cacao paste, or cacao powder. The roasted husks can also be steeped for an infusion.',
  storyLink: 'Read the guides', galleryTitle: 'Cacao up close', journalTitle: 'Guides and recipes',
  contactTitle: 'Prepare your order', contactIntro: 'Choose a product and a quantity to draft an inquiry.',
  contactNote: 'You can copy your draft. Miaro’s contact channel is pending confirmation.',
  productLabel: 'Product', amountLabel: 'Quantity in kg', notesLabel: 'Additional details (optional)',
  draftButton: 'Prepare draft', draftLabel: 'Order draft', copy: 'Copy draft', send: 'Send via WhatsApp',
  faqTitle: 'Frequently asked questions', footerText: 'Pure craft cacao', footerFaq: 'Frequently asked questions',
  close: 'Close', heroAlt: 'An open cacao pod surrounded by beans and leaves', treeAlt: 'Cacao pods growing on a tree trunk'
};

const labels = {
  es: {
    all: 'Todos', grain: 'En grano', kitchen: 'Para cocinar', infusion: 'Para infusionar',
    view: 'Ver producto', ask: 'Preparar pedido', read: 'Leer guía', nav: 'Navegación principal',
    filter: 'Filtrar productos', copied: 'Borrador copiado.', selectCopy: 'Texto seleccionado para copiar.',
    packs: 'Cantidad de paquetes', packUnit: ['paquete', 'paquetes'], hello: 'Hola, Miaro. Quisiera consultar disponibilidad y precio de',
    title: 'Miaro | Cacao puro y artesanal'
  },
  en: {
    all: 'All', grain: 'Whole beans', kitchen: 'For cooking', infusion: 'For steeping',
    view: 'View product', ask: 'Prepare order', read: 'Read guide', nav: 'Main navigation',
    filter: 'Filter products', copied: 'Draft copied.', selectCopy: 'Text selected for copying.',
    packs: 'Number of packs', packUnit: ['pack', 'packs'], hello: 'Hello, Miaro. I’d like to ask about availability and pricing for',
    title: 'Miaro | Pure craft cacao'
  }
};

const textNodes = [...document.querySelectorAll('[data-i]')].map((element) => ({
  element, key: element.dataset.i, spanish: element.innerHTML
}));
const imageNodes = [...document.querySelectorAll('[data-alt]')].map((element) => ({
  element, key: element.dataset.alt, spanish: element.alt
}));
const languageParam = new URLSearchParams(location.search).get('lang');
let language = languageParam === 'en' ? 'en' : 'es';
let activeFilter = 'all';

function label(key) {
  return labels[language][key];
}

function renderFilters() {
  filters.setAttribute('aria-label', label('filter'));
  filters.innerHTML = ['all', 'grain', 'kitchen', 'infusion'].map((category) => `
    <button type="button" class="filter" data-category="${category}" aria-pressed="${category === activeFilter}">${label(category)}</button>
  `).join('');
}

function syncFilter() {
  for (const button of filters.children) {
    button.setAttribute('aria-pressed', String(button.dataset.category === activeFilter));
  }
  for (const card of productGrid.children) {
    card.hidden = activeFilter !== 'all' && card.dataset.category !== activeFilter;
  }
}

function renderProducts() {
  productGrid.innerHTML = products.map((product) => {
    const [name, description] = product[language];
    return `<article class="product-card" data-category="${product.category}">
      <button type="button" class="product-image" data-product="${product.id}" aria-label="${name}" tabindex="-1">
        <img src="assets/${product.id}.webp" alt="" width="440" height="440" loading="lazy">
      </button>
      <h3>${name}</h3><p>${description}</p>
      <button type="button" class="text-button" data-product="${product.id}" aria-label="${label('view')} · ${name}">${label('view')}</button>
    </article>`;
  }).join('');
  syncFilter();
}

function renderGallery() {
  selectors('#gallery').innerHTML = gallery.map((photo, index) => `
    <button type="button" class="gallery-item" data-photo="${index}">
      <img src="assets/${photo.image}.webp" width="508" height="1024" loading="lazy" alt="">
      <span>${photo[language]}</span>
    </button>
  `).join('');
}

function renderJournal() {
  selectors('#journal').innerHTML = journal.map((article, index) => {
    const [title, summary] = article[language];
    return `<article class="journal-card"><h3>${title}</h3><p>${summary}</p>
      <button type="button" class="text-button" data-article="${index}" aria-label="${label('read')} · ${title}">${label('read')}</button></article>`;
  }).join('');
}

function renderFaq() {
  selectors('#faq-list').innerHTML = faq[language].map(([question, answer]) => `
    <details><summary>${question}</summary><p>${answer}</p></details>
  `).join('');
}

function renderOrderProducts() {
  const current = productSelect.value;
  productSelect.innerHTML = products.map((product) => `<option value="${product.id}">${product[language][0]}</option>`).join('');
  if (current) productSelect.value = current;
  updateUnit();
}

function updateUnit() {
  const isPack = productSelect.value === 'filtrantes';
  const unitLabel = order.querySelector('[data-i="amountLabel"]');
  unitLabel.textContent = isPack ? label('packs') : language === 'es' ? 'Cantidad en kg' : 'Quantity in kg';
  amount.min = isPack ? '1' : '0.01';
  amount.step = isPack ? '1' : '0.01';
  if (isPack && amount.value !== '') amount.value = String(Math.max(1, Math.round(amount.valueAsNumber)));
}

function renderLanguage() {
  document.documentElement.lang = language;
  document.title = label('title');
  languageButton.textContent = language === 'es' ? 'EN' : 'ES';
  languageButton.lang = language === 'es' ? 'en' : 'es';
  languageButton.setAttribute('aria-label', language === 'es' ? 'View in English' : 'Ver en español');
  navigation.setAttribute('aria-label', label('nav'));
  for (const { element, key, spanish } of textNodes) element.innerHTML = language === 'es' ? spanish : translated[key];
  for (const { element, key, spanish } of imageNodes) element.alt = language === 'es' ? spanish : translated[key];
  if (whatsappNumber) selectors('[data-i="contactNote"]').hidden = true;
  renderFilters();
  renderProducts();
  renderGallery();
  renderJournal();
  renderFaq();
  renderOrderProducts();
  if (!draft.hidden) prepareDraft();
}

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.toggleAttribute('data-open', open);
}

function showProduct(product) {
  const [name, description, use] = product[language];
  detailBody.innerHTML = `<article class="dialog-product">
    <img src="assets/${product.id}.webp" width="440" height="440" alt="${name}">
    <div><h2 id="detail-title">${name}</h2><p>${description}</p><p>${use}</p>
    <a class="pill bright" data-order="${product.id}" href="#contacto">${label('ask')}</a></div>
  </article>`;
  dialog.showModal();
}

function showPhoto(photo) {
  const caption = photo[language];
  detailBody.innerHTML = `<figure class="dialog-photo"><figcaption><h2 id="detail-title">${caption}</h2></figcaption>
    <img src="assets/${photo.image}.webp" alt="${caption}"></figure>`;
  dialog.showModal();
}

function showArticle(article) {
  const [title, , ...paragraphs] = article[language];
  detailBody.innerHTML = `<article class="dialog-article"><h2 id="detail-title">${title}</h2>
    ${paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('')}</article>`;
  dialog.showModal();
}

function prepareDraft() {
  const product = products.find(({ id }) => id === productSelect.value);
  const formatted = Intl.NumberFormat(language).format(amount.valueAsNumber);
  const unit = product.id === 'filtrantes' ? label('packUnit')[amount.valueAsNumber === 1 ? 0 : 1] : 'kg';
  const extra = notes.value.trim();
  const message = `${label('hello')} ${formatted} ${unit} · ${product[language][0]}.${extra ? `\n${extra}` : ''}`;
  draftText.value = message;
  copyStatus.textContent = '';
  draft.hidden = false;
  if (whatsappNumber) {
    whatsapp.href = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    whatsapp.hidden = false;
  }
}

languageButton.addEventListener('click', () => {
  language = language === 'es' ? 'en' : 'es';
  const url = new URL(location.href);
  if (language === 'en') url.searchParams.set('lang', 'en');
  else url.searchParams.delete('lang');
  try { history.replaceState(null, '', url); } catch { /* Local files may restrict history updates. */ }
  renderLanguage();
});
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});
filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  activeFilter = button.dataset.category;
  syncFilter();
});
productGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-product]');
  if (button) showProduct(products.find((product) => product.id === button.dataset.product));
});
selectors('#gallery').addEventListener('click', (event) => {
  const button = event.target.closest('[data-photo]');
  if (button) showPhoto(gallery[button.dataset.photo]);
});
selectors('#journal').addEventListener('click', (event) => {
  const button = event.target.closest('[data-article]');
  if (button) showArticle(journal[button.dataset.article]);
});
dialog.addEventListener('click', (event) => {
  const link = event.target.closest('[data-order]');
  if (!link) return;
  productSelect.value = link.dataset.order;
  updateUnit();
  draft.hidden = true;
  dialog.close();
  productSelect.focus({ preventScroll: true });
});
productSelect.addEventListener('change', updateUnit);
order.addEventListener('input', () => { draft.hidden = true; });
order.addEventListener('submit', (event) => {
  event.preventDefault();
  prepareDraft();
  draftText.focus();
});
selectors('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draftText.value);
    copyStatus.textContent = label('copied');
  } catch {
    draftText.focus();
    draftText.select();
    copyStatus.textContent = label('selectCopy');
  }
});

renderLanguage();
