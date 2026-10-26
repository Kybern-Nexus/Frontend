/* Approved dashboard design; reporting requires backend extensions. No financial APIs called. */
let reportPeriod = 7;
const reportingOrders = [
  {
    id: 'MP-1048',
    product: 1,
    qty: 2,
    days: 0,
    status: 'Preparing',
    bucket: 'pending',
    buyer: 'Tomi A.',
  },
  {
    id: 'MP-1047',
    product: 5,
    qty: 3,
    days: 5,
    status: 'Dispatched',
    bucket: 'pending',
    buyer: 'Bola O.',
  },
  {
    id: 'MP-1046',
    product: 1,
    qty: 1,
    days: 6,
    status: 'Handover verified',
    bucket: 'pending',
    buyer: 'Chidi E.',
  },
  {
    id: 'MP-1045',
    product: 5,
    qty: 2,
    days: 4,
    status: 'Completed',
    bucket: 'available',
    buyer: 'Titi K.',
  },
  {
    id: 'MP-1044',
    product: 1,
    qty: 2,
    days: 3,
    status: 'Completed',
    bucket: 'available',
    buyer: 'Uche N.',
  },
  {
    id: 'MP-1043',
    product: 5,
    qty: 1,
    days: 2,
    status: 'Disputed',
    bucket: 'held',
    buyer: 'Seyi F.',
  },
];
const reportValue = (o) => (o.product === 1 ? 38500 * o.qty : 18500 * o.qty);
const reportProductName = (id) =>
  id === 1 ? 'Breeze standing fan' : 'Syinix electric kettle · 2.2 L';
