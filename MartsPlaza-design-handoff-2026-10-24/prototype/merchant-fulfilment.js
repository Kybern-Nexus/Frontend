function merchantFulfilment(id) {
  const o = reportingOrders.find((x) => x.id === id);
  if (!o) return '<section class="card"><h2>Sample order not found</h2></section>';
  const saved = state.fulfilmentUpdates?.[id] || {},
    stage = saved.stage || o.status,
    preparing = stage === 'Preparing',
    ready = stage === 'Ready for dispatch',
    dispatched = stage === 'Dispatched',
    blocked = ['Disputed', 'Cancelled'].includes(stage),
    canAct = state.session?.role === 'merchant';
  return `<div class="two-col"><div class="stack"><section class="card stack"><div class="between"><div><span class="eyebrow">Store fulfilment</span><h2>${esc(o.id)}</h2></div>${pill(stage, blocked ? 'orange' : '')}</div><p>${esc(o.buyer)} · ${o.days === 0 ? 'Today' : o.days + ' days ago'} · Sample delivery order</p><div class="report-order-item"><img src="assets/${o.product === 1 ? 'fan.jpg' : 'image-33.jpg'}" alt="${esc(reportProductName(o.product))}"><div><h3>${esc(reportProductName(o.product))}</h3><p>${o.qty} unit${o.qty === 1 ? '' : 's'} · ${money(reportValue(o))}</p></div></div><div class="info-box">${o.bucket === 'pending' ? 'Goods proceeds remain pending. Preparing or dispatching an order does not release payment.' : o.bucket === 'held' ? 'Affected proceeds are held in this sample. Dispatch actions are paused while the issue is reviewed.' : 'This sample order is already fulfilled. Released proceeds and bank payouts remain separate.'}</div></section><section class="card stack"><h2>${preparing ? 'Prepare the right items' : ready ? 'Ready to send' : dispatched ? 'Your sample order is on its way' : 'Order activity'}</h2>${preparing ? `<form id="merchant-pack-form" data-id="${o.id}" class="stack"><p>Check the selection and quantity against the order before packing.</p><label class="checkout-ack"><input type="checkbox" required name="selection"><span>I checked the ordered product and quantity.</span></label><label class="checkout-ack"><input type="checkbox" required name="packing"><span>The goods are packed and ready for dispatch.</span></label><button class="btn" ${canAct ? '' : 'disabled'}>Mark sample order ready</button></form>` : ready ? `<form id="merchant-dispatch-form" data-id="${o.id}" class="stack"><p>Record dispatch only after the parcel has been handed to the delivery provider.</p><label class="field">Sample carrier (optional)<input name="carrier" maxlength="100" placeholder="Example delivery provider"></label><label class="field">Sample tracking reference (optional)<input name="tracking" maxlength="100" placeholder="DEMO-1234"></label><label class="checkout-ack"><input type="checkbox" name="handed" required><span>I confirm the sample parcel has been handed over for delivery.</span></label><button class="btn" ${canAct ? '' : 'disabled'}>Record sample dispatch</button></form>` : `<p>${dispatched ? 'Dispatch is recorded. Buyer handover and receipt confirmation are later events.' : blocked ? 'Review this order’s issue before taking any further fulfilment action.' : 'No further dispatch action is needed.'}</p>`}${!canAct && (preparing || ready) ? '<p class="caption">Sign in with the merchant preview account to try fulfilment actions.</p>' : ''}${saved.dispatchedAt ? `<div class="info-box"><div><strong>Sample dispatch recorded</strong><p>${date(saved.dispatchedAt)}<br>${esc(saved.carrier || 'Carrier not specified')}${saved.tracking ? '<br>Reference: ' + esc(saved.tracking) : ''}</p></div></div>` : ''}<ul class="timeline"><li class="done"><span class="dot">${icon('check')}</span><div><strong>Sample payment confirmed</strong><small>Illustrative order only; no provider is connected.</small></div></li><li class="${preparing ? 'current' : 'done'}"><span class="dot"></span><div><strong>Preparing</strong><small>Check items and pack securely.</small></div></li><li class="${dispatched ? 'done' : ready ? 'current' : ''}"><span class="dot"></span><div><strong>Dispatch</strong><small>Dispatch does not prove buyer receipt.</small></div></li><li><span class="dot"></span><div><strong>Buyer handover and receipt</strong><small>Do not ask for the buyer’s handover code before physical handover.</small></div></li></ul></section></div><aside class="stack"><section class="card stack">${o.status === 'Disputed' ? `<a class="btn secondary" href="#merchant-case/${o.id}">Review order issue →</a>` : ''}<h3>Order summary</h3><span class="caption">Goods amount</span><strong class="product-price">${money(reportValue(o))}</strong><p class="caption">This reporting record has no delivery quote or address. Confirmed fulfilment data must come from the order service.</p><a href="#merchant-messages/${o.product}" class="text-link">Open product conversation ${icon('arrow')}</a><a href="#inventory" class="text-link">View inventory ${icon('arrow')}</a><a href="#merchant-report/orders/all" class="text-link">Back to order queue ${icon('arrow')}</a></section><section class="card stack"><span class="demo-tag">Fulfilment design preview</span><p>Actions update only this browser. Seller-scoped order access, dispatch metadata and enforced status transitions need backend support.</p><p class="caption">No stock is deducted again and no payment is released by these controls.</p></section></aside></div>`;
}
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!['merchant-pack-form', 'merchant-dispatch-form'].includes(f.id)) return;
  e.preventDefault();
  if (state.session?.role !== 'merchant')
    return toast('Use the merchant preview account for this action.');
  const o = reportingOrders.find((o) => o.id === f.dataset.id);
  if (!o) return;
  state.fulfilmentUpdates ??= {};
  const previous = state.fulfilmentUpdates[o.id] || {},
    stage = previous.stage || o.status,
    d = new FormData(f);
  if (f.id === 'merchant-pack-form') {
    if (stage !== 'Preparing' || !d.has('selection') || !d.has('packing')) return;
    state.fulfilmentUpdates[o.id] = {
      ...previous,
      stage: 'Ready for dispatch',
      readyAt: Date.now(),
    };
  } else {
    if (stage !== 'Ready for dispatch' || !d.has('handed')) return;
    state.fulfilmentUpdates[o.id] = {
      ...previous,
      stage: 'Dispatched',
      dispatchedAt: Date.now(),
      carrier: String(d.get('carrier')).trim(),
      tracking: String(d.get('tracking')).trim(),
    };
  }
  persist();
  render();
  toast('Sample fulfilment updated. No provider was contacted.');
});

function syncFulfilmentPreview() {
  for (const o of reportingOrders) {
    o.initialStatus ??= o.status;
    o.status = state.fulfilmentUpdates?.[o.id]?.stage || o.initialStatus;
  }
}
