import type { LessonLanguage } from './lesson-translations'

/** Short cockpit labels that are not key actions. */
export const driveHudText: Record<LessonLanguage, { autoSteer: string, autoSteerHelp: string }> = {
  fi: { autoSteer: 'Ohjaus automaattinen', autoSteerHelp: 'Tässä harjoituksessa auto ohjaa itse. Sinä hoidat kaasun, jarrun ja katseen.' },
  sv: { autoSteer: 'Automatisk styrning', autoSteerHelp: 'I den här övningen styr bilen själv. Du sköter gas, broms och blickar.' },
  en: { autoSteer: 'Automatic steering', autoSteerHelp: 'In this exercise the car steers itself. You handle the gas, brake and looking around.' },
}
