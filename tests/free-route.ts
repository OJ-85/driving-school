import {freeDriveId} from '../src/content/free-driving'
import {stepFreeDrive,type FreeDriveState} from '../src/sim/free-driving'
import {newRecording,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'

export type Side='left'|'right'
type Control=(tick:number,state:FreeDriveState)=>Partial<Input>

// Always drive from the normal start, including the first junction on the way to a STOP sign.
export function freeRoute(side:Side|undefined,finish:number,change:Control=()=>({})) {
  const record=newRecording(85,freeDriveId)
  record.freeDestination='none'
  let state=startRecording(record) as FreeDriveState
  const start=side==='right' ? 776 : 828
  for(let t=1;t<=finish+1 && state.outcome==='driving';t++) {
    const input:Input=t>finish ? {...neutral,cabin:'finish'} : {
      ...neutral,gas:t<150 || t%100<18,
      steer:side && t>=start && t<start+83 ? (side==='right' ? 1 : -1) : 0,
      signal:t===700 ? side : undefined,
      check:!side ? undefined : t===690 ? `mirror-${side}` : t===695 ? `shoulder-${side}` : undefined,
      ...change(t,state),
    }
    record.inputs.push(input)
    state=stepFreeDrive(state,input)
  }
  return {state,record}
}

export function torikatu(side:Side,brakeAt:number,release=1930,finish=2060) {
  return freeRoute(side,finish,(t,s)=>t<1000 ? {} : {
    brake:t>=brakeAt && t<release,gas:(t<brakeAt || t>=release) && s.speed<5,
  })
}
