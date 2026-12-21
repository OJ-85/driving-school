import type { LessonLanguage } from '../content/lesson-translations'
import { mediaSettingsText } from '../content/media-settings-text'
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
  const notice = document.getElementById('media-status')!
  const soundLevel = document.getElementById('sound-level')!
  // Keep the learner's saved choices. Map previews can still use the
  // browser's speech synthesis independently of the driving audio engine.
  if (typeof AudioContext !== 'function') {
    document.getElementById('audio-unavailable')!.hidden = false
    document.getElementById('sample-voice')!.dataset.mediaText = 'textPreview'
    driving.disabled = indicators.disabled = instructor.disabled = true
  }
  const labels = Array.from(document.querySelectorAll<HTMLElement>('[data-media-text]'))
  const sections = [graphics.closest('details')!, volume.closest('details')!,
    document.getElementById('instructor-level')!.closest('details')!, quickMirrors, quickMirrors.labels![0], notice]
  let language: LessonLanguage = 'fi'
  let sessionOnly = false

  function describeQuality() {
    const copy = mediaSettingsText[language]
    status.textContent = quality.low ? copy.reduced : quality.high ? copy.highQuality : prefs.graphics === 'auto' ? copy.automatic : copy.normal
  }

  function describeVolume() {
    soundLevel.textContent = (prefs.volume / 100).toLocaleString(language, { style: 'percent' })
  }

  function setLanguage(next: LessonLanguage) {
    language = next
    const copy = mediaSettingsText[language]
    for (const label of labels) {
      label.textContent = copy[label.dataset.mediaText as keyof typeof copy]
    }
    for (const section of sections) section.lang = language
    document.getElementById('open-device-test')!.setAttribute('href','?benchmark=1&lang='+language)
    describeQuality()
    describeVolume()
    notice.textContent = sessionOnly ? copy.sessionMedia : ''
  }
  function refresh() {
    graphics.value = prefs.graphics
    quickMirrors.value = mirrors.value = prefs.mirrors
    volume.value = String(prefs.volume)
    describeVolume()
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
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, ...prefs }))
      sessionOnly = false
    } catch { sessionOnly = true }
    notice.textContent = sessionOnly ? mediaSettingsText[language].sessionMedia : ''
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
    get high() { return quality.high },
    setLanguage,
    resetSample: quality.resetSample,
    sample(seconds: number) {
      const wasLow = quality.low
      quality.sample(seconds)
      if (quality.low !== wasLow) describeQuality()
    },
  }
}
