/* Generic lock-screen content only: private updates require signing in. */
self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('MartsPlaza', {
      body: 'You have an update. Open MartsPlaza to view it.',
      tag: 'martsplaza-update',
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Ignore untrusted payload URLs, tokens and message text.
  event.waitUntil(self.clients.openWindow(new URL('/notifications', self.location.origin).href));
});
