import {
  AD_POSTERS as DEFAULT_ADS,
  CATEGORIES as DEFAULT_CATEGORIES,
  HERO_POSTERS as DEFAULT_POSTERS,
  PAYMENT_CONFIG as DEFAULT_PAYMENT,
  PRODUCTS as DEFAULT_PRODUCTS,
  SERVICEABLE_PINS,
  UI_TEXT,
  VENDORS as DEFAULT_VENDORS,
} from './data.js';
import { getCategoryCardSVG, getCategoryIconSVG, getHeroBannerSVG, getProductSVG, getVendorLogoSVG } from './illustrations.js';
import { createAdminPanel } from './admin.js';
import { createVendorPortal } from './vendor.js';
import { bindImageUploadListeners } from './media.js';
import { buildInvoiceModel, renderInvoicePreviewHtml, triggerPrintPdf } from './invoice.js';

const STORAGE_KEY = 'gramathu-kalam-state-v2';
const CATALOG_KEY = 'gramathu-kalam-catalog-v1';
const GIFT_WRAP_FEE = 30;

function cloneDefaults() {
  return {
    categories: structuredClone(DEFAULT_CATEGORIES),
    vendors: structuredClone(DEFAULT_VENDORS),
    products: structuredClone(DEFAULT_PRODUCTS),
    posters: structuredClone(DEFAULT_POSTERS),
    ads: structuredClone(DEFAULT_ADS),
    settings: {
      merchantName: DEFAULT_PAYMENT.merchantName,
      provider: DEFAULT_PAYMENT.provider,
      upiId: DEFAULT_PAYMENT.upiId,
      qrImage: DEFAULT_PAYMENT.qrImage,
      supportPhone: '+91 70108 57059',
      freeDeliveryThreshold: 500,
      deliveryFee: 40,
      promoCode: 'PONGAL10',
      promoPercent: 10,
      footerBrand: 'PANDAMATRU VANIGAM BY GRAMATHU KALAM',
      footerBrandTa: 'பண்டமாற்று வணிகம் · கிராமத்து களம்',
      footerAddress: 'NO 9, OMSAKTHI AVENUE, NANDIVARAM, GUDUVANCHERY, CHENGALPATTU - 603202',
      footerAddressTa: 'எண் 9, ஓம்சக்தி அவென்யூ, நந்திவரம், கூடுவாஞ்சேரி, செங்கல்பட்டு - 603202',
      whatsappUrl: 'https://wa.me/917010857059',
      facebookUrl: 'https://www.facebook.com/gramathukalam',
      instagramUrl: 'https://www.instagram.com/gramathukalam',
      youtubeUrl: 'https://www.youtube.com/',
    },
  };
}

function loadCatalog() {
  const defaults = cloneDefaults();
  try {
    const saved = localStorage.getItem(CATALOG_KEY);
    if (!saved) return defaults;
    const parsed = JSON.parse(saved);
    const posters = Array.isArray(parsed.posters) && parsed.posters.length ? parsed.posters : defaults.posters;
    posters.forEach((p) => {
      if (p.eyebrow?.en === 'GRAMATHU KALAM') p.eyebrow.en = 'PANDAMARTRU VANIGAM';
      if (p.eyebrow?.ta === 'கிராமத்து களம்') p.eyebrow.ta = 'பண்டமாற்று வணிகம்';
    });
    const categories = Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : defaults.categories;
    const vendors = Array.isArray(parsed.vendors) && parsed.vendors.length ? parsed.vendors : defaults.vendors;
    const products = Array.isArray(parsed.products) ? parsed.products : defaults.products;
    // Migrate existing browser caches seamlessly so new categories/vendors/products appear immediately
    for (const newCatId of ['nursery-farm', 'handloom', 'handmade-toys', 'clay-pot', 'wood-furniture', 'test-1', 'test-2', 'test-3', 'test-4']) {
      if (!categories.some((c) => c.id === newCatId)) {
        const defCat = defaults.categories.find((c) => c.id === newCatId);
        if (defCat) categories.push(defCat);
      }
    }
    for (const newVenId of ['nursery-farm', 'handloom-weavers', 'toy-artisans', 'clay-potters', 'wood-craftsmen']) {
      if (!vendors.some((v) => v.id === newVenId)) {
        const defVen = defaults.vendors.find((v) => v.id === newVenId);
        if (defVen) vendors.push(defVen);
      }
    }
    for (const defProd of defaults.products.filter((p) => ['nursery-farm', 'handloom', 'handmade-toys', 'clay-pot', 'wood-furniture'].includes(p.category))) {
      if (!products.some((p) => p.id === defProd.id)) products.push(defProd);
    }
    const settings = { ...defaults.settings, ...(parsed.settings || {}) };
    if (!settings.facebookUrl || settings.facebookUrl === 'https://www.facebook.com/') {
      settings.facebookUrl = 'https://www.facebook.com/gramathukalam';
    }
    if (!settings.instagramUrl || settings.instagramUrl === 'https://www.instagram.com/') {
      settings.instagramUrl = 'https://www.instagram.com/gramathukalam';
    }
    const ads = Array.isArray(parsed.ads) && parsed.ads.length ? parsed.ads : defaults.ads;
    return {
      categories,
      vendors,
      products,
      posters,
      ads,
      settings,
    };
  } catch {
    return defaults;
  }
}

const defaultState = {
  lang: 'en',
  activeTab: 'home',
  category: 'all',
  vendor: 'all',
  activeVendorStore: null,
  search: '',
  sort: 'featured',
  pongalOnly: false,
  pin: null,
  pinArea: null,
  address: null, // { label, name, phone, street, landmark, city, mapUrl, lat, lng }
  user: null,
  cart: {},
  wishlist: [],
  giftWrap: false,
  promoCode: '',
  orders: [],
};

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { ...defaultState };
    return { ...defaultState, ...JSON.parse(saved), activeTab: 'home', activeVendorStore: null };
  } catch {
    return { ...defaultState };
  }
}

let catalog = loadCatalog();
let state = loadState();
let toastTimer = null;
let selectedPayMethod = 'upi';

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lang: state.lang,
        pin: state.pin,
        pinArea: state.pinArea,
        address: state.address,
        user: state.user,
        cart: state.cart,
        wishlist: state.wishlist,
        giftWrap: state.giftWrap,
        promoCode: state.promoCode,
        orders: state.orders,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function saveCatalog() {
  try {
    localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog));
  } catch {
    // Ignore storage quota errors
  }
}

function saveAll() {
  saveState();
  saveCatalog();
}

function resetDefaults() {
  catalog = cloneDefaults();
  state.category = 'all';
  state.vendor = 'all';
  state.activeVendorStore = null;
  saveCatalog();
}

function t(key, ...args) {
  const val = UI_TEXT[state.lang][key];
  return typeof val === 'function' ? val(...args) : val;
}

function formatINR(amount) {
  return `₹${Math.round(amount)}`;
}

function getVendor(vendorId) {
  return catalog.vendors.find((v) => v.id === vendorId) || catalog.vendors[0];
}

function getProduct(productId) {
  return catalog.products.find((p) => p.id === productId);
}

function getCartCount() {
  return Object.values(state.cart).reduce((sum, n) => sum + n, 0);
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2400);
}

function renderProductCtaHtml(product) {
  const qty = state.cart[product.id] || 0;
  const name = product.name[state.lang];
  return qty > 0
    ? `
      <div class="qty-stepper" role="group" aria-label="${t('qtyLabel')}: ${name}">
        <button type="button" class="qty-btn" data-qty-delta="-1" data-product-id="${product.id}" aria-label="Decrease ${name}">−</button>
        <span class="qty-value">${qty}</span>
        <button type="button" class="qty-btn" data-qty-delta="1" data-product-id="${product.id}" aria-label="Increase ${name}">+</button>
      </div>`
    : `<button type="button" class="btn-add" data-add-id="${product.id}">${t('add')}</button>`;
}

function renderProductMedia(product) {
  if (product.image) {
    return `<img src="${product.image}" alt="${product.name[state.lang]}" class="real-photo" loading="lazy" />`;
  }
  return getProductSVG(product.artId || product.category);
}

function renderCategoryMedia(category) {
  if (category.image) {
    return `<img src="${category.image}" alt="${category.label[state.lang]}" class="real-photo" loading="lazy" />`;
  }
  return getCategoryCardSVG(category.artKey || category.id);
}

function renderVendorMedia(vendor) {
  if (vendor.logo) {
    return `<img src="${vendor.logo}" alt="${vendor.name[state.lang]}" class="real-photo" loading="lazy" />`;
  }
  return getVendorLogoSVG(vendor.id);
}

function isWished(productId) {
  return Array.isArray(state.wishlist) && state.wishlist.includes(productId);
}

