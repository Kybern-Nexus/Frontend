let notificationFilter = 'all';
function notificationRecords() {
  state.notes ??= {};
  if (!state.notes.welcomeSeeded) {
    state.notices.push({
      id: 'welcome-preview',
      title: 'Welcome to MartsPlaza',
      body: 'Your orders and conversations have a home here. This preview uses sample updates only.',
      href: 'explore',
      created: Date.now(),
      read: false,
    });
    state.notes.welcomeSeeded = true;
  }
  state.notices.forEach((n, i) => {
    n.id ??= 'legacy-notice-' + i;
    n.read ??= false;
  });
  persist();
  return state.notices.slice().reverse();
}
function notifications() {
  const records = notificationRecords(),
    unread = records.filter((n) => !n.read),
    shown = notificationFilter === 'unread' ? unread : records;
  const content = `<div class="page-top"><div><span class="eyebrow">Stay in the know</span><h1>Your updates</h1><p class="subheading">Orders, conversations and important account updates.</p></div><button class="btn secondary small" data-action="notification-settings">Preview preferences</button></div><div class="notification-toolbar"><div class="buyer-order-tabs" role="group" aria-label="Notification filter"><button class="chip ${notificationFilter === 'all' ? 'active' : ''}" data-action="notice-filter" data-value="all" aria-pressed="${notificationFilter === 'all'}">All ${records.length}</button><button class="chip ${notificationFilter === 'unread' ? 'active' : ''}" data-action="notice-filter" data-value="unread" aria-pressed="${notificationFilter === 'unread'}">Unread ${unread.length}</button></div><button class="text-link" data-action="notice-read-all" ${!unread.length ? 'disabled' : ''}>Mark all as read</button></div>${shown.length ? `<section class="card notification-list" aria-label="Your notifications">${shown.map((n) => `<article class="notification-item ${n.read ? '' : 'unread'}"><span class="task-icon">${icon('bell')}</span><div class="grow"><div class="between"><h2>${esc(n.title)}</h2>${!n.read ? '<span class="notification-unread-dot" aria-label="Unread"></span>' : ''}</div><p>${esc(n.body)}</p><small class="caption">${n.created ? date(n.created) : 'Earlier update'}</small><div class="notification-actions">${n.href ? `<a class="text-link" href="#${esc(n.href)}" data-action="notice-open" data-id="${esc(n.id)}">View update ${icon('arrow')}</a>` : ''}${!n.read ? `<button class="text-link" data-action="notice-read" data-id="${esc(n.id)}">Mark as read</button>` : ''}<button class="text-link" data-action="notice-delete" data-id="${esc(n.id)}" aria-label="Delete notification: ${esc(n.title)}">Delete</button></div></div></article>`).join('')}</section>` : `<section class="card stack"><h2>${notificationFilter === 'unread' ? 'You’re all caught up.' : 'A little quiet, for now.'}</h2><p>${notificationFilter === 'unread' ? 'You have no unread updates. Your previous updates are in All.' : 'Updates about your activity will appear here.'}</p>${notificationFilter === 'unread' ? '<button class="btn secondary" data-action="notice-filter" data-value="all">View all updates</button>' : '<a class="btn secondary" href="#explore">Keep discovering</a>'}</section>`}<p class="caption" style="margin-top:20px">Sample updates only · No push notification or email is sent from this preview.</p>`;
  return state.session?.role === 'merchant'
    ? workspace(content)
    : `<main class="wrap narrow" id="main">${content}</main>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const action = b.dataset.action;
  if (action === 'notice-filter') {
    notificationFilter = b.dataset.value;
    render();
  }
  if (action === 'notice-read-all') {
    state.notices.forEach((n) => (n.read = true));
    persist();
    render();
    toast('All sample updates marked as read.');
  }
  if (['notice-open', 'notice-read', 'notice-delete'].includes(action)) {
    const n = state.notices.find((n) => n.id === b.dataset.id);
    if (!n) return;
    if (action === 'notice-delete') state.notices = state.notices.filter((x) => x.id !== n.id);
    else n.read = true;
    persist();
    if (action !== 'notice-open') render();
  }
});
