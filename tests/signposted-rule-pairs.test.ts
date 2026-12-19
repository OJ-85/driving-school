import {beforeAll,expect,it} from 'vitest'
import {detourRoad,signedRoadFor} from '../src/content/road-scenarios'
import {signpostedGuide} from '../src/view/signposted-guide'
import {assess,eventsFor} from '../src/learning/assessment'
import {pavementContact,prepareCollisions} from '../src/sim/collisions'
import {currentSignedStreet,detour,missedRouteSign,signposted,type SignpostedState} from '../src/sim/signposted'
import {bodyPoint,HZ} from '../src/sim/vehicle'
import {checkRulePair} from './rule-pair'
import {signedDrive} from './signposted-driver'

beforeAll(prepareCollisions)
type Drive=ReturnType<typeof signedDrive>
function pair(rule:keyof typeof signposted.rules|'closed',grade:number,good:Drive,bad:Drive) {
  const spec=rule==='closed' ? detour.closedRule : signposted.rules[rule]
  const {cleanFrames,faultFrames,feedback}=checkRulePair(good,bad,rule,spec,grade)
  const {tick}=feedback
  expect(feedback.lawCheckedOn).toBe(rule==='direction' || rule==='edge' ? undefined : '2026-12-19')
  for(const language of ['fi','sv','en'] as const) {
    const guide=signpostedGuide(faultFrames,language,bad.record.inputs)!
    const [{title,tip}]=eventsFor(bad.state,language)
    expect(guide.timeline.find(m=>m.key===rule)).toEqual({key:rule,tick,label:title})
    expect(guide.describe(faultFrames[tick]).message).toBe(tip)
  }
  expect(faultFrames[tick].events).toEqual(bad.state.events)
  expect(assess(bad.state).suggestion).toBe(bad.state.scenarioId)
  return {cleanFrames,faultFrames,before:faultFrames[tick-1],at:faultFrames[tick],end:bad.state}
}

for(const [route,board,exit,direction] of [
  ['koskela',0,'kumpula','suoraan'],['rantala',0,'kumpula','suoraan'],
  ['koskela',1,'niemela','vasemmalle'],['koskela',1,'rantala','vasemmalle'],
  ['rantala',1,'niemela','oikealle'],['rantala',1,'koskela','oikealle'],
  ['detour',1,'quarry','vasemmalle'],['detour',2,'lake','vasemmalle'],
] as const) {
  it('records the open road to '+exit+' instead of '+route+' at sign '+(board+1),()=>{
    const {before,at,cleanFrames}=pair('direction',4,signedDrive(route),signedDrive(route,{wrongAt:board,exit}))
    expect(before.decisions).toHaveLength(board)
    expect(at.decisions.at(-1)).toEqual({board,to:exit,tick:at.tick})
    expect(at.outcome).toBe('off-route')
    expect(missedRouteSign(at)).toEqual({number:board+1,direction})
    const correct=cleanFrames.at(-1)!.decisions[board]
    const choice=signedRoadFor(at).boards[board].choices.find(c=>c.lane.to.id===correct.to)!
    expect(choice.destinations).toContain(at.destination)
    expect(choice.direction).toBe(direction)
  })
}

for(const board of [0,3]) {
  it('detects the closure before recording an exit at diversion sign '+(board+1),()=>{
    const {before,at}=pair('closed',1,signedDrive('detour'),signedDrive('detour',{wrongAt:board}))
    const hits=pavementContact([detourRoad.closure!])
    expect(hits(before)).toBe(false)
    expect(hits(at)).toBe(true)
    expect(at.outcome).toBe('collision')
    expect(at.decisions).toHaveLength(board)
    expect(missedRouteSign(at)).toEqual({number:board+1,direction:'oikealle'})
  })
}

for(const [route,board,side] of [
  ['koskela',1,'left'],['rantala',1,'right'],
  ['detour',0,'right'],['detour',1,'left'],['detour',2,'left'],['detour',3,'right'],
] as const) {
  it('requires the '+side+' indicator before steering past the threshold on '+route+' at sign '+(board+1),()=>{
    const omitted=signedDrive(route,{change:(s,i)=>{if(s.decisions.length===board)i.signal=undefined}})
    const tick=omitted.state.events[0].tick
    const signalAt=(time:number)=>signedDrive(route,{change:(s,i)=>{
      if(s.decisions.length===board) i.signal=s.tick+1===time ? side : undefined
    }})
    const {before,at,end,cleanFrames}=pair('signal',3,signalAt(tick-1),signalAt(tick))
    expect(cleanFrames[tick-1].signal).toBe(side)
    expect(before.signal).not.toBe(side)
    expect(at.signal).toBe(side)
    expect(at.tick).toBe(tick)
    expect(at.heading).toBe(cleanFrames[tick].heading)
    expect(end.outcome).toBe('finished')
    expect(missedRouteSign(end)).toBeUndefined()
  })
}

it('separates a brief opposing-lane incursion from leaving the pavement',()=>{
  const moveLeft=(until:number)=>signedDrive('rantala',{change:(s,i)=>{if(s.tick<until)i.steer=-1}})
  const {before,at,end}=pair('lane',2,moveLeft(50),moveLeft(51))
  expect(before.x).toBeGreaterThanOrEqual(0)
  expect(at.x).toBeLessThan(0)
  expect(at.decisions).toHaveLength(0)
  expect(end.outcome).toBe('finished')
})

it('ends the drive on the first corner past the right edge',()=>{
  const {before,at}=pair('edge',2,signedDrive('koskela'),signedDrive('koskela',{change:(_,i)=>{i.steer=1}}))
  const right=(s:SignpostedState)=>Math.max(bodyPoint(s,.9,-2.2).x,bodyPoint(s,.9,2.2).x)
  const edge=currentSignedStreet(at).width/2
  expect(right(before)).toBeLessThanOrEqual(edge)
  expect(right(at)).toBeGreaterThan(edge)
  expect(at.outcome).toBe('off-route')
})

for(const [route,limit,release,brake] of [['rantala',60,243,245],['detour',40,172,174]] as const) {
  it('grades one full second over '+limit+' km/h on '+route,()=>{
    const slowAt=(tick:number)=>signedDrive(route,{change:(s,i)=>{
      if(s.tick<release) {i.gas=true;i.brake=false}
      else if(s.tick<tick) i.brake=false
    }})
    const {before,at,cleanFrames,end}=pair('speed',3,slowAt(brake-1),slowAt(brake))
    expect(Math.max(...cleanFrames.map(s=>s.overLimitTicks))).toBe(HZ-1)
    expect(before.overLimitTicks).toBe(HZ-1)
    expect(at.overLimitTicks).toBe(HZ)
    expect(currentSignedStreet(at).limit).toBe(limit)
    expect(at.speed*3.6).toBeGreaterThan(limit)
    expect(end.outcome).toBe('finished')
  })
}