function toggleWishlist(productId) {
  if (!Array.isArray(state.wishlist)) state.wishlist = [];
  const idx = state.wishlist.indexOf(productId);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    showToast('Removed from saved items');
  } else {
    state.wishlist.push(productId);
    showToast('Saved to favorites ♥');
  }
  saveState();
  document.querySelectorAll(`[data-wish-id="${productId}"]`).forEach((btn) => {
    const active = isWished(productId);
    btn.setAttribute('aria-pressed', String(active));
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="${active ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-4.5-9.2-8.7C1 8.8 3.2 5 7 5c2.2 0 3.7 1.2 5 2.9C13.3 6.2 14.8 5 17 5c3.8 0 6 3.8 4.2 7.3C19 16.5 12 21 12 21Z"/></svg>`;
  });
}

function renderProductCard(product, isCarousel = false, showVendor = true) {
  const name = product.name[state.lang];
  const unit = product.unit[state.lang];
  const vendor = getVendor(product.vendorId);
  const wished = isWished(product.id);

  const wrapperStart = isCarousel
    ? `<article class="product-card carousel-slide" role="group" aria-roledescription="slide">`
    : `<article class="product-card">`;

  return `
    ${wrapperStart}
      <div style="position:relative;">
        <button type="button" class="product-art-btn" data-detail-id="${product.id}" aria-label="${name}">
          ${renderProductMedia(product)}
        </button>
        <button type="button" class="card-wish-btn" data-wish-id="${product.id}" aria-pressed="${wished}" aria-label="Save ${name}">
          <svg viewBox="0 0 24 24" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-4.5-9.2-8.7C1 8.8 3.2 5 7 5c2.2 0 3.7 1.2 5 2.9C13.3 6.2 14.8 5 17 5c3.8 0 6 3.8 4.2 7.3C19 16.5 12 21 12 21Z"/></svg>
        </button>
      </div>
      <div class="product-body">
        <button type="button" class="product-name-btn" data-detail-id="${product.id}">${name}</button>
        ${
          showVendor && vendor
            ? `<button type="button" class="product-vendor-link" data-open-vendor="${vendor.id}">${vendor.name[state.lang]}</button>`
            : ''
        }
        <span class="product-unit">${unit}</span>
        <span class="product-price">${formatINR(product.price)}</span>
        <div class="product-cta-slot">${renderProductCtaHtml(product)}</div>
      </div>
    </article>
  `;
}

function applyTranslations() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const text = t(key);
    if (text !== undefined) el.textContent = text;
  });

  document.getElementById('searchInput').placeholder = t('searchPlaceholder');
  document.getElementById('pinInput').placeholder = t('pinPlaceholder');
  document.getElementById('carouselPrev').setAttribute('aria-label', t('prevSlide'));
  document.getElementById('carouselNext').setAttribute('aria-label', t('nextSlide'));
  const phoneEl = document.getElementById('supportPhoneText');
  if (phoneEl) phoneEl.textContent = catalog.settings.supportPhone;

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const authBtn = document.getElementById('authBtn');
  if (state.user) {
    const first = state.user.name.trim().split(/\s+/)[0];
    authBtn.textContent = first;
    authBtn.classList.add('signed-in');
  } else {
    authBtn.textContent = t('signIn');
    authBtn.classList.remove('signed-in');
  }

  const pinVal = document.getElementById('pinValue');
  if (state.pin) {
    const labelPrefix = state.address?.label ? `${state.address.label} · ` : '';
    const areaText = state.address?.city || state.pinArea || '';
    pinVal.textContent = areaText ? `${labelPrefix}${state.pin} · ${areaText.split(',')[0]}` : `${labelPrefix}${state.pin}`;
  } else {
    pinVal.textContent = t('enterPin');
  }
}

// Hero Poster Carousel
let heroIndex = 0;
let heroTimer = null;
let heroPaused = false;
let heroScrollTimer = null;

function renderHeroPosters() {
  const track = document.getElementById('heroTrack');
  const dots = document.getElementById('heroDots');
  if (!track || !dots) return;

  const posters = catalog.posters;
  const prevScroll = track.scrollLeft;
  track.innerHTML = posters
    .map((poster, i) => {
      const media = poster.svg
        ? `<div class="hero-slide-svg">${getHeroBannerSVG()}</div>`
        : `<img class="hero-slide-media" src="${poster.image}" alt="${poster.alt[state.lang]}" loading="${i === 0 ? 'eager' : 'lazy'}" />`;
      const HeadingTag = i === 0 ? 'h1' : 'h2';
      return `
        <div class="hero-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${posters.length}">
          ${media}
          <div class="hero-scrim hero-scrim-${poster.scrim}" aria-hidden="true"></div>
          <div class="hero-slide-content">
            <span class="hero-eyebrow">${poster.eyebrow[state.lang]}</span>
            <${HeadingTag} class="hero-title">${poster.title[state.lang]}</${HeadingTag}>
            <p class="hero-sub">${poster.sub[state.lang]}</p>
            <button type="button" class="hero-cta" data-hero-action="${poster.action}">${poster.cta[state.lang]}</button>
          </div>
        </div>
      `;
    })
    .join('');

  dots.innerHTML = posters
    .map(
      (p, i) =>
        `<button type="button" class="hero-dot" data-hero-dot="${i}" aria-label="${p.title[state.lang]} (${i + 1} of ${posters.length})" aria-current="${i === heroIndex ? 'true' : 'false'}"></button>`
    )
    .join('');

  if (prevScroll > 0) track.scrollLeft = prevScroll;
}

function goToHeroSlide(index, announce = false) {
  const track = document.getElementById('heroTrack');
  const posters = catalog.posters;
  if (!track || !track.children.length) return;
  const total = posters.length;
  const next = ((index % total) + total) % total;
  heroIndex = next;
  track.scrollTo({ left: next * track.clientWidth });
  syncHeroDots(next);
  if (announce) {
    document.getElementById('heroStatus').textContent = `Poster ${next + 1} of ${total}: ${posters[next].title[state.lang]}`;
  }
}

function syncHeroDots(index) {
  document.querySelectorAll('#heroDots .hero-dot').forEach((d, i) => {
    d.setAttribute('aria-current', i === index ? 'true' : 'false');
  });
}

function startHeroAutoplay() {
  clearInterval(heroTimer);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  heroTimer = setInterval(() => {
    if (!heroPaused && state.activeTab === 'home' && !document.hidden && !document.querySelector('dialog[open]')) {
      goToHeroSlide(heroIndex + 1, false);
    }
  }, 5500);
}

function getOpenCategories() {
  return catalog.categories.filter((c) => c.id === 'all' || c.enabled !== false);
}

function renderCategoriesStrip() {
  const openCats = getOpenCategories();
  if (state.category !== 'all' && !openCats.some((c) => c.id === state.category)) {
    state.category = 'all';
  }
  const seeAllBtn = document.getElementById('seeAllCategoriesBtn');
  if (seeAllBtn) {
    const catCount = Math.max(0, openCats.length - 1);
    seeAllBtn.textContent = state.lang === 'ta' ? `அனைத்தும் (${catCount}) →` : `See all ${catCount} →`;
  }
  const strip = document.getElementById('categoryStrip');
  strip.innerHTML = openCats
    .map((cat) => {
      const active = state.category === cat.id;
      return `
        <button type="button" class="cat-item" data-category="${cat.id}" aria-pressed="${active}">
          <span class="cat-circle" style="background: ${cat.bg}">
            ${getCategoryIconSVG(cat.artKey || cat.id)}
          </span>
          <span class="cat-label">${cat.label[state.lang]}</span>
        </button>
      `;
    })
    .join('');
}

// Pongal Picks Carousel
let carouselSettledIndex = 0;
let carouselPendingIndex = null;
let carouselScrollTimer = null;
let carouselRafPending = false;

function getNearestSlideIndex() {
  const track = document.getElementById('pongalTrack');
  const slides = [...track.children];
  if (!slides.length) return 0;
  const trackLeft = track.scrollLeft;
  let nearest = 0;
  let minDiff = Infinity;
  slides.forEach((slide, i) => {
    const diff = Math.abs(slide.offsetLeft - trackLeft - 14);
    if (diff < minDiff) {
      minDiff = diff;
      nearest = i;
    }
  });
  return nearest;
}

function updateActiveMarker(index) {
  document.querySelectorAll('#carouselMarkers .marker-dot').forEach((dot, i) => {
    dot.setAttribute('aria-current', i === index ? 'true' : 'false');
  });
}

function syncCarouselButtons(index, total) {
  const prev = document.getElementById('carouselPrev');
  const next = document.getElementById('carouselNext');
  const wasPrevFocused = document.activeElement === prev;
  const wasNextFocused = document.activeElement === next;

  prev.disabled = index <= 0;
  next.disabled = index >= total - 1;

  if (prev.disabled && wasPrevFocused) next.focus();
  if (next.disabled && wasNextFocused) prev.focus();
}

function scrollCarouselToSlide(index) {
  const track = document.getElementById('pongalTrack');
  const slides = [...track.children];
  const clamped = Math.max(0, Math.min(slides.length - 1, index));
  carouselPendingIndex = clamped;
  updateActiveMarker(clamped);
  const target = slides[clamped];
  if (!target) return;
  const targetLeft = Math.max(0, target.offsetLeft - 14);
  track.scrollTo({ left: targetLeft });
}

function handleCarouselSettled(announce = true) {
  const track = document.getElementById('pongalTrack');
  const total = track.children.length;
  const settled = getNearestSlideIndex();
  carouselPendingIndex = null;
  updateActiveMarker(settled);
  syncCarouselButtons(settled, total);

  if (announce && settled !== carouselSettledIndex) {
    const status = document.getElementById('carouselStatus');
    const slideLabel = track.children[settled]?.getAttribute('aria-label') || `${settled + 1} of ${total}`;
    status.textContent = `Slide ${slideLabel}`;
  }
  carouselSettledIndex = settled;
}

function renderPongalCarousel() {
  const track = document.getElementById('pongalTrack');
  const markersEl = document.getElementById('carouselMarkers');
  const picks = catalog.products.filter((p) => p.pongalPick);
  const prevScrollLeft = track.scrollLeft;

  track.innerHTML = picks
    .map((p, i) =>
      renderProductCard(p, true, true).replace(
        'aria-roledescription="slide">',
        `aria-roledescription="slide" aria-label="${i + 1} of ${picks.length}">`
      )
    )
    .join('');

  if (prevScrollLeft > 0) track.scrollLeft = prevScrollLeft;

  const currentIdx = getNearestSlideIndex();
  markersEl.innerHTML = picks
    .map(
      (p, i) =>
        `<button type="button" class="marker-dot" data-slide-index="${i}" aria-label="${p.name[state.lang]} (${i + 1} of ${picks.length})" aria-current="${i === currentIdx ? 'true' : 'false'}"></button>`
    )
    .join('');

  carouselSettledIndex = currentIdx;
  syncCarouselButtons(currentIdx, picks.length);
}

function getFilteredProducts() {
  const query = state.search.trim().toLowerCase();
  let list = catalog.products.filter((p) => {
    if (state.category !== 'all' && p.category !== state.category) return false;
    if (state.vendor !== 'all' && p.vendorId !== state.vendor) return false;
    if (state.pongalOnly && !p.pongalPick) return false;
    if (query) {
      const v = getVendor(p.vendorId);
      const hay = `${p.name.en} ${p.name.ta} ${p.code} ${p.origin.en} ${p.category} ${v?.name.en || ''} ${v?.name.ta || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  switch (state.sort) {
    case 'price-asc':
      list = [...list].sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      list = [...list].sort((a, b) => b.price - a.price);
      break;
    case 'name-asc':
      list = [...list].sort((a, b) => a.name[state.lang].localeCompare(b.name[state.lang]));
      break;
    default:
      break;
  }
  return list;
}

function renderMarketGrid() {
  const grid = document.getElementById('marketGrid');
  const countEl = document.getElementById('marketCount');
  const chipsEl = document.getElementById('activeChips');
  const badgeEl = document.getElementById('filterBadge');

  const items = getFilteredProducts();
  countEl.textContent = t('productsCount', items.length);

  let activeCount = 0;
  const chips = [];
  if (state.category !== 'all') {
    const cat = catalog.categories.find((c) => c.id === state.category);
    if (cat) {
      activeCount++;
      chips.push({ label: cat.label[state.lang], clear: 'category' });
    }
  }
  if (state.vendor !== 'all') {
    const v = catalog.vendors.find((x) => x.id === state.vendor);
    if (v) {
      activeCount++;
      chips.push({ label: v.name[state.lang], clear: 'vendor' });
    }
  }
  if (state.pongalOnly) {
    activeCount++;
    chips.push({ label: t('onlyPongal'), clear: 'pongalOnly' });
  }
  if (state.sort !== 'featured') {
    activeCount++;
    const sortMap = {
      'price-asc': t('sortPriceLow'),
      'price-desc': t('sortPriceHigh'),
      'name-asc': t('sortName'),
    };
    chips.push({ label: sortMap[state.sort], clear: 'sort' });
  }

  if (activeCount > 0) {
    badgeEl.hidden = false;
    badgeEl.textContent = String(activeCount);
    chipsEl.hidden = false;
    chipsEl.innerHTML =
      chips
        .map(
          (c) =>
            `<button type="button" class="active-chip" data-clear-filter="${c.clear}">${c.label} <span aria-hidden="true">×</span></button>`
        )
        .join('') +
      `<button type="button" class="active-chip active-chip-clear" data-clear-filter="all">${t('resetFilters')}</button>`;
  } else {
    badgeEl.hidden = true;
    chipsEl.hidden = true;
    chipsEl.innerHTML = '';
  }

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
          </svg>
        </div>
        <h3 class="empty-title">${t('noResultsTitle')}</h3>
        <p class="empty-sub">${t('noResultsSub')}</p>
        <button type="button" class="btn-primary" data-clear-filter="all">${t('resetFilters')}</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map((p) => renderProductCard(p, false, true)).join('');
}

function renderCategoriesTab() {
  const container = document.getElementById('categoriesList');
  container.innerHTML = getOpenCategories()
    .filter((c) => c.id !== 'all')
    .map((cat) => {
      const count = catalog.products.filter((p) => p.category === cat.id).length;
      return `
        <button type="button" class="category-tile" data-jump-category="${cat.id}">
          <span class="category-tile-art">${renderCategoryMedia(cat)}</span>
          <span class="category-tile-title">${cat.label[state.lang]}</span>
          <span class="category-tile-count">${t('productsCount', count)}</span>
        </button>
      `;
    })
    .join('');
}

function renderVendorsTab() {
  const dir = document.getElementById('vendorsDirectory');
  const storefront = document.getElementById('vendorStorefront');

  if (state.activeVendorStore) {
    const v = getVendor(state.activeVendorStore);
    const goods = catalog.products.filter((p) => p.vendorId === v.id);
    const vs = vendorPortal?.getSessionInfo();
    const isOwner = vs && vs.vendorId === v.id;
    dir.hidden = true;
    storefront.hidden = false;
    storefront.innerHTML = `
      <div class="vendors-intro-row" style="margin-block-end:0.35rem;">
        <button type="button" class="vendor-back-btn" id="backToVendorsBtn" style="margin:0;">${t('backToVendors')}</button>
        <button type="button" class="btn-outline vendor-login-trigger" data-open-vendor-portal="${v.id}">${isOwner ? 'Manage my shop' : 'Seller login'}</button>
      </div>
      <div class="storefront-banner">
        <div class="storefront-head">
          <div class="storefront-avatar">${renderVendorMedia(v)}</div>
          <div style="min-inline-size:0;">
            <h1 class="section-title view-title" style="font-size:1.3rem;">${v.name[state.lang]}</h1>
            <p class="section-sub">${v.region[state.lang]}</p>
            <div class="storefront-meta">
              ${v.verified !== false ? `<span class="verified-pill">✓ ${t('verifiedVendor')}</span>` : ''}
              <span class="verified-pill" style="background:var(--bg-card-art); color:var(--ink);">${t('since')} ${v.since}</span>
              <span class="verified-pill" style="background:var(--bg-card-art); color:var(--ink);">${t('productsCount', goods.length)}</span>
            </div>
          </div>
        </div>
        <p class="section-sub" style="line-height:1.48;">${v.story[state.lang]}</p>
      </div>
      <div class="product-grid-container">
        <div class="product-grid">
          ${goods.map((p) => renderProductCard(p, false, false)).join('')}
        </div>
      </div>
    `;
    return;
  }

  dir.hidden = false;
  storefront.hidden = true;
  const vpBtn = document.getElementById('vendorPortalBtn');
  if (vpBtn) {
    const vs = vendorPortal?.getSessionInfo();
    vpBtn.textContent = vs ? `My Shop (${getVendor(vs.vendorId)?.name.en.split(' ')[0] || 'Seller'})` : (state.lang === 'ta' ? 'விற்பனையாளர் உள்நுழைவு' : 'Vendor Login');
  }
  document.getElementById('makersList').innerHTML = catalog.vendors
    .map((v) => {
      const count = catalog.products.filter((p) => p.vendorId === v.id).length;
      return `
        <button type="button" class="vendor-card" data-open-vendor="${v.id}">
          <span class="vendor-avatar-circle">${renderVendorMedia(v)}</span>
          <span class="vendor-name">${v.name[state.lang]}</span>
          <span class="vendor-link-label">${t('viewVendorProducts')}</span>
          <span class="category-tile-count">${t('productsCount', count)}</span>
        </button>
      `;
    })
    .join('');
}

function computeBasketSummary() {
  const { freeDeliveryThreshold, deliveryFee: cfgFee, promoCode: cfgPromo, promoPercent } = catalog.settings;
  const entries = Object.entries(state.cart).filter(([, qty]) => qty > 0);
  const items = entries
    .map(([id, qty]) => {
      const p = getProduct(id);
      return p ? { id, name: p.name.en, vendorId: p.vendorId, price: p.price, qty } : null;
    })
    .filter(Boolean);
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const remaining = Math.max(0, freeDeliveryThreshold - subtotal);
  const deliveryFee = remaining === 0 ? 0 : cfgFee;
  const wrapFee = state.giftWrap ? GIFT_WRAP_FEE : 0;
  const promoValid = Boolean(cfgPromo) && state.promoCode.toUpperCase() === cfgPromo.toUpperCase();
  const discount = promoValid ? Math.round((subtotal * promoPercent) / 100) : 0;
  const total = subtotal - discount + deliveryFee + wrapFee;
  const vendorCount = new Set(items.map((it) => it.vendorId)).size;
  return { items, subtotal, remaining, deliveryFee, wrapFee, promoValid, discount, total, vendorCount };
}

function getSafeMapsUrl(addr, pin) {
  const rawUrl = (addr?.mapUrl || '').trim();
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (addr?.lat != null && addr?.lng != null) {
    return `https://www.google.com/maps?q=${addr.lat},${addr.lng}`;
  }
  const query = [addr?.street, addr?.landmark, addr?.city, pin, 'Tamil Nadu'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query || 'Tamil Nadu')}`;
}

function getMapsQuery(addr, pin) {
  if (addr?.lat != null && addr?.lng != null) return `${addr.lat},${addr.lng}`;
  const query = [addr?.street, addr?.landmark, addr?.city, pin].filter(Boolean).join(', ');
  return query || '';
}

function formatAddressSummary(addr, pin) {
  const lines = [];
  if (addr?.name || addr?.phone) {
    lines.push([addr.name, addr.phone].filter(Boolean).join(' · '));
  }
  const loc = [addr?.street, addr?.landmark, addr?.city || state.pinArea, pin].filter(Boolean).join(', ');
  if (loc) lines.push(loc);
  return lines;
}

function renderBasketTab() {
  const container = document.getElementById('basketContent');
  const summary = computeBasketSummary();

  if (!summary.items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 10h14l-1.3 8.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 10Z" />
            <path d="M9 10 11 5M15 10l-2-5" />
          </svg>
        </div>
        <h2 class="empty-title">${t('basketEmptyTitle')}</h2>
        <p class="empty-sub">${t('basketEmptySub')}</p>
        <button type="button" class="btn-primary" data-goto-tab="home">${t('startShopping')}</button>
      </div>
    `;
    return;
  }

  const groups = {};
  for (const it of summary.items) {
    const p = getProduct(it.id);
    if (!groups[it.vendorId]) groups[it.vendorId] = { items: [], subtotal: 0 };
    const line = it.price * it.qty;
    groups[it.vendorId].items.push({ product: p, qty: it.qty, line });
    groups[it.vendorId].subtotal += line;
  }

  const vendorGroupsHtml = Object.entries(groups)
    .map(([vendorId, group]) => {
      const v = getVendor(vendorId);
      return `
        <div class="vendor-group">
          <div class="vendor-group-header">
            <button type="button" class="vendor-group-brand" data-open-vendor="${v.id}">
              <span class="vendor-group-mini">${renderVendorMedia(v)}</span>
              <span>${v.name[state.lang]}</span>
            </button>
            <span class="vendor-group-sub">${formatINR(group.subtotal)}</span>
          </div>
          ${group.items
            .map(
              ({ product: p, qty, line }) => `
              <div class="basket-item">
                <div class="basket-thumb">${renderProductMedia(p)}</div>
                <div class="basket-item-body">
                  <div class="basket-item-row">
                    <span class="basket-item-title">${p.name[state.lang]}</span>
                    <span class="basket-item-price">${formatINR(line)}</span>
                  </div>
                  <span class="product-unit">${p.unit[state.lang]} · ${formatINR(p.price)}</span>
                  <div class="basket-item-controls">
                    <div class="basket-stepper">
                      <button type="button" class="qty-btn" data-qty-delta="-1" data-product-id="${p.id}" aria-label="Decrease ${p.name[state.lang]}">−</button>
                      <span class="qty-value">${qty}</span>
                      <button type="button" class="qty-btn" data-qty-delta="1" data-product-id="${p.id}" aria-label="Increase ${p.name[state.lang]}">+</button>
                    </div>
                    <button type="button" class="remove-link" data-remove-id="${p.id}">${t('remove')}</button>
                  </div>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    })
    .join('');

  const pct =
    catalog.settings.freeDeliveryThreshold > 0
      ? Math.min(100, Math.round((summary.subtotal / catalog.settings.freeDeliveryThreshold) * 100))
      : 100;

  const addrLines = formatAddressSummary(state.address, state.pin);
  const basketMapsUrl = getSafeMapsUrl(state.address, state.pin);

  container.innerHTML = `
    <div class="delivery-progress">
      <div>${summary.remaining === 0 ? t('freeDeliveryUnlocked') : t('freeDeliveryRemaining', summary.remaining)} · ${t('vendorsCount', summary.vendorCount)}</div>
      <div class="progress-track"><div class="progress-fill" style="inline-size: ${pct}%"></div></div>
    </div>

    <div class="basket-addr-card">
      <div class="basket-addr-top">
        <span class="meta-k" style="color:var(--forest-dark); font-size:0.78rem;">📍 ${t('deliveryAddressTitle')}${state.address?.label ? ` · ${state.address.label}` : ''}</span>
        <button type="button" class="copy-mini-btn" id="basketEditAddrBtn">${state.address?.street || state.pin ? t('editAddress') : t('addAddress')}</button>
      </div>
      ${
        addrLines.length
          ? addrLines.map((line) => `<div class="order-meta" style="color:var(--ink);">${line}</div>`).join('')
          : `<div class="order-meta">${t('enterPin')}</div>`
      }
      <div class="basket-addr-links">
        <a href="${basketMapsUrl}" target="_blank" rel="noopener noreferrer" class="map-inline-link">${t('openInMaps')}</a>
      </div>
    </div>

    ${vendorGroupsHtml}

    <div class="basket-card">
      <label class="toggle-row" style="border:0; padding:0; min-block-size:36px;">
        <input type="checkbox" id="giftWrapToggle" ${state.giftWrap ? 'checked' : ''} />
        <span style="flex:1">${t('giftWrap')}</span>
        <strong>${t('giftWrapPrice')}</strong>
      </label>
    </div>

    <div class="basket-card">
      <form id="promoForm" class="promo-row">
        <label for="promoInput" class="visually-hidden">Promo code</label>
        <input id="promoInput" type="text" class="text-field" placeholder="${catalog.settings.promoCode ? `Try code ${catalog.settings.promoCode}` : 'Promo code'}" value="${state.promoCode}" />
        <button type="submit" class="btn-outline">${t('apply')}</button>
      </form>
      ${
        state.promoCode
          ? `<p class="promo-msg ${summary.promoValid ? 'ok' : 'err'}">${summary.promoValid ? `${catalog.settings.promoPercent}% discount applied` : `Use code ${catalog.settings.promoCode}`}</p>`
          : ''
      }
    </div>

    <div class="basket-card">
      <div class="summary-row"><span>${t('subtotal')}</span><span>${formatINR(summary.subtotal)}</span></div>
      ${summary.discount > 0 ? `<div class="summary-row discount"><span>${t('discount')} (${catalog.settings.promoCode})</span><span>−${formatINR(summary.discount)}</span></div>` : ''}
      ${summary.wrapFee > 0 ? `<div class="summary-row"><span>${t('giftWrap')}</span><span>${formatINR(summary.wrapFee)}</span></div>` : ''}
      <div class="summary-row"><span>${t('delivery')}</span><span>${summary.deliveryFee === 0 ? t('free') : formatINR(summary.deliveryFee)}</span></div>
      <div class="summary-row total"><span>${t('total')}</span><span>${formatINR(summary.total)}</span></div>
    </div>

    <button type="button" class="btn-primary btn-block" id="placeOrderBtn">
      ${t('proceedToPay')} · ${formatINR(summary.total)}
    </button>
  `;
}

