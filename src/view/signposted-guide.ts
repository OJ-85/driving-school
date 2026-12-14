import type {LessonLanguage} from '../content/lesson-translations'
import {signedRoadFor} from '../content/road-scenarios'
import {ruralCueText} from '../content/rural-cue-text'
import {ruralReview} from '../content/rural-feedback'
import {schoolZoneText} from '../content/school-zone-text'
import {signGuideText} from '../content/sign-guide-text'
import {eventsFor} from '../learning/assessment'
import type {Session} from '../sim/replay'
import {currentSignedStreet,signDistance,signedTurn,type SignpostedState} from '../sim/signposted'
import {bodyPoint,type Input} from '../sim/vehicle'
import {turnLabels} from './kallio-replay'
import {brakeLine,startedBraking} from './replay-brake'
import {drawTrace,recordedTrace,type Position} from './recorded-trace'

type Board=ReturnType<typeof signedRoadFor>['boards'][number]
const path=(id:string,d:string)=>document.getElementById(id)!.setAttribute('d',d)
const point=({x,z}:Position)=>x+' '+z

// Place the sign arrow on the road axis to keep it separate from the recorded lane path.
function arrow(board:Board,exit:Board['incoming']) {
  const {dx,dz,to:{x,z}}=board.incoming
  const head=(distance:number,side=0)=>point({x:x+exit.dx*distance-exit.dz*side,z:z+exit.dz*distance+exit.dx*side})
  return `M${x-6*dx} ${z-6*dz} L${x} ${z} L${head(8)} M${head(6,-1.5)} L${head(8)} L${head(6,1.5)}`
}

export function signpostedGuide(frames:readonly Session[],language:LessonLanguage,inputs:readonly Input[]) {
  const end=frames.at(-1)
  if(end?.world!=='signposted') return
  const {boards,closure}=signedRoadFor(end)
  const destination=end.destination
  const text=signGuideText[language],cues=ruralCueText[language],rural=ruralReview[language]
  const controls=turnLabels[language],pedals=schoolZoneText[language]
  const exits=boards.map(board=>board.choices.find(c=>c.destinations.includes(destination))!)
  const expected=(i:number)=>destination+' '+cues.directions[exits[i].direction]
  const actual=(i:number,to:string)=>{
    const choice=boards[i].choices.find(c=>c.lane.to.id===to)!
    return choice.lane.street.name+' '+cues.directions[choice.direction]
  }
  const own:Position[]=[]
  const observations:{tick:number,key:string,label:string}[]=[]
  const turns=new Map<number,{tick:number,prior:string}>()
  let previous:SignpostedState|undefined
  for(const frame of frames) {
    if(frame.world!=='signposted' || previous?.tick===frame.tick) continue
    const {tick,x,z}=frame
    own[tick]={x,z}
    if(previous) {
      const add=(key:string,label:string)=>observations.push({key,tick,label})
      const i=previous.decisions.length,board=boards[i],junction=rural.junction(i+1)
      if(board && signDistance(previous,board)>0 && signDistance(frame,board)<=0)
        add('sign-'+i,[junction,text.sign,expected(i)].join(' · '))
      if(frame.signal!==previous.signal) add('signal-'+tick,controls.signal[frame.signal])
      if(startedBraking(inputs,tick)) add('brake-'+tick,pedals.brake)
      const {signal}=signedTurn(frame,board)
      if(signal && !turns.has(i)) {
        turns.set(i,{tick,prior:controls.signal[previous.signal]})
        add('turn-'+i,junction+' · '+controls[signal])
      }
      const choice=frame.decisions[i]
      if(choice) add('decision-'+i,[junction,text.chosen,actual(i,choice.to)].join(' · '))
      if(frame.outcome==='finished') add('arrival',text.arrival+' · '+frame.destination)
    }
    previous=frame
  }
  const timeline=[...observations]
  const advice=new Map<number,string[]>()
  eventsFor(end,language).forEach(({tick,title,tip},index)=>{
    timeline.push({tick,key:end.events[index].rule,label:title})
    advice.set(tick,[...(advice.get(tick) ?? []),tip])
  })
  timeline.sort((a,b)=>a.tick-b.tick)

  // At an exit keep the board just passed. A collision at a barrier records no exit.
  function active(frame:SignpostedState) {
    const last=frame.decisions.at(-1)
    return last && (last.tick===frame.tick || !boards[frame.decisions.length]) ? last.board : frame.decisions.length
  }
  const number=new Intl.NumberFormat(language,{maximumFractionDigits:1})
  function describe(frame:SignpostedState) {
    const i=active(frame),turn=turns.get(i),decision=frame.decisions[i]
    const {approach}=signedTurn(frame,boards[i])
    const street=currentSignedStreet(frame)
    const lines=[rural.junction(i+1)+' · '+text.expected+' · '+expected(i)]
    if(decision) lines.push(text.chosen+' · '+actual(i,decision.to))
    else if(frame.outcome==='collision') lines.push(text.closure+' · '+boards[0].incoming.street.name)
    else if(approach>0) lines.push(text.distance+' · '+number.format(approach)+' m')
    if(turn && turn.tick<=frame.tick) lines.push(text.signalAtTurn+' · '+turn.prior)
    lines.push(street.name+' · '+rural.currentLimit(street.limit))
    const message=frame.outcome==='finished' ? text.arrival+' · '+frame.destination :
      decision || Math.abs(approach)<12 ? text.compare : exits[i].turn ? text.signal : text.straight
    const speed=frame.speed*3.6
    const above=speed>street.limit && speed<street.limit+.05
    return {message:advice.get(frame.tick)?.join(' ') ?? message,reading:lines.join('\n'),
      label:pedals.speed+(above ? ' > ' : ' ')+number.format(speed)+' km/h'}
  }

  const barrier=closure ? [-closure.length/2,closure.length/2].map(z=>
    'M'+point(bodyPoint(closure,-closure.width/2,z))+' L'+point(bodyPoint(closure,closure.width/2,z))).join(' ') : ''
  function project(frame:SignpostedState) {
    const i=active(frame),board=boards[i]
    drawTrace('trace-player',recordedTrace(own,frame.tick))
    path('signposted-arrow',arrow(board,exits[i].lane))
    const angle=Math.atan2(board.incoming.dx,-board.incoming.dz)*180/Math.PI
    document.getElementById('signposted-board')!.setAttribute('transform',`translate(${point(board)}) rotate(${angle})`)
    const {turn}=exits[i]
    path('signposted-symbol',turn ? `M0 1.4 V-.5 H${turn*1.5} m${-turn*.7} -.7 l${turn*.7} .7 ${-turn*.7} .7` :
      'M0 1.4 V-1.4 M-.8 -.6 L0 -1.4 .8 -.6')
    path('signposted-closure',barrier)
    path('signposted-brake',brakeLine(frame,inputs))
  }
  return {world:'signposted' as const,title:text.title,timeline,observations,describe,project}
}
