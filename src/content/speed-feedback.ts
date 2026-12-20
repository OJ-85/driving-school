import type {LessonLanguage} from './lesson-translations'

// For a confirmed exceedance, never round the reading down to the posted limit.
export function excessReading(speedKmh:number,limit:number,language:LessonLanguage) {
  const speed=speedKmh.toLocaleString(language,{maximumFractionDigits:1})
  return (Number(speedKmh.toFixed(1))===limit ? '> '+limit : speed)+' km/h'
}

export function speedReading(speedKmh:number,limit:number,language:LessonLanguage) {
  const reading=excessReading(speedKmh,limit,language)
  return {fi:`Nopeutesi oli ${reading}. Rajoitus oli ${limit} km/h.`,
    sv:`Din hastighet var ${reading}. Hastighetsgränsen var ${limit} km/h.`,
    en:`Your speed was ${reading}. The limit was ${limit} km/h.`}[language]
}