function getOrderStatusBadge(order) {
  const status = order.adminStatus || (order.paymentMethod === 'UPI QR' ? 'pending' : 'packed');
  const map = {
    pending: { cls: 'status-pill status-pill-pending', en: 'Verification pending', ta: 'சரிபார்ப்பு நிலுவையில்' },
    paid: { cls: 'status-pill status-pill-paid', en: 'Paid · Verified', ta: 'சரிபார்க்கப்பட்டது' },
    packed: { cls: 'status-pill', en: 'Packed by vendor', ta: 'பேக் செய்யப்பட்டது' },
    delivered: { cls: 'status-pill status-pill-delivered', en: 'Delivered', ta: 'விநியோகிக்கப்பட்டது' },
    rejected: { cls: 'status-pill status-pill-rejected', en: 'Payment rejected', ta: 'நிராகரிக்கப்பட்டது' },
  };
  return map[status] || map.pending;
}

function renderOrdersTab() {
  const container = document.getElementById('ordersContent');
  if (!state.orders.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 3h12v18l-2.2-1.5L13.5 21 12 19.5 10.5 21 8.2 19.5 6 21V3Z" />
            <path d="M9 8h6M9 12h6M9 16h3.5" />
          </svg>
        </div>
        <h2 class="empty-title">${t('ordersEmptyTitle')}</h2>
        <p class="empty-sub">${t('ordersEmptySub')}</p>
        <button type="button" class="btn-primary" data-goto-tab="home">${t('startShopping')}</button>
      </div>
    `;
    return;
  }

  container.innerHTML = state.orders
    .map((order) => {
      const byVendor = {};
      order.items.forEach((it) => {
        const p = getProduct(it.id);
        const vid = it.vendorId || p?.vendorId || catalog.vendors[0]?.id;
        if (!byVendor[vid]) byVendor[vid] = [];
        byVendor[vid].push(`${p ? p.name[state.lang] : it.name} × ${it.qty}`);
      });
      const vendorCount = Object.keys(byVendor).length;
      const linesHtml = Object.entries(byVendor)
        .map(([vid, list]) => {
          const v = getVendor(vid);
          return `<div class="order-vendor-line"><span class="order-vendor-name">${v ? v.name[state.lang] : vid}:</span> ${list.join(', ')}</div>`;
        })
        .join('');

      const isUpi = order.paymentMethod === 'UPI QR';
      const badge = getOrderStatusBadge(order);

      const paymentBoxHtml = order.paymentMethod
        ? `
          <div class="order-payment-box">
            <div class="order-pay-row">
              <span class="order-meta"><strong>${t('paymentMethodLabel')}:</strong> ${isUpi ? `UPI QR · ${catalog.settings.provider}` : t('paymentCod')}</span>
              <span class="${badge.cls}">${badge[state.lang]}</span>
            </div>
            ${
              order.transactionId
                ? `<div class="order-pay-row">
                    <span class="order-meta">${t('txnIdLabel')}: <span class="txn-code">${order.transactionId}</span></span>
                    <button type="button" class="copy-mini-btn" style="min-block-size:28px; padding:0.18rem 0.5rem; font-size:0.72rem;" data-copy-text="${order.transactionId}" data-copy-msg="copiedTxn">${t('copyUpi')}</button>
                  </div>`
                : ''
            }
          </div>
        `
        : '';

      const orderAddrText = order.address
        ? [order.address.name, order.address.street, order.address.city, order.pin].filter(Boolean).join(', ')
        : order.pin
          ? `PIN ${order.pin}`
          : '';
      const orderMapsUrl = order.mapUrl || (order.address || order.pin ? getSafeMapsUrl(order.address, order.pin) : null);

      const tr = order.transit || null;
      const transitHtml =
        tr && (tr.carrier || tr.trackingId)
          ? `
            <div class="transit-box">
              <div class="transit-top">
                <span class="transit-pill">${tr.modeIcon || '🚚'} ${state.lang === 'ta' ? tr.modeLabelTa || tr.modeLabel : tr.modeLabel || 'Transit'}</span>
                ${tr.eta ? `<span class="order-meta"><strong>${state.lang === 'ta' ? 'எதிர்பார்ப்பு' : 'Est.'}:</strong> ${tr.eta}</span>` : ''}
              </div>
              ${tr.carrier ? `<div class="order-meta" style="color:var(--ink);"><strong>${state.lang === 'ta' ? 'சேவை' : 'Service'}:</strong> ${tr.carrier}</div>` : ''}
              ${
                tr.trackingId
                  ? `<div class="order-pay-row">
                      <span class="order-meta">${state.lang === 'ta' ? 'டிராக்கிங் / LR எண்' : 'Tracking / LR'}: <span class="txn-code">${tr.trackingId}</span></span>
                      <button type="button" class="copy-mini-btn" style="min-block-size:26px; padding:0.16rem 0.5rem; font-size:0.72rem;" data-copy-text="${tr.trackingId}" data-copy-msg="copiedTxn">${t('copyUpi')}</button>
                    </div>`
                  : ''
              }
              ${
                tr.trackingUrl && /^https?:\/\//i.test(tr.trackingUrl)
                  ? `<a href="${tr.trackingUrl}" target="_blank" rel="noopener noreferrer" class="map-inline-link">${state.lang === 'ta' ? 'கண்காணிக்க ↗' : 'Track Shipment ↗'}</a>`
                  : ''
              }
            </div>
          `
          : '';

      return `
        <article class="order-card">
          <div class="order-top">
            <span class="order-id">${order.id}</span>
            <span class="${badge.cls}">${badge[state.lang]}</span>
          </div>
          <div class="order-meta">${order.date} · ${t('itemsLabel', order.itemCount)} · ${t('vendorsCount', vendorCount)}${order.pin ? ` · PIN ${order.pin}` : ''}</div>
          ${
            orderAddrText
              ? `<div class="order-meta">📍 ${orderAddrText}${orderMapsUrl ? ` · <a href="${orderMapsUrl}" target="_blank" rel="noopener noreferrer" class="map-inline-link">${t('openInMaps')}</a>` : ''}</div>`
              : ''
          }
          <div class="order-items-list">${linesHtml}</div>
          ${paymentBoxHtml}
          ${transitHtml}
          <div class="order-bottom">
            <strong>${formatINR(order.total)}</strong>
            <div style="display:flex; gap:0.45rem; align-items:center;">
              <button type="button" class="bill-btn-mini" data-bill-order="${order.id}">📄 ${state.lang === 'ta' ? 'பில் PDF' : 'Bill PDF'}</button>
              <button type="button" class="btn-outline" style="min-block-size:34px; padding:0.3rem 0.7rem; font-size:0.8rem;" data-reorder-id="${order.id}">${t('reorder')}</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function syncBasketBadge() {
  const count = getCartCount();
  const badge = document.getElementById('basketBadge');
  badge.hidden = count === 0;
  badge.textContent = String(count);
}

function switchTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll('.view').forEach((v) => {
    const match = v.id === `view-${tabId}`;
    v.hidden = !match;
    v.classList.toggle('active', match);
  });
  document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0 });
  if (tabId === 'categories') renderCategoriesTab();
  if (tabId === 'makers') renderVendorsTab();
  if (tabId === 'basket') renderBasketTab();
  if (tabId === 'orders') renderOrdersTab();
}

