import {beforeAll,expect,it} from 'vitest'
import {queueDistance,stationCarLabels,stationWalkText} from '../src/content/kamppi-station'
import {assess} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {type KamppiState} from '../src/sim/kamppi'
import {newRecording,reconstruct} from '../src/sim/replay'
import {HZ} from '../src/sim/vehicle'
import {kamppiGuide,stationLine} from '../src/view/kamppi-guide'
import {stationFraming} from '../src/view/world-views'
import {clearanceDrive,stationDrive} from './kamppi-controller'

beforeAll(prepareCollisions)
function replay({state,inputs}:ReturnType<typeof stationDrive>) {
  const frames=reconstruct({...newRecording(85,state.scenarioId),inputs}) as KamppiState[]
  const guide=kamppiGuide(frames,'en',inputs)!
  return {frames,guide}
}

it('keeps both cars in the overhead view through a pass on wide and narrow screens',()=>{
  const {frames}=replay(stationDrive({change:true}))
  let samples=0
  for(const frame of frames.filter(s=>s.tick%30===0)) {
    const other=frame.traffic![0]
    if(Math.hypot(frame.x-other.x,frame.z-other.z)>38) continue
    for(const aspect of [.6,1.7]) {
      const {x,z,height}=stationFraming(frame,aspect,51)!
      const half=height*Math.tan(51*Math.PI/360)
      for(const car of [frame,other]) {
        expect(Math.abs(car.x-x)+2.4).toBeLessThan(half*aspect)
        expect(Math.abs(car.z-z)+2.4).toBeLessThan(half)
      }
      samples++
    }
  }
  expect(samples).toBeGreaterThan(50)
})

it.each([false,true])('shows the crossed line before advancing to the next (ignore signals = %s)',ignoreLights=>{
  const {frames,guide}=replay(stationDrive({ignoreLights}))
  const lines=guide.timeline.filter(m=>m.key.startsWith('line-'))
  expect(lines).toHaveLength(3)
  for(const [index,{tick}] of lines.entries()) {
    const current=frames[tick],line=stationLine(current)!
    expect(current.nextLight).toBe(index+1)
    expect(line).toMatchObject({index,phase:ignoreLights?'red':'green'})
    expect(stationLine(frames[tick-1])!.remaining).toBeGreaterThan(0)
    expect(line.remaining).toBeLessThanOrEqual(0)
    expect(stationLine(frames[tick+1])?.index).toBe(index===2?undefined:index+1)
    expect(guide.describe(current).reading).toContain('Front crossed the line')
  }
})

it('shows the short headway from onset through the graded frame and keeps contact separate',()=>{
  const drive=stationDrive({queue:true,ignoreQueue:true})
  const {frames,guide}=replay(drive)
  const [gap,contact]=assess(drive.state,'en').events
  expect(guide.timeline.find(m=>m.key.startsWith('short-'))!.tick).toBe(gap.tick-HZ+1)
  expect(guide.describe(frames[gap.tick]).reading).toContain('Gap below 2 s · 1 s')
  for(const event of [gap,contact]) expect(guide.describe(frames[event.tick]).message).toContain(event.tip)
  expect(queueDistance({metres:10,seconds:1.999},'fi')).toContain('(< 2 s)')
  expect(queueDistance({metres:10,seconds:2},'fi')).toContain('(2,0 s)')
})

it('links the two completed close passes to their own earlier frames',async()=>{
  const drive=await clearanceDrive()
  const {frames,guide}=replay(drive)
  for(const event of drive.state.events) if(event.rule==='carNearMiss') {
    const frame=frames[event.tick]
    expect(frame.events).not.toContainEqual(event)
    expect(guide.describe(frame).reading).toContain(stationCarLabels.en[event.carIndex]+' · Clearance')
    expect(guide.timeline).toContainEqual(expect.objectContaining({tick:event.tick,view:'above'}))
  }
})

it('keeps the walker warning when the vehicle signal changes to green',()=>{
  const drive=stationDrive({walk:true})
  const {frames}=replay(drive)
  const tick=drive.state.pedestrians![0].calledAt!+10*HZ
  for(const lang of ['fi','sv','en'] as const) {
    const guide=kamppiGuide(frames,lang,drive.inputs)!
    expect(guide.describe(frames[tick]).message).toBe(stationWalkText[lang].green)
    expect(guide.timeline.filter(m=>m.tick===tick).map(m=>m.key.split('-')[0])).toEqual(['light','walk'])
  }
})

it('separates the lane change from the fork and reports late and stale checks on the recorded attempt',()=>{
  const drive=stationDrive({change:true})
  const {frames,guide}=replay(drive)
  const first=frames.find(f=>f.change?.phase==='changing')!
  const fork=frames.find(f=>f.passedFork)!
  expect(guide.checks.map(m=>'tick' in m && m.tick)).toEqual([
    first.change!.mirror,first.change!.shoulder,first.signalSince,fork.signalSince,
  ])
  const inputs=drive.inputs.map((input,i)=>i<126 ? input :
    {...input,check:undefined,signal:i===first.tick-1?'right' as const:undefined})
  const late=replay({...drive,inputs})
  expect(late.guide.checks.slice(0,2).every(m=>m.label.includes('Too early'))).toBe(true)
  expect(late.guide.checks[2].label).toContain('Too late')
  expect(late.guide.checks[3]).toMatchObject({key:'fork-signal',missing:'Missing'})
})
