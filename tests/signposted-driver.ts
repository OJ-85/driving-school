import {signedRoadFor} from '../src/content/road-scenarios'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {detour,signposted,type SignpostedState} from '../src/sim/signposted'
import {neutral,type Input} from '../src/sim/vehicle'

export type SignedRoute=keyof typeof signposted.scenarios|'detour'
type Options={
  wrongAt?:number
  exit?:string
  indicate?:boolean
  change?:(s:SignpostedState,input:Input)=>void
}
const wrapped=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))

// Follow the centre of the selected lane, even when testing a wrong exit.
// Only the driver's inputs change between recordings.
export function signedDrive(route:SignedRoute,{wrongAt=-1,exit,indicate=true,change}:Options={}) {
  const variant=route==='detour' ? detour.scenarios.koskela : signposted.scenarios[route]
  const record=newRecording(undefined,variant.id)
  let state=startRecording(record) as SignpostedState
  const road=signedRoadFor(state)
  while(state.outcome==='driving') {
    const index=state.decisions.length,board=road.boards[index]
    const choice=board?.choices.find(c=>index!==wrongAt ? c.destinations.includes(variant.destination) :
      exit ? c.lane.to.id===exit : !c.destinations.includes(variant.destination))
    if(board && !choice) throw Error('No matching exit at board '+index)
    const entry=board?.incoming
    const toJunction=entry ? (entry.to.x-state.x)*entry.dx+(entry.to.z-state.z)*entry.dz : Infinity
    const turning=choice && toJunction<choice.turn*entry.width/2+4.65+.22*state.speed
    const lane=turning ? choice.lane : entry ?? road.boards.at(-1)!.choices.find(c=>c.lane.to.id===state.decisions.at(-1)?.to)!.lane
    const side=(state.z-lane.start.z)*lane.dx-(state.x-lane.start.x)*lane.dz
    const heading=Math.atan2(lane.dx,-lane.dz)
    const correction=Math.abs(wrapped(heading-state.heading))>.25 ? 0 : Math.max(-.2,Math.min(.2,-side*.2))
    const predicted=state.heading+.24*state.speed*Math.tan(state.steering)/2.65
    const error=wrapped(heading+correction-predicted)
    const input:Input={...neutral,gas:state.speed<5,brake:state.speed>5.3,steer:Math.abs(error)<.02 ? 0 : Math.sign(error)}
    if(indicate && choice?.turn && toJunction<14 && toJunction>10) input.signal=choice.turn<0?'left':'right'
    change?.(state,input)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as SignpostedState
  }
  return {state,record}
}