function safeExternalUrl(raw, fallback = '#') {
  const s = String(raw || '').trim();
  if (/^https?:\/\//i.test(s)) return s;
  return fallback;
}

function renderSiteFooter() {
  const el = document.getElementById('siteFooter');
  if (!el) return;
  const cfg = catalog.settings;
  const isTa = state.lang === 'ta';
  const brand = isTa
    ? cfg.footerBrandTa || 'பண்டமாற்று வணிகம் · கிராமத்து களம்'
    : cfg.footerBrand || 'PANDAMATRU VANIGAM BY GRAMATHU KALAM';
  const addrEn = cfg.footerAddress || 'NO 9, OMSAKTHI AVENUE, NANDIVARAM, GUDUVANCHERY, CHENGALPATTU - 603202';
  const addr = isTa
    ? cfg.footerAddressTa || 'எண் 9, ஓம்சக்தி அவென்யூ, நந்திவரம், கூடுவாஞ்சேரி, செங்கல்பட்டு - 603202'
    : addrEn;
  const addrMapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addrEn)}`;

  const socials = [
    {
      label: isTa ? 'வாட்ஸ்அப்' : 'WhatsApp',
      cls: 'social-wa',
      url: cfg.whatsappUrl,
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>`,
    },
    {
      label: isTa ? 'பேஸ்புக்' : 'Facebook',
      cls: 'social-fb',
      url: cfg.facebookUrl,
      icon: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 9h3V5h-3c-2.2 0-4 1.8-4 4v2H7v4h3v6h4v-6h3l1-4h-4V9c0-.6.4-1 1-1Z"/></svg>`,
    },
    {
      label: isTa ? 'இன்ஸ்டாகிராம்' : 'Instagram',
      cls: 'social-ig',
      url: cfg.instagramUrl,
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`,
    },
    {
      label: isTa ? 'யூடியூப்' : 'YouTube',
      cls: 'social-yt',
      url: cfg.youtubeUrl,
      icon: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22.2 7.2a2.8 2.8 0 0 0-2-2C18.5 4.7 12 4.7 12 4.7s-6.5 0-8.2.5a2.8 2.8 0 0 0-2 2C1.3 8.9 1.3 12 1.3 12s0 3.1.5 4.8a2.8 2.8 0 0 0 2 2c1.7.5 8.2.5 8.2.5s6.5 0 8.2-.5a2.8 2.8 0 0 0 2-2c.5-1.7.5-4.8.5-4.8s0-3.1-.5-4.8ZM9.9 15.1V8.9l5.5 3.1-5.5 3.1Z"/></svg>`,
    },
  ];

  el.innerHTML = `
    <div class="footer-brand">${brand}</div>
    <a class="footer-address" href="${addrMapHref}" target="_blank" rel="noopener noreferrer">📍 ${addr}</a>
    <div class="footer-socials" role="group" aria-label="Social media links">
      ${socials
        .map((s) => {
          const href = safeExternalUrl(s.url, '');
          if (href) {
            return `<a class="social-btn ${s.cls}" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${s.label}">${s.icon}<span>${s.label}</span></a>`;
          }
          return `<span class="social-btn ${s.cls} is-placeholder" aria-disabled="true">${s.icon}<span>${s.label}</span></span>`;
        })
        .join('')}
    </div>
  `;
}

// Reusable 4-Poster Sliding Advertisement Carousels (Bottom of Products & Bottom of Categories)
const adCarousels = {
  products: { slotId: 'productsAdSlot', index: 0, timer: null, paused: false },
  categories: { slotId: 'categoriesAdSlot', index: 0, timer: null, paused: false },
};

function renderAdCarousel(key) {
  const cfg = adCarousels[key];
  const slot = document.getElementById(cfg.slotId);
  if (!slot) return;
  const ads = catalog.ads || [];
  if (!ads.length) {
    slot.innerHTML = '';
    return;
  }
  const safeIdx = Math.max(0, Math.min(ads.length - 1, cfg.index));
  cfg.index = safeIdx;

  slot.innerHTML = `
    <section class="ad-carousel" data-ad-key="${key}" aria-roledescription="carousel" aria-label="Advertisement posters">
      <span class="ad-label-tag" aria-hidden="true">${state.lang === 'ta' ? 'விளம்பரம்' : 'AD'}</span>
      <div class="ad-track" data-ad-track="${key}" tabindex="0" role="group" aria-label="Promotional advertisements">
        ${ads
          .map((ad, i) => {
            const media = ad.image
              ? `<img class="hero-slide-media" src="${ad.image}" alt="${ad.title[state.lang]}" loading="lazy" />`
              : `<div class="hero-slide-svg">${getHeroBannerSVG()}</div>`;
            return `
              <div class="ad-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${ads.length}">
                ${media}
                <div class="hero-scrim hero-scrim-${ad.scrim || 'warm'}" aria-hidden="true"></div>
                <div class="hero-slide-content">
                  <span class="hero-eyebrow">${(ad.badge?.[state.lang] || 'OFFER')}</span>
                  <h3 class="hero-title" style="font-size:clamp(1.02rem,4vw,1.42rem);">${ad.title[state.lang]}</h3>
                  <p class="hero-sub">${ad.sub[state.lang]}</p>
                  <button type="button" class="hero-cta" data-hero-action="${ad.action || 'shop'}">${ad.cta[state.lang]}</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
      <button type="button" class="hero-nav hero-nav-prev" data-ad-prev="${key}" aria-label="Previous ad">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
      </button>
      <button type="button" class="hero-nav hero-nav-next" data-ad-next="${key}" aria-label="Next ad">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
      </button>
      <div class="ad-dots" role="group" aria-label="Choose an advertisement">
        ${ads
          .map(
            (ad, i) =>
              `<button type="button" class="ad-dot" data-ad-dot="${i}" data-ad-target="${key}" aria-label="${ad.title[state.lang]} (${i + 1} of ${ads.length})" aria-current="${i === safeIdx ? 'true' : 'false'}"></button>`
          )
          .join('')}
      </div>
    </section>
  `;

  const track = slot.querySelector(`[data-ad-track="${key}"]`);
  if (track && safeIdx > 0 && track.clientWidth > 0) {
    track.scrollLeft = safeIdx * track.clientWidth;
  }

  // Bind pause on hover/focus & scroll sync
  const root = slot.querySelector('.ad-carousel');
  root.addEventListener('pointerenter', () => { cfg.paused = true; });
  root.addEventListener('pointerleave', () => { cfg.paused = false; });
  root.addEventListener('focusin', () => { cfg.paused = true; });
  root.addEventListener('focusout', () => { cfg.paused = false; });
  let st = null;
  track.addEventListener('scroll', () => {
    clearTimeout(st);
    st = setTimeout(() => {
      if (track.clientWidth > 0) {
        cfg.index = Math.max(0, Math.min(ads.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
        slot.querySelectorAll('.ad-dot').forEach((d, i) => {
          d.setAttribute('aria-current', i === cfg.index ? 'true' : 'false');
        });
      }
    }, 90);
  }, { passive: true });
}

function goToAdSlide(key, index) {
  const cfg = adCarousels[key];
  const ads = catalog.ads || [];
  if (!cfg || !ads.length) return;
  const track = document.querySelector(`[data-ad-track="${key}"]`);
  if (!track || !track.clientWidth) return;
  const total = ads.length;
  cfg.index = ((index % total) + total) % total;
  track.scrollTo({ left: cfg.index * track.clientWidth });
  document.querySelectorAll(`#${cfg.slotId} .ad-dot`).forEach((d, i) => {
    d.setAttribute('aria-current', i === cfg.index ? 'true' : 'false');
  });
}

function startAdAutoplay() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  Object.keys(adCarousels).forEach((key) => {
    const cfg = adCarousels[key];
    clearInterval(cfg.timer);
    cfg.timer = setInterval(() => {
      const visibleTab = key === 'products' ? 'home' : 'categories';
      if (!cfg.paused && state.activeTab === visibleTab && !document.hidden && !document.querySelector('dialog[open]')) {
        goToAdSlide(key, cfg.index + 1);
      }
    }, 4500);
  });
}

function renderAll() {
  applyTranslations();
  renderHeroPosters();
  renderCategoriesStrip();
  renderPongalCarousel();
  renderMarketGrid();
  renderAdCarousel('products');
  renderAdCarousel('categories');
  renderSiteFooter();
  syncBasketBadge();
  if (state.activeTab === 'categories') renderCategoriesTab();
  if (state.activeTab === 'makers') renderVendorsTab();
  if (state.activeTab === 'basket') renderBasketTab();
  if (state.activeTab === 'orders') renderOrdersTab();
}

function syncProductCtaSlots(productId) {
  const p = getProduct(productId);
  if (!p) return;
  const html = renderProductCtaHtml(p);
  document.querySelectorAll('.product-card').forEach((card) => {
    const trigger = card.querySelector(`[data-detail-id="${productId}"]`);
    if (trigger) {
      const slot = card.querySelector('.product-cta-slot');
      if (slot) slot.innerHTML = html;
    }
  });
}

function setProductQty(productId, delta, notifyAdd = false) {
  const current = state.cart[productId] || 0;
  const next = Math.max(0, current + delta);
  if (next === 0) delete state.cart[productId];
  else state.cart[productId] = next;
  saveState();
  syncBasketBadge();
  syncProductCtaSlots(productId);
  if (state.activeTab === 'basket') renderBasketTab();

  if (notifyAdd) {
    const p = getProduct(productId);
    if (p) showToast(t('addedToBasket', p.name[state.lang]));
  }
}

let selectedPackQty = 1;

function openProductDetail(productId, keepPack = false) {
  const p = getProduct(productId);
  if (!p) return;
  if (!keepPack) selectedPackQty = 1;
  const v = getVendor(p.vendorId);
  const qty = state.cart[p.id] || 0;
  const wished = isWished(p.id);
  const dialog = document.getElementById('productDialog');
  const content = document.getElementById('productDialogContent');

  const variants = [
    { mult: 1, label: `1× ${p.unit[state.lang]}`, price: p.price },
    { mult: 2, label: `2× Pack`, price: p.price * 2 },
    { mult: 3, label: `3× Bundle`, price: p.price * 3 },
  ];
  const displayPrice = p.price * selectedPackQty;

  const related = catalog.products
    .filter((x) => x.id !== p.id && (x.category === p.category || x.vendorId === p.vendorId))
    .slice(0, 6);

  const cta =
    qty > 0
      ? `<div class="qty-stepper" style="min-block-size:44px;">
          <button type="button" class="qty-btn" data-detail-qty="-1" data-product-id="${p.id}">−</button>
          <span class="qty-value">${t('inBasket', qty)}</span>
          <button type="button" class="qty-btn" data-detail-qty="1" data-product-id="${p.id}">+</button>
        </div>`
      : `<button type="button" class="btn-primary btn-block" data-detail-add="${p.id}" data-detail-mult="${selectedPackQty}">${t('add')} ${selectedPackQty > 1 ? `(${selectedPackQty}×) ` : ''}· ${formatINR(displayPrice)}</button>`;

  content.innerHTML = `
    <div class="product-detail-art" id="detailZoomStage" role="button" tabindex="0" aria-label="Tap to zoom image">
      ${renderProductMedia(p)}
      <span class="zoom-hint-pill">Tap to zoom</span>
      <div class="detail-action-row">
        <button type="button" class="icon-close-btn" data-wish-id="${p.id}" aria-pressed="${wished}" aria-label="Save ${p.name[state.lang]}">
          <svg viewBox="0 0 24 24" fill="${wished ? '#c83e32' : 'none'}" stroke="${wished ? '#c83e32' : 'currentColor'}" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-4.5-9.2-8.7C1 8.8 3.2 5 7 5c2.2 0 3.7 1.2 5 2.9C13.3 6.2 14.8 5 17 5c3.8 0 6 3.8 4.2 7.3C19 16.5 12 21 12 21Z"/></svg>
        </button>
        <button type="button" class="icon-close-btn" data-share-id="${p.id}" aria-label="Share ${p.name[state.lang]}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
            <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>
          </svg>
        </button>
        <button type="button" class="icon-close-btn" data-close-dialog="productDialog" aria-label="${t('close')}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
    <span class="detail-badge">${p.badge[state.lang]}</span>
    <h1 id="productDialogTitle" class="dialog-title">${p.name[state.lang]}</h1>
    <div class="detail-price-row">
      <span class="detail-price">${formatINR(displayPrice)}</span>
      <span class="product-unit">${selectedPackQty > 1 ? `${selectedPackQty} × ` : ''}${p.unit[state.lang]}</span>
    </div>
    <div class="variant-row" role="group" aria-label="Choose pack size">
      ${variants
        .map(
          (vr) =>
            `<button type="button" class="variant-chip" data-variant-mult="${vr.mult}" data-variant-pid="${p.id}" aria-pressed="${selectedPackQty === vr.mult}">${vr.label} · ${formatINR(vr.price)}</button>`
        )
        .join('')}
    </div>
    <p class="detail-desc">${p.description[state.lang]}</p>
    <div class="detail-meta">
      <div class="meta-box">
        <div class="meta-k">${t('originLabel')}</div>
        <div class="meta-v">${p.origin[state.lang]}</div>
      </div>
      <div class="meta-box">
        <div class="meta-k">${t('codeLabel')}</div>
        <div class="meta-v">${p.code}</div>
      </div>
      <button type="button" class="meta-box" style="text-align:start; cursor:pointer;" data-open-vendor="${v.id}" data-close-dialog="productDialog">
        <div class="meta-k">${t('makerLabel')}</div>
        <div class="meta-v" style="color:var(--forest);">${v.name[state.lang]} →</div>
      </button>
    </div>
    ${cta}
    ${
      related.length
        ? `
          <div class="related-strip-wrap">
            <div class="meta-k" style="font-size:0.78rem; color:var(--ink);">You may also like</div>
            <div class="related-strip">
              ${related
                .map(
                  (rp) => `
                  <button type="button" class="related-chip-card" data-detail-id="${rp.id}">
                    <span class="related-thumb">${renderProductMedia(rp)}</span>
                    <span class="related-title">${rp.name[state.lang]}</span>
                    <span class="order-meta">${formatINR(rp.price)}</span>
                  </button>
                `
                )
                .join('')}
            </div>
          </div>
        `
        : ''
    }
  `;
  if (!dialog.open) dialog.showModal();
}

async function copyToClipboard(text, toastKey) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const tmp = document.createElement('textarea');
    tmp.value = text;
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    tmp.remove();
  }
  showToast(t(toastKey));
}

function renderPaymentDialogBody() {
  const body = document.getElementById('paymentDialogBody');
  const { total, vendorCount } = computeBasketSummary();
  const cfg = catalog.settings;
  const upiLink = `upi://pay?pa=${encodeURIComponent(cfg.upiId)}&pn=${encodeURIComponent(cfg.merchantName)}&am=${total}&cu=INR&tn=${encodeURIComponent('Pandamartru Vanigam Order')}`;

  body.innerHTML = `
    <p class="dialog-sub">${t('paySub')}</p>
    <div class="pay-summary-pill">
      <div>
        <div class="meta-k">${t('payAmountLabel')}</div>
        <div class="order-meta">${t('vendorsCount', vendorCount)}</div>
      </div>
      <div class="pay-amount">${formatINR(total)}</div>
    </div>

    <div class="pay-method-tabs" role="group" aria-label="${t('paymentMethodLabel')}">
      <button type="button" class="pay-method-btn" data-pay-method="upi" aria-pressed="${selectedPayMethod === 'upi'}">${t('payMethodUpi')}</button>
      <button type="button" class="pay-method-btn" data-pay-method="cod" aria-pressed="${selectedPayMethod === 'cod'}">${t('payMethodCod')}</button>
    </div>

    <form id="paymentForm" class="dialog-form" novalidate>
      ${
        selectedPayMethod === 'upi'
          ? `
            <div class="qr-card">
              <img src="${cfg.qrImage}" alt="BharatPe UPI QR code for ${cfg.merchantName}" class="qr-image" />
              <p class="qr-merchant">${t('payMerchantLabel')}: <strong>${cfg.merchantName}</strong> · ${cfg.provider}</p>
              <div class="upi-id-row">
                <span class="upi-id-text">${cfg.upiId}</span>
                <button type="button" class="copy-mini-btn" data-copy-text="${cfg.upiId}" data-copy-msg="copiedUpi">${t('copyUpi')}</button>
              </div>
              <a class="upi-deep-link" href="${upiLink}">${t('openUpiApp')}</a>
            </div>
            <label for="txnIdInput" class="field-label">${t('txnLabel')}</label>
            <input id="txnIdInput" name="txnId" type="text" class="text-field" autocomplete="off" maxlength="24" placeholder="${t('txnPlaceholder')}" required />
            <p class="txn-hint">${t('txnHint')}</p>
            <p class="field-error" id="txnError" role="alert" hidden></p>
          `
          : `<div class="cod-panel">${t('codNote')}</div>`
      }
      <button type="submit" class="btn-primary btn-block">${t('confirmPlaceOrder')} · ${formatINR(total)}</button>
    </form>
  `;
}

function openPaymentDialog() {
  const { items } = computeBasketSummary();
  if (!items.length) return;
  selectedPayMethod = 'upi';
  renderPaymentDialogBody();
  document.getElementById('paymentDialog').showModal();
}

function openAuthDialog() {
  const dialog = document.getElementById('authDialog');
  const body = document.getElementById('authDialogBody');

  if (state.user) {
    body.innerHTML = `
      <p class="dialog-sub">${t('signedInAs', state.user.name)}</p>
      <div class="meta-box" style="margin-block-end: 0.75rem;">
        <div class="meta-k">${t('phoneOrEmail')}</div>
        <div class="meta-v">${state.user.contact}</div>
      </div>
      <button type="button" class="btn-outline btn-block" style="margin-block-end:0.55rem;" data-open-vendor-portal="" data-close-dialog="authDialog">Open Vendor Portal</button>
      <button type="button" class="btn-primary btn-block" style="margin-block-end:0.55rem;" data-open-admin="orders" data-close-dialog="authDialog">Open Admin Edit Panel</button>
      <button type="button" class="btn-outline btn-block" id="signOutBtn">${t('signOut')}</button>
    `;
  } else {
    body.innerHTML = `
      <p class="dialog-sub">${t('signInSub')}</p>
      <form id="authForm" class="dialog-form">
        <label for="authName" class="field-label">${t('fullName')}</label>
        <input id="authName" type="text" class="text-field" autocomplete="name" required autofocus placeholder="e.g. Kavitha Raman" />
        <label for="authContact" class="field-label">${t('phoneOrEmail')}</label>
        <input id="authContact" type="text" class="text-field" autocomplete="username" required placeholder="+91 98400 12345" />
        <button type="submit" class="btn-primary btn-block">${t('continue')}</button>
      </form>
      <button type="button" class="btn-outline btn-block" style="margin-block-start:0.65rem;" data-open-vendor-portal="" data-close-dialog="authDialog">Open Vendor Portal</button>
      <button type="button" class="btn-outline btn-block" style="margin-block-start:0.45rem;" data-open-admin="orders" data-close-dialog="authDialog">Open Admin Edit Panel</button>
    `;
  }
  dialog.showModal();
}

function populateVendorFilterOptions() {
  const select = document.getElementById('filterVendorSelect');
  select.innerHTML =
    `<option value="all">${t('allVendors')}</option>` +
    catalog.vendors
      .map((v) => `<option value="${v.id}" ${state.vendor === v.id ? 'selected' : ''}>${v.name[state.lang]}</option>`)
      .join('');
}

function setupDialogFallbacks() {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
      const ht = document.getElementById('heroTrack');
      if (ht && ht.clientWidth > 0 && state.activeTab === 'home') {
        ht.scrollTo({ left: heroIndex * ht.clientWidth, behavior: 'instant' });
      }
    });
  }
}

