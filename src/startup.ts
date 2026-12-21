async function enableResourceCache() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const workers = navigator.serviceWorker
  const installation = workers.register(import.meta.env.BASE_URL + 'game-cache.js')
  if (workers.controller) {
    void installation.catch(() => {})
    return
  }
  // An installed worker can cache the first game request as it streams to the page.
  // Bound the wait so a slow or disabled cache never prevents the drive from loading.
  await new Promise<void>(resolve => {
    const finish = () => {
      clearTimeout(timer)
      workers.removeEventListener('controllerchange', finish)
      resolve()
    }
    const timer = setTimeout(finish, 750)
    workers.addEventListener('controllerchange', finish)
    installation.catch(finish)
    if (workers.controller) finish()
  })
}

async function start() {
  await enableResourceCache().catch(() => {})
  try {
    if (new URLSearchParams(location.search).get('benchmark') === '1') {
      const {openDeviceCheck}=await import('./performance/device-test')
      openDeviceCheck()
      delete document.documentElement.dataset.startup
      return
    }
    const game = await import('./main')
    if (new URLSearchParams(location.search).get('debug') === '1') await game.enableDeveloperView()
  } catch (error) {
    document.documentElement.dataset.startup = 'error'
    console.error(error)
    return
  }
  delete document.documentElement.dataset.startup
}

void start()
