import {cityCueText} from '../content/city-cue-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {lightsAt,stopLineGap,type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {signalStoppingDistance,type Light} from '../sim/traffic-lights'
import {replayTime} from './replay-time'
import {replayUnits} from './replay-units'

const text={
  fi:{
    title:'Liikennevalo ja pysäytysviiva',stop:'Auto pysähtyi',cross:'Etupuskuri ylitti viivan',
    waiting:'Paikallaan',start:'Liikkeellelähtö',
    ready:'Punainen ja keltainen palavat yhtä aikaa. Tarkista etäisyys pysäytysviivaan.',
    red:'Vertaa etupuskurin paikkaa pysäytysviivaan. Valo on vielä punainen.',
    green:'Katso, onko risteävä liikenne ehtinyt pois ajolinjaltasi.',
    onset:'Juuri ennen keltaista viivalle oli matkaa',estimate:'Pelin arvio pysähtymismatkasta',
    short:'Tila ei riittänyt pysähtymiseen pelin mallissa.',enough:'Tilaa oli riittävästi pysähtymiseen pelin mallissa.',
    fault:'Peli kirjasi ylityksen virheeksi.',accepted:'Peli hyväksyi ylityksen keltaisella.',
  },
  sv:{
    title:'Trafiksignalen och stopplinjen',stop:'Bilen stannade',cross:'Främre stötfångaren passerade linjen',
    waiting:'Stillastående',start:'Start efter stopp',
    ready:'Rött och gult lyser samtidigt. Kontrollera avståndet till stopplinjen.',
    red:'Jämför stötfångarens läge med stopplinjen. Signalen visar fortfarande rött.',
    green:'Se om den korsande trafiken har hunnit undan.',
    onset:'Avstånd till linjen precis före gult',estimate:'Beräknad stoppsträcka i spelet',
    short:'Enligt spelets modell var sträckan för kort för att stanna.',enough:'Enligt spelets modell fanns det plats att stanna.',
    fault:'Spelet registrerade passagen som ett fel.',accepted:'Spelet godkände passagen vid gult.',
  },
  en:{
    title:'Traffic light and stop line',stop:'Car stopped',cross:'Front bumper crossed the line',
    waiting:'Stationary',start:'Moved off',
    ready:'Red and amber are lit together. Check the distance to the stop line.',
    red:'Compare the front bumper with the stop line. The light is still red.',
    green:'Check whether crossing traffic has cleared your path.',
    onset:'Distance to the line just before amber',estimate:'Estimated stopping distance in the game',
    short:'The game estimated too little room to stop.',enough:'The game estimated enough room to stop.',
    fault:'The game marked this crossing as an error.',accepted:'The game accepted the crossing on amber.',
  },
}

// Both graders use the front bumper and speed before the first amber step.
export function amberDecision(language:LessonLanguage,remaining:number,velocity:number) {
  const copy=text[language],{distance,speed}=replayUnits(language)
  const estimate=signalStoppingDistance(velocity)
  return [copy.onset+' '+distance(remaining)+' ('+speed(velocity)+')',copy.estimate+' '+distance(estimate),
    remaining<estimate?copy.short:copy.enough].join(' · ')
}

export function amberResult(language:LessonLanguage,fault:boolean) {
  return fault ? text[language].fault : text[language].accepted
}

export function signalReplay(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='street' || !lightsAt(end.junction,end.tick)) return
  const copy=text[language],cue=cityCueText[language],{distance}=replayUnits(language)
  const timeline:{key:string,tick:number,label:string}[]=[]
  const phases:{tick:number,message:string}[]=[]
  const stops:{tick:number,departure?:{tick:number,label:string}}[]=[]
  let previous:State|undefined, priorLight:Light|undefined
  for(const frame of frames) {
    if(frame.world!=='street' || frame.tick===previous?.tick) continue
    const {tick}=frame,light=lightsAt(frame.junction,tick)!.player
    const gap=stopLineGap(frame.z)
    if(light!==priorLight) {
      const message=light==='amber' && previous ? amberDecision(language,stopLineGap(previous.z),previous.speed)
        : light==='green'?copy.green:light==='red-amber'?copy.ready:copy.red
      phases.push({tick,message})
      timeline.push({tick,key:'signal-'+light,label:cue.signal+' · '+cue.lights[light]})
    }
    // Measure actual movement, including a restart on the same step as the crossing.
    const stop=stops.at(-1)
    if(stop && !stop.departure && frame.speed>0) {
      const label=copy.start+' · '+cue.lights[light]
      stop.departure={tick,label}
      timeline.push({tick,key:'signal-start',label})
    }
    if(gap<0) {
      const label=copy.cross+' · '+cue.lights[light]
      const fault=frame.events.some(e=>e.rule==='redLight' || e.rule==='amberLight')
      const verdict=light==='amber' ? amberResult(language,fault) : fault ? copy.fault : ''
      phases.push({tick,message:[label,verdict].filter(Boolean).join('. ')})
      timeline.push({tick,key:'line-crossing',label})
      // Later signal changes do not affect a crossing already made.
      break
    }
    if(previous && previous.speed>0 && frame.speed===0) {
      stops.push({tick})
      timeline.push({tick,key:'signal-stop',label:copy.stop+' · '+distance(gap)})
    }
    previous=frame
    priorLight=light
  }
  phases.reverse()
  stops.reverse()
  return {title:copy.title,timeline,checks:[],describe(frame:State) {
    const light=lightsAt(frame.junction,frame.tick)!.player
    const phase=phases.find(p=>p.tick<=frame.tick)!
    const detail={label:cue.signal+' · '+cue.lights[light],message:phase.message}
    const stop=stops.find(s=>s.tick<=frame.tick)
    if(!stop) return detail
    const moved=stop.departure && stop.departure.tick<=frame.tick ? stop.departure : undefined
    const duration=replayTime((moved?.tick ?? frame.tick)-stop.tick,language,false,2)
    return {...detail,line:copy.waiting+' '+duration+(moved ? '\n'+moved.label : '')}
  }}
}
