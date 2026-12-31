// Shared helper for uploading & resizing natural/real product, category, and vendor images.
// Compresses local uploads via canvas so they persist cleanly in browser localStorage.

export function compressImageFile(file, maxSide = 720, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode the selected image.'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          reject(new Error('Could not compress image.'));
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function renderImageFieldHtml({ prefix, currentValue = '', label = 'Real / natural photo (URL or upload)' }) {
  const safeVal = String(currentValue || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const hasImg = Boolean(currentValue);

  return `
    <div class="img-upload-box">
      <label class="field-label" for="${prefix}ImgUrl">${label}</label>
      <input
        id="${prefix}ImgUrl"
        type="text"
        class="text-field"
        placeholder="https://... or ./images/photo.jpg"
        value="${safeVal.startsWith('data:') ? '' : safeVal}"
      />
      <div class="img-upload-actions">
        <label class="copy-mini-btn file-pick-label" for="${prefix}ImgFile">Upload photo</label>
        <input id="${prefix}ImgFile" type="file" accept="image/*" class="visually-hidden" data-img-upload="${prefix}" />
        <button type="button" class="copy-mini-btn admin-del-btn" data-img-clear="${prefix}" ${hasImg ? '' : 'hidden'}>Remove photo</button>
      </div>
      <div class="img-preview-wrap" id="${prefix}ImgPreviewWrap" ${hasImg ? '' : 'hidden'}>
        <img id="${prefix}ImgPreview" src="${safeVal}" alt="Preview" class="img-upload-preview" />
      </div>
      <input type="hidden" id="${prefix}ImgData" value="${safeVal}" />
    </div>
  `;
}

export function bindImageUploadListeners(root = document, showToast = () => {}) {
  root.addEventListener('change', async (e) => {
    const fileInput = e.target.closest('[data-img-upload]');
    if (!fileInput || !fileInput.files?.[0]) return;
    const prefix = fileInput.dataset.imgUpload;
    try {
      const dataUrl = await compressImageFile(fileInput.files[0]);
      document.getElementById(`${prefix}ImgData`).value = dataUrl;
      const urlInput = document.getElementById(`${prefix}ImgUrl`);
      if (urlInput) urlInput.value = '';
      const preview = document.getElementById(`${prefix}ImgPreview`);
      const wrap = document.getElementById(`${prefix}ImgPreviewWrap`);
      const clearBtn = document.querySelector(`[data-img-clear="${prefix}"]`);
      if (preview) preview.src = dataUrl;
      if (wrap) wrap.hidden = false;
      if (clearBtn) clearBtn.hidden = false;
      showToast('Photo ready — tap Save to apply');
    } catch (err) {
      showToast(err.message || 'Image upload failed');
    } finally {
      fileInput.value = '';
    }
  });

  root.addEventListener('input', (e) => {
    const target = e.target;
    if (!target.id || !target.id.endsWith('ImgUrl')) return;
    const prefix = target.id.slice(0, -6);
    const val = target.value.trim();
    const dataInput = document.getElementById(`${prefix}ImgData`);
    if (!dataInput) return;
    dataInput.value = val;
    const preview = document.getElementById(`${prefix}ImgPreview`);
    const wrap = document.getElementById(`${prefix}ImgPreviewWrap`);
    const clearBtn = document.querySelector(`[data-img-clear="${prefix}"]`);
    if (val) {
      if (preview) preview.src = val;
      if (wrap) wrap.hidden = false;
      if (clearBtn) clearBtn.hidden = false;
    } else {
      if (wrap) wrap.hidden = true;
      if (clearBtn) clearBtn.hidden = true;
    }
  });

  root.addEventListener('click', (e) => {
    const clearBtn = e.target.closest('[data-img-clear]');
    if (!clearBtn) return;
    const prefix = clearBtn.dataset.imgClear;
    const dataInput = document.getElementById(`${prefix}ImgData`);
    const urlInput = document.getElementById(`${prefix}ImgUrl`);
    const wrap = document.getElementById(`${prefix}ImgPreviewWrap`);
    if (dataInput) dataInput.value = '';
    if (urlInput) urlInput.value = '';
    if (wrap) wrap.hidden = true;
    clearBtn.hidden = true;
  });
}
