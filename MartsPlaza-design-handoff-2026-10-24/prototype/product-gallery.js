function feedGallery(p) {
  const primary = p.mediaUrl || 'assets/' + p.image;
  const photos = p.images?.length
    ? p.images.map((x) => (typeof x === 'string' ? { src: x } : x))
    : [{ src: primary }, ...(p.id === 1 ? [{ src: primary, detail: true }] : [])];
  return `<div class="post-gallery" role="region" aria-roledescription="carousel" aria-label="${esc(p.name)} images"><div class="gallery-track" tabindex="0" aria-label="Scroll product images; use left and right arrow keys">${photos.map((photo, i) => `<a class="gallery-slide ${photo.detail ? 'gallery-detail' : ''}" href="#product/${p.id}" aria-label="View ${esc(p.name)}, image ${i + 1} of ${photos.length}"><img src="${esc(photo.src)}" alt="${esc(p.name)}${photo.detail ? ' — detail crop of sample photo' : ' — photo ' + (i + 1)}" loading="lazy" draggable="false">${photo.detail ? '<span class="gallery-crop-label">Detail crop · sample photo</span>' : ''}</a>`).join('')}</div><span class="post-category">${esc(p.category)}</span>${photos.length > 1 ? `<span class="gallery-count" aria-live="polite">1 / ${photos.length}</span><button class="gallery-arrow gallery-prev" data-action="gallery-prev" aria-label="Previous product image" disabled>‹</button><button class="gallery-arrow gallery-next" data-action="gallery-next" aria-label="Next product image">›</button><div class="gallery-dots" aria-label="Choose product image">${photos.map((_, i) => `<button data-action="gallery-dot" data-index="${i}" aria-label="Show image ${i + 1}" aria-current="${i === 0 ? 'true' : 'false'}"></button>`).join('')}</div>` : ''}${p.negotiable ? `<span class="post-negotiate">${icon('chat')} A little room to talk price</span>` : ''}</div>`;
}
function moveGallery(g, index) {
  const track = g.querySelector('.gallery-track'),
    count = track.children.length;
  index = Math.max(0, Math.min(count - 1, index));
  track.scrollTo({
    left: index * track.clientWidth,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action^="gallery-"]');
  if (!b) return;
  const g = b.closest('.post-gallery'),
    t = g.querySelector('.gallery-track'),
    index = Math.round(t.scrollLeft / t.clientWidth);
  moveGallery(
    g,
    b.dataset.action === 'gallery-dot'
      ? Number(b.dataset.index)
      : index + (b.dataset.action === 'gallery-next' ? 1 : -1)
  );
});
document.addEventListener(
  'scroll',
  (e) => {
    const t = e.target;
    if (!t.classList?.contains('gallery-track')) return;
    const g = t.closest('.post-gallery'),
      index = Math.round(t.scrollLeft / t.clientWidth),
      count = t.children.length;
    if (count < 2) return;
    g.querySelector('.gallery-count').textContent = `${index + 1} / ${count}`;
    g.querySelector('.gallery-prev').disabled = index === 0;
    g.querySelector('.gallery-next').disabled = index === count - 1;
    g.querySelectorAll('.gallery-dots button').forEach((b, i) =>
      b.setAttribute('aria-current', String(i === index))
    );
  },
  true
);
document.addEventListener('keydown', (e) => {
  if (
    !e.target.classList?.contains('gallery-track') ||
    !['ArrowLeft', 'ArrowRight'].includes(e.key)
  )
    return;
  e.preventDefault();
  const t = e.target;
  moveGallery(
    t.closest('.post-gallery'),
    Math.round(t.scrollLeft / t.clientWidth) + (e.key === 'ArrowRight' ? 1 : -1)
  );
});
