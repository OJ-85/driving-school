import {createHash} from 'node:crypto'
import {areas,assess,examFailure,type Grade} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {drills} from '../src/content/course-scenarios'
import {departureRoad,junctionNetwork} from '../src/content/road-scenarios'
import {prepareCollisions,carHalfSize} from '../src/sim/collisions'
import {departure,type DepartureState} from '../src/sim/departure'
import {beforeJunction,junctions,type State} from '../src/sim/intersection'
import {gazeLabels} from '../src/sim/observation'
import {advanceSession,newRecording,reconstruct,startRecording,type Session} from '../src/sim/replay'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {nearbyGap} from '../src/view/nearby-gap'
import {mergeInput} from '../tests/departure-driver'

type Scene=State|DepartureState|Extract<Session,{world:'course'}>
type Evidence={tick:number,label:string}
type Sample={x:number,z:number,heading:number,speed:number,gaze:string,signal:string,
  traffic?:{x:number,z:number,heading:number,speed:number,braking:boolean},cabin?:string[],gap?:ReturnType<typeof nearbyGap>}
type Plan={id:string,title:string,brief:string}
type Decide=(s:Scene)=>Partial<Input>

function sample(s:Scene):Sample {
  const car=s.world==='street' ? s.traffic[0] : undefined
  const traffic=car ? {x:car.x,z:car.z,heading:car.direction*Math.PI/2,speed:car.speed,braking:car.yielding} :
    s.world==='departure' ? {x:s.trafficX,z:s.trafficZ,heading:0,speed:s.trafficSpeed,braking:s.trafficBraking} : undefined
  const cabin=s.world==='course' ? [
    s.cabin.door?'Ovi suljettu':'Ovi auki',s.cabin.belt?'Turvavyö kiinni':'Turvavyö auki',
    !s.cabin.seat?'Istuin säätämättä':s.cabin.seat==='seat-middle'?'Istuin keskellä':'Istuin ylhäällä',
    'Peilit säädön jälkeen · '+s.cabin.mirrors.length+'/3',
  ] : undefined
  const gap=traffic ? nearbyGap(s,traffic,'car',s.outcome==='collision' && !(s.world==='departure' && s.exit==='kerb'),40) : undefined
  return {x:s.x,z:s.z,heading:s.heading,speed:s.speed,gaze:gazeLabels[s.gaze],signal:s.signal,traffic,cabin,gap}
}

function observations(frames:Scene[],inputs:Input[]) {
  const log:Evidence[]=[]
  for(let tick=1;tick<frames.length;tick++) {
    const s=frames[tick],prev=frames[tick-1],input=inputs[tick-1]
    const add=(label:string)=>log.push({tick,label})
    if(s.gaze!==prev.gaze && s.gaze!=='forward') add(gazeLabels[s.gaze])
    if(s.signal!==prev.signal) add(s.signal==='left'?'Vasen vilkku':'Vilkku pois')
    if(input.brake && !inputs[tick-2]?.brake) add('Jarrutus')
    if(input.gas && !inputs[tick-2]?.gas) add('Kaasu')
    if(s.world==='course' && input.cabin && input.cabin!=='finish') add(sample(s).cabin![input.cabin==='door'?0:input.cabin==='belt'?1:2])
    if(s.world==='street' && prev.world==='street') {
      if(beforeJunction(prev.z) && !beforeJunction(s.z)) add('Keula risteyksessä')
      if(s.traffic[0]?.yielding && !prev.traffic[0]?.yielding) add('Toinen auto jarruttaa')
    }
    if(s.world==='departure' && prev.world==='departure') {
      if(s.movingSince===tick) add('Auto lähtee liikkeelle')
      if(s.trafficBraking && !prev.trafficBraking) add('Toinen auto jarruttaa')
    }
    if(s.outcome!=='driving') add(s.outcome==='collision' ? s.world==='departure' && s.exit==='kerb' ? 'Osuma reunakiveen':'Autojen kosketus' :
      s.outcome==='off-route'?'Reitiltä poistuminen':'Tehtävä päättyy')
  }
  return log
}

