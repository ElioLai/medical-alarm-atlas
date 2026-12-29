const release = {"revision": "a4a7bf69a88551fd3256", "files": ["icons/alarm-192.png", "icons/alarm-512.png", "icons/alarm.svg", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/favicon.svg", "icons/maskable-512.png", "index.html", "manifest.webmanifest"]}
/* build_offline.py supplies a content revision and an explicit list of public assets. */
const scope = self.registration.scope
const prefix = 'alarm-atlas:' + scope + ':'
const cacheName = prefix + release.revision
const urlFor = (path) => new URL(path, scope).href
const assets = new Set(release.files.map(urlFor))
const shell = urlFor('index.html')

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      // Publish the new cache only when the entire release has downloaded.
      await cache.addAll([...assets].map((url) => new Request(url, { cache: 'reload' })))
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // The GitHub Pages origin also hosts other applications.
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key))
      )
      // Do not reload an open worksheet when newer lessons are installed.
      await self.clients.claim()
    })()
  )
})

async function servePage(request) {
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 3200)
  let response
  try {
    response = await fetch(request, { cache: 'no-cache', signal: abort.signal })
    if (response.ok && response.headers.get('content-type')?.includes('text/html')) return response
  } catch {
    // A slow, unavailable or offline network can use the same shell for all lesson links.
  } finally {
    clearTimeout(timer)
  }
  const cached = await caches.match(shell, { cacheName })
  return cached || response || Response.error()
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  if (request.mode === 'navigate' && (url.href === scope || url.href === shell)) {
    event.respondWith(servePage(request))
  } else if (assets.has(url.href) && url.href !== shell) {
    event.respondWith(caches.match(url.href, { cacheName }).then((cached) => cached || fetch(request)))
  }
})
