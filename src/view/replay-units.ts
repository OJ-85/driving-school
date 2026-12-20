import type {LessonLanguage} from '../content/lesson-translations'
import {excessReading} from '../content/speed-feedback'

export function replayUnits(language:LessonLanguage) {
  const format=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  const distance=(m:number)=>m<=0?'0 cm':m<.01?'<1 cm':m<1?Math.round(m*100)+' cm':format.format(m)+' m'
  const speed=(v:number,limit?:number)=>limit!==undefined && v>limit/3.6 ? excessReading(v*3.6,limit,language)
    : (v>0 && v*3.6<.1?'<'+format.format(.1):format.format(v*3.6))+' km/h'
  return {distance,speed}
}
