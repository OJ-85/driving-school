import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { laneChange, laneChangeConflict, startLaneChange, stepLaneChange, type LaneChangeState } from '../src/sim/lane-change'
import { HZ, neutral } from '../src/sim/vehicle'
import { laneChangeCue } from '../src/view/exercises'

beforeAll(prepareCollisions)

function prepared(side:'left'|'right'):LaneChangeState {
  const initial=startLaneChange(85,laneChange.scenarios[side])
  return {...initial,tick:400,trafficZ:initial.z-30,mirrorTick:350,shoulderTick:370,signal:side,signalSince:340}
}

it.each(['left','right'] as const)('shows only outstanding %s checks and the configured keys, even after signalling',side=>{
  const state=prepared(side)
  const cue=(change:Partial<LaneChangeState>)=>laneChangeCue({...state,...change},(action,lang)=>lang+'-'+action,'en')
  const mirror='(en-mirror-'+side+')', shoulder='(en-shoulder-'+side+')'
  const signal=side==='left'?'(en-signalLeft)':'(en-signalRight)'
  expect(cue({mirrorTick:null})).toContain(mirror)
  expect(cue({shoulderTick:null})).toContain(shoulder)
  expect(cue({signal:side==='left'?'right':'left',signalSince:null})).toContain(signal)
  const lead=HZ*laneChange.triggers.signalLeadSeconds
  expect(cue({signalSince:state.tick-lead+1})).toContain('Keep signalling')
  expect(cue({signalSince:state.tick-lead})).toContain('Steer '+side)
  const limit=state.tick-HZ*laneChange.triggers.observationSeconds
  expect(cue({mirrorTick:limit,shoulderTick:limit})).toContain('Steer '+side)
  expect(cue({mirrorTick:limit-1})).toContain('again '+mirror)
  expect(cue({shoulderTick:limit-1})).toContain('again '+shoulder)
  for(const lang of ['fi','sv','en'] as const) {
    const quiet=laneChangeCue(state,()=>{throw Error('Coaching is off')},lang,false)
    expect(quiet).toBe(laneChangeCue({...state,trafficZ:state.z,shoulderTick:null},undefined,lang,false))
    expect(quiet).toContain('76 m')
  }
})

it('starts the checks again after an abandoned change with the indicator still on',()=>{
  const base=prepared('right')
  const back=stepLaneChange({...base,phase:'changing'},neutral)
  expect(back).toMatchObject({phase:'approach',signal:'right',mirrorTick:null,shoulderTick:null})
  expect(laneChangeCue(back)).toContain('oikea sivupeili (3)')
  const wrong=stepLaneChange(back,{...neutral,check:'mirror-left'})
  expect(laneChangeCue(wrong)).toContain('oikea sivupeili (3)')
  const mirror=stepLaneChange(wrong,{...neutral,check:'mirror-right'})
  expect(laneChangeCue(mirror)).toContain('oikean olan yli (E)')
  const shoulder=stepLaneChange(mirror,{...neutral,check:'shoulder-right'})
  expect(laneChangeCue(shoulder)).toMatch(/^Ohjaa oikealle/)
})

it.each([
  [6,'closing','rear'],[0,'alongside','contact'],[-5,'ahead','front'],
] as const)('withholds steering for a car %s m behind even after every check', (offset,conflict,rule)=>{
  const state=prepared('left')
  state.trafficZ=state.z+offset
  expect(laneChangeConflict(state)).toBe(conflict)
  for(const lang of ['fi','sv','en'] as const)
    expect(laneChangeCue(state,undefined,lang)).not.toMatch(/Ohjaa|Styr |Steer /)
  const forced=stepLaneChange({...state,phase:'changing',x:-0.8},neutral)
  expect(forced.events.map(e=>e.rule)).toContain(rule)
})

it('considers the second queue car as well as the first when merging',()=>{
  const s=startLaneChange(85,laneChange.scenarios.zipper)
  const state={...s,...prepared('left'),scenarioId:s.scenarioId,z:10,trafficZ:-10,
    zipper:{...s.zipper!,followerZ:16}}
  expect(laneChangeCue(state,undefined,'en')).toContain('second car')
  state.zipper.followerZ=30
  expect(laneChangeCue(state,undefined,'en')).toMatch(/^Steer left/)
})
