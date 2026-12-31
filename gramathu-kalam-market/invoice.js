// Pandamartru Vanigam — Print-ready PDF Invoice / Order Bill Generator
// Renders crisp A4 bills with full Tamil Unicode support via native Print-to-PDF (zero external CDN needed).

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(n) {
  return `₹${Math.round(Number(n) || 0)}`;
}

export function buildInvoiceModel({ order, catalog, scopeVendor = null, statusLabel = 'Confirmed' }) {
  const settings = catalog.settings || {};
  const isVendorCopy = Boolean(scopeVendor);

  const lineItems = (order.items || [])
    .map((it) => {
      const prod = catalog.products.find((p) => p.id === it.id);
      const vid = it.vendorId || prod?.vendorId || catalog.vendors[0]?.id;
      const vendor = catalog.vendors.find((v) => v.id === vid);
      return {
        id: it.id,
        name: prod ? `${prod.name.en} / ${prod.name.ta}` : it.name,
        code: prod?.code || '—',
        unit: prod?.unit?.en || '',
        vendorId: vid,
        vendorName: vendor ? vendor.name.en : vid,
        price: Number(it.price) || 0,
        qty: Number(it.qty) || 1,
        lineTotal: (Number(it.price) || 0) * (Number(it.qty) || 1),
      };
    })
    .filter((it) => (!isVendorCopy ? true : it.vendorId === scopeVendor.id));

  const itemsSubtotal = lineItems.reduce((s, it) => s + it.lineTotal, 0);
  const grandTotal = isVendorCopy ? itemsSubtotal : Number(order.total) || itemsSubtotal;
  const addr = order.address || null;
  const addrLines = [];
  if (addr?.name || addr?.phone) addrLines.push([addr.name, addr.phone].filter(Boolean).join(' · '));
  const addrStreet = [addr?.street, addr?.landmark, addr?.city, order.pin].filter(Boolean).join(', ');
  if (addrStreet) addrLines.push(addrStreet);
  else if (order.pin) addrLines.push(`PIN ${order.pin}`);

  return {
    title: isVendorCopy ? 'VENDOR DISPATCH BILL' : 'ORDER INVOICE',
    orderId: order.id,
    date: order.date || new Date().toLocaleDateString('en-IN'),
    statusLabel,
    brand: settings.footerBrand || 'PANDAMATRU VANIGAM BY GRAMATHU KALAM',
    storeAddress: settings.footerAddress || 'NO 9, OMSAKTHI AVENUE, NANDIVARAM, GUDUVANCHERY, CHENGALPATTU - 603202',
    supportPhone: settings.supportPhone || '+91 70108 57059',
    paymentMethod: order.paymentMethod || 'Order',
    upiId: order.upiId || (order.paymentMethod === 'UPI QR' ? settings.upiId : ''),
    transactionId: order.transactionId || '',
    transit: order.transit || null,
    customerLines: addrLines,
    mapUrl: order.mapUrl || '',
    scopeVendor: scopeVendor
      ? {
          name: scopeVendor.name.en,
          region: scopeVendor.region.en,
          email: `${scopeVendor.id}@gramathukalam.in`,
        }
      : null,
    lineItems,
    itemsSubtotal,
    grandTotal,
    isVendorCopy,
  };
}

