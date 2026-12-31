// Gramathu Kalam — Local Admin Edit Panel (Products, Categories, Vendors, Orders, Settings)
// Persists all edits in localStorage via callbacks passed from app.js.

import { renderImageFieldHtml } from './media.js';
import { TRANSIT_MODES } from './data.js';

export function createAdminPanel({
  getState,
  getCatalog,
  saveAll,
  resetDefaults,
  refreshUI,
  showToast,
  formatINR,
  t,
  openBillPreview,
}) {
  let activeSection = 'orders';
  let editingItem = null; // { type: 'product'|'category'|'vendor'|'poster', id: string|null }
  let openTransitOrderId = null;
  let adminEmail = null;
  let authChecking = false;

  const ART_KEYS = [
    'dairy-eggs',
    'dry-fruits',
    'fruits',
    'grains',
    'groceries',
    'handmade',
    'home-made',
    'ice-cream',
    'oils-spices',
    'pantry',
    'rice-grains',
    'snacks',
    'vegetables',
    'nursery-farm',
    'handloom',
    'handmade-toys',
    'clay-pot',
    'wood-furniture',
  ];

  const PRODUCT_ART_KEYS = [
    'red-rice',
    'palm-jaggery',
    'wildflower-honey',
    'turmeric-powder',
    'coconut-oil',
    'gingelly-oil',
    ...ART_KEYS,
  ];

  const ORDER_STATUSES = [
    { value: 'pending', label: { en: 'Verification pending', ta: 'சரிபார்ப்பு நிலுவையில்' } },
    { value: 'paid', label: { en: 'Paid · Verified', ta: 'சரிபார்க்கப்பட்டது' } },
    { value: 'packed', label: { en: 'Packed by vendor', ta: 'பேக் செய்யப்பட்டது' } },
    { value: 'delivered', label: { en: 'Delivered', ta: 'விநியோகிக்கப்பட்டது' } },
    { value: 'rejected', label: { en: 'Payment rejected', ta: 'நிராகரிக்கப்பட்டது' } },
  ];

  function slugify(str) {
    return (
      str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `item-${Date.now()}`
    );
  }

  function renderLoginView(body, errorMsg = '') {
    body.innerHTML = `
      <p class="dialog-sub">Sign in with your admin email and password to manage orders, products, categories, vendors, and store settings.</p>
      <form id="adminLoginForm" class="dialog-form" novalidate>
        <label class="field-label" for="adminLoginEmail">Admin email</label>
        <input id="adminLoginEmail" type="email" class="text-field" autocomplete="username" placeholder="you@example.com" required autofocus />
        <label class="field-label" for="adminLoginPassword">Password</label>
        <div class="password-wrap">
          <input id="adminLoginPassword" type="password" class="text-field" autocomplete="current-password" placeholder="Enter password" required />
          <button type="button" class="password-toggle" id="adminPwdToggle" aria-label="Show password" aria-pressed="false">Show</button>
        </div>
        <p class="field-error" id="adminLoginError" role="alert" ${errorMsg ? '' : 'hidden'}>${escapeAttr(errorMsg)}</p>
        <button type="submit" class="btn-primary btn-block" id="adminLoginSubmit">Sign in to Admin</button>
      </form>
      <p class="admin-notice" style="margin-block-start:0.85rem; margin-block-end:0;">Verified server-side via scrypt session cookie on <code>/api/admin/login</code>. Store edits persist locally in this browser.</p>
    `;
  }

  function renderAdminDialog() {
    const body = document.getElementById('adminDialogBody');
    if (!body) return;

    if (!adminEmail) {
      renderLoginView(body);
      return;
    }

    if (editingItem) {
      renderEditorForm(body);
      return;
    }

    const { categories, vendors, products, posters, settings } = getCatalog();
    const state = getState();

    const tabs = [
      { id: 'orders', label: state.lang === 'ta' ? `ஆர்டர்கள் (${state.orders.length})` : `Orders (${state.orders.length})` },
      { id: 'products', label: state.lang === 'ta' ? `பொருட்கள் (${products.length})` : `Products (${products.length})` },
      { id: 'categories', label: state.lang === 'ta' ? `வகைகள் (${categories.length - 1})` : `Categories (${categories.length - 1})` },
      { id: 'vendors', label: state.lang === 'ta' ? `விற்பனை (${vendors.length})` : `Vendors (${vendors.length})` },
      { id: 'settings', label: state.lang === 'ta' ? 'அமைப்புகள்' : 'Settings' },
    ];

    let contentHtml = '';

    if (activeSection === 'orders') {
      contentHtml = state.orders.length
        ? state.orders
            .map((order) => {
              const currentStatus = order.adminStatus || (order.paymentMethod === 'UPI QR' ? 'pending' : 'packed');
              const options = ORDER_STATUSES.map(
                (st) =>
                  `<option value="${st.value}" ${currentStatus === st.value ? 'selected' : ''}>${st.label[state.lang]}</option>`
              ).join('');
              const tr = order.transit || {};
              const isEditingTr = openTransitOrderId === order.id;
              return `
                <div class="admin-row-card">
                  <div class="admin-row-top">
                    <div>
                      <strong>${order.id}</strong> · ${formatINR(order.total)}
                      <div class="order-meta">${order.date} · ${order.paymentMethod || 'Order'}${order.transactionId ? ` · UTR: <span class="txn-code">${order.transactionId}</span>` : ''}</div>
                      ${
                        order.address?.street || order.pin
                          ? `<div class="order-meta">${escapeAttr([order.address?.name, order.address?.street, order.address?.city, order.pin].filter(Boolean).join(', '))}${order.mapUrl ? ` · <a href="${escapeAttr(order.mapUrl)}" target="_blank" rel="noopener noreferrer" class="map-inline-link">Maps ↗</a>` : ''}</div>`
                          : ''
                      }
                      ${
                        tr.carrier || tr.trackingId
                          ? `<div class="order-meta" style="color:var(--forest-dark);"><strong>🚚 ${escapeAttr(tr.modeLabel || 'Transit')}:</strong> ${escapeAttr([tr.carrier, tr.trackingId ? `Ref: ${tr.trackingId}` : '', tr.eta ? `Est: ${tr.eta}` : ''].filter(Boolean).join(' · '))}</div>`
                          : ''
                      }
                    </div>
                  </div>
                  <div class="admin-row-actions" style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
                    <label class="visually-hidden" for="status-${order.id}">Order status</label>
                    <select id="status-${order.id}" class="text-field admin-select" style="flex:1; min-inline-size:145px;" data-order-status="${order.id}">
                      ${options}
                    </select>
                    <button type="button" class="transit-btn-mini" data-admin-transit="${order.id}">🚚 ${tr.trackingId ? 'Edit Transit' : 'Transit'}</button>
                    <button type="button" class="bill-btn-mini" data-admin-bill="${order.id}">📄 Bill PDF</button>
                  </div>
                  ${
                    isEditingTr
                      ? `
                        <form class="transit-editor" data-admin-transit-form="${order.id}">
                          <div class="admin-two-col">
                            <div>
                              <label class="field-label" for="trMode-${order.id}">Transit Mode</label>
                              <select id="trMode-${order.id}" class="text-field admin-select">
                                ${TRANSIT_MODES.map((m) => `<option value="${m.id}" ${(tr.mode || 'courier') === m.id ? 'selected' : ''}>${m.icon} ${m.label.en}</option>`).join('')}
                              </select>
                            </div>
                            <div>
                              <label class="field-label" for="trCarrier-${order.id}">Courier / Transport Name</label>
                              <input id="trCarrier-${order.id}" class="text-field" placeholder="e.g. ST Courier / India Post / ABT" value="${escapeAttr(tr.carrier || '')}" required />
                            </div>
                          </div>
                          <div class="admin-two-col">
                            <div>
                              <label class="field-label" for="trId-${order.id}">Tracking / LR Number</label>
                              <input id="trId-${order.id}" class="text-field" placeholder="e.g. EW123456789IN" value="${escapeAttr(tr.trackingId || '')}" />
                            </div>
                            <div>
                              <label class="field-label" for="trEta-${order.id}">Est. Delivery / Note</label>
                              <input id="trEta-${order.id}" class="text-field" placeholder="e.g. 2 Jan · Dispatched" value="${escapeAttr(tr.eta || '')}" />
                            </div>
                          </div>
                          <label class="field-label" for="trUrl-${order.id}">Tracking URL (optional)</label>
                          <input id="trUrl-${order.id}" type="url" class="text-field" placeholder="https://www.indiapost.gov.in/..." value="${escapeAttr(tr.trackingUrl || '')}" />
                          <div class="dialog-actions" style="margin-block-start:0.2rem;">
                            <button type="button" class="btn-outline" style="min-block-size:36px; padding:0.3rem;" data-admin-transit-cancel>Cancel</button>
                            <button type="submit" class="btn-primary" style="min-block-size:36px; padding:0.3rem;">Save Transit</button>
                          </div>
                        </form>
                      `
                      : ''
                  }
                </div>
              `;
            })
            .join('')
        : `<p class="dialog-sub">No orders placed yet. Orders with BharatPe UPI QR / UTR IDs will appear here for verification.</p>`;
    } else if (activeSection === 'products') {
      contentHtml = `
        <button type="button" class="btn-primary btn-block admin-add-btn" data-admin-add="product">+ Add product</button>
        <div class="admin-list">
          ${products
            .map((p) => {
              const v = vendors.find((x) => x.id === p.vendorId);
              return `
                <div class="admin-row-card">
                  <div class="admin-row-top">
                    <div style="min-inline-size:0;">
                      <strong>${p.name.en}</strong> <span class="order-meta">(${p.code})</span>
                      <div class="order-meta">${formatINR(p.price)} · ${p.unit.en} · ${v ? v.name.en : p.vendorId}</div>
                    </div>
                    <div class="admin-mini-btns">
                      <button type="button" class="copy-mini-btn" data-admin-edit="product" data-admin-id="${p.id}">Edit</button>
                      <button type="button" class="copy-mini-btn admin-del-btn" data-admin-delete="product" data-admin-id="${p.id}">Delete</button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (activeSection === 'categories') {
      const openCount = categories.filter((c) => c.id !== 'all' && c.enabled !== false).length;
      contentHtml = `
        <button type="button" class="btn-primary btn-block admin-add-btn" data-admin-add="category">+ Add category</button>
        <p class="order-meta" style="margin-block-end:0.6rem;">Open: <strong>${openCount}</strong> · Closed: <strong>${categories.filter((c) => c.id !== 'all' && c.enabled === false).length}</strong> (Closed categories stay hidden from customers until you click Open.)</p>
        <div class="admin-list">
          ${categories
            .filter((c) => c.id !== 'all')
            .map((c) => {
              const count = products.filter((p) => p.category === c.id).length;
              const isOpen = c.enabled !== false;
              return `
                <div class="admin-row-card ${isOpen ? '' : 'admin-row-closed'}">
                  <div class="admin-row-top">
                    <div style="min-inline-size:0;">
                      <strong>${c.label.en}</strong> <span class="order-meta">· ${c.label.ta}</span>
                      <div class="order-meta">
                        <span class="cat-state-pill ${isOpen ? 'is-open' : 'is-closed'}">${isOpen ? 'OPEN' : 'CLOSED'}</span>
                        · ${count} products
                      </div>
                    </div>
                    <div class="admin-mini-btns">
                      <button type="button" class="copy-mini-btn ${isOpen ? 'btn-close-cat' : 'btn-open-cat'}" data-admin-toggle-cat="${c.id}">${isOpen ? 'Close' : 'Open'}</button>
                      <button type="button" class="copy-mini-btn" data-admin-edit="category" data-admin-id="${c.id}">Edit</button>
                      <button type="button" class="copy-mini-btn admin-del-btn" data-admin-delete="category" data-admin-id="${c.id}">Delete</button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (activeSection === 'vendors') {
      contentHtml = `
        <button type="button" class="btn-primary btn-block admin-add-btn" data-admin-add="vendor">+ Add vendor</button>
        <div class="admin-list">
          ${vendors
            .map((v) => {
              const count = products.filter((p) => p.vendorId === v.id).length;
              return `
                <div class="admin-row-card">
                  <div class="admin-row-top">
                    <div>
                      <strong>${v.name.en}</strong>
                      <div class="order-meta">${v.region.en} · ${count} products · <code>${v.id}@gramathukalam.in</code></div>
                    </div>
                    <div class="admin-mini-btns">
                      <button type="button" class="copy-mini-btn" data-admin-edit="vendor" data-admin-id="${v.id}">Edit</button>
                      <button type="button" class="copy-mini-btn admin-del-btn" data-admin-delete="vendor" data-admin-id="${v.id}">Delete</button>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    } else if (activeSection === 'settings') {
      contentHtml = `
        <form id="adminSettingsForm" class="dialog-form">
          <div class="admin-subhead">Payment &amp; UPI QR</div>
          <label class="field-label" for="setMerchant">Merchant name</label>
          <input id="setMerchant" class="text-field" value="${escapeAttr(settings.merchantName)}" required />
          <label class="field-label" for="setProvider">Provider</label>
          <input id="setProvider" class="text-field" value="${escapeAttr(settings.provider)}" required />
          <label class="field-label" for="setUpiId">UPI ID</label>
          <input id="setUpiId" class="text-field" value="${escapeAttr(settings.upiId)}" required />

          <div class="admin-subhead">Support &amp; Delivery</div>
          <label class="field-label" for="setPhone">Support phone / WhatsApp</label>
          <input id="setPhone" class="text-field" value="${escapeAttr(settings.supportPhone)}" required />
          <div class="admin-two-col">
            <div>
              <label class="field-label" for="setFreeMin">Free delivery min (₹)</label>
              <input id="setFreeMin" type="number" min="0" class="text-field" value="${settings.freeDeliveryThreshold}" required />
            </div>
            <div>
              <label class="field-label" for="setDelFee">Delivery fee (₹)</label>
              <input id="setDelFee" type="number" min="0" class="text-field" value="${settings.deliveryFee}" required />
            </div>
          </div>
          <div class="admin-two-col">
            <div>
              <label class="field-label" for="setPromoCode">Promo code</label>
              <input id="setPromoCode" class="text-field" value="${escapeAttr(settings.promoCode)}" />
            </div>
            <div>
              <label class="field-label" for="setPromoPct">Discount (%)</label>
              <input id="setPromoPct" type="number" min="0" max="90" class="text-field" value="${settings.promoPercent}" />
            </div>
          </div>

          <div class="admin-subhead">Footer Address &amp; Social Links</div>
          <label class="field-label" for="setFooterBrand">Footer brand line (EN)</label>
          <input id="setFooterBrand" class="text-field" value="${escapeAttr(settings.footerBrand || 'PANDAMATRU VANIGAM BY GRAMATHU KALAM')}" />
          <label class="field-label" for="setFooterBrandTa">Footer brand line (தமிழ்)</label>
          <input id="setFooterBrandTa" class="text-field" value="${escapeAttr(settings.footerBrandTa || 'பண்டமாற்று வணிகம் · கிராமத்து களம்')}" />
          <label class="field-label" for="setFooterAddr">Full store address (EN)</label>
          <textarea id="setFooterAddr" rows="2" class="text-field">${escapeAttr(settings.footerAddress || 'NO 9, OMSAKTHI AVENUE, NANDIVARAM, GUDUVANCHERY, CHENGALPATTU - 603202')}</textarea>
          <label class="field-label" for="setFooterAddrTa">Full store address (தமிழ்)</label>
          <textarea id="setFooterAddrTa" rows="2" class="text-field">${escapeAttr(settings.footerAddressTa || 'எண் 9, ஓம்சக்தி அவென்யூ, நந்திவரம், கூடுவாஞ்சேரி, செங்கல்பட்டு - 603202')}</textarea>
          <label class="field-label" for="setWaUrl">WhatsApp link</label>
          <input id="setWaUrl" type="url" class="text-field" placeholder="https://wa.me/917010857059" value="${escapeAttr(settings.whatsappUrl || '')}" />
          <label class="field-label" for="setFbUrl">Facebook link</label>
          <input id="setFbUrl" type="url" class="text-field" placeholder="https://www.facebook.com/yourpage" value="${escapeAttr(settings.facebookUrl || '')}" />
          <label class="field-label" for="setIgUrl">Instagram link</label>
          <input id="setIgUrl" type="url" class="text-field" placeholder="https://www.instagram.com/yourhandle" value="${escapeAttr(settings.instagramUrl || '')}" />
          <label class="field-label" for="setYtUrl">YouTube link</label>
          <input id="setYtUrl" type="url" class="text-field" placeholder="https://www.youtube.com/@yourchannel" value="${escapeAttr(settings.youtubeUrl || '')}" />

          <button type="submit" class="btn-primary btn-block">Save store settings</button>
        </form>

        <div class="admin-subhead" style="margin-block-start:1rem;">Home Display Posters</div>
        <div class="admin-list">
          ${posters
            .map(
              (p) => `
              <div class="admin-row-card">
                <div class="admin-row-top">
                  <div>
                    <strong>${p.title.en}</strong>
                    <div class="order-meta">${p.cta.en}</div>
                  </div>
                  <button type="button" class="copy-mini-btn" data-admin-edit="poster" data-admin-id="${p.id}">Edit</button>
                </div>
              </div>
            `
            )
            .join('')}
        </div>

        <div class="admin-subhead" style="margin-block-start:1rem;">Advertisement Posters (4 Slides)</div>
        <div class="admin-list">
          ${(getCatalog().ads || [])
            .map(
              (ad) => `
              <div class="admin-row-card">
                <div class="admin-row-top">
                  <div>
                    <strong>${escapeAttr(ad.title.en)}</strong>
                    <div class="order-meta">${escapeAttr(ad.badge?.en || 'AD')} · ${escapeAttr(ad.cta.en)}</div>
                  </div>
                  <button type="button" class="copy-mini-btn" data-admin-edit="ad" data-admin-id="${ad.id}">Edit</button>
                </div>
              </div>
            `
            )
            .join('')}
        </div>

        <button type="button" class="btn-outline btn-block" id="adminResetBtn" style="margin-block-start:0.9rem; color:#9e3824; border-color:#c98a7c;">
          Reset catalog to defaults
        </button>
      `;
    }

    body.innerHTML = `
      <div class="admin-session-bar">
        <span class="order-meta">Signed in as <strong>${escapeAttr(adminEmail)}</strong></span>
        <button type="button" class="copy-mini-btn" id="adminLogoutBtn">Sign out</button>
      </div>
      <div class="admin-tabs" role="tablist" aria-label="Admin sections">
        ${tabs
          .map(
            (tb) =>
              `<button type="button" class="admin-tab" role="tab" aria-selected="${activeSection === tb.id}" data-admin-section="${tb.id}">${tb.label}</button>`
          )
          .join('')}
      </div>
      <div class="admin-panel-body">${contentHtml}</div>
    `;
  }

  function renderEditorForm(body) {
    const { categories, vendors, products, posters } = getCatalog();
    const { type, id } = editingItem;

    let formInner = '';
    let heading = '';

    if (type === 'product') {
      const p = id ? products.find((x) => x.id === id) : null;
      heading = p ? `Edit product: ${p.name.en}` : 'Add new product';
      formInner = `
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="epNameEn">Name (EN)</label>
            <input id="epNameEn" class="text-field" required value="${escapeAttr(p?.name.en || '')}" />
          </div>
          <div>
            <label class="field-label" for="epNameTa">Name (தமிழ்)</label>
            <input id="epNameTa" class="text-field" value="${escapeAttr(p?.name.ta || '')}" />
          </div>
        </div>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="epPrice">Price (₹)</label>
            <input id="epPrice" type="number" min="1" class="text-field" required value="${p?.price ?? 100}" />
          </div>
          <div>
            <label class="field-label" for="epCode">Code</label>
            <input id="epCode" class="text-field" required value="${escapeAttr(p?.code || `GK-${Math.floor(100 + Math.random() * 899)}`)}" />
          </div>
        </div>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="epUnitEn">Unit (EN)</label>
            <input id="epUnitEn" class="text-field" required value="${escapeAttr(p?.unit.en || '500 g')}" />
          </div>
          <div>
            <label class="field-label" for="epUnitTa">Unit (தமிழ்)</label>
            <input id="epUnitTa" class="text-field" value="${escapeAttr(p?.unit.ta || '500 கிராம்')}" />
          </div>
        </div>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="epCat">Category</label>
            <select id="epCat" class="text-field">
              ${categories
                .filter((c) => c.id !== 'all')
                .map((c) => `<option value="${c.id}" ${p?.category === c.id ? 'selected' : ''}>${c.label.en}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="epVendor">Vendor</label>
            <select id="epVendor" class="text-field">
              ${vendors
                .map((v) => `<option value="${v.id}" ${p?.vendorId === v.id ? 'selected' : ''}>${v.name.en}</option>`)
                .join('')}
            </select>
          </div>
        </div>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="epOrigin">Origin</label>
            <input id="epOrigin" class="text-field" value="${escapeAttr(p?.origin.en || 'Tamil Nadu')}" />
          </div>
          <div>
            <label class="field-label" for="epArt">Artwork</label>
            <select id="epArt" class="text-field">
              ${PRODUCT_ART_KEYS.map((k) => `<option value="${k}" ${(p?.artId || p?.category) === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
        </div>
        <label class="field-label" for="epDesc">Description (EN)</label>
        <textarea id="epDesc" rows="2" class="text-field">${escapeAttr(p?.description.en || '')}</textarea>
        ${renderImageFieldHtml({ prefix: 'ep', currentValue: p?.image || '', label: 'Natural / real product photo' })}
        <label class="toggle-row">
          <input id="epPongal" type="checkbox" ${p?.pongalPick ? 'checked' : ''} />
          <span>Feature in Pongal picks carousel</span>
        </label>
      `;
    } else if (type === 'category') {
      const c = id ? categories.find((x) => x.id === id) : null;
      heading = c ? `Edit category: ${c.label.en}` : 'Add new category';
      formInner = `
        <label class="field-label" for="ecEn">Category name (EN)</label>
        <input id="ecEn" class="text-field" required value="${escapeAttr(c?.label.en || '')}" />
        <label class="field-label" for="ecTa">Category name (தமிழ்)</label>
        <input id="ecTa" class="text-field" value="${escapeAttr(c?.label.ta || '')}" />
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="ecBg">Circle color</label>
            <input id="ecBg" type="color" class="text-field" style="padding:4px;" value="${c?.bg || '#EFE4CB'}" />
          </div>
          <div>
            <label class="field-label" for="ecArt">Icon style</label>
            <select id="ecArt" class="text-field">
              ${ART_KEYS.map((k) => `<option value="${k}" ${c?.id === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
        </div>
        ${renderImageFieldHtml({ prefix: 'ec', currentValue: c?.image || '', label: 'Category real photo' })}
        <label class="toggle-row">
          <input id="ecEnabled" type="checkbox" ${c?.enabled !== false ? 'checked' : ''} />
          <span>Open (visible to customers)</span>
        </label>
      `;
    } else if (type === 'vendor') {
      const v = id ? vendors.find((x) => x.id === id) : null;
      heading = v ? `Edit vendor: ${v.name.en}` : 'Add new vendor';
      formInner = `
        <label class="field-label" for="evEn">Vendor name (EN)</label>
        <input id="evEn" class="text-field" required value="${escapeAttr(v?.name.en || '')}" />
        <label class="field-label" for="evTa">Vendor name (தமிழ்)</label>
        <input id="evTa" class="text-field" value="${escapeAttr(v?.name.ta || '')}" />
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="evRegion">Region (EN)</label>
            <input id="evRegion" class="text-field" value="${escapeAttr(v?.region.en || 'Tamil Nadu')}" />
          </div>
          <div>
            <label class="field-label" for="evSince">Since</label>
            <input id="evSince" class="text-field" value="${escapeAttr(v?.since || '2026')}" />
          </div>
        </div>
        <label class="field-label" for="evArt">Avatar artwork</label>
        <select id="evArt" class="text-field">
          ${ART_KEYS.map((k) => `<option value="${k}" ${v?.artKey === k ? 'selected' : ''}>${k}</option>`).join('')}
        </select>
        <label class="field-label" for="evStory">Seller story (EN)</label>
        <textarea id="evStory" rows="2" class="text-field">${escapeAttr(v?.story.en || '')}</textarea>
        ${renderImageFieldHtml({ prefix: 'ev', currentValue: v?.logo || '', label: 'Vendor real logo photo' })}
        <label class="toggle-row">
          <input id="evVerified" type="checkbox" ${v?.verified !== false ? 'checked' : ''} />
          <span>Verified seller badge</span>
        </label>
      `;
    } else if (type === 'ad') {
      const ad = (getCatalog().ads || []).find((x) => x.id === id);
      heading = `Edit Ad Poster: ${ad.title.en}`;
      formInner = `
        <label class="field-label" for="eadTitleEn">Title (EN)</label>
        <input id="eadTitleEn" class="text-field" required value="${escapeAttr(ad.title.en)}" />
        <label class="field-label" for="eadTitleTa">Title (தமிழ்)</label>
        <input id="eadTitleTa" class="text-field" value="${escapeAttr(ad.title.ta)}" />
        <label class="field-label" for="eadSubEn">Subtitle (EN)</label>
        <textarea id="eadSubEn" rows="2" class="text-field">${escapeAttr(ad.sub.en)}</textarea>
        <label class="field-label" for="eadSubTa">Subtitle (தமிழ்)</label>
        <textarea id="eadSubTa" rows="2" class="text-field">${escapeAttr(ad.sub.ta)}</textarea>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="eadCtaEn">CTA (EN)</label>
            <input id="eadCtaEn" class="text-field" required value="${escapeAttr(ad.cta.en)}" />
          </div>
          <div>
            <label class="field-label" for="eadCtaTa">CTA (தமிழ்)</label>
            <input id="eadCtaTa" class="text-field" value="${escapeAttr(ad.cta.ta)}" />
          </div>
        </div>
        ${renderImageFieldHtml({ prefix: 'ead', currentValue: ad.image || '', label: 'Ad Poster Photo (URL or upload)' })}
      `;
    } else if (type === 'poster') {
      const p = posters.find((x) => x.id === id);
      heading = `Edit poster: ${p.title.en}`;
      formInner = `
        <label class="field-label" for="epstTitleEn">Title (EN)</label>
        <input id="epstTitleEn" class="text-field" required value="${escapeAttr(p.title.en)}" />
        <label class="field-label" for="epstTitleTa">Title (தமிழ்)</label>
        <input id="epstTitleTa" class="text-field" value="${escapeAttr(p.title.ta)}" />
        <label class="field-label" for="epstSubEn">Subtitle (EN)</label>
        <textarea id="epstSubEn" rows="2" class="text-field">${escapeAttr(p.sub.en)}</textarea>
        <label class="field-label" for="epstSubTa">Subtitle (தமிழ்)</label>
        <textarea id="epstSubTa" rows="2" class="text-field">${escapeAttr(p.sub.ta)}</textarea>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="epstCtaEn">CTA (EN)</label>
            <input id="epstCtaEn" class="text-field" required value="${escapeAttr(p.cta.en)}" />
          </div>
          <div>
            <label class="field-label" for="epstCtaTa">CTA (தமிழ்)</label>
            <input id="epstCtaTa" class="text-field" value="${escapeAttr(p.cta.ta)}" />
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      <button type="button" class="vendor-back-btn" id="adminBackBtn">← Back to ${activeSection}</button>
      <h2 class="admin-form-title">${heading}</h2>
      <form id="adminEditorForm" class="dialog-form">
        ${formInner}
        <div class="dialog-actions">
          <button type="button" class="btn-outline" id="adminCancelEdit">Cancel</button>
          <button type="submit" class="btn-primary">Save changes</button>
        </div>
      </form>
    `;
  }

  function escapeAttr(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  async function open(section = 'orders') {
    activeSection = section;
    editingItem = null;
    const dialog = document.getElementById('adminDialog');
    if (!dialog.open) dialog.showModal();
    if (authChecking) return;
    authChecking = true;
    try {
      const res = await fetch('/api/admin/me', { credentials: 'same-origin' });
      const data = await res.json();
      adminEmail = data.authenticated ? data.email : null;
    } catch {
      adminEmail = null;
    } finally {
      authChecking = false;
    }
    renderAdminDialog();
  }

  function handleClick(e) {
    const dialog = document.getElementById('adminDialog');
    if (!dialog || !dialog.open) return false;

    const pwdToggle = e.target.closest('#adminPwdToggle');
    if (pwdToggle) {
      const inp = document.getElementById('adminLoginPassword');
      const showing = inp.type === 'text';
      inp.type = showing ? 'password' : 'text';
      pwdToggle.textContent = showing ? 'Show' : 'Hide';
      pwdToggle.setAttribute('aria-pressed', String(!showing));
      pwdToggle.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      return true;
    }

    if (e.target.closest('#adminLogoutBtn')) {
      fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).finally(() => {
        adminEmail = null;
        editingItem = null;
        renderAdminDialog();
        showToast('Signed out of Admin');
      });
      return true;
    }

    if (!adminEmail) return false;

    const transitBtn = e.target.closest('[data-admin-transit]');
    if (transitBtn) {
      const id = transitBtn.dataset.adminTransit;
      openTransitOrderId = openTransitOrderId === id ? null : id;
      renderAdminDialog();
      return true;
    }

    if (e.target.closest('[data-admin-transit-cancel]')) {
      openTransitOrderId = null;
      renderAdminDialog();
      return true;
    }

    const billBtn = e.target.closest('[data-admin-bill]');
    if (billBtn && openBillPreview) {
      openBillPreview(billBtn.dataset.adminBill, null);
      return true;
    }

    const toggleCatBtn = e.target.closest('[data-admin-toggle-cat]');
    if (toggleCatBtn) {
      const cat = getCatalog().categories.find((c) => c.id === toggleCatBtn.dataset.adminToggleCat);
      if (cat) {
        cat.enabled = cat.enabled === false ? true : false;
        saveAll();
        refreshUI();
        renderAdminDialog();
        showToast(`${cat.label.en} is now ${cat.enabled ? 'OPEN (visible)' : 'CLOSED (hidden)'}`);
      }
      return true;
    }

    const secBtn = e.target.closest('[data-admin-section]');
    if (secBtn) {
      activeSection = secBtn.dataset.adminSection;
      editingItem = null;
      renderAdminDialog();
      return true;
    }

    if (e.target.closest('#adminBackBtn') || e.target.closest('#adminCancelEdit')) {
      editingItem = null;
      renderAdminDialog();
      return true;
    }

    const addBtn = e.target.closest('[data-admin-add]');
    if (addBtn) {
      editingItem = { type: addBtn.dataset.adminAdd, id: null };
      renderAdminDialog();
      return true;
    }

    const editBtn = e.target.closest('[data-admin-edit]');
    if (editBtn) {
      editingItem = { type: editBtn.dataset.adminEdit, id: editBtn.dataset.adminId };
      renderAdminDialog();
      return true;
    }

    const delBtn = e.target.closest('[data-admin-delete]');
    if (delBtn) {
      const { adminDelete: type, adminId: id } = delBtn.dataset;
      const catalog = getCatalog();
      if (type === 'product') {
        const idx = catalog.products.findIndex((p) => p.id === id);
        if (idx >= 0) catalog.products.splice(idx, 1);
      } else if (type === 'category') {
        const idx = catalog.categories.findIndex((c) => c.id === id);
        if (idx >= 0) catalog.categories.splice(idx, 1);
      } else if (type === 'vendor') {
        const idx = catalog.vendors.findIndex((v) => v.id === id);
        if (idx >= 0) catalog.vendors.splice(idx, 1);
      }
      saveAll();
      refreshUI();
      renderAdminDialog();
      showToast('Deleted item');
      return true;
    }

    if (e.target.closest('#adminResetBtn')) {
      resetDefaults();
      refreshUI();
      renderAdminDialog();
      showToast('Catalog reset to defaults');
      return true;
    }

    return false;
  }

  function handleChange(e) {
    const orderSel = e.target.closest('[data-order-status]');
    if (orderSel) {
      const orderId = orderSel.dataset.orderStatus;
      const order = getState().orders.find((o) => o.id === orderId);
      if (order) {
        order.adminStatus = orderSel.value;
        saveAll();
        refreshUI();
        showToast(`Updated ${orderId} status`);
      }
      return true;
    }
    return false;
  }

  function handleSubmit(e) {
    if (e.target.id === 'adminLoginForm') {
      e.preventDefault();
      const email = document.getElementById('adminLoginEmail').value.trim();
      const password = document.getElementById('adminLoginPassword').value;
      const err = document.getElementById('adminLoginError');
      const submitBtn = document.getElementById('adminLoginSubmit');
      if (!email || !password) {
        err.textContent = 'Enter both email and password.';
        err.hidden = false;
        return true;
      }
      submitBtn.disabled = true;
      err.hidden = true;
      fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password }),
      })
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok || !data.ok) {
            err.textContent = data.error || 'Invalid admin email or password.';
            err.hidden = false;
            submitBtn.disabled = false;
            return;
          }
          adminEmail = data.email;
          renderAdminDialog();
          showToast('Admin signed in');
        })
        .catch(() => {
          err.textContent = 'Unable to reach server. Make sure server.mjs is running.';
          err.hidden = false;
          submitBtn.disabled = false;
        });
      return true;
    }

    if (!adminEmail) return false;

    const trForm = e.target.closest('[data-admin-transit-form]');
    if (trForm) {
      e.preventDefault();
      const orderId = trForm.dataset.adminTransitForm;
      const order = getState().orders.find((o) => o.id === orderId);
      if (order) {
        const modeId = document.getElementById(`trMode-${orderId}`).value;
        const modeObj = TRANSIT_MODES.find((m) => m.id === modeId) || TRANSIT_MODES[0];
        order.transit = {
          mode: modeObj.id,
          modeLabel: modeObj.label.en,
          modeLabelTa: modeObj.label.ta,
          modeIcon: modeObj.icon,
          carrier: document.getElementById(`trCarrier-${orderId}`).value.trim(),
          trackingId: document.getElementById(`trId-${orderId}`).value.trim().toUpperCase(),
          eta: document.getElementById(`trEta-${orderId}`).value.trim(),
          trackingUrl: document.getElementById(`trUrl-${orderId}`).value.trim(),
          updatedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        };
        if (order.adminStatus === 'pending' || !order.adminStatus) order.adminStatus = 'packed';
        openTransitOrderId = null;
        saveAll();
        refreshUI();
        renderAdminDialog();
        showToast(`Transit updated for ${orderId}`);
      }
      return true;
    }

    const catalog = getCatalog();

    if (e.target.id === 'adminSettingsForm') {
      e.preventDefault();
      catalog.settings.merchantName = document.getElementById('setMerchant').value.trim();
      catalog.settings.provider = document.getElementById('setProvider').value.trim();
      catalog.settings.upiId = document.getElementById('setUpiId').value.trim();
      catalog.settings.supportPhone = document.getElementById('setPhone').value.trim();
      catalog.settings.freeDeliveryThreshold = Math.max(0, Number(document.getElementById('setFreeMin').value) || 0);
      catalog.settings.deliveryFee = Math.max(0, Number(document.getElementById('setDelFee').value) || 0);
      catalog.settings.promoCode = document.getElementById('setPromoCode').value.trim().toUpperCase();
      catalog.settings.promoPercent = Math.max(0, Math.min(90, Number(document.getElementById('setPromoPct').value) || 0));
      catalog.settings.footerBrand = document.getElementById('setFooterBrand').value.trim();
      catalog.settings.footerBrandTa = document.getElementById('setFooterBrandTa').value.trim();
      catalog.settings.footerAddress = document.getElementById('setFooterAddr').value.trim();
      catalog.settings.footerAddressTa = document.getElementById('setFooterAddrTa').value.trim();
      catalog.settings.whatsappUrl = document.getElementById('setWaUrl').value.trim();
      catalog.settings.facebookUrl = document.getElementById('setFbUrl').value.trim();
      catalog.settings.instagramUrl = document.getElementById('setIgUrl').value.trim();
      catalog.settings.youtubeUrl = document.getElementById('setYtUrl').value.trim();
      saveAll();
      refreshUI();
      showToast('Store settings saved');
      return true;
    }

    if (e.target.id === 'adminEditorForm' && editingItem) {
      e.preventDefault();
      const { type, id } = editingItem;

      if (type === 'product') {
        const nameEn = document.getElementById('epNameEn').value.trim();
        const nameTa = document.getElementById('epNameTa').value.trim() || nameEn;
        const unitEn = document.getElementById('epUnitEn').value.trim();
        const unitTa = document.getElementById('epUnitTa').value.trim() || unitEn;
        const origin = document.getElementById('epOrigin').value.trim() || 'Tamil Nadu';
        const desc = document.getElementById('epDesc').value.trim() || 'Fresh village product.';
        const obj = {
          id: id || slugify(nameEn),
          artId: document.getElementById('epArt').value,
          code: document.getElementById('epCode').value.trim().toUpperCase(),
          name: { en: nameEn, ta: nameTa },
          unit: { en: unitEn, ta: unitTa },
          price: Math.max(1, Number(document.getElementById('epPrice').value) || 1),
          category: document.getElementById('epCat').value,
          vendorId: document.getElementById('epVendor').value,
          pongalPick: document.getElementById('epPongal').checked,
          badge: { en: 'Farm Direct', ta: 'நேரடி' },
          origin: { en: origin, ta: origin },
          description: { en: desc, ta: desc },
          image: document.getElementById('epImgData')?.value.trim() || null,
        };
        const idx = id ? catalog.products.findIndex((p) => p.id === id) : -1;
        if (idx >= 0) catalog.products[idx] = { ...catalog.products[idx], ...obj };
        else catalog.products.unshift(obj);
      } else if (type === 'category') {
        const en = document.getElementById('ecEn').value.trim();
        const ta = document.getElementById('ecTa').value.trim() || en;
        const obj = {
          id: id || slugify(en),
          label: { en, ta },
          bg: document.getElementById('ecBg').value,
          artKey: document.getElementById('ecArt').value,
          image: document.getElementById('ecImgData')?.value.trim() || null,
          enabled: document.getElementById('ecEnabled')?.checked !== false,
        };
        const idx = id ? catalog.categories.findIndex((c) => c.id === id) : -1;
        if (idx >= 0) catalog.categories[idx] = { ...catalog.categories[idx], ...obj };
        else catalog.categories.push(obj);
      } else if (type === 'vendor') {
        const en = document.getElementById('evEn').value.trim();
        const ta = document.getElementById('evTa').value.trim() || en;
        const region = document.getElementById('evRegion').value.trim() || 'Tamil Nadu';
        const story = document.getElementById('evStory').value.trim() || 'Trusted local village seller.';
        const obj = {
          id: id || slugify(en),
          name: { en, ta },
          region: { en: region, ta: region },
          specialty: { en: 'Local village produce', ta: 'கிராமப் பொருட்கள்' },
          artKey: document.getElementById('evArt').value,
          since: document.getElementById('evSince').value.trim() || '2026',
          verified: document.getElementById('evVerified').checked,
          story: { en: story, ta: story },
          logo: document.getElementById('evImgData')?.value.trim() || null,
        };
        const idx = id ? catalog.vendors.findIndex((v) => v.id === id) : -1;
        if (idx >= 0) catalog.vendors[idx] = { ...catalog.vendors[idx], ...obj };
        else catalog.vendors.push(obj);
      } else if (type === 'ad') {
        const ad = (catalog.ads || []).find((x) => x.id === id);
        if (ad) {
          ad.title.en = document.getElementById('eadTitleEn').value.trim();
          ad.title.ta = document.getElementById('eadTitleTa').value.trim() || ad.title.en;
          ad.sub.en = document.getElementById('eadSubEn').value.trim();
          ad.sub.ta = document.getElementById('eadSubTa').value.trim() || ad.sub.en;
          ad.cta.en = document.getElementById('eadCtaEn').value.trim();
          ad.cta.ta = document.getElementById('eadCtaTa').value.trim() || ad.cta.en;
          const imgVal = document.getElementById('eadImgData')?.value.trim();
          ad.image = imgVal || null;
          ad.svg = !imgVal;
        }
      } else if (type === 'poster') {
        const poster = catalog.posters.find((p) => p.id === id);
        if (poster) {
          poster.title.en = document.getElementById('epstTitleEn').value.trim();
          poster.title.ta = document.getElementById('epstTitleTa').value.trim() || poster.title.en;
          poster.sub.en = document.getElementById('epstSubEn').value.trim();
          poster.sub.ta = document.getElementById('epstSubTa').value.trim() || poster.sub.en;
          poster.cta.en = document.getElementById('epstCtaEn').value.trim();
          poster.cta.ta = document.getElementById('epstCtaTa').value.trim() || poster.cta.en;
        }
      }

      editingItem = null;
      saveAll();
      refreshUI();
      renderAdminDialog();
      showToast('Changes saved');
      return true;
    }

    return false;
  }

  return { open, handleClick, handleChange, handleSubmit };
}
