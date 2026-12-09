/*
 * Push service worker. Shows the notification FCM delivers while the page is closed or in the
 * background, and opens the linked page when it is pressed. It does not load the Firebase SDK:
 * the payload is plain JSON, so nothing is fetched from another origin.
 */
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = {}
  }
  const note = payload.notification || {}
  const data = payload.data || {}
  const title = note.title || data.title || 'FlatMate BD'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: note.body || data.body || '',
      icon: '/favicon.svg',
      data: { link: data.link || '/notifications' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const link = (event.notification.data && event.notification.data.link) || '/'
  // Only same-origin paths are opened, whatever the payload says.
  const target = new URL(link, self.location.origin)
  const url =
    target.origin === self.location.origin ? target.href : self.location.origin
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => {
        const open = windows.find((w) => w.url === url)
        return open ? open.focus() : self.clients.openWindow(url)
      }),
  )
})