let activeBillModel = null;

function openBillPreview(orderId, scopeVendorId = null) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return;
  const scopeVendor = scopeVendorId ? catalog.vendors.find((v) => v.id === scopeVendorId) : null;
  const badge = getOrderStatusBadge(order);
  activeBillModel = buildInvoiceModel({
    order,
    catalog,
    scopeVendor,
    statusLabel: badge[state.lang],
  });

  document.getElementById('billDialogTitle').textContent = scopeVendor
    ? `${scopeVendor.name.en} — Vendor Bill`
    : `Invoice · ${order.id}`;
  document.getElementById('billDialogBody').innerHTML = `
    ${renderInvoicePreviewHtml(activeBillModel)}
    <div class="bill-actions-row">
      <button type="button" class="btn-outline" data-close-dialog="billDialog">Close</button>
      <button type="button" class="btn-primary" id="downloadBillPdfBtn">Download / Print PDF</button>
    </div>
  `;
  const dlg = document.getElementById('billDialog');
  if (!dlg.open) dlg.showModal();
}

const adminPanel = createAdminPanel({
  getState: () => state,
  getCatalog: () => catalog,
  saveAll,
  resetDefaults,
  refreshUI: renderAll,
  showToast,
  formatINR,
  t,
  openBillPreview,
});

