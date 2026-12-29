/* Model network, cache health and updates separately. A failed network check
   says nothing about the last complete copy already on this device. */
function createOfflineManager(render, reloadAfterApproval) {
  const revision = document.querySelector('meta[name="alarm-release"]').content
  const scope = new URL('./', location.href).href
  const script = new URL('sw.js', scope).href
  const state = { revision, online: navigator.onLine, cache: 'pending', missing: 0, total: 0, checked: 0 }
  let workers, registration, controller
  let result = 'checking'
  let busy = false,
    stale = false,
    applying = false
  let lastAttempt = 0,
    probe = 0
  const observed = new WeakSet()

  function publish() {
    const waiting = registration?.waiting && registration.active
    if (applying) state.phase = 'applying'
    else if (stale) state.phase = 'reload'
    else if (waiting) state.phase = 'waiting'
    else if (!workers) state.phase = 'unsupported'
    else if (!state.online) state.phase = 'offline'
    else if (busy || registration?.installing) state.phase = 'checking'
    else state.phase = result
    render(state)
  }

  function request(worker, type) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel()
      const timeout = setTimeout(() => finish(), 18000)
      function finish(data) {
        clearTimeout(timeout)
        channel.port1.close()
        if (data && typeof data.revision === 'string' && data.total > 0 && Number.isInteger(data.missing))
          resolve(data)
        else reject(new Error('No cache report'))
      }
      channel.port1.onmessage = (event) => finish(event.data)
      try {
        worker.postMessage({ type, repair: navigator.onLine }, [channel.port2])
      } catch {
        finish()
      }
    })
  }

  async function verify() {
    const active = registration?.active
    if (!active || active.state !== 'activated') return
    const ticket = ++probe
    if (state.cache !== 'ready') state.cache = 'pending'
    publish()
    try {
      // The original network-first worker can serve this page before it understands
      // cache checks. In that case this page belongs to the waiting release.
      const waiting = registration.waiting
      const candidate = waiting && (await request(waiting, 'check-cache'))
      const staged = candidate?.revision === revision
      const report = staged ? candidate : await request(active, 'check-cache')
      if (ticket !== probe || active !== registration.active) return
      state.cache = report.missing ? 'failed' : staged ? 'staged' : 'ready'
      state.missing = report.missing
      state.total = report.total
      if (revision !== report.revision && !registration.waiting && !registration.installing) stale = true
    } catch {
      if (ticket !== probe || active !== registration.active) return
      state.cache = 'failed'
      state.total = 0
    }
    publish()
  }

  function watch(worker) {
    if (!worker || observed.has(worker)) return
    observed.add(worker)
    const changed = () => {
      if (worker.state === 'installed' && registration.waiting && registration.active) {
        void verify()
      } else if (worker.state === 'activated') {
        result = 'current'
        state.checked = Date.now()
        void verify()
      } else if (worker.state === 'redundant') {
        if (registration.active !== worker && !stale && !registration.waiting) result = 'failed'
        if (!registration.active) state.cache = 'failed'
      }
      publish()
      if (['redundant', 'activated'].includes(worker.state))
        worker.removeEventListener('statechange', changed)
    }
    worker.addEventListener('statechange', changed)
    changed()
  }

  async function check() {
    if (!workers || applying || busy) return
    lastAttempt = Date.now()
    busy = true
    publish()
    try {
      const current = await workers.getRegistration(scope)
      const known = current?.scope === scope && current.active?.scriptURL === script
      registration = known ? current : await workers.register(script, { scope, updateViaCache: 'none' })
      registration.onupdatefound = () => watch(registration.installing)
      if (registration.active?.state === 'activating') watch(registration.active)
      if (registration.installing) watch(registration.installing)
      if (registration.active) void verify()
      if (known && navigator.onLine && !registration.installing && !registration.waiting && !stale) {
        // A rejected installer can turn redundant before update() settles.
        // Only that installer's state change may override a successful check.
        result = 'current'
        await registration.update()
        state.checked = Date.now()
      }
      if (registration.installing) watch(registration.installing)
      else if (!registration.active && !registration.waiting) {
        result = 'failed'
        state.cache = 'failed'
      }
    } catch {
      result = 'failed'
      if (!registration?.active) state.cache = 'failed'
    } finally {
      busy = false
      publish()
    }
  }

  function controllerChanged() {
    const next = workers.controller
    if (!next || next === controller) return
    const previous = controller
    controller = next
    if (previous) {
      stale = true
      if (applying) {
        applying = false
        reloadAfterApproval()
      }
    }
    if (next.state === 'activating') watch(next)
    else void verify()
    publish()
  }

  async function apply() {
    if (applying) return
    const worker = stale ? registration?.active : registration?.waiting
    if (!worker) return check()
    applying = true
    state.applyError = false
    publish()
    try {
      const report = await request(worker, stale ? 'check-cache' : 'apply-update')
      if (report.missing) throw new Error('Incomplete release')
      if (!applying) return
      if (worker === workers.controller) {
        stale = true
        applying = false
        reloadAfterApproval()
      } else {
        // A browser can acknowledge skipWaiting before the controller is replaced.
        setTimeout(() => {
          if (!applying) return
          applying = false
          state.applyError = true
          publish()
        }, 10000)
      }
    } catch {
      if (applying) state.applyError = true
      applying = false
    }
    publish()
  }

  function start() {
    try {
      workers = window.isSecureContext && navigator.serviceWorker
    } catch {
      /* Embedded browsers may deny access. */
    }
    if (!workers) {
      state.cache = 'failed'
      publish()
      return
    }
    controller = workers.controller
    workers.addEventListener('controllerchange', controllerChanged)
    const network = () => {
      state.online = navigator.onLine
      publish()
      if (state.online) void check()
      else void verify()
    }
    window.addEventListener('online', network)
    window.addEventListener('offline', network)
    const resume = () => {
      if (!document.hidden && Date.now() - lastAttempt > 3600000) void check()
    }
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', resume)
    void check()
  }
  return { start, check, apply, state }
}