const periodOrders = () => reportingOrders.filter((o) => o.days < reportPeriod);
function reportingBalances() {
  const sum = (b) =>
      reportingOrders.filter((o) => o.bucket === b).reduce((n, o) => n + reportValue(o), 0),
    p = payoutAccounting();
  return {
    available: sum('available') - p.committed,
    pending: sum('pending'),
    held: sum('held'),
    processing: p.processing,
  };
}
function reportingNotice() {
  return `<div class="reporting-notice">${icon('info')}<span><strong>Sample business activity</strong> · Reporting preview. Amounts, orders and charts are illustrative; no live funds or transactions.</span></div>`;
}
function periodSelect() {
  return `<select class="report-period" aria-label="Reporting period"><option value="1" ${reportPeriod === 1 ? 'selected' : ''}>Today</option><option value="7" ${reportPeriod === 7 ? 'selected' : ''}>Last 7 days</option><option value="30" ${reportPeriod === 30 ? 'selected' : ''}>Last 30 days</option></select>`;
}
function salesChart() {
  const orders = periodOrders(),
    total = orders.reduce((n, o) => n + reportValue(o), 0),
    length = reportPeriod === 1 ? 1 : reportPeriod,
    points = Array.from({ length }, (_, i) =>
      orders.filter((o) => o.days === length - 1 - i).reduce((n, o) => n + reportValue(o), 0)
    ),
    max = Math.max(1, ...points),
    h = 150,
    w = 660;
  const coords = points.map(
    (v, i) =>
      `${length === 1 ? w / 2 : 18 + (i * (w - 36)) / (length - 1)},${h - 12 - (v / max) * (h - 30)}`
  );
  return `<section class="card report-chart-card"><div class="between"><div><h2>Sales performance</h2><p>Paid goods value · refunds tracked separately</p></div>${periodSelect()}</div><div class="report-chart-summary"><strong>${money(total)}</strong><span>${orders.length} paid orders · ${money(orders.length ? total / orders.length : 0)} average order</span></div><svg class="sales-chart" viewBox="0 0 660 175" role="img" aria-label="Sample paid sales over ${reportPeriod} days. Total ${money(total)}."><defs><linearGradient id="sales-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c26516" stop-opacity=".2"/><stop offset="100%" stop-color="#c26516" stop-opacity="0"/></linearGradient></defs>${[35, 85, 135].map((y) => `<line x1="0" x2="660" y1="${y}" y2="${y}" stroke="#e8e2d8" stroke-dasharray="4 5"/>`).join('')}<polygon points="${coords.join(' ')} ${length === 1 ? w / 2 : w - 18},160 ${length === 1 ? w / 2 : 18},160" fill="url(#sales-shade)"/><polyline points="${coords.join(' ')}" fill="none" stroke="#b75a08" stroke-width="3" stroke-linejoin="round"/>${points.map((v, i) => `<circle cx="${length === 1 ? w / 2 : 18 + (i * (w - 36)) / (length - 1)}" cy="${h - 12 - (v / max) * (h - 30)}" r="4" fill="#b75a08"><title>${length - 1 - i === 0 ? 'Today' : length - 1 - i + ' days ago'}: ${money(v)}</title></circle>`).join('')}</svg><div class="chart-axis"><span>${reportPeriod === 1 ? 'Today' : reportPeriod - 1 + ' days ago'}</span><span>Today</span></div><a class="text-link" href="#merchant-report/sales">View sales report ${icon('arrow')}</a></section>`;
}
function moneyCards() {
  const b = reportingBalances();
  return `<div class="report-money-grid">${[
    ['Available to withdraw', b.available, 'Released, undisputed proceeds', 'available'],
    ['Pending proceeds', b.pending, 'Awaiting release conditions', 'pending'],
    ['Payouts processing', b.processing, 'Already requested for bank payout', 'processing'],
    ['Disputed / held', b.held, 'Affected goods awaiting resolution', 'held'],
  ]
    .map(
      ([label, value, desc, key]) =>
        `<a href="#merchant-report/money/${key}" class="money-card ${key === 'available' ? 'money-featured' : ''}"><span>${label} ${icon('arrow')}</span><strong>${money(value)}</strong><small>${desc}</small></a>`
    )
    .join('')}</div>`;
}
function orderQueues() {
  return `<section class="card order-queues"><div class="between"><h2>Orders to take care of</h2><a class="text-link" href="#merchant-pickups">Pickup orders →</a><a href="#merchant-report/orders/all" class="text-link">View all ${icon('arrow')}</a></div><div>${[
    [
      'Awaiting fulfilment',
      'awaiting',
      reportingOrders.filter((o) => ['Preparing', 'Ready for dispatch'].includes(o.status)).length,
    ],
    [
      'In progress',
      'progress',
      reportingOrders.filter((o) => ['Dispatched', 'Handover verified'].includes(o.status)).length,
    ],
    ['Disputed', 'disputed', reportingOrders.filter((o) => o.status === 'Disputed').length],
  ]
    .map(
      ([label, key, count]) =>
        `<a href="#merchant-report/orders/${key}"><span>${label}</span><strong>${count}</strong>${icon('chevron')}</a>`
    )
    .join('')}</div></section>`;
}
function topProducts() {
  const rows = [1, 5]
    .map((id) => {
      const orders = periodOrders().filter((o) => o.product === id);
      return {
        id,
        qty: orders.reduce((n, o) => n + o.qty, 0),
        total: orders.reduce((n, o) => n + reportValue(o), 0),
      };
    })
    .filter((r) => r.qty)
    .sort((a, b) => b.total - a.total);
  return `<section class="card report-top-products"><div class="between"><div><h2>Top products</h2><p>By paid goods value · selected period</p></div><a class="text-link" href="#merchant-report/sales">Details ${icon('arrow')}</a></div>${rows.map((r, i) => `<a class="report-product-row" href="#product-editor/${r.id}"><span>${i + 1}</span><img src="assets/${r.id === 1 ? 'fan.jpg' : 'image-33.jpg'}" alt=""><span class="grow"><strong>${reportProductName(r.id)}</strong><small>${r.qty} units sold</small></span><strong>${money(r.total)}</strong></a>`).join('')}</section>`;
}
function merchantReport() {
  const kind = route[1] || 'sales',
    filter = route[2] || 'all',
    b = reportingBalances();
  let content = '';
  if (kind === 'money')
    content = `${moneyCards()}<section class="card"><div class="between"><h2>Proceeds breakdown</h2><a class="text-link" href="#merchant-payouts">Payout history →</a><button class="btn small" data-action="report-withdraw">Request payout</button></div><p class="caption">Goods only. Pending, held and processing amounts cannot be withdrawn.</p><div class="report-ledger">${
      filter === 'processing'
        ? `<div class="report-payout-row"><span>Sample bank payouts</span><strong>${money(b.processing)}</strong></div>`
        : reportingOrders
            .filter(
              (o) => !['available', 'pending', 'held'].includes(filter) || o.bucket === filter
            )
            .map(
              (o) =>
                `<a href="#merchant-report/order/${o.id}"><span>${o.id}<small>${o.status}</small></span><span>${o.bucket}</span><strong>${money(reportValue(o))}</strong></a>`
            )
            .join('')
    }</div><p class="caption">${money(b.processing)} of released proceeds is allocated to payouts processing; it is excluded from available funds.</p>${filter === 'processing' ? `<div class="info-box">Sample payout batches: ${money(24000)} already processing${state.reportingPayout ? ' plus ' + money(state.reportingPayout) + ' requested in this preview' : ''}.</div>` : ''}</section>`;
  else if (kind === 'orders') {
    const orders = reportingOrders.filter(
      (o) =>
        filter === 'all' ||
        (filter === 'awaiting'
          ? ['Preparing', 'Ready for dispatch'].includes(o.status)
          : filter === 'progress'
            ? ['Dispatched', 'Handover verified'].includes(o.status)
            : o.status === 'Disputed')
    );
    content = `${orderQueues()}<section class="card"><h2>${filter === 'all' ? 'All sample orders' : filter === 'awaiting' ? 'Awaiting fulfilment' : filter === 'progress' ? 'In progress' : 'Disputed orders'}</h2><div class="report-ledger">${orders.map((o) => `<a href="#merchant-report/order/${o.id}"><span>${o.id}<small>${o.buyer} · ${reportProductName(o.product)}</small></span>${pill(o.status)}<strong>${money(reportValue(o))}</strong>${icon('chevron')}</a>`).join('')}</div></section>`;
  } else if (kind === 'order') {
    content = merchantFulfilment(filter);
  } else
    content = `${salesChart()}${topProducts()}<section class="card"><div class="between"><h2>Underlying paid orders</h2><button class="btn secondary small" data-action="report-export">Export CSV</button></div><div class="report-ledger">${periodOrders()
      .map(
        (o) =>
          `<a href="#merchant-report/order/${o.id}"><span>${o.id}<small>${o.days === 0 ? 'Today' : o.days + ' days ago'}</small></span><span>${o.qty} units</span><strong>${money(reportValue(o))}</strong></a>`
      )
      .join('')}</div></section>`;
  return workspace(
    `<div class="page-top"><div><a href="#merchant" class="text-link">← Merchant overview</a><h1 style="margin-top:15px">${kind === 'money' ? 'Your money' : kind === 'sales' ? 'Sales analytics' : kind === 'order' ? 'Order details' : 'Order queues'}</h1></div></div>${reportingNotice()}<div class="report-detail-stack">${content}</div>`
  );
}
function reportWithdrawal() {
  go('merchant-payouts');
}
document.addEventListener('change', (e) => {
  if (e.target.matches('.report-period')) {
    reportPeriod = Number(e.target.value);
    render();
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'report-withdraw':
      reportWithdrawal();
      break;
    case 'report-external-sale':
      modal(
        'Which product sold outside MartsPlaza?',
        `<div class="stack">${
          state.products
            .filter((p) => p.store === 1)
            .map((p) => button(esc(p.name), 'report-record-sale', 'secondary', p.id))
            .join('') || '<p>Add a product first to record its stock movements.</p>'
        }</div>`
      );
      break;
    case 'report-record-sale':
      catalogStockModal(Number(b.dataset.id));
      $('#catalog-stock-form [name=kind]').value = 'external_sale';
      break;
    case 'report-export': {
      const lines = [
        'Order,Product,Quantity,Goods NGN,Status',
        ...periodOrders().map((o) =>
          [o.id, reportProductName(o.product), o.qty, reportValue(o), o.status].join(',')
        ),
      ];
      const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'martsplaza-sample-sales.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      break;
    }
  }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'report-payout-form') return;
  e.preventDefault();
  const amount = Number(new FormData(e.target).get('amount'));
  if (!state.verified || amount <= 0 || amount > reportingBalances().available) return;
  state.reportingPayout = Math.round(((state.reportingPayout || 0) + amount) * 100) / 100;
  persist();
  closeModal();
  render();
  toast('Sample payout moved to processing. No money was sent.');
});