const vendorPortal = createVendorPortal({
  getState: () => state,
  getCatalog: () => catalog,
  saveAll,
  refreshUI: renderAll,
  showToast,
  formatINR,
  getOrderStatusBadge,
  openBillPreview,
});

function init() {
  renderAll();
  setupDialogFallbacks();
  startHeroAutoplay();
  startAdAutoplay();
  bindImageUploadListeners(document.body, showToast);

  const heroCarousel = document.getElementById('heroCarousel');
  const heroTrack = document.getElementById('heroTrack');
  heroCarousel.addEventListener('pointerenter', () => { heroPaused = true; });
  heroCarousel.addEventListener('pointerleave', () => { heroPaused = false; });
  heroCarousel.addEventListener('focusin', () => { heroPaused = true; });
  heroCarousel.addEventListener('focusout', () => { heroPaused = false; });

  document.getElementById('heroPrev').addEventListener('click', () => goToHeroSlide(heroIndex - 1, true));
  document.getElementById('heroNext').addEventListener('click', () => goToHeroSlide(heroIndex + 1, true));

  heroTrack.addEventListener(
    'scroll',
    () => {
      clearTimeout(heroScrollTimer);
      heroScrollTimer = setTimeout(() => {
        if (heroTrack.clientWidth > 0) {
          const nearest = Math.round(heroTrack.scrollLeft / heroTrack.clientWidth);
          heroIndex = Math.max(0, Math.min(catalog.posters.length - 1, nearest));
          syncHeroDots(heroIndex);
        }
      }, 90);
    },
    { passive: true }
  );

  window.addEventListener(
    'scroll',
    () => {
      document.getElementById('topHeader').classList.toggle('scrolled', window.scrollY > 8);
    },
    { passive: true }
  );

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lang = btn.dataset.lang;
      saveState();
      renderAll();
    });
  });

  document.getElementById('brandLink').addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('home');
  });

  document.getElementById('headerAdminBtn').addEventListener('click', () => adminPanel.open('orders'));
  document.getElementById('vendorPortalBtn').addEventListener('click', () => vendorPortal.open('', 'products'));

  // Single-row rotary category carousel controls & gentle auto-rotation
  const catWrap = document.getElementById('categoryRotaryWrap');
  const catStrip = document.getElementById('categoryStrip');
  let catPaused = false;
  let catTimer = null;

  function stepCategoryRotary(dir = 1) {
    if (!catStrip || catStrip.scrollWidth <= catStrip.clientWidth + 4) return;
    const maxScroll = catStrip.scrollWidth - catStrip.clientWidth;
    const step = Math.max(160, Math.round(catStrip.clientWidth * 0.6));
    if (dir > 0) {
      if (catStrip.scrollLeft >= maxScroll - 8) {
        catStrip.scrollTo({ left: 0 });
      } else {
        catStrip.scrollTo({ left: Math.min(maxScroll, catStrip.scrollLeft + step) });
      }
    } else {
      if (catStrip.scrollLeft <= 8) {
        catStrip.scrollTo({ left: maxScroll });
      } else {
        catStrip.scrollTo({ left: Math.max(0, catStrip.scrollLeft - step) });
      }
    }
  }

  document.getElementById('catPrevBtn').addEventListener('click', () => stepCategoryRotary(-1));
  document.getElementById('catNextBtn').addEventListener('click', () => stepCategoryRotary(1));
  catWrap.addEventListener('pointerenter', () => { catPaused = true; });
  catWrap.addEventListener('pointerleave', () => { catPaused = false; });
  catWrap.addEventListener('focusin', () => { catPaused = true; });
  catWrap.addEventListener('focusout', () => { catPaused = false; });
  catWrap.addEventListener('touchstart', () => { catPaused = true; }, { passive: true });
  catWrap.addEventListener('touchend', () => {
    setTimeout(() => { catPaused = false; }, 2200);
  }, { passive: true });

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    catTimer = setInterval(() => {
      if (!catPaused && state.activeTab === 'home' && !document.hidden && !document.querySelector('dialog[open]')) {
        stepCategoryRotary(1);
      }
    }, 3400);
  }
  document.getElementById('supportFab').addEventListener('click', () => {
    document.getElementById('supportDialog').showModal();
  });

  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    searchClear.hidden = !state.search.length;
    renderMarketGrid();
  });
  searchClear.addEventListener('click', () => {
    state.search = '';
    searchInput.value = '';
    searchClear.hidden = true;
    renderMarketGrid();
    searchInput.focus();
  });

  let selectedAddrTag = state.address?.label || 'Home';
  let pendingCoords = state.address?.lat != null && state.address?.lng != null
    ? { lat: state.address.lat, lng: state.address.lng }
    : null;

  function syncMapsControls() {
    const draft = {
      street: document.getElementById('addrStreetInput').value.trim(),
      landmark: document.getElementById('addrLandmarkInput').value.trim(),
      city: document.getElementById('addrCityInput').value.trim(),
      mapUrl: document.getElementById('addrMapUrlInput').value.trim(),
      lat: pendingCoords?.lat ?? null,
      lng: pendingCoords?.lng ?? null,
    };
    const pinVal = document.getElementById('pinInput').value.replace(/\D/g, '').slice(0, 6);
    const mapsHref = getSafeMapsUrl(draft, pinVal);
    const link = document.getElementById('openMapsLink');
    link.href = mapsHref;
    const cardLink = document.getElementById('mapCardOpenLink');
    if (cardLink) cardLink.href = mapsHref;

    const q = getMapsQuery(draft, pinVal);
    const wrap = document.getElementById('mapPreviewWrap');
    const queryText = document.getElementById('mapQueryText');
    if (q) {
      wrap.hidden = false;
      if (queryText) queryText.textContent = q;
    } else {
      wrap.hidden = true;
    }
  }

  function openAddressDialog() {
    const a = state.address || {};
    selectedAddrTag = a.label || 'Home';
    pendingCoords = a.lat != null && a.lng != null ? { lat: a.lat, lng: a.lng } : null;
    document.querySelectorAll('[data-addr-tag]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.addrTag === selectedAddrTag));
    });
    document.getElementById('addrNameInput').value = a.name || state.user?.name || '';
    document.getElementById('addrPhoneInput').value = a.phone || state.user?.contact || '';
    document.getElementById('addrStreetInput').value = a.street || '';
    document.getElementById('addrLandmarkInput').value = a.landmark || '';
    document.getElementById('addrCityInput').value = a.city || state.pinArea || '';
    document.getElementById('pinInput').value = state.pin || '';
    document.getElementById('addrMapUrlInput').value = a.mapUrl || '';
    document.getElementById('pinError').hidden = true;
    document.getElementById('gpsStatus').hidden = true;
    syncMapsControls();
    document.getElementById('pinDialog').showModal();
  }

  document.getElementById('pinBarBtn').addEventListener('click', openAddressDialog);

  document.getElementById('useGpsBtn').addEventListener('click', () => {
    const status = document.getElementById('gpsStatus');
    const label = document.getElementById('useGpsLabel');
    status.classList.remove('err');
    if (!navigator.geolocation) {
      status.textContent = t('gpsDenied');
      status.classList.add('err');
      status.hidden = false;
      return;
    }
    label.textContent = t('gpsLocating');
    status.hidden = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        pendingCoords = { lat, lng };
        const url = `https://www.google.com/maps?q=${lat},${lng}`;
        document.getElementById('addrMapUrlInput').value = url;
        status.textContent = `${t('gpsReady')} (${lat}, ${lng})`;
        status.hidden = false;
        label.textContent = t('useGps');
        syncMapsControls();
      },
      () => {
        status.textContent = t('gpsDenied');
        status.classList.add('err');
        status.hidden = false;
        label.textContent = t('useGps');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });

  document.querySelectorAll('[data-addr-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedAddrTag = btn.dataset.addrTag;
      document.querySelectorAll('[data-addr-tag]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.addrTag === selectedAddrTag));
      });
    });
  });

  ['addrStreetInput', 'addrLandmarkInput', 'addrCityInput', 'pinInput', 'addrMapUrlInput'].forEach((id) => {
    document.getElementById(id).addEventListener('change', syncMapsControls);
  });

  document.getElementById('pinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = document.getElementById('pinInput').value.replace(/\D/g, '').slice(0, 6);
    const err = document.getElementById('pinError');
    if (raw.length !== 6) {
      err.textContent = t('pinError');
      err.hidden = false;
      return;
    }
    err.hidden = true;
    const cityVal = document.getElementById('addrCityInput').value.trim();
    const area = cityVal || SERVICEABLE_PINS[raw] || t('pinDefaultArea');
    state.pin = raw;
    state.pinArea = area;
    state.address = {
      label: selectedAddrTag,
      name: document.getElementById('addrNameInput').value.trim(),
      phone: document.getElementById('addrPhoneInput').value.trim(),
      street: document.getElementById('addrStreetInput').value.trim(),
      landmark: document.getElementById('addrLandmarkInput').value.trim(),
      city: area,
      mapUrl: document.getElementById('addrMapUrlInput').value.trim(),
      lat: pendingCoords?.lat ?? null,
      lng: pendingCoords?.lng ?? null,
    };
    saveState();
    applyTranslations();
    if (state.activeTab === 'basket') renderBasketTab();
    document.getElementById('pinDialog').close();
    showToast(t('pinSaved', area));
  });

  document.querySelectorAll('[data-pin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pin = btn.dataset.pin;
      document.getElementById('pinInput').value = pin;
      if (SERVICEABLE_PINS[pin]) {
        document.getElementById('addrCityInput').value = SERVICEABLE_PINS[pin];
      }
      pendingCoords = null;
      document.getElementById('pinError').hidden = true;
      syncMapsControls();
    });
  });

  document.getElementById('authBtn').addEventListener('click', openAuthDialog);

  document.getElementById('openFilterBtn').addEventListener('click', () => {
    document.querySelector(`input[name="sort"][value="${state.sort}"]`).checked = true;
    document.getElementById('filterPongalOnly').checked = state.pongalOnly;
    populateVendorFilterOptions();
    document.getElementById('filterDialog').showModal();
  });

  document.getElementById('filterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const selected = document.querySelector('input[name="sort"]:checked');
    state.sort = selected ? selected.value : 'featured';
    state.vendor = document.getElementById('filterVendorSelect').value || 'all';
    state.pongalOnly = document.getElementById('filterPongalOnly').checked;
    document.getElementById('filterDialog').close();
    renderMarketGrid();
  });

  document.getElementById('clearFiltersBtn').addEventListener('click', () => {
    state.sort = 'featured';
    state.vendor = 'all';
    state.pongalOnly = false;
    state.category = 'all';
    document.getElementById('filterDialog').close();
    renderCategoriesStrip();
    renderMarketGrid();
  });

  document.getElementById('carouselPrev').addEventListener('click', () => {
    const base = carouselPendingIndex ?? getNearestSlideIndex();
    scrollCarouselToSlide(base - 1);
  });
  document.getElementById('carouselNext').addEventListener('click', () => {
    const base = carouselPendingIndex ?? getNearestSlideIndex();
    scrollCarouselToSlide(base + 1);
  });

  const track = document.getElementById('pongalTrack');
  track.addEventListener(
    'scroll',
    () => {
      if (carouselPendingIndex === null && !carouselRafPending) {
        carouselRafPending = true;
        requestAnimationFrame(() => {
          carouselRafPending = false;
          updateActiveMarker(getNearestSlideIndex());
        });
      }
      if (!('onscrollend' in window)) {
        clearTimeout(carouselScrollTimer);
        carouselScrollTimer = setTimeout(() => handleCarouselSettled(true), 120);
      }
    },
    { passive: true }
  );
  if ('onscrollend' in window) {
    track.addEventListener('scrollend', () => handleCarouselSettled(true));
  }

  document.querySelectorAll('.bottom-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.tab === 'makers') state.activeVendorStore = null;
      switchTab(btn.dataset.tab);
    });
  });

  document.body.addEventListener('click', (e) => {
    if (e.target.closest('#downloadBillPdfBtn') && activeBillModel) {
      triggerPrintPdf(activeBillModel);
      showToast('Opening print / Save as PDF…');
      return;
    }

    const billBtn = e.target.closest('[data-bill-order]');
    if (billBtn) {
      openBillPreview(billBtn.dataset.billOrder, billBtn.dataset.billVendor || null);
      return;
    }

    if (adminPanel.handleClick(e)) return;
    if (vendorPortal.handleClick(e)) return;

    const closeBtn = e.target.closest('[data-close-dialog]');
    if (closeBtn) {
      document.getElementById(closeBtn.dataset.closeDialog).close();
    }

    const openAdmin = e.target.closest('[data-open-admin]');
    if (openAdmin) {
      adminPanel.open(openAdmin.dataset.openAdmin || 'orders');
      return;
    }

    const openVendorPortal = e.target.closest('[data-open-vendor-portal]');
    if (openVendorPortal) {
      vendorPortal.open(openVendorPortal.dataset.openVendorPortal || '', 'products');
      return;
    }

    const adDot = e.target.closest('[data-ad-dot]');
    if (adDot) {
      goToAdSlide(adDot.dataset.adTarget, Number(adDot.dataset.adDot));
      return;
    }

    const adPrev = e.target.closest('[data-ad-prev]');
    if (adPrev) {
      const k = adPrev.dataset.adPrev;
      goToAdSlide(k, adCarousels[k].index - 1);
      return;
    }

    const adNext = e.target.closest('[data-ad-next]');
    if (adNext) {
      const k = adNext.dataset.adNext;
      goToAdSlide(k, adCarousels[k].index + 1);
      return;
    }

    const heroDot = e.target.closest('[data-hero-dot]');
    if (heroDot) {
      goToHeroSlide(Number(heroDot.dataset.heroDot), true);
      return;
    }

    const heroAction = e.target.closest('[data-hero-action]');
    if (heroAction) {
      const action = heroAction.dataset.heroAction;
      if (action === 'pin') {
        document.getElementById('pinBarBtn').click();
      } else if (action === 'vendors') {
        state.activeVendorStore = null;
        switchTab('makers');
      } else if (action === 'categories') {
        switchTab('categories');
      } else if (action === 'pongal') {
        document.getElementById('pongalPicksSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        state.pongalOnly = false;
        state.category = 'all';
        state.vendor = 'all';
        renderCategoriesStrip();
        renderMarketGrid();
        document.getElementById('marketSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    const openVendor = e.target.closest('[data-open-vendor]');
    if (openVendor) {
      state.activeVendorStore = openVendor.dataset.openVendor;
      switchTab('makers');
      return;
    }

    if (e.target.closest('#backToVendorsBtn')) {
      state.activeVendorStore = null;
      renderVendorsTab();
      return;
    }

    const catBtn = e.target.closest('[data-category]');
    if (catBtn) {
      state.category = catBtn.dataset.category;
      renderCategoriesStrip();
      renderMarketGrid();
      return;
    }

    const jumpCat = e.target.closest('[data-jump-category]');
    if (jumpCat) {
      state.category = jumpCat.dataset.jumpCategory;
      state.vendor = 'all';
      switchTab('home');
      renderCategoriesStrip();
      renderMarketGrid();
      document.getElementById('marketSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const marker = e.target.closest('[data-slide-index]');
    if (marker) {
      scrollCarouselToSlide(Number(marker.dataset.slideIndex));
      return;
    }

    const addBtn = e.target.closest('[data-add-id]');
    if (addBtn) {
      setProductQty(addBtn.dataset.addId, 1, true);
      return;
    }

    const wishBtn = e.target.closest('[data-wish-id]');
    if (wishBtn) {
      e.stopPropagation();
      toggleWishlist(wishBtn.dataset.wishId);
      return;
    }

    const shareBtn = e.target.closest('[data-share-id]');
    if (shareBtn) {
      e.stopPropagation();
      const p = getProduct(shareBtn.dataset.shareId);
      if (p) {
        const text = `${p.name[state.lang]} (${p.unit[state.lang]}) — ${formatINR(p.price)} on Pandamartru Vanigam`;
        if (navigator.share) {
          navigator.share({ title: p.name[state.lang], text, url: location.href }).catch(() => {});
        } else {
          navigator.clipboard?.writeText(text).catch(() => {});
          showToast('Product details copied!');
        }
      }
      return;
    }

    const zoomStage = e.target.closest('#detailZoomStage');
    if (zoomStage && !e.target.closest('.detail-action-row')) {
      const zoomed = zoomStage.classList.toggle('zoomed');
      const hint = zoomStage.querySelector('.zoom-hint-pill');
      if (hint) hint.textContent = zoomed ? 'Tap to reset' : 'Tap to zoom';
      return;
    }

    const variantBtn = e.target.closest('[data-variant-mult]');
    if (variantBtn) {
      selectedPackQty = Number(variantBtn.dataset.variantMult) || 1;
      openProductDetail(variantBtn.dataset.variantPid, true);
      return;
    }

    const detailAdd = e.target.closest('[data-detail-add]');
    if (detailAdd) {
      const id = detailAdd.dataset.detailAdd;
      const mult = Number(detailAdd.dataset.detailMult) || 1;
      setProductQty(id, mult, true);
      openProductDetail(id, true);
      return;
    }

    const detailQty = e.target.closest('[data-detail-qty]');
    if (detailQty) {
      const id = detailQty.dataset.productId;
      setProductQty(id, Number(detailQty.dataset.detailQty), false);
      openProductDetail(id);
      return;
    }

    const qtyBtn = e.target.closest('[data-qty-delta]');
    if (qtyBtn) {
      setProductQty(qtyBtn.dataset.productId, Number(qtyBtn.dataset.qtyDelta), false);
      return;
    }

    const removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      delete state.cart[removeBtn.dataset.removeId];
      saveState();
      syncBasketBadge();
      syncProductCtaSlots(removeBtn.dataset.removeId);
      renderBasketTab();
      return;
    }

    const detailBtn = e.target.closest('[data-detail-id]');
    if (detailBtn) {
      openProductDetail(detailBtn.dataset.detailId);
      return;
    }

    const clearFilter = e.target.closest('[data-clear-filter]');
    if (clearFilter) {
      const which = clearFilter.dataset.clearFilter;
      if (which === 'category' || which === 'all') state.category = 'all';
      if (which === 'vendor' || which === 'all') state.vendor = 'all';
      if (which === 'pongalOnly' || which === 'all') state.pongalOnly = false;
      if (which === 'sort' || which === 'all') state.sort = 'featured';
      if (which === 'all') {
        state.search = '';
        searchInput.value = '';
        searchClear.hidden = true;
      }
      renderCategoriesStrip();
      renderMarketGrid();
      return;
    }

    const gotoTab = e.target.closest('[data-goto-tab]');
    if (gotoTab) {
      switchTab(gotoTab.dataset.gotoTab);
      return;
    }

    const reorderBtn = e.target.closest('[data-reorder-id]');
    if (reorderBtn) {
      const order = state.orders.find((o) => o.id === reorderBtn.dataset.reorderId);
      if (order) {
        order.items.forEach((it) => {
          if (getProduct(it.id)) {
            state.cart[it.id] = (state.cart[it.id] || 0) + it.qty;
            syncProductCtaSlots(it.id);
          }
        });
        saveState();
        syncBasketBadge();
        switchTab('basket');
      }
      return;
    }

    if (e.target.id === 'signOutBtn') {
      state.user = null;
      saveState();
      applyTranslations();
      document.getElementById('authDialog').close();
      return;
    }

    const copyBtn = e.target.closest('[data-copy-text]');
    if (copyBtn) {
      copyToClipboard(copyBtn.dataset.copyText, copyBtn.dataset.copyMsg || 'copiedUpi');
      return;
    }

    const payMethodBtn = e.target.closest('[data-pay-method]');
    if (payMethodBtn) {
      selectedPayMethod = payMethodBtn.dataset.payMethod;
      renderPaymentDialogBody();
      return;
    }

    if (e.target.closest('#basketEditAddrBtn')) {
      openAddressDialog();
      return;
    }

    if (e.target.id === 'placeOrderBtn') {
      openPaymentDialog();
    }
  });

  document.body.addEventListener('submit', (e) => {
    if (adminPanel.handleSubmit(e)) return;
    if (vendorPortal.handleSubmit(e)) return;

    if (e.target.id === 'paymentForm') {
      e.preventDefault();
      const summary = computeBasketSummary();
      if (!summary.items.length) return;

      let txnId = null;
      if (selectedPayMethod === 'upi') {
        const input = document.getElementById('txnIdInput');
        const err = document.getElementById('txnError');
        const cleaned = input.value.trim().toUpperCase();
        if (!/^[A-Z0-9]{8,22}$/.test(cleaned)) {
          err.textContent = t('txnError');
          err.hidden = false;
          input.focus();
          return;
        }
        err.hidden = true;
        txnId = cleaned;
      }

      const orderId = `GK-${1040 + state.orders.length + 1}`;
      const newOrder = {
        id: orderId,
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        items: summary.items,
        itemCount: summary.items.reduce((s, it) => s + it.qty, 0),
        pin: state.pin,
        address: state.address ? structuredClone(state.address) : null,
        mapUrl: getSafeMapsUrl(state.address, state.pin),
        total: summary.total,
        paymentMethod: selectedPayMethod === 'upi' ? 'UPI QR' : 'Cash on Delivery',
        upiId: selectedPayMethod === 'upi' ? catalog.settings.upiId : null,
        transactionId: txnId,
        adminStatus: selectedPayMethod === 'upi' ? 'pending' : 'packed',
      };
      state.orders.unshift(newOrder);
      state.cart = {};
      state.promoCode = '';
      state.giftWrap = false;
      saveState();
      syncBasketBadge();
      renderMarketGrid();
      renderPongalCarousel();
      document.getElementById('paymentDialog').close();
      switchTab('orders');
      showToast(t('orderPlaced', orderId));
      return;
    }

    if (e.target.id === 'authForm') {
      e.preventDefault();
      const name = document.getElementById('authName').value.trim();
      const contact = document.getElementById('authContact').value.trim();
      if (!name || !contact) return;
      state.user = { name, contact };
      saveState();
      applyTranslations();
      document.getElementById('authDialog').close();
      showToast(t('signedInAs', name));
    }

    if (e.target.id === 'promoForm') {
      e.preventDefault();
      state.promoCode = document.getElementById('promoInput').value.trim().toUpperCase();
      saveState();
      renderBasketTab();
    }
  });

  document.body.addEventListener('change', (e) => {
    if (adminPanel.handleChange(e)) return;
    if (e.target.id === 'giftWrapToggle') {
      state.giftWrap = e.target.checked;
      saveState();
      renderBasketTab();
    }
  });
}

init();
