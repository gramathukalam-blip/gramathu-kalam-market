// Gramathu Kalam — Server-authenticated Vendor Portal
// Each signed-in vendor can add/edit/delete ONLY their own products, view their own orders, and update their shop profile.

import { renderImageFieldHtml } from './media.js';
import { TRANSIT_MODES } from './data.js';

export function createVendorPortal({
  getState,
  getCatalog,
  saveAll,
  refreshUI,
  showToast,
  formatINR,
  getOrderStatusBadge,
  openBillPreview,
}) {
  let vendorSession = null; // { vendorId, email }
  let activeSection = 'products';
  let editingProductId = null; // null | 'new' | productId
  let openTransitOrderId = null;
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

  function slugify(str) {
    return (
      str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `prod-${Date.now()}`
    );
  }

  function escapeAttr(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getActiveVendor() {
    if (!vendorSession) return null;
    const { vendors } = getCatalog();
    return vendors.find((v) => v.id === vendorSession.vendorId) || null;
  }

  function renderLoginView(body, preselectId = '', errorMsg = '') {
    const { vendors } = getCatalog();
    const defaultId = preselectId || vendors[0]?.id || 'farm-collective';
    body.innerHTML = `
      <p class="dialog-sub">Sign in as a seller to add or edit your own products, view incoming orders, and update your shop profile.</p>
      <form id="vendorLoginForm" class="dialog-form" novalidate>
        <label class="field-label" for="vendorSelect">Choose vendor account</label>
        <select id="vendorSelect" class="text-field">
          ${vendors
            .map(
              (v) =>
                `<option value="${v.id}" ${v.id === defaultId ? 'selected' : ''}>${escapeAttr(v.name.en)} (${v.id}@gramathukalam.in)</option>`
            )
            .join('')}
        </select>
        <label class="field-label" for="vendorLoginPassword">Password</label>
        <div class="password-wrap">
          <input id="vendorLoginPassword" type="password" class="text-field" autocomplete="current-password" placeholder="Enter vendor password" required />
          <button type="button" class="password-toggle" id="vendorPwdToggle" aria-label="Show password" aria-pressed="false">Show</button>
        </div>
        <p class="field-error" id="vendorLoginError" role="alert" ${errorMsg ? '' : 'hidden'}>${escapeAttr(errorMsg)}</p>
        <button type="submit" class="btn-primary btn-block" id="vendorLoginSubmit">Sign in to Vendor Portal</button>
      </form>
      <p class="admin-notice" style="margin-block-start:0.85rem; margin-block-end:0;">
        Local demo password for every vendor: <code>Vendor@123</code> (verified server-side via scrypt session cookie).
      </p>
    `;
  }

  function renderProductEditor(body, vendor) {
    const { categories, products } = getCatalog();
    const isNew = editingProductId === 'new';
    const p = isNew
      ? null
      : products.find((x) => x.id === editingProductId && x.vendorId === vendor.id);

    if (!isNew && !p) {
      editingProductId = null;
      renderVendorDialog();
      return;
    }

    body.innerHTML = `
      <button type="button" class="vendor-back-btn" id="vendorBackBtn">← Back to my products</button>
      <h2 class="admin-form-title">${p ? `Edit: ${escapeAttr(p.name.en)}` : 'Add my product'}</h2>
      <p class="order-meta" style="margin-block-end:0.65rem;">Seller: <strong>${escapeAttr(vendor.name.en)}</strong> (locked to your account)</p>
      <form id="vendorProductForm" class="dialog-form">
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="vpNameEn">Name (EN)</label>
            <input id="vpNameEn" class="text-field" required value="${escapeAttr(p?.name.en || '')}" />
          </div>
          <div>
            <label class="field-label" for="vpNameTa">Name (தமிழ்)</label>
            <input id="vpNameTa" class="text-field" value="${escapeAttr(p?.name.ta || '')}" />
          </div>
        </div>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="vpPrice">Price (₹)</label>
            <input id="vpPrice" type="number" min="1" class="text-field" required value="${p?.price ?? 120}" />
          </div>
          <div>
            <label class="field-label" for="vpCode">Product code</label>
            <input id="vpCode" class="text-field" required value="${escapeAttr(p?.code || `GK-V${Math.floor(10 + Math.random() * 89)}`)}" />
          </div>
        </div>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="vpUnitEn">Unit (EN)</label>
            <input id="vpUnitEn" class="text-field" required value="${escapeAttr(p?.unit.en || '500 g')}" />
          </div>
          <div>
            <label class="field-label" for="vpUnitTa">Unit (தமிழ்)</label>
            <input id="vpUnitTa" class="text-field" value="${escapeAttr(p?.unit.ta || '500 கிராம்')}" />
          </div>
        </div>
        <div class="admin-two-col">
          <div>
            <label class="field-label" for="vpCat">Category</label>
            <select id="vpCat" class="text-field">
              ${categories
                .filter((c) => c.id !== 'all')
                .map((c) => `<option value="${c.id}" ${(p?.category || vendor.artKey) === c.id ? 'selected' : ''}>${escapeAttr(c.label.en)}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="vpArt">Artwork</label>
            <select id="vpArt" class="text-field">
              ${PRODUCT_ART_KEYS.map((k) => `<option value="${k}" ${(p?.artId || vendor.artKey) === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
        </div>
        <label class="field-label" for="vpOrigin">Origin</label>
        <input id="vpOrigin" class="text-field" value="${escapeAttr(p?.origin.en || vendor.region.en.split(',')[0])}" />
        <label class="field-label" for="vpDesc">Description (EN)</label>
        <textarea id="vpDesc" rows="2" class="text-field">${escapeAttr(p?.description.en || '')}</textarea>
        ${renderImageFieldHtml({ prefix: 'vp', currentValue: p?.image || '', label: 'Natural / real product photo' })}
        <label class="toggle-row">
          <input id="vpPongal" type="checkbox" ${p?.pongalPick ? 'checked' : ''} />
          <span>Request feature in Pongal picks</span>
        </label>
        <div class="dialog-actions">
          <button type="button" class="btn-outline" id="vendorCancelEdit">Cancel</button>
          <button type="submit" class="btn-primary">${p ? 'Save product' : 'Add product'}</button>
        </div>
      </form>
    `;
  }

  function renderVendorDialog(preselectVendorId = '') {
    const body = document.getElementById('vendorDialogBody');
    if (!body) return;

    const vendor = getActiveVendor();
    if (!vendorSession || !vendor) {
      vendorSession = null;
      renderLoginView(body, preselectVendorId);
      return;
    }

    if (editingProductId) {
      renderProductEditor(body, vendor);
      return;
    }

    const { products } = getCatalog();
    const state = getState();
    const myProducts = products.filter((p) => p.vendorId === vendor.id);
    const myOrders = state.orders
      .map((order) => {
        const ownItems = order.items.filter((it) => {
          const p = products.find((x) => x.id === it.id);
          return (it.vendorId || p?.vendorId) === vendor.id;
        });
        if (!ownItems.length) return null;
        return {
          ...order,
          ownItems,
          ownTotal: ownItems.reduce((s, it) => s + it.price * it.qty, 0),
        };
      })
      .filter(Boolean);

    let panelHtml = '';

    if (activeSection === 'products') {
      panelHtml = `
        <button type="button" class="btn-primary btn-block admin-add-btn" id="vendorAddProductBtn">+ Add my product</button>
        ${
          myProducts.length
            ? `<div class="admin-list">
                ${myProducts
                  .map(
                    (p) => `
                    <div class="admin-row-card">
                      <div class="admin-row-top">
                        <div style="min-inline-size:0;">
                          <strong>${escapeAttr(p.name.en)}</strong> <span class="order-meta">(${p.code})</span>
                          <div class="order-meta">${formatINR(p.price)} · ${escapeAttr(p.unit.en)}</div>
                        </div>
                        <div class="admin-mini-btns">
                          <button type="button" class="copy-mini-btn" data-vendor-edit="${p.id}">Edit</button>
                          <button type="button" class="copy-mini-btn admin-del-btn" data-vendor-delete="${p.id}">Delete</button>
                        </div>
                      </div>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
            : `<p class="dialog-sub">You haven't listed any products yet. Tap "+ Add my product" to publish your first item.</p>`
        }
      `;
    } else if (activeSection === 'orders') {
      panelHtml = myOrders.length
        ? myOrders
            .map((o) => {
              const badge = getOrderStatusBadge(o);
              const itemsText = o.ownItems.map((it) => `${it.name} × ${it.qty}`).join(', ');
              const tr = o.transit || {};
              const isEditingTr = openTransitOrderId === o.id;
              return `
                <div class="admin-row-card">
                  <div class="admin-row-top">
                    <div>
                      <strong>${o.id}</strong> · Seller share ${formatINR(o.ownTotal)}
                      <div class="order-meta">${o.date}${o.pin ? ` · PIN ${o.pin}` : ''}</div>
                    </div>
                    <span class="${badge.cls}">${badge[state.lang]}</span>
                  </div>
                  ${
                    tr.carrier || tr.trackingId
                      ? `<div class="order-meta" style="color:var(--forest-dark);"><strong>${tr.modeIcon || '🚚'} ${escapeAttr(tr.modeLabel || 'Transit')}:</strong> ${escapeAttr([tr.carrier, tr.trackingId ? `Ref: ${tr.trackingId}` : '', tr.eta ? `Est: ${tr.eta}` : ''].filter(Boolean).join(' · '))}</div>`
                      : ''
                  }
                  <div class="admin-row-top" style="align-items:center; flex-wrap:wrap; gap:0.4rem;">
                    <div class="order-meta" style="flex:1; min-inline-size:140px;">${escapeAttr(itemsText)}</div>
                    <div style="display:flex; gap:0.35rem;">
                      <button type="button" class="transit-btn-mini" data-vendor-transit="${o.id}">🚚 ${tr.trackingId ? 'Edit' : 'Transit'}</button>
                      <button type="button" class="bill-btn-mini" data-vendor-bill="${o.id}">📄 Bill PDF</button>
                    </div>
                  </div>
                  ${
                    isEditingTr
                      ? `
                        <form class="transit-editor" data-vendor-transit-form="${o.id}">
                          <div class="admin-two-col">
                            <div>
                              <label class="field-label" for="vtrMode-${o.id}">Transit Mode</label>
                              <select id="vtrMode-${o.id}" class="text-field admin-select">
                                ${TRANSIT_MODES.map((m) => `<option value="${m.id}" ${(tr.mode || 'courier') === m.id ? 'selected' : ''}>${m.icon} ${m.label.en}</option>`).join('')}
                              </select>
                            </div>
                            <div>
                              <label class="field-label" for="vtrCarrier-${o.id}">Courier / Transport Name</label>
                              <input id="vtrCarrier-${o.id}" class="text-field" placeholder="e.g. ST Courier / Speed Post / ABT" value="${escapeAttr(tr.carrier || '')}" required />
                            </div>
                          </div>
                          <div class="admin-two-col">
                            <div>
                              <label class="field-label" for="vtrId-${o.id}">Tracking / LR Number</label>
                              <input id="vtrId-${o.id}" class="text-field" placeholder="e.g. EW123456789IN" value="${escapeAttr(tr.trackingId || '')}" />
                            </div>
                            <div>
                              <label class="field-label" for="vtrEta-${o.id}">Est. Delivery</label>
                              <input id="vtrEta-${o.id}" class="text-field" placeholder="e.g. 2 Jan" value="${escapeAttr(tr.eta || '')}" />
                            </div>
                          </div>
                          <label class="field-label" for="vtrUrl-${o.id}">Tracking URL (optional)</label>
                          <input id="vtrUrl-${o.id}" type="url" class="text-field" placeholder="https://..." value="${escapeAttr(tr.trackingUrl || '')}" />
                          <div class="dialog-actions" style="margin-block-start:0.2rem;">
                            <button type="button" class="btn-outline" style="min-block-size:36px; padding:0.3rem;" data-vendor-transit-cancel>Cancel</button>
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
        : `<p class="dialog-sub">No customer orders contain your products yet.</p>`;
    } else if (activeSection === 'profile') {
      panelHtml = `
        <form id="vendorProfileForm" class="dialog-form">
          <label class="field-label" for="vprofEn">Shop name (EN)</label>
          <input id="vprofEn" class="text-field" required value="${escapeAttr(vendor.name.en)}" />
          <label class="field-label" for="vprofTa">Shop name (தமிழ்)</label>
          <input id="vprofTa" class="text-field" value="${escapeAttr(vendor.name.ta)}" />
          <label class="field-label" for="vprofRegion">Region</label>
          <input id="vprofRegion" class="text-field" value="${escapeAttr(vendor.region.en)}" />
          <label class="field-label" for="vprofArt">Avatar artwork</label>
          <select id="vprofArt" class="text-field">
            ${ART_KEYS.map((k) => `<option value="${k}" ${vendor.artKey === k ? 'selected' : ''}>${k}</option>`).join('')}
          </select>
          <label class="field-label" for="vprofStory">Seller story</label>
          <textarea id="vprofStory" rows="2" class="text-field">${escapeAttr(vendor.story.en)}</textarea>
          ${renderImageFieldHtml({ prefix: 'vprof', currentValue: vendor.logo || '', label: 'Shop real logo photo' })}
          <button type="submit" class="btn-primary btn-block">Save shop profile</button>
        </form>
      `;
    }

    body.innerHTML = `
      <div class="admin-session-bar">
        <div style="min-inline-size:0;">
          <div class="order-meta" style="color:var(--forest-dark);"><strong>${escapeAttr(vendor.name.en)}</strong></div>
          <div class="order-meta" style="font-size:0.72rem; overflow-wrap:anywhere;">${escapeAttr(vendorSession.email)}</div>
        </div>
        <button type="button" class="copy-mini-btn" id="vendorLogoutBtn">Sign out</button>
      </div>
      <div class="admin-tabs" role="tablist" aria-label="Vendor sections">
        <button type="button" class="admin-tab" role="tab" aria-selected="${activeSection === 'products'}" data-vendor-section="products">My Products (${myProducts.length})</button>
        <button type="button" class="admin-tab" role="tab" aria-selected="${activeSection === 'orders'}" data-vendor-section="orders">My Orders (${myOrders.length})</button>
        <button type="button" class="admin-tab" role="tab" aria-selected="${activeSection === 'profile'}" data-vendor-section="profile">Shop Profile</button>
      </div>
      <div class="admin-panel-body">${panelHtml}</div>
    `;
  }

  async function open(preselectVendorId = '', section = 'products') {
    activeSection = section;
    editingProductId = null;
    const dialog = document.getElementById('vendorDialog');
    if (!dialog.open) dialog.showModal();
    if (authChecking) return;
    authChecking = true;
    try {
      const res = await fetch('/api/vendor/me', { credentials: 'same-origin' });
      const data = await res.json();
      vendorSession = data.authenticated ? { vendorId: data.vendorId, email: data.email } : null;
    } catch {
      vendorSession = null;
    } finally {
      authChecking = false;
    }
    renderVendorDialog(preselectVendorId);
  }

  function getSessionInfo() {
    return vendorSession;
  }

  function handleClick(e) {
    const dialog = document.getElementById('vendorDialog');
    if (!dialog || !dialog.open) return false;

    const pwdToggle = e.target.closest('#vendorPwdToggle');
    if (pwdToggle) {
      const inp = document.getElementById('vendorLoginPassword');
      const showing = inp.type === 'text';
      inp.type = showing ? 'password' : 'text';
      pwdToggle.textContent = showing ? 'Show' : 'Hide';
      pwdToggle.setAttribute('aria-pressed', String(!showing));
      pwdToggle.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      return true;
    }

    if (e.target.closest('#vendorLogoutBtn')) {
      fetch('/api/vendor/logout', { method: 'POST', credentials: 'same-origin' }).finally(() => {
        vendorSession = null;
        editingProductId = null;
        renderVendorDialog();
        refreshUI();
        showToast('Signed out of Vendor Portal');
      });
      return true;
    }

    if (!vendorSession) return false;

    const transitBtn = e.target.closest('[data-vendor-transit]');
    if (transitBtn) {
      const id = transitBtn.dataset.vendorTransit;
      openTransitOrderId = openTransitOrderId === id ? null : id;
      renderVendorDialog();
      return true;
    }

    if (e.target.closest('[data-vendor-transit-cancel]')) {
      openTransitOrderId = null;
      renderVendorDialog();
      return true;
    }

    const billBtn = e.target.closest('[data-vendor-bill]');
    if (billBtn && openBillPreview) {
      openBillPreview(billBtn.dataset.vendorBill, vendorSession.vendorId);
      return true;
    }

    const secBtn = e.target.closest('[data-vendor-section]');
    if (secBtn) {
      activeSection = secBtn.dataset.vendorSection;
      editingProductId = null;
      renderVendorDialog();
      return true;
    }

    if (e.target.closest('#vendorBackBtn') || e.target.closest('#vendorCancelEdit')) {
      editingProductId = null;
      renderVendorDialog();
      return true;
    }

    if (e.target.closest('#vendorAddProductBtn')) {
      editingProductId = 'new';
      renderVendorDialog();
      return true;
    }

    const editBtn = e.target.closest('[data-vendor-edit]');
    if (editBtn) {
      editingProductId = editBtn.dataset.vendorEdit;
      renderVendorDialog();
      return true;
    }

    const delBtn = e.target.closest('[data-vendor-delete]');
    if (delBtn) {
      const id = delBtn.dataset.vendorDelete;
      const catalog = getCatalog();
      const idx = catalog.products.findIndex((p) => p.id === id && p.vendorId === vendorSession.vendorId);
      if (idx >= 0) {
        catalog.products.splice(idx, 1);
        saveAll();
        refreshUI();
        renderVendorDialog();
        showToast('Product deleted');
      }
      return true;
    }

    return false;
  }

  function handleSubmit(e) {
    if (e.target.id === 'vendorLoginForm') {
      e.preventDefault();
      const vendorId = document.getElementById('vendorSelect').value;
      const password = document.getElementById('vendorLoginPassword').value;
      const err = document.getElementById('vendorLoginError');
      const submitBtn = document.getElementById('vendorLoginSubmit');
      if (!password) {
        err.textContent = 'Enter your vendor password.';
        err.hidden = false;
        return true;
      }
      submitBtn.disabled = true;
      err.hidden = true;
      fetch('/api/vendor/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ vendorId, email: `${vendorId}@gramathukalam.in`, password }),
      })
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok || !data.ok) {
            err.textContent = data.error || 'Invalid vendor credentials.';
            err.hidden = false;
            submitBtn.disabled = false;
            return;
          }
          vendorSession = { vendorId: data.vendorId, email: data.email };
          renderVendorDialog();
          refreshUI();
          showToast('Signed in to Vendor Portal');
        })
        .catch(() => {
          err.textContent = 'Unable to reach server.';
          err.hidden = false;
          submitBtn.disabled = false;
        });
      return true;
    }

    const vendor = getActiveVendor();
    if (!vendorSession || !vendor) return false;

    const trForm = e.target.closest('[data-vendor-transit-form]');
    if (trForm) {
      e.preventDefault();
      const orderId = trForm.dataset.vendorTransitForm;
      const order = getState().orders.find((o) => o.id === orderId);
      if (order) {
        const modeId = document.getElementById(`vtrMode-${orderId}`).value;
        const modeObj = TRANSIT_MODES.find((m) => m.id === modeId) || TRANSIT_MODES[0];
        order.transit = {
          mode: modeObj.id,
          modeLabel: modeObj.label.en,
          modeLabelTa: modeObj.label.ta,
          modeIcon: modeObj.icon,
          carrier: document.getElementById(`vtrCarrier-${orderId}`).value.trim(),
          trackingId: document.getElementById(`vtrId-${orderId}`).value.trim().toUpperCase(),
          eta: document.getElementById(`vtrEta-${orderId}`).value.trim(),
          trackingUrl: document.getElementById(`vtrUrl-${orderId}`).value.trim(),
          updatedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        };
        openTransitOrderId = null;
        saveAll();
        refreshUI();
        renderVendorDialog();
        showToast(`Dispatch updated for ${orderId}`);
      }
      return true;
    }

    const catalog = getCatalog();

    if (e.target.id === 'vendorProductForm') {
      e.preventDefault();
      const nameEn = document.getElementById('vpNameEn').value.trim();
      const nameTa = document.getElementById('vpNameTa').value.trim() || nameEn;
      const unitEn = document.getElementById('vpUnitEn').value.trim();
      const unitTa = document.getElementById('vpUnitTa').value.trim() || unitEn;
      const origin = document.getElementById('vpOrigin').value.trim() || vendor.region.en.split(',')[0];
      const desc = document.getElementById('vpDesc').value.trim() || 'Fresh product from our village shop.';
      const isNew = editingProductId === 'new';
      const id = isNew ? `${vendor.id}-${slugify(nameEn)}` : editingProductId;

      const updated = {
        id,
        artId: document.getElementById('vpArt').value,
        code: document.getElementById('vpCode').value.trim().toUpperCase(),
        name: { en: nameEn, ta: nameTa },
        unit: { en: unitEn, ta: unitTa },
        price: Math.max(1, Number(document.getElementById('vpPrice').value) || 1),
        category: document.getElementById('vpCat').value,
        vendorId: vendor.id, // Always locked to logged-in vendor
        pongalPick: document.getElementById('vpPongal').checked,
        badge: { en: 'Seller Direct', ta: 'நேரடி' },
        origin: { en: origin, ta: origin },
        description: { en: desc, ta: desc },
        image: document.getElementById('vpImgData')?.value.trim() || null,
      };

      const idx = isNew ? -1 : catalog.products.findIndex((p) => p.id === id && p.vendorId === vendor.id);
      if (idx >= 0) catalog.products[idx] = { ...catalog.products[idx], ...updated };
      else if (isNew) catalog.products.unshift(updated);

      editingProductId = null;
      saveAll();
      refreshUI();
      renderVendorDialog();
      showToast(isNew ? 'Product added!' : 'Product updated!');
      return true;
    }

    if (e.target.id === 'vendorProfileForm') {
      e.preventDefault();
      vendor.name.en = document.getElementById('vprofEn').value.trim() || vendor.name.en;
      vendor.name.ta = document.getElementById('vprofTa').value.trim() || vendor.name.en;
      const region = document.getElementById('vprofRegion').value.trim() || vendor.region.en;
      vendor.region = { en: region, ta: region };
      vendor.artKey = document.getElementById('vprofArt').value;
      const story = document.getElementById('vprofStory').value.trim() || vendor.story.en;
      vendor.story = { en: story, ta: story };
      vendor.logo = document.getElementById('vprofImgData')?.value.trim() || null;
      saveAll();
      refreshUI();
      renderVendorDialog();
      showToast('Shop profile updated');
      return true;
    }

    return false;
  }

  return { open, handleClick, handleSubmit, getSessionInfo };
}
