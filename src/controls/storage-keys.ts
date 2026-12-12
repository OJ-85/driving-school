// This local marker lets a restored tab recognize exam answers saved before deletion.
export const dataResetKey = 'ajovuoro.data-reset'
export function currentDataReset(): string | null | undefined {
  try { return localStorage.getItem(dataResetKey) } catch { return undefined }
}

export const preferenceKeys = {
  bindings: 'ajovuoro.key-bindings',
  media: 'ajovuoro.media',
  wheel: 'ajovuoro.wheel-calibration',
  instructor: 'ajovuoro.instructor-level',
  practiceStatistics: 'ajovuoro.practice-statistics',
  series: 'ajovuoro.lesson-series',
  briefingLanguage: 'ajovuoro.briefing-language',
  learningMode: 'ajovuoro.learning-mode',
  comfort: 'ajovuoro.comfort',
} as const
