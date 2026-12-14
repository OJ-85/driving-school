import type { LessonLanguage } from '../content/lesson-translations'
import { kallioMeetingText, recordedKallioRoute } from '../content/kallio-route-drive'
import { turnBanCueDistance } from '../content/kallio-turn-ban'
import { signName } from '../content/sign-name'
import { kallioTurnSignal } from '../sim/kallio-turn-signal'
import type { KallioState } from '../sim/kallio'
import type { Input } from '../sim/vehicle'
import type { Recording, Session } from '../sim/replay'

export const turnLabels={
  fi:{
    signal:{left:'Vasen vilkku päälle',right:'Oikea vilkku päälle',off:'Vilkku pois'},
    left:'Käännös vasemmalle alkoi',right:'Käännös oikealle alkoi',exit:'Uudella kadulla',
    position:(distance:string)=>`Ryhmittyminen · ${distance} m keskilinjan oikealla puolella`,
  },
  sv:{
    signal:{left:'Vänster blinkers på',right:'Höger blinkers på',off:'Blinkers av'},
    left:'Vänstersvängen började',right:'Högersvängen började',exit:'På den nya gatan',
    position:(distance:string)=>`Placering · ${distance} m till höger om mittlinjen`,
  },
  en:{
    signal:{left:'Left indicator on',right:'Right indicator on',off:'Indicator off'},
    left:'Left turn began',right:'Right turn began',exit:'Entered',
    position:(distance:string)=>`Approach position · ${distance} m right of the centreline`,
  },
}

type ConfirmedTurn=NonNullable<ReturnType<typeof kallioTurnSignal>['confirmed']>
export type KallioTurn=ConfirmedTurn & {tick:number;sample?:NonNullable<KallioState['turnPosition']>['sample']}

// Keep simultaneous checks and controls together so each option jumps to a unique frame.
export function kallioReplayChecks(frames:readonly Session[],inputs:Recording['inputs'],
  checks:readonly {tick:number;label:string}[],language:LessonLanguage) {
  return kallioReplay(frames,inputs,checks,language).labels
}

export function kallioReplay(frames:readonly Session[],inputs:readonly Input[],
  checks:readonly {tick:number;label:string}[],language:LessonLanguage) {
  const copy=turnLabels[language]
  const start=frames[0]
  const restrictions=start?.world==='kallio' && start.enforceTurnBans ? recordedKallioRoute(start).turnBans : []
  const labels=new Map<number,string>()
  const overhead=new Set<number>(),turns:KallioTurn[]=[]
  function add(tick:number,label:string,above=false) {
    if(above) overhead.add(tick)
    const previous=labels.get(tick)
    labels.set(tick,previous ? previous+' · '+label : label)
  }
  for (const {tick,label} of checks) add(tick,label)
  for (let i=1;i<frames.length;i++) {
    const prior=frames[i-1],frame=frames[i]
    if (prior.world!=='kallio' || frame.world!=='kallio') continue
    if (frame.signal!==prior.signal) add(frame.tick,copy.signal[frame.signal])
    for (const {at,ban} of restrictions) {
      if (prior.along<at-turnBanCueDistance && frame.along>=at-turnBanCueDistance)
        add(frame.tick,ban.code+' · '+signName(ban.code,language))
    }
    if (frame.oncoming && prior.oncoming) {
      if (frame.oncoming.braking && !prior.oncoming.braking) add(frame.tick,kallioMeetingText[language].braking,true)
      if (prior.oncoming.at>prior.along && frame.oncoming.at<=frame.along) add(frame.tick,kallioMeetingText[language].meeting,true)
    }
    // Resolve only the frame where the approach ends. The same geometry as the
    // assessment distinguishes a completed turn from reversing or continuing straight.
    if (!prior.turnSignals?.approach || frame.turnSignals?.approach) continue
    const {confirmed}=kallioTurnSignal(frame,prior,prior.turnSignals,inputs[i-1].signal,frame.tick)
    if (!confirmed) continue
    const street=(language==='sv' && confirmed.sv) || confirmed.street
    const sample=prior.turnPosition?.sample?.entry===confirmed.entry ? prior.turnPosition.sample : undefined
    turns.push({...confirmed,street,sample,tick:frame.tick})
    if (sample) {
      const distance=sample.right.toLocaleString(language,{maximumFractionDigits:1})
      add(sample.tick,copy.position(distance),true)
    }
    add(confirmed.started,copy[confirmed.side]+' · '+street,true)
    add(frame.tick,copy.exit+' · '+street,true)
  }
  return {labels:new Map([...labels].sort(([a],[b])=>a-b)),overhead,turns}
}
