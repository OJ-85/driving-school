import {beforeAll,expect,it} from 'vitest'
import {lateTurnChecks,turnCheckTiming} from '../src/content/kallio-route-drive'
import {freeCarPassText,freeLanes,freePositionTips,freeSignalText,freeTurnObservationText} from '../src/content/free-driving'
import {assess,eventsFor} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {cycleTurn} from '../src/sim/cycle-turn'
import {junctionRules,junctions} from '../src/sim/intersection'
import {leftTurn} from '../src/sim/left-turn'
import {signposted} from '../src/sim/signposted'
import {bodyPoint,HZ,type Pose} from '../src/sim/vehicle'
import {freeRoute,torikatu} from './free-route'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

const languages=['fi','sv','en'] as const
const gap=(pose:Pose)=>82-Math.abs(bodyPoint(pose,0,-2.2).x)

for(const [side,onset,exit,firstStop,lastStop] of [['right',792,861,1685,1707],['left',843,964,1800,1823]] as const) {
  for(const missed of ['mirror','shoulder'] as const) {
    it(side+' turn · checks the '+missed+' before steering, even though the exit is confirmed later',()=>{
      const checkAt=(tick:number)=>freeRoute(side,1000,t=>{
        if(t===tick) return {check:`${missed}-${side}` as const}
        return t===(missed==='mirror'?690:695) ? {check:undefined} : {}
      })
      const rule=side==='left' ? leftTurn.rules[missed] : {...cycleTurn.rules[missed],tip:freeTurnObservationText.fi[missed]}
      const clean=checkAt(onset-1)
      const skipped=checkRulePair(clean,checkAt(-1),'turnObservation',rule,3)
      expect(skipped.faultFrames[exit].events[0]).not.toHaveProperty('checkedAt')
      const key=missed==='mirror' ? 'mirror' : side
      const lateRule={...rule,title:lateTurnChecks.fi[key]}
      const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,checkAt(onset),'turnObservation',lateRule,3)
      expect(feedback.tick).toBe(onset)
      expect(faultFrames[onset].gaze).toBe(missed+'-'+side)
      expect(faultFrames[exit-1].events).toEqual([])
      expect(faultFrames[exit].events[0]).toMatchObject({tick:onset,checkedAt:onset,side,missed,street:'Torikatu'})
      expect(cleanFrames[exit].turnObservation?.demonstrated).toBe(true)
      for(const lang of languages) {
        expect(eventsFor(faultFrames[exit],lang)[0]).toMatchObject({
          practiceId:side==='left' ? leftTurn.scenarios.standard.id : cycleTurn.scenarios.standard.id,
          title:lateTurnChecks[lang][key]+' · Torikatu',tip:expect.stringContaining(turnCheckTiming(0,lang)),
        })
        expect(assess(cleanFrames.at(-1)!,lang).scores.some(r=>r.strength?.includes(freeTurnObservationText[lang].strength))).toBe(true)
      }
    })
  }

  it(side+' turn · remembers each first late glance through the exit, ignoring the opposite side and later checks',()=>{
    const yaw=side==='right' ? 125 : -125
    const drive=freeRoute(side,1000,t=>{
      if(t===onset) return {head:{yaw:-yaw,pitch:0},check:undefined}
      if(t===onset+1 || t===onset+6) return {head:{yaw,pitch:0},check:undefined}
      return {check:t===exit ? (side==='left' ? 'mirror-center' : 'mirror-right') : undefined}
    })
    const frames=replayDrive(drive)
    expect(frames[onset].turnObservation?.bend?.late).toBeUndefined()
    expect(frames[exit-1].turnObservation?.bend?.late).toEqual({shoulder:onset+1})
    expect(frames[exit].events).toMatchObject([
      {tick:onset,missed:'mirror',checkedAt:exit},{tick:onset,missed:'shoulder',checkedAt:onset+1},
    ])
    for(const lang of languages) {
      const [mirror,shoulder]=eventsFor(drive.state,lang)
      expect(mirror.tip).toContain(turnCheckTiming((exit-onset)/HZ,lang))
      expect(shoulder.tip).toContain(turnCheckTiming(1/HZ,lang))
    }
    const after=freeRoute(side,1000,t=>({check:t===exit+1 ? `shoulder-${side}` : undefined}))
    expect(after.state.events[1]).toMatchObject({tick:onset,missed:'shoulder'})
    expect(after.state.events[1]).not.toHaveProperty('checkedAt')
  })

  for(const fault of ['late','missing','wrong','cancelled'] as const) {
    it(side+' turn · isolates a '+fault+' signal from observation faults',()=>{
      const first=onset-HZ/2
      const clean=freeRoute(side,1000,t=>({signal:t===first ? side : undefined}))
      const bad=freeRoute(side,1000,t=>{
        if(fault==='late') return {signal:t===first+1 ? side : undefined}
        if(fault==='cancelled' && t===onset+5) return {signal:'off'}
        const signal=fault==='wrong' ? (side==='left' ? 'right' : 'left') : fault==='missing' ? undefined : side
        return {signal:t===first ? signal : undefined}
      })
      const rule={...signposted.rules.signal,title:freeSignalText.fi[fault]}
      const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,'signal',rule,3)
      expect(cleanFrames[onset].turnSignals?.since).toBe(first)
      expect(cleanFrames[exit].turnSignals?.demonstrated).toBe(true)
      expect(feedback.tick).toBe(exit)
      const changedAt=fault==='late' ? first+1 : fault==='cancelled' ? onset+5 : first
      const timing={started:onset,side,...(fault!=='missing' && {changedAt})}
      expect(faultFrames[exit].events[0]).toMatchObject({signalFault:fault,timing})
      for(const lang of languages) expect(eventsFor(bad.state,lang)[0]).toMatchObject({
        title:freeSignalText[lang][fault]+' · Torikatu',practiceId:signposted.scenarios.koskela.id,
      })
    })
  }

  for(const early of [true,false]) {
    it(side+' turn · braking one tick too '+(early?'early':'late')+' misses the STOP window',()=>{
      const brake=early ? firstStop : lastStop
      const clean=torikatu(side,brake),bad=torikatu(side,brake+(early?-1:1))
      const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,'stop',junctionRules.stop,2)
      const stopped=cleanFrames.find(f=>f.stop!.stopped)!
      expect(gap(stopped)).toBeGreaterThanOrEqual(0)
      expect(gap(stopped)).toBeLessThanOrEqual(2)
      expect(stopped.speed).toBe(0)
      expect(clean.state.stop?.demonstrated).toBe(true)
      const halted=faultFrames.find(f=>f.tick>1000 && !f.speed)!
      expect(early ? gap(halted)>2 : gap(halted)<0).toBe(true)
      expect(gap(faultFrames[feedback.tick-1])).toBeGreaterThanOrEqual(0)
      expect(gap(faultFrames[feedback.tick])).toBeLessThan(0)
      expect(freeLanes[halted.lane].to.id).toBe(side==='left'?'west':'east')
      for(const lang of languages) expect(eventsFor(bad.state,lang)[0]).toMatchObject({tick:feedback.tick,practiceId:junctions.stop.id})
    })
  }
}

