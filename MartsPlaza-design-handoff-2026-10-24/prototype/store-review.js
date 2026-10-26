function setupReview(p) {
  return `<section class="card setup-card"><span class="mini-label">STEP 03 / ONE LAST LOOK</span><h2>Ready to welcome your customers?</h2><p>Check the details below. You can return to edit them before finishing setup.</p><div class="setup-review-identity">${storeAvatar(storeProfile())}<div><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><span class="caption">Store link ending: ${esc(p.slug)}</span></div></div><div class="setup-review-group"><div class="between"><h3>Your shop</h3>${button('Edit identity', 'setup-step', 'secondary small', 1)}</div><p>${esc(p.location)}</p><p>${p.hasPhysical === false ? 'Online-only store' : esc(p.address || 'No pickup address provided')}</p>${p.hasPhysical !== false ? `<p>${esc(p.hours)}</p>` : ''}<p>${p.contactEmail ? esc(p.contactEmail) : 'No public email'} · ${p.contactPhone ? esc(p.contactPhone) : 'No public phone'}</p></div><div class="setup-review-group"><div class="between"><h3>How you sell</h3>${button('Edit details', 'setup-step', 'secondary small', 2)}</div><p>${p.delivery ? 'Delivery available' : 'Delivery unavailable'} · ${p.pickup ? 'Physical-store pickup available' : 'Pickup unavailable'}</p><p>Merchant ${esc(p.presence.toLowerCase())} · Online orders ${p.accepting ? 'enabled' : 'paused'}</p></div><div class="info-box">You can finish store setup and create listings while identity verification is pending. Payouts require identity and bank verification. Pre-verification sales depend on payment-partner support.</div><div class="setup-actions">${button('Back', 'setup-step', 'secondary', 2)}${button('Finish store setup ' + icon('arrow'), 'activate-store')}</div></section>`;
}
document.addEventListener('change', (e) => {
  if (e.target.name !== 'hasPhysical') return;
  const form = e.target.form,
    online = e.target.value === 'no';
  if (online) form.elements.pickup.checked = false;
  form.elements.hours.disabled = online;
  form.elements.address.disabled = online;
});
