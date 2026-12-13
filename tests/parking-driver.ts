import {parking,type ParkingState} from '../src/sim/parking'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import type {Input} from '../src/sim/vehicle'
import {checkRulePair} from './rule-pair'

export type Task=keyof typeof parking.scenarios
export type ParkingRule=keyof typeof parking.rules
export type ParkingDriver=(s:ParkingState)=>Input

export function driveParking(task:Task,driver:ParkingDriver) {
  const record=newRecording(parking.seed,parking.scenarios[task].id)
  let state=startRecording(record)
  if(state.world!=='parking') throw Error('Expected parking')
  while(state.outcome==='driving') {
    const input=driver(state)
    record.inputs.push(input)
    state=advanceSession(state,input,record.version) as ParkingState
  }
  return {state,record}
}

const grades:Record<ParkingRule,number>={
  discMissing:3,discTime:3,junctionArea:2,junctionGap:2,noStopping:3,noParking:3,
  onCrosswalk:2,crosswalkGap:2,curbPosition:3,curbAlignment:3,signal:3,rear:3,
  position:3,alignment:3,reverse:3,contact:1,kerb:2,route:3,
}

export function parkingPair(task:Task,key:ParkingRule,good:ParkingDriver,bad:ParkingDriver) {
  const clean=driveParking(task,good),fault=driveParking(task,bad)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,fault,key,parking.rules[key],grades[key])
  const tick=feedback.tick
  return {clean:clean.state,end:fault.state,at:faultFrames[tick],before:faultFrames[tick-1],cleanFrames,faultFrames}
}
