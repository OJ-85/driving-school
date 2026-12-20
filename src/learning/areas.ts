export const areas = ['Ajoneuvon käsittely', 'Muiden huomioiminen', 'Liikennetilanteiden ennakointi ja hallinta', 'Oman toiminnan hallinta'] as const
export type Area = typeof areas[number]

// Saved results and live assessments must use the same grade thresholds.
export function failingExamGrade(grades: readonly (number | null)[]) {
  if (grades.includes(1)) return 'gradeOne'
  if (grades.filter(grade => grade === 2).length > 1) return 'gradeTwos'
}

export const areaLabels = {
  fi: {
    'Ajoneuvon käsittely': 'Ajoneuvon käsittely',
    'Muiden huomioiminen': 'Muiden huomioiminen',
    'Liikennetilanteiden ennakointi ja hallinta': 'Liikennetilanteiden ennakointi ja hallinta',
    'Oman toiminnan hallinta': 'Oman toiminnan hallinta',
  },
  sv: {
    'Ajoneuvon käsittely': 'Fordonshantering',
    'Muiden huomioiminen': 'Hänsyn till andra',
    'Liikennetilanteiden ennakointi ja hallinta': 'Förutse och hantera trafiksituationer',
    'Oman toiminnan hallinta': 'Kontroll över det egna agerandet',
  },
  en: {
    'Ajoneuvon käsittely': 'Vehicle handling',
    'Muiden huomioiminen': 'Consideration for others',
    'Liikennetilanteiden ennakointi ja hallinta': 'Anticipating and managing traffic situations',
    'Oman toiminnan hallinta': 'Managing your own actions',
  },
}
