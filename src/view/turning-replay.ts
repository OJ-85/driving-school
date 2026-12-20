import {junctionPractice} from '../content/junction-practice-text'
import {emptyScanSummary,junctionReplayText} from '../content/junction-replay-text'
import type {LessonLanguage} from '../content/lesson-translations'
import {residentialCueText} from '../content/residential-cue-text'
import {sharedStreetReplayText} from '../content/shared-street-replay-text'
import {carHalfSize} from '../sim/collisions'
import {beforeJunction,type State} from '../sim/intersection'
import type {Session} from '../sim/replay'
import {turnerCleared} from '../sim/unsignaled-turn'
import {HZ,type Input} from '../sim/vehicle'
import {nearbyGap} from './nearby-gap'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'
import {brakePressed} from './replay-brake'
import {replayUnits} from './replay-units'

const text={
  fi:{
    title:'Käännös ilman vilkkua',other:'Vastaantulija',clear:'Ajolinja vapautui',
    brake:'Painoit jarrua',already:'Jarru oli jo painettuna käännöksen alkaessa.',delay:'Käännöksestä jarrun painamiseen',
    noBrake:'Jarrua ei painettu käännöksen aikana.',impact:'Autot törmäsivät. Tarkista autojen välinen etäisyys käännöksen alkaessa.',
  },
  sv:{
    title:'Sväng utan körriktningsvisare',other:'Mötande bil',clear:'Körlinjen blev fri',
    brake:'Du tryckte på bromsen',already:'Bromsen var redan nedtryckt när svängen började.',delay:'Från svängens början till inbromsningen',
    noBrake:'Bromsen trycktes inte ned under svängen.',impact:'Bilarna kolliderade. Kontrollera avståndet mellan bilarna när svängen började.',
  },
  en:{
    title:'Turn without signalling',other:'Oncoming car',clear:'Your path cleared',
    brake:'You pressed the brake',already:'The brake was already pressed when the turn began.',delay:'Time from the start of the turn to braking',
    noBrake:'The brake was not pressed during the turn.',impact:'The cars collided. Check the gap between them when the turn began.',
  },
}

const el=(id:string)=>document.getElementById(id)!
const separation=(frame:State)=>nearbyGap(frame,frame.turner!,'car',frame.outcome==='collision',Infinity)!

export function turningReplay(frames:readonly Session[],inputs:readonly Input[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='street' || !end.turner) return
  const turn=end.turner.turnStartedAt
  const copy=text[language],practice=junctionPractice[language],cue=residentialCueText[language]
  const replay=junctionReplayText[language],units=sharedStreetReplayText[language]
  const {distance,speed}=replayUnits(language)
  const timeline:{key:string,tick:number,label:string}[]=[]
  const track:Position[]=[]
  let clear:number|undefined,brake:number|undefined,entry:number|undefined,left:number|undefined,right:number|undefined
  let closest:number|undefined,minimum=Infinity
  for(const frame of frames) {
    if(frame.world!=='street' || !frame.turner) continue
    const {tick,turner}=frame
    track.push({x:turner.x,z:turner.z})
    if(frame.sawLeft) left ??= tick
    if(frame.sawRight) right ??= tick
    if(!beforeJunction(frame.z)) entry ??= tick
    if(turn===null || tick<turn) continue
    if(turnerCleared(turner,frame.x)) clear ??= tick
    // A previous tap may still have residual pedal pressure. Compare actual inputs.
    if(clear===undefined && brakePressed(inputs,tick)) brake ??= tick
    const gap=separation(frame).distance
    if(gap<minimum) {minimum=gap;closest=tick}
  }
  const already=brake!==undefined && brake===turn && brakePressed(inputs,turn-1)
  const delay=brake!==undefined && turn!==null ? ((brake-turn)/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s' : ''
  const response=already ? copy.already : copy.delay+' · '+delay
  if(turn!==null) timeline.push({tick:turn,key:'turn-start',label:practice.turnStarted})
  if(brake!==undefined && !already) timeline.push({tick:brake,key:'turn-brake',label:copy.brake})
  if(clear!==undefined) timeline.push({tick:clear,key:'turn-clear',label:copy.clear})
  if(entry!==undefined) timeline.push({tick:entry,key:'entry',label:replay.moments.entry})
  if(end.outcome==='collision') timeline.push({tick:end.tick,key:'turn-impact',label:replay.moments.collision})
  else if(closest!==undefined) timeline.push({tick:closest,key:'turn-closest',label:units.closest+' · '+distance(minimum)})
  const checks=[
    {key:'left',label:replay.left,tick:left,missing:replay.missing},
    {key:'right',label:replay.right,tick:right,missing:replay.missing},
  ]
  return {title:copy.title,timeline:timeline.map(event=>({...event,view:'above' as const})),checks,
    describe(frame:State) {
      const {tick,turner}=frame
      const started=turn!==null && tick>=turn
      const cleared=clear!==undefined && tick>=clear
      const impact=frame.outcome==='collision'
      const label=impact ? replay.moments.collision : cleared ? copy.clear : started ? copy.title : copy.other
      const line=[copy.other,speed(turner!.speed),units.gap+' '+distance(separation(frame).distance)].join(' · ')
      const pedal=brake!==undefined && tick>=brake ? response :
        (cleared || impact) && brake===undefined ? copy.noBrake : ''
      const phase=impact ? copy.impact : frame.outcome==='finished' ? (frame.events.length ? practice.turnTip : practice.turnClear) :
        !started ? cue.turnApproaching : tick===turn ? practice.turnTip :
        cleared ? cue.turnClear : cue.turnCrossing
      const missed=frame.events.some(e=>e.rule==='scan') ? emptyScanSummary(language,frame) : ''
      return {label,message:[phase,missed].filter(Boolean).join(' '),line:[line,pedal].filter(Boolean).join('\n')}
    },
    project(frame:State) {
      const car=frame.turner!
      drawTrace('turner',recordedTrace(track,frame.tick))
      const body=el('turner-body')
      body.setAttribute('transform',`translate(${car.x} ${car.z}) rotate(${car.heading*180/Math.PI})`)
      body.setAttribute('stroke',frame.outcome==='collision' ? '#ff755a' : '#8ee8ff')
      body.setAttribute('x',String(-carHalfSize.x))
      body.setAttribute('y',String(-carHalfSize.y))
      body.setAttribute('width',String(2*carHalfSize.x))
      body.setAttribute('height',String(2*carHalfSize.y))
      const gap=separation(frame)
      el('turner-gap').setAttribute('d',gap.distance<=12 ? gap.path : '')
    },
  }
}
