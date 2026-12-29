const release = {"revision": "d3a02516c808e6b7f902", "files": ["icons/alarm-192.png", "icons/alarm-512.png", "icons/alarm.svg", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/favicon.svg", "icons/maskable-512.png", "index.html", "manifest.webmanifest"], "integrity": {"index.html": "sha256-g7CW8kshQIV52rmzd0PV73JbYTTavj7/llqGVuEOJhU=", "manifest.webmanifest": "sha256-/iODg2ZwdVy/KDGeu6kBFB18DkQiVpCB9C9yqwRL/y0=", "icons/alarm.svg": "sha256-Xh3MgjM6Y0SNH8SEz1BLujGCP5UnP7TzHYwDld0Lg6A=", "icons/favicon.svg": "sha256-wpg5VEFy7PtoyIg+lqxY/9Fp1VM76Xn6rXiZKwJQGVQ=", "icons/favicon-32.png": "sha256-OWjilvsbaWBSoyEjLXMEUCouEHHwTFLVsIhvbuQzvo4=", "icons/apple-touch-icon.png": "sha256-VRXlW4asmGwOR8sC2hNohcLSTQ6OIfguR9fVtpLlD+M=", "icons/alarm-192.png": "sha256-tAJA47ME6f5f9ScXcurtCkk9Y++v1j01LlrGpftV/fw=", "icons/alarm-512.png": "sha256-eDxL8jHMzsKyfLRK4g1rC5gDObt0KnL4IgijsWlBqUY=", "icons/maskable-512.png": "sha256-MGok8TIUTYwDMnAIMHAr1qTH4iAdyamEdg/q3mPgHIE="}}
/* The build prepends the revision and integrity of each public file. */
const scope = self.registration.scope
const prefix = 'alarm-atlas:' + scope + ':'
const cacheName = prefix + release.revision
const urlFor = (path) => new URL(path, scope).href
const shell = urlFor('index.html')
const assets = new Map(release.files.map((path) => [urlFor(path), release.integrity[path]]))

function download(cache, urls) {
  // An incomplete download or a mixture of two deployments must not replace a working copy.
  return cache.addAll(
    urls.map(
      (url) =>
        new Request(url, {
          cache: 'reload',
          redirect: 'error',
          integrity: assets.get(url)
        })
    )
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      try {
        await download(cache, [...assets.keys()])
      } catch (error) {
        await caches.delete(cacheName)
        throw error
      }
      // If a previous version is active, wait for a user action or for its windows to close.
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key))
      )
    })()
  )
})

async function intact(cache, url) {
  const response = await cache.match(url, { ignoreVary: true })
  if (!response?.ok) return false
  const hash = await crypto.subtle.digest('SHA-256', await response.arrayBuffer())
  return 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(hash))) === assets.get(url)
}

async function verify(repair) {
  const cache = await caches.open(cacheName)
  const urls = [...assets.keys()]
  const checks = await Promise.all(urls.map((url) => intact(cache, url).catch(() => false)))
  const missing = urls.filter((_, i) => !checks[i])
  if (missing.length && repair) {
    try {
      await download(cache, missing)
      return 0
    } catch {
      // Leave all other valid offline files in place until connectivity returns.
    }
  }
  return missing.length
}

let checking
function checkCache(repair) {
  if (!checking || (repair && !checking.repair)) {
    const job = { repair }
    job.result = verify(repair).finally(() => {
      if (checking === job) checking = null
    })
    checking = job
  }
  return checking.result
}

self.addEventListener('message', (event) => {
  const { type, repair } = event.data || {}
  const port = event.ports[0]
  if (!port || !['check-cache', 'apply-update'].includes(type)) return
  event.waitUntil(
    (async () => {
      const missing = await checkCache(repair === true).catch(() => assets.size)
      const result = { revision: release.revision, total: assets.size, missing }
      if (!missing && type === 'apply-update') await self.skipWaiting()
      port.postMessage(result)
    })()
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = ''
  url.hash = ''
  const key = url.href === scope ? shell : url.href
  if (!assets.has(key)) return
  // Keep the entire lesson on the same release, including deep links, until the user switches.
  event.respondWith(
    (async () => {
      const cached = await caches.match(key, { cacheName, ignoreVary: true }).catch(() => undefined)
      return cached || fetch(event.request)
    })()
  )
})
