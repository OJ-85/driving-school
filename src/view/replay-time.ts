import type { LessonLanguage } from '../content/lesson-translations'
import { HZ } from '../sim/vehicle'

export const minuteTicks = 60 * HZ

const copy = {
  fi: {back:'Siirry 10 sekuntia taaksepäin',forward:'Siirry 10 sekuntia eteenpäin',minute:'Siirry minuuttiin',jump:'Siirry…',duration:'kesto'},
  sv: {back:'Gå bakåt 10 sekunder',forward:'Gå framåt 10 sekunder',minute:'Gå till minut',jump:'Gå till…',duration:'längd'},
  en: {back:'Go back 10 seconds',forward:'Go forward 10 seconds',minute:'Go to minute',jump:'Go to…',duration:'duration'},
}

// Round the complete time first so a frame just before 60 s never reads 0:60.0.
export function replayTime(tick:number, language:LessonLanguage, clock = tick >= minuteTicks, digits:1|2=1) {
  const scale = 10 ** digits
  const units = Math.round(tick * scale / HZ)
  const fraction = (language==='en' ? '.' : ',') + String(units % scale).padStart(digits,'0')
  const seconds = Math.floor(units / scale)
  if (!clock) return seconds + fraction + ' s'
  return Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0') + fraction
}

export function timelineClock(last:number, language:LessonLanguage) {
  const labels=copy[language]
  const long=last>=minuteTicks
  const minutes=new Intl.NumberFormat(language,{style:'unit',unit:'minute',unitDisplay:'long'})
  const seconds=new Intl.NumberFormat(language,{style:'unit',unit:'second',unitDisplay:'long',maximumFractionDigits:1})
  function spoken(tick:number) {
    const tenths=Math.round(tick*10/HZ)
    const whole=Math.floor(tenths/600)
    return (whole ? minutes.format(whole)+' ' : '')+seconds.format(tenths%600/10)
  }
  const total=replayTime(last,language,long)
  const duration=spoken(last)
  return {
    labels,long,
    at(tick:number) {
      return {
        display:replayTime(tick,language,long)+' / '+total,
        accessible:spoken(tick)+', '+labels.duration+' '+duration,
      }
    },
  }
}
