import type { LessonLanguage } from '../content/lesson-translations'
import { HZ } from '../sim/vehicle'

export const minuteTicks = 60 * HZ

// Fractional frames belong to playback only. A selected event always refers
// to an exact frame of the original 60 Hz recording.
export class ReplayCursor {
  private position = 0
  private stopAt?:number
  private running = false
  constructor(private readonly last:number) {}

  get tick() { return Math.floor(this.position) }
  get target() { return this.stopAt }
  get playing() { return this.running }

  seek(tick:number) {
    this.running = false
    this.stopAt = undefined
    this.position = Math.max(0, Math.min(this.last, tick))
  }

  pause() { this.running = false }

  toggle() {
    if (this.position >= this.last) this.position = 0
    this.running = !this.running && this.last > 0
  }

  leadUp() {
    if (this.stopAt !== undefined) {
      this.seek(this.stopAt)
    } else if (this.tick > 0) {
      this.stopAt = this.tick
      this.position = Math.max(0, this.stopAt - 5 * HZ)
      this.running = true
    }
  }

  advance(seconds:number, rate:number) {
    if (!this.running) return
    this.position += seconds * HZ * rate
    const end = this.stopAt ?? this.last
    if (this.position >= end) this.seek(end)
  }
}

const copy = {
  fi: {back:'Siirry 10 sekuntia taaksepäin',forward:'Siirry 10 sekuntia eteenpäin',minute:'Siirry minuuttiin',jump:'Siirry…',duration:'kesto',
    speed:'Toistonopeus',lead:'Edeltävät 5 s',returnTo:'Palaa kohtaan'},
  sv: {back:'Gå bakåt 10 sekunder',forward:'Gå framåt 10 sekunder',minute:'Gå till minut',jump:'Gå till…',duration:'längd',
    speed:'Uppspelningshastighet',lead:'Föregående 5 s',returnTo:'Tillbaka till'},
  en: {back:'Go back 10 seconds',forward:'Go forward 10 seconds',minute:'Go to minute',jump:'Go to…',duration:'duration',
    speed:'Playback speed',lead:'Replay last 5 s',returnTo:'Back to'},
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
