let editorImages = [];
function mediaSource(src) {
  return /^(data:|https?:|assets\/)/.test(src) ? src : 'assets/' + src;
}
function photoThumbs() {
  return editorImages
    .map(
      (src, i) =>
        `<div class="editor-thumb"><img src="${esc(mediaSource(src))}" alt="Product photo ${i + 1}"><button type="button" data-action="photo-cover" data-index="${i}" ${i === 0 ? 'disabled' : ''}>${i === 0 ? 'Cover' : 'Make cover'}</button><button type="button" data-action="photo-remove" data-index="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`
    )
    .join('');
}
function refreshPhotos() {
  editorMedia = editorImages[0] || '';
  $('#editor-image').src = mediaSource(editorMedia || 'product-placeholder.svg');
  $('#preview-product-image').src = mediaSource(editorMedia || 'product-placeholder.svg');
  $('#photo-thumbnails').innerHTML = photoThumbs();
  $('#photo-status').textContent =
    `${editorImages.length} of 6 photos · First photo is your cover.`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const i = Number(b.dataset.index);
  if (b.dataset.action === 'photo-remove') {
    editorImages.splice(i, 1);
    refreshPhotos();
  }
  if (b.dataset.action === 'photo-cover') {
    editorImages.unshift(...editorImages.splice(i, 1));
    refreshPhotos();
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'product-photo-upload') return;
  const files = [...e.target.files];
  if (!files.length) return;
  const status = $('#photo-status');
  try {
    if (files.length + editorImages.length > 6)
      throw Error('Choose up to 6 product photos. Remove a photo to make space.');
    if (
      files.some(
        (f) => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 1500000
      )
    )
      throw Error('Each photo must be a JPG, PNG or WebP under 1.5 MB.');
    const photos = await Promise.all(
      files.map(
        (file) =>
          new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async () => {
              try {
                const img = new Image();
                img.src = reader.result;
                await img.decode();
                resolve(reader.result);
              } catch {
                reject(Error('One photo could not be opened. Choose valid image files.'));
              }
            };
            reader.onerror = () => reject(Error('Unable to read the photo.'));
            reader.readAsDataURL(file);
          })
      )
    );
    if ([...editorImages, ...photos].reduce((n, x) => n + x.length, 0) > 3500000)
      throw Error('Photos exceed this browser preview’s storage budget. Choose smaller images.');
    editorImages.push(...photos);
    refreshPhotos();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    e.target.value = '';
  }
});
