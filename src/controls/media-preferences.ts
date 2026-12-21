export interface MediaPreferences {
  graphics: 'auto' | 'high' | 'standard' | 'low'
  mirrors: 'standard' | 'low'
  volume: number
  navigation: boolean
  instructor: boolean
  indicators: boolean
  driving: boolean
}
export const defaultMedia: MediaPreferences = { graphics: 'auto', mirrors: 'standard', volume: 65, navigation: true, instructor: true, indicators: true, driving: true }

export function readMedia(raw: string | null): MediaPreferences {
  const result = { ...defaultMedia }
  try {
    const saved = JSON.parse(raw ?? 'null')
    if (saved?.version !== 1) return result
    if (['auto','high','low','standard'].includes(saved.graphics)) result.graphics = saved.graphics
    if (saved.mirrors === 'low' || saved.mirrors === 'standard') result.mirrors = saved.mirrors
    if (Number.isInteger(saved.volume) && saved.volume >= 0 && saved.volume <= 100) result.volume = saved.volume
    if (typeof saved.navigation === 'boolean') result.navigation = saved.navigation
    if (typeof saved.instructor === 'boolean') result.instructor = saved.instructor
    if (typeof saved.indicators === 'boolean') result.indicators = saved.indicators
    result.driving = typeof saved.driving === 'boolean' ? saved.driving : result.navigation || result.instructor || result.indicators
  } catch { /* Invalid older data uses the default presentation. */ }
  return result
}

// Measure active driving frames across two consecutive windows. Keep the lower
// workload for this page session so a successful downgrade cannot oscillate.
export function createGraphicsQuality() {
  let preference: MediaPreferences['graphics'] = 'auto'
  let reduced = false, seconds = 0, frames = 0, slowWindows = 0
  function resetSample() { seconds = 0; frames = 0; slowWindows = 0 }
  return {
    select(value: MediaPreferences['graphics']) {
      if (value !== preference) { preference = value; reduced = false; resetSample() }
    },
    retryAutomatic() {
      if (preference !== 'auto' || !reduced) return false
      reduced = false
      resetSample()
      return true
    },
    resetSample,
    sample(delta: number) {
      if (preference !== 'auto' || reduced) return
      if (delta <= 0 || delta > 1) { resetSample(); return }
      seconds += delta
      frames++
      if (seconds < 1.5) return
      slowWindows = frames + 1e-6 < 30 * seconds ? slowWindows + 1 : 0
      reduced = slowWindows >= 2
      seconds = 0
      frames = 0
    },
    get low() { return preference === 'low' || preference === 'auto' && reduced },
    /** Opt-in only: "auto" never picks it (B-96). */
    get high() { return preference === 'high' },
  }
}
