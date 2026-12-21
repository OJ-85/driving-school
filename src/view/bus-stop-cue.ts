import { busStopCue } from '../content/city-cue-text'
import { cityReview } from '../content/city-feedback'
import junctions from '../content/junctions.json'
import type { LessonLanguage } from '../content/lesson-translations'
import { defaultLabel, type KeyLabel } from '../controls/bindings'
import { busRearGap, busStop, pastBus, type BusStopState } from '../sim/bus-stop'
import { busHalfSize, carHalfSize } from '../sim/collisions'

const coaching = {
  fi:{
    task:'Jatka Torikatua suoraan.',
    beside:'Olet bussin rinnalla. Jatka omalla kaistalla.',
    brake:(key:string)=>`Jarruta (${key}).`,
    hold:(key:string)=>`Pidä jarru painettuna (${key}).`,
    ease:(key:string)=>`Hellitä kaasua (${key}).`,
    go:(key:string)=>`Lisää kaasua rauhallisesti (${key}).`,
    release:'Vapauta jarru.',
    coast:'Pidä kaasu vapaana.',
    wait:'Bussi näyttää vasenta vilkkua ja odottaa tilaa.',
    follow:'Väli bussiin kasvaa. Jatka sen perässä.',
    clear:'Bussi on siirtynyt pysäkkitaskuun. Tarkista, että kaistasi on vapaa.',
  },
  sv:{
    task:'Fortsätt rakt fram längs Torikatu.',
    beside:'Du är bredvid bussen. Fortsätt i ditt körfält.',
    brake:(key:string)=>`Bromsa (${key}).`,
    hold:(key:string)=>`Håll bromsen nedtryckt (${key}).`,
    ease:(key:string)=>`Lätta på gasen (${key}).`,
    go:(key:string)=>`Gasa försiktigt (${key}).`,
    release:'Släpp bromsen.',
    coast:'Håll foten borta från gaspedalen.',
    wait:'Bussen blinkar vänster och väntar på utrymme.',
    follow:'Avståndet till bussen ökar. Fortsätt bakom den.',
    clear:'Bussen är inne i hållplatsfickan. Kontrollera att ditt körfält är fritt.',
  },
  en:{
    task:'Continue straight along Torikatu.',
    beside:'You are alongside the bus. Continue in your lane.',
    brake:(key:string)=>`Brake (${key}).`,
    hold:(key:string)=>`Keep the brake pressed (${key}).`,
    ease:(key:string)=>`Ease off the accelerator (${key}).`,
    go:(key:string)=>`Accelerate gently (${key}).`,
    release:'Release the brake.',
    coast:'Keep your foot off the accelerator.',
    wait:'The bus is signalling left and waiting for room.',
    follow:'The gap is growing. Follow behind the bus.',
    clear:'The bus is in the bay. Check that your lane is clear.',
  },
}

// The rear corner still projects into the lane after the front has entered the bay.
export function busInBay(s:BusStopState) {
  const across=busHalfSize.x*Math.abs(Math.cos(s.busHeading))+busHalfSize.y*Math.abs(Math.sin(s.busHeading))
  return Math.abs(s.busX-s.x)-carHalfSize.x-across>junctions.triggers.nearMissClearance
}

// Simulation targets in m/s. Leave a coasting interval between pedal prompts.
const cruise=8
function accelerate(s:BusStopState,target:number) {
  return s.speed<target-2 || (s.pedal>.15 && s.speed<target) ? 'go' : 'ease'
}

// Anticipate both pedal lag and a delayed response to a closing gap.
// These coaching margins do not change the recorded following-distance rule.
function busPedal(s:BusStopState,gap:number,clear:boolean,past:boolean) {
  const {phase,speed,busSpeed}=s
  if (speed*3.6>busStop.map.limit) return 'brake'
  if (phase==='indicating' && gap>0) {
    if (!speed) return 'hold'
    if (s.waiting || gap<4+speed*1.5+speed**2/6 || (s.brake>.01 && speed>4)) return 'brake'
    return 'ease'
  }
  if (gap>0 && phase!=='boarding' && !clear) {
    const closing=speed-busSpeed
    const margin=3+speed*1.25
    if (closing>0 && (gap<margin+closing*1.25+closing**2/6 || s.brake>.1 && speed>4 && closing>1)) return 'brake'
    // Reserve room for the speed we are prompting the learner to reach.
    // Using only the current speed here can reverse the cue on each pedal tap.
    const resumeGap=3+Math.max(speed,cruise)*1.25+5
    if (busSpeed<2 || gap<resumeGap || phase==='arriving' && speed>busSpeed-.5) return speed ? 'ease' : 'hold'
  }
  return accelerate(s,!past && (phase==='boarding' || gap<=0) ? 5 : cruise)
}

export function busDrivingCue(s:BusStopState,key:KeyLabel=defaultLabel,language:LessonLanguage='fi',coach=true) {
  const copy=coaching[language]
  const past=pastBus(s.z,s.busZ)
  if (!coach) return past ? copy.task : copy.task+' '+cityReview[language].bus.phases[s.phase]
  const gap=busRearGap(s.z,s.busZ)
  const clear=s.phase==='arriving' && busInBay(s)
  const action=busPedal(s,gap,clear,past)
  const control=action==='brake'||action==='hold' ? 'brake' : 'gas'
  let message=busStopCue(s,language)
  if (past) message=copy.task
  else if (gap<=0) message=s.phase==='indicating' && !s.approachingAtSignal ? message : copy.beside
  else if (s.waiting) message=copy.wait
  else if (clear) message=copy.clear
  else if (s.phase==='leaving' && action==='go' && s.busSpeed>s.speed) message=copy.follow
  const prompt=action==='ease' && s.brake>.1 ? copy.release :
    action==='ease' && s.pedal<.05 ? copy.coast : copy[action](key(control,language))
  return prompt+' '+message
}