export function renderInvoicePreviewHtml(model) {
  const rowsHtml = model.lineItems
    .map(
      (it, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <div class="inv-item-name">${escapeHtml(it.name)}</div>
            <div class="inv-item-meta">${escapeHtml(it.code)}${it.unit ? ` · ${escapeHtml(it.unit)}` : ''}${!model.isVendorCopy ? ` · ${escapeHtml(it.vendorName)}` : ''}</div>
          </td>
          <td class="num">${it.qty}</td>
          <td class="num">${money(it.price)}</td>
          <td class="num"><strong>${money(it.lineTotal)}</strong></td>
        </tr>
      `
    )
    .join('');

  return `
    <div class="invoice-sheet" id="activeInvoiceSheet">
      <div class="inv-head">
        <div class="inv-brand-block">
          <div class="inv-brand">${escapeHtml(model.brand)}</div>
          <div class="inv-meta">${escapeHtml(model.storeAddress)}</div>
          <div class="inv-meta">Phone / WhatsApp: ${escapeHtml(model.supportPhone)}</div>
        </div>
        <div class="inv-doc-badge">
          <div class="inv-doc-type">${escapeHtml(model.title)}</div>
          <div class="inv-order-id">${escapeHtml(model.orderId)}</div>
          <div class="inv-meta">${escapeHtml(model.date)}</div>
          <span class="inv-status">${escapeHtml(model.statusLabel)}</span>
        </div>
      </div>

      <div class="inv-info-grid">
        <div class="inv-info-box">
          <div class="inv-info-k">${model.isVendorCopy ? 'Seller / Vendor' : 'Payment Details'}</div>
          ${
            model.isVendorCopy
              ? `<div class="inv-info-v">${escapeHtml(model.scopeVendor.name)}</div>
                 <div class="inv-meta">${escapeHtml(model.scopeVendor.region)}</div>
                 <div class="inv-meta">${escapeHtml(model.scopeVendor.email)}</div>`
              : `<div class="inv-info-v">${escapeHtml(model.paymentMethod)}</div>
                 ${model.upiId ? `<div class="inv-meta">UPI: ${escapeHtml(model.upiId)}</div>` : ''}
                 ${model.transactionId ? `<div class="inv-meta">Txn / UTR: <strong>${escapeHtml(model.transactionId)}</strong></div>` : ''}`
          }
        </div>
        <div class="inv-info-box">
          <div class="inv-info-k">Delivery Address</div>
          ${
            model.customerLines.length
              ? model.customerLines.map((ln) => `<div class="inv-meta" style="color:#1f2a22;">${escapeHtml(ln)}</div>`).join('')
              : `<div class="inv-meta">Not provided</div>`
          }
          ${model.isVendorCopy ? `<div class="inv-meta" style="margin-block-start:4px;">Payment: ${escapeHtml(model.paymentMethod)}</div>` : ''}
          ${
            model.transit?.carrier || model.transit?.trackingId
              ? `<div class="inv-meta" style="margin-block-start:4px;"><strong>Dispatch:</strong> ${escapeHtml(
                  [model.transit.modeLabel, model.transit.carrier, model.transit.trackingId ? `Ref: ${model.transit.trackingId}` : '', model.transit.eta ? `Est: ${model.transit.eta}` : '']
                    .filter(Boolean)
                    .join(' · ')
                )}</div>`
              : ''
          }
        </div>
      </div>

      <table class="inv-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Item</th>
            <th class="num">Qty</th>
            <th class="num">Rate</th>
            <th class="num">Amount</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="inv-totals">
        ${
          !model.isVendorCopy && model.grandTotal !== model.itemsSubtotal
            ? `<div class="inv-total-row"><span>Items Subtotal</span><span>${money(model.itemsSubtotal)}</span></div>
               <div class="inv-total-row"><span>Delivery / Discount / Wrap</span><span>${money(model.grandTotal - model.itemsSubtotal)}</span></div>`
            : ''
        }
        <div class="inv-total-row inv-grand">
          <span>${model.isVendorCopy ? 'Seller Payable Total' : 'Grand Total'}</span>
          <span>${money(model.grandTotal)}</span>
        </div>
      </div>

      <div class="inv-foot">
        Thank you for supporting village makers · நன்றி — பண்டமாற்று வணிகம்
      </div>
    </div>
  `;
}

export function buildPrintableDocument(model) {
  const origin = typeof location !== 'undefined' ? location.origin : '';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(model.orderId)} - ${escapeHtml(model.title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" />
    <style>
      @page { size: A4; margin: 14mm; }
      body { font-family: 'Plus Jakarta Sans', 'Noto Sans Tamil', sans-serif; color: #1f2a22; margin: 0; padding: 20px; background: #fff; }
      .invoice-sheet { max-width: 740px; margin: 0 auto; border: 1px solid #d7ceb9; border-radius: 10px; padding: 22px; }
      .inv-head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 2px solid #2d5139; padding-bottom: 14px; margin-bottom: 16px; }
      .inv-brand { font-size: 17px; font-weight: 800; color: #2d5139; margin-bottom: 4px; }
      .inv-doc-badge { text-align: right; }
      .inv-doc-type { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; color: #8c482c; }
      .inv-order-id { font-size: 20px; font-weight: 800; color: #1f2a22; }
      .inv-status { display: inline-block; margin-top: 4px; padding: 2px 10px; border-radius: 999px; background: #dde6d6; color: #223f2c; font-size: 11px; font-weight: 700; }
      .inv-meta { font-size: 12px; color: #5b645a; line-height: 1.45; }
      .inv-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
      .inv-info-box { background: #fbf6ec; border: 1px solid #e3dac6; border-radius: 8px; padding: 10px 12px; }
      .inv-info-k { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #5b645a; margin-bottom: 4px; }
      .inv-info-v { font-size: 13px; font-weight: 700; color: #1f2a22; }
      .inv-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12.5px; }
      .inv-table th { text-align: left; padding: 8px; background: #2d5139; color: #fff; font-size: 11.5px; }
      .inv-table td { padding: 8px; border-bottom: 1px solid #e3dac6; vertical-align: top; }
      .inv-table .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .inv-item-name { font-weight: 700; color: #1f2a22; }
      .inv-item-meta { font-size: 11px; color: #5b645a; margin-top: 2px; }
      .inv-totals { margin-left: auto; max-width: 280px; display: flex; flex-direction: column; gap: 5px; font-size: 13px; }
      .inv-total-row { display: flex; justify-content: space-between; color: #5b645a; }
      .inv-grand { border-top: 2px solid #2d5139; padding-top: 8px; font-size: 16px; font-weight: 800; color: #1f2a22; }
      .inv-foot { margin-top: 20px; padding-top: 10px; border-top: 1px dashed #c8bfa9; text-align: center; font-size: 11.5px; color: #5b645a; }
      @media print { body { padding: 0; } .invoice-sheet { border: 0; padding: 0; } }
    </style>
    <base href="${escapeHtml(origin)}/" />
  </head>
  <body>${renderInvoicePreviewHtml(model)}</body>
</html>`;
}

export function triggerPrintPdf(model) {
  const html = buildPrintableDocument(model);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.inlineSize = '0';
  iframe.style.blockSize = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 1200);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      cleanup();
    }
  };
  // Fallback if onload doesn't fire quickly in some browsers
  setTimeout(() => {
    if (document.body.contains(iframe)) {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch {
        // ignore
      }
      cleanup();
    }
  }, 450);
}