const leave=(tick:number)=>torikatu('right',1695,tick,tick+225)
it('Torikatu · a full stop does not excuse forcing cross traffic to brake',()=>{
  const {cleanFrames,faultFrames,feedback}=checkRulePair(leave(4050),leave(4051),'stopYield',
    {...junctionRules.yield,section:junctionRules.yield.sections.B6},2)
  expect(cleanFrames[4049]).toEqual(faultFrames[4049])
  expect(faultFrames[feedback.tick].stop!.demonstrated).toBe(true)
  expect(faultFrames[feedback.tick-1].neighbour!.forced).toBe(false)
  expect(faultFrames[feedback.tick].neighbour).toMatchObject({forced:true,braking:true})
  expect(cleanFrames.every(f=>!f.neighbour!.forced)).toBe(true)
})

it('Torikatu · one more tick at the STOP line clears a near miss',()=>{
  const {faultFrames,feedback}=checkRulePair(leave(4199),leave(4198),'carNearMiss',
    {...junctionRules.nearMiss,...freeCarPassText.fi},1)
  const closest=faultFrames[feedback.tick]
  expect(closest.events).toEqual([])
  expect(closest.stop?.demonstrated).toBe(true)
  expect(faultFrames.at(-1)!.events[0]).toMatchObject({actor:'torikatu',closePass:{gap:expect.closeTo(.491,3)}})
  expect(feedback.tip).toContain('49 cm')
})

for(const [key,direction,pulse] of [['lane',-1,46],['edge',1,32]] as const) {
  it('Keskuskatu · '+key+' feedback applies on a straight road',()=>{
    const swerve=(n:number)=>freeRoute(undefined,620,t=>({steer:t<280 ? 0 : t<280+n ? direction : t<280+2*n ? -direction : 0}))
    const clean=swerve(pulse-1),bad=swerve(pulse)
    const {faultFrames,feedback}=checkRulePair(clean,bad,key,{...signposted.rules[key],tip:freePositionTips.fi[key]},2)
    if(key==='lane') {
      expect(faultFrames[feedback.tick-1].wrongLane).toBe(HZ-1)
      const frame=faultFrames[feedback.tick]
      expect(frame.wrongLane).toBe(HZ)
      expect(frame.events[0]).toMatchObject({over:-frame.x})
      expect(feedback.tip).toContain((-frame.x).toLocaleString('fi',{maximumFractionDigits:1})+' m')
    } else expect(bad.state.outcome).toBe('off-route')
    for(const lang of languages) {
      const event=eventsFor(bad.state,lang)[0]
      expect(event.tip).toContain(freePositionTips[lang][key])
      expect(event.lawCheckedOn).toBe(key==='lane' ? '2026-12-19' : undefined)
    }
  })
}
