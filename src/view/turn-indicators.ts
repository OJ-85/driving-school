import type {LessonLanguage} from '../content/lesson-translations'
import type {Session} from '../sim/replay'
import {HZ,type Signal} from '../sim/vehicle'
import {turnLabels} from './kallio-replay'

const captions={
  fi:{
    before:'s ennen käännöstä',after:'s käännöksen alusta',at:'Käännöksen alkaessa',
    absent:'Vilkku ei ollut päällä käännöksen alkaessa.',
    earlyOff:'Vilkku sammui ennen käännöstä.',
    during:'Vilkku sammui kesken käännöksen.',
    late:'Vilkku syttyi vasta samalla hetkellä, kun käännös alkoi.',
    wrong:'Vilkku osoitti vastakkaiseen suuntaan.',
  },
  sv:{
    before:'s före svängen',after:'s från svängens början',at:'När svängen började',
    absent:'Blinkern var inte på när svängen började.',
    earlyOff:'Blinkern slocknade före svängen.',
    during:'Blinkern slocknade mitt i svängen.',
    late:'Blinkern tändes först i samma ögonblick som svängen började.',
    wrong:'Blinkern visade åt motsatt håll.',
  },
  en:{
    before:'s before turning',after:'s after the turn began',at:'At turn start',
    absent:'The indicator was off when the turn began.',
    earlyOff:'The indicator went off before the turn.',
    during:'The indicator went off during the turn.',
    late:'The indicator came on just as the turn began.',
    wrong:'The indicator pointed in the opposite direction.',
  },
}

export function turnTiming(language:LessonLanguage) {
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:2})
  const text=captions[language]
  return (tick:number,turn:number|undefined)=>{
    if(turn===undefined) return ''
    if(tick===turn) return ' · '+text.at
    return ' · '+number.format(Math.abs(turn-tick)/HZ)+' '+(tick<turn ? text.before : text.after)
  }
}

type Turn=Extract<Session,{world:'left-turn'|'cycle-turn'}>

// Follow the actual indicator state including automatic cancellation. Only
// explain an error when the simulator recorded one, including on old drives.
export function turnIndicators(end:Turn,language:LessonLanguage) {
  const direction=end.world==='left-turn' ? 'left' : 'right'
  const fault=end.events.find(e=>e.rule==='signal')?.tick
  const names=turnLabels[language].signal,text=captions[language]
  const timing=turnTiming(language)
  const changes:{tick:number,signal:Signal}[]=[]
  let turn:number|undefined,reason=''
  function observe(previous:Turn,frame:Turn) {
    const {tick,signal}=frame
    if(frame.turning && !previous.turning) turn=tick
    if(signal!==previous.signal) changes.push({tick,signal})
    if(tick!==fault) return
    if(signal===direction) reason=text.late
    else if(signal!=='off') reason=text.wrong
    else if(previous.turning) reason=text.during
    else if(changes.at(-1)?.tick===tick) reason=text.absent
    else reason=changes.length ? text.earlyOff : text.absent
  }
  function markers() {
    return changes.map(({tick,signal})=>({
      tick,key:signal===direction?'indicate':signal==='off'?'indicatorOff':'oppositeIndicator',
      label:names[signal]+timing(tick,turn),
    }))
  }
  return {observe,markers,reading:(signal:Signal)=>names[signal],tip:(tip:string)=>reason ? reason+' '+tip : tip}
}
