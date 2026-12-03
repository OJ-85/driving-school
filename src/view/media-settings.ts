import { preferenceKeys } from '../controls/storage-keys'
import { createGraphicsQuality, defaultMedia, readMedia, type MediaPreferences } from '../controls/media-preferences'

export function createMediaSettings(onChange: () => void) {
  const key = preferenceKeys.media
  let prefs = { ...defaultMedia }
  try { prefs = readMedia(localStorage.getItem(key)) } catch { /* Session-only settings. */ }
  const graphics = document.getElementById('graphics-quality') as HTMLSelectElement
  const mirrors = document.getElementById('settings-mirrors') as HTMLSelectElement
  const quickMirrors = document.getElementById('mirror-quality') as HTMLSelectElement
  const volume = document.getElementById('sound-volume') as HTMLInputElement
  const navigation = document.getElementById('sound-navigation') as HTMLInputElement
  const instructor = document.getElementById('sound-instructor') as HTMLInputElement
  const indicators = document.getElementById('sound-indicators') as HTMLInputElement
  const driving = document.getElementById('sound-driving') as HTMLInputElement
  const quality = createGraphicsQuality()
  const status = document.getElementById('graphics-status')!
  function describeQuality() {
    status.textContent = quality.low ? 'Kevyt kuvanlaatu pienentää piirtoresoluutiota ja poistaa varjot.'
      : prefs.graphics === 'auto' ? 'Tavallinen kuvanlaatu käytössä. Peli keventää näkymää, jos kuvataajuus jää alle 30 kuvan sekunnissa.'
      : 'Tavallinen kuvanlaatu käyttää tarkempaa piirtoresoluutiota ja varjoja.'
  }
  function refresh() {
    graphics.value = prefs.graphics
    quickMirrors.value = mirrors.value = prefs.mirrors
    volume.value = String(prefs.volume)
    document.getElementById('sound-level')!.textContent = prefs.volume + ' %'
    navigation.checked = prefs.navigation
    instructor.checked = prefs.instructor
    indicators.checked = prefs.indicators
    driving.checked = prefs.driving
    quality.select(prefs.graphics)
    describeQuality()
  }
  function save(changes: Partial<MediaPreferences>) {
    prefs = { ...prefs, ...changes }
    refresh()
    const notice = document.getElementById('media-status')!
    try { localStorage.setItem(key, JSON.stringify({ version: 1, ...prefs })); notice.textContent = '' }
    catch { notice.textContent = 'Asetukset ovat käytössä tämän sivun sulkemiseen asti.' }
    onChange()
  }
  graphics.addEventListener('change', () => save({ graphics: graphics.value as MediaPreferences['graphics'] }))
  for (const select of [mirrors, quickMirrors]) select.addEventListener('change', () => save({ mirrors: select.value === 'low' ? 'low' : 'standard' }))
  volume.addEventListener('input', () => save({ volume: volume.valueAsNumber }))
  navigation.addEventListener('change', () => save({ navigation: navigation.checked }))
  instructor.addEventListener('change', () => save({ instructor: instructor.checked }))
  indicators.addEventListener('change', () => save({ indicators: indicators.checked }))
  driving.addEventListener('change', () => save({ driving: driving.checked }))
  refresh()
  return {
    get value() { return prefs },
    get low() { return quality.low },
    resetSample: quality.resetSample,
    sample(seconds: number) {
      const wasLow = quality.low
      quality.sample(seconds)
      if (quality.low !== wasLow) describeQuality()
    },
  }
}
