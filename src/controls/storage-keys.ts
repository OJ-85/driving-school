// This local marker lets a restored tab recognize exam answers saved before deletion.
export const dataResetKey = 'ajovuoro.data-reset'
export function currentDataReset(): string | null | undefined {
  try { return localStorage.getItem(dataResetKey) } catch { return undefined }
}

// A backup records this profile's choice separately from settings that can be imported.
export const practiceStatisticsKey = 'ajovuoro.practice-statistics'

// The finished stages of an unfinished exam, so a reload can continue it.
export const examResumeKey = 'ajovuoro.exam-in-progress'

export const preferenceKeys = {
  bindings: 'ajovuoro.key-bindings',
  media: 'ajovuoro.media',
  wheel: 'ajovuoro.wheel-calibration',
  instructor: 'ajovuoro.instructor-level',
  series: 'ajovuoro.lesson-series',
  briefingLanguage: 'ajovuoro.briefing-language',
  learningMode: 'ajovuoro.learning-mode',
  revisitedLesson: 'ajovuoro.revisited-lesson',
  comfort: 'ajovuoro.comfort',
} as const
