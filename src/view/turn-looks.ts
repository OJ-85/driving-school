import {cockpitGaze} from '../content/cockpit-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {turnCheck,type Gaze,type TurnCheck} from '../sim/observation'
import type {Session} from '../sim/replay'
import {turnTiming} from './turn-indicators'

const lastLabel={fi:'Viimeinen tarkistus',sv:'Sista kontrollen',en:'Last check'}

type Look={tick:number,gaze:Gaze,accepted:boolean}
type LateLabels={lateMirror:string,lateShoulder:string}

// Keep first glances alongside the last distinct pre-turn glances. The
// observations menu still lists every change of gaze in the recording.
export function turnLooks(frames:readonly Session[],language:LessonLanguage,labels:LateLabels) {
  const first:Partial<Record<TurnCheck,Look>>={}
  const last:Partial<Record<TurnCheck,Look>>={}
  let previous:{tick:number,gaze:Gaze}|undefined
  let turn:number|undefined
  for(const frame of frames) {
    if(frame.world!=='left-turn' && frame.world!=='cycle-turn') continue
    const {tick,gaze,turning}=frame
    if(previous?.tick===tick) continue
    if(turning) turn??=tick
    if(previous && previous.gaze!==gaze) {
      const kind=turnCheck(frame.world==='left-turn' ? 'left' : 'right',gaze)
      if(kind) {
        // A first glance on the turn tick can already be too late.
        const accepted=kind==='mirror' ? frame.mirrorChecked : frame.shoulderChecked
        const look={tick,gaze,accepted}
        first[kind]??=look
        if(accepted && !turning) last[kind]=look
      }
    }
    previous=frame
  }

  const timing=turnTiming(language),names=cockpitGaze[language]
  const markers:{key:string,tick:number,label:string}[]=[]
  for(const kind of ['mirror','shoulder'] as const) {
    const start=first[kind],recent=last[kind]
    if(!start) continue
    if(!start.accepted) {
      const key=kind==='mirror' ? 'lateMirror' : 'lateShoulder'
      markers.push({key,tick:start.tick,label:labels[key]})
      continue
    }
    const label=(look:Look)=>names[look.gaze]+timing(look.tick,turn)
    markers.push({key:kind+'Check',tick:start.tick,label:label(start)})
    if(recent && recent!==start) {
      const key=kind==='mirror' ? 'lastMirror' : 'lastShoulder'
      markers.push({key,tick:recent.tick,label:lastLabel[language]+' · '+label(recent)})
    }
  }
  return markers
}