function drive(id:string,plan:Plan,decide:Decide) {
  const record=newRecording(85,plan.id)
  let s=startRecording(record)
  while(s.outcome==='driving') {
    if(s.tick>=1200 || (s.world!=='course' && s.world!=='departure' && s.world!=='street')) throw Error('Unexpected drive '+id)
    const input={...neutral,...decide(s)}
    record.inputs.push(input)
    s=advanceSession(s,input,record.version)
  }
  // Score exactly what the instructor sees, after a saved-replay round trip.
  const replay=packReplay(record)
  const frames=reconstruct(unpackReplay(replay)) as Scene[]
  const end=frames.at(-1)!
  const report=assess(end)
  const samples=frames.map(sample)
  const log=observations(frames,record.inputs)
  const closest=samples.reduce((best,s,tick)=>
    s.gap && s.gap.distance<(samples[best]?.gap?.distance ?? Infinity) ? tick : best,-1)
  if(closest>=0) log.push({tick:closest,label:'Pienin väli'})
  // Junctions confirm separation on the next step. Departure events
  // already point to the instant of minimum clearance.
  const events=report.events.map(event=>{
    const pass=end.world==='street' && end.events.find(e=>e.tick===event.tick && e.rule==='nearMiss')
    return {...event,measured:pass && pass.closePass ? pass.tick-1 : undefined}
  })
  const street=end.world==='street'?junctionNetwork.player.street:end.world==='departure'?departureRoad.lane.street:undefined
  const road=street && {name:street.name,limit:street.limit}
  return {id,title:plan.title,brief:plan.brief,world:end.world,road,replay,frames:samples,
    observations:log.sort((a,b)=>a.tick-b.tick),events,
    scores:report.scores.map(({area,grade,worst,strength})=>({area,grade,strength,worst:worst && {tick:worst.tick,title:worst.title}}))}
}

function crossing(wait:number,lookBoth:boolean,cruiseKmh=Infinity):Decide {
  return ({tick,speed})=>({brake:tick<wait,gas:tick>=wait && speed*3.6<cruiseKmh,
    look:tick<16 ? -1 : lookBoth && tick>=30 && tick<46 ? 1 : 0})
}

function pullOut(wait:number,variant?:'late'|'straight'|'signal'):Decide {
  return s=>{
    if(s.world!=='departure') throw Error('Expected departure')
    const input=s.tick<wait ? {...neutral} : mergeInput(s)
    if(variant==='straight') input.steer=0
    if(s.tick<7) input.check='mirror-left'
    if(variant==='late' ? s.movingSince!==null && s.tick-s.movingSince<15 : s.tick>=12 && s.tick<21) input.check='shoulder-left'
    if(s.tick===25 && variant!=='signal') input.signal='left'
    return input
  }
}

function inspect(reset:boolean):Decide {
  const actions:Partial<Input>[]=[{cabin:'door'},{cabin:'seat-middle'},{cabin:'belt'},
    {check:'mirror-left'},{check:'mirror-center'},{check:'mirror-right'},reset?{cabin:'seat-high'}:{},{cabin:'finish'}]
  return s=>s.tick%40===0 ? actions[s.tick/40] : {}
}

export async function assessmentCases() {
  await prepareCollisions()
  const drives=[
    drive('A01',junctions.right,crossing(21,true)),
    drive('A02',departure.scenarios.standard,pullOut(300)),
    drive('A03',drills.inspection,inspect(true)),
    drive('A04',junctions.right,crossing(400,false)),
    drive('A05',departure.scenarios.standard,pullOut(35)),
    drive('A06',junctions.right,crossing(0,false)),
    drive('A07',departure.scenarios.standard,pullOut(300,'late')),
    drive('A08',drills.inspection,inspect(false)),
    drive('A09',departure.scenarios.standard,pullOut(300,'straight')),
    drive('A10',junctions.right,crossing(400,true)),
    drive('A11',departure.scenarios.standard,pullOut(300,'signal')),
    drive('A12',departure.scenarios.standard,pullOut(135)),
    drive('A13',junctions.right,crossing(400,true,28)),
  ]
  function verdict(id:string,grades:Grade[],danger=false,interrupted=false) {
    return {id,grades,danger,interrupted,reason:examFailure(grades,danger,interrupted)}
  }
  const decisions=[
    verdict('K01',[4,2,3,4]),verdict('K02',[2,4,2,4]),verdict('K03',[4,4,4,3],true),
    verdict('K04',[5,3,4,1]),verdict('K05',[4,3,4,3]),verdict('K06',[4,3,4,3],false,true),
  ]
  const geometry={bay:departure.map.bay,width:junctionNetwork.player.street.width,car:carHalfSize}
  const data={areas,hz:HZ,drives,decisions,geometry}
  return {...data,version:createHash('sha256').update(JSON.stringify(data)).digest('hex')}
}

export type ReviewCases=Awaited<ReturnType<typeof assessmentCases>>
