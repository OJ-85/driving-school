import {parking,type ParkingState} from '../src/sim/parking'
import {expect} from 'vitest'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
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

const maneuvers={
  square:{startTurn:200,straighten:392,stop:414},
  angled:{startTurn:201,straighten:302,stop:442},
  parallel:{startTurn:10,straighten:245,stop:393},
}
type Bay=keyof typeof maneuvers
type Changes=Partial<typeof maneuvers[Bay]> & {signal?:boolean,check?:boolean}

export function bayDriver(key:Bay,changes:Changes={}):ParkingDriver {
  const {startTurn,straighten,stop,signal=true,check=true}={...maneuvers[key],...changes}
  const reverse=parking.scenarios[key].reverseEntry
  return s=>{
    const t=s.tick
    const input:Input={...neutral,
      gas:t>=10 && t<stop && (t<75 || t%60<(reverse?23:12)),
      steer:t>=startTurn && t<straighten ? 1 : reverse && t>=straighten && t<stop ? -1 : 0,
      brake:t>=stop || (reverse && t===3)}
    if(t===0 && signal) input.signal='right'
    if(t===2 && check) input.check='mirror-center'
    if(reverse && t===3) input.selectGear='R'
    if(t>=stop && s.speed===0) input.selectGear='P'
    return input
  }
}

type Leg={gas:number,steer:-1|0|1,gear?:'R'|'D',signal?:'right',check?:'mirror-center'}

// Each leg starts at rest. Set steering and gear for 20 ticks, accelerate
// for the requested duration, then brake for 70 ticks before the next leg.
export function parkInStages(legs:Leg[]):ParkingDriver {
  return s=>{
    let t=s.tick
    for(const leg of legs) {
      if(t<leg.gas+90) {
        const input:Input={...neutral,analog:true,gas:t>=20 && t<20+leg.gas,brake:t<20 || t>=20+leg.gas,steer:leg.steer}
        if(t===0) {
          if(leg.signal) input.signal=leg.signal
          if(leg.check) input.check=leg.check
          if(leg.gear) input.selectGear=leg.gear
        }
        return input
      }
      t-=leg.gas+90
    }
    return {...neutral,brake:true,selectGear:'P'}
  }
}

const grades:Record<ParkingRule,number>={
  discMissing:3,discTime:3,junctionArea:2,junctionGap:2,noStopping:3,noParking:3,
  onCrosswalk:2,crosswalkGap:2,curbPosition:3,curbAlignment:3,signal:3,rear:3,
  position:3,alignment:3,reverse:3,contact:1,kerb:2,route:3,
}

export function parkingPair(task:Task,key:ParkingRule,good:ParkingDriver,bad:ParkingDriver) {
  const clean=driveParking(task,good),fault=driveParking(task,bad)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,fault,key,parking.rules[key],grades[key])
  const practiceOnly=['curbPosition','curbAlignment','alignment','reverse','kerb','route'].includes(key)
  expect(feedback.lawCheckedOn).toBe(practiceOnly ? undefined : '2026-12-19')
  const tick=feedback.tick
  return {clean:clean.state,end:fault.state,at:faultFrames[tick],before:faultFrames[tick-1],cleanFrames,faultFrames}
}
