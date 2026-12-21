import {beforeAll,expect,it} from 'vitest'
import {prepareCollisions} from '../src/sim/collisions'
import {signposted,startSignposted,stepSignposted} from '../src/sim/signposted'
import {neutral} from '../src/sim/vehicle'
import {defaultLabel} from '../src/controls/bindings'
import {signedPreparation} from '../src/view/signposted-practice'
import {signpostedGuide} from '../src/view/signposted-guide'
import {signedDrive} from './signposted-driver'
import {replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

it('keeps the route independent of the destination and checks only the side the learner signals',()=>{
  const approach={...startSignposted(signposted.scenarios.koskela),z:34,speed:5}
  const cue=(s:typeof approach)=>signedPreparation(s,action=>'@'+action,'en')
  expect(cue({...approach,z:40.1})).toBeUndefined()
  expect(cue(approach)).toContain('left @signalLeft, right @signalRight')
  const right={...approach,signal:'right' as const}
  expect(cue(right)).toContain('right mirror (@mirror-right)')
  expect(cue({...right,destination:'Kumpula'})).toBe(cue(right))
  const centre=stepSignposted(right,{...neutral,check:'mirror-center'})
  expect(cue(centre)).toBe(cue(right))
  expect(cue({...centre,signal:'left'})).toContain('left shoulder (@shoulder-left)')
  const mirror=stepSignposted(centre,{...neutral,check:'mirror-right'})
  expect(cue(mirror)).toContain('right shoulder (@shoulder-right)')
  const both=stepSignposted(mirror,{...neutral,head:{yaw:115,pitch:0}})
  expect(cue(both)).toMatch(/clear/)
  expect(cue({...right,speed:15})).toContain('@brake')
  expect(cue({...right,z:10})).toBe(cue(both))
  expect(cue({...right,turning:true})).toBeUndefined()
  expect(cue({...right,hazardsSince:4})).toContain('@hazardLights')
  expect(signedPreparation(right,defaultLabel,'fi')).toContain('oikea sivupeili')
  expect(signedPreparation(right,defaultLabel,'sv')).toContain('höger sidospegel')
})

it('ignores a held glance from before the sign became available',()=>{
  const s={...startSignposted(signposted.scenarios.koskela),z:90.3}
  const input={...neutral,check:'mirror-right' as const}
  const held=stepSignposted(stepSignposted(s,input),input)
  expect(held.z).toBeLessThan(90)
  expect(held.checks).toBeUndefined()
  expect(stepSignposted(stepSignposted(held,neutral),input).checks).toEqual({'mirror-right':4})
})

it('uses the last uninterrupted signal and latest matching gaze before the actual turn, even on a wrong road',()=>{
  const options={wrongAt:1,exit:'koskela',indicate:false}
  const baseline=signedDrive('rantala',options)
  const tick=baseline.state.events.find(e=>e.rule==='signal')!.tick
  const drive=signedDrive('rantala',{...options,change:(s,i)=>{
    const remaining=tick-s.tick-1
    if(remaining===140 || remaining===60)i.signal='left'
    if(remaining===100)i.signal='off'
    if(remaining===110)i.check='mirror-left'
    if(remaining===90)i.check='mirror-center'
    if(remaining===30)i.check='shoulder-right'
    if(remaining===0 || remaining===-6)i.check='shoulder-left'
  }})
  expect(drive.state.events.map(e=>e.rule)).toEqual(['direction'])
  const frames=replayDrive(drive)
  const guide=signpostedGuide(frames,'en',drive.record.inputs)!
  expect(guide.describe(frames[tick-1]).reading).not.toContain('Before the turn')
  const reading=guide.describe(frames[tick]).reading
  expect(reading).toContain('Left indicator on · 1 s')
  expect(reading).toContain('Interior mirror · 1.5 s')
  expect(reading).toContain('Shoulder check · No check recorded')
  expect(guide.checks).toMatchObject([{key:'mirror-1',tick:tick-90}])
  expect(guide.describe(drive.state).reading).toContain('Shoulder check · No check recorded')
})

it('starts fresh for each diversion junction, including consecutive left turns',()=>{
  const baseline=signedDrive('detour')
  const base=signpostedGuide(replayDrive(baseline),'en',baseline.record.inputs)!
  const turns=base.timeline.filter(m=>m.key.startsWith('turn-')).map(m=>m.tick)
  expect(turns).toHaveLength(4)
  const drive=signedDrive('detour',{change:(s,i)=>{
    if(s.tick===turns[1]-121)i.check='mirror-left'
    if(s.tick===turns[1]-46)i.head={yaw:-120,pitch:0}
  }})
  const frames=replayDrive(drive)
  expect(drive.state.events).toEqual([])
  for(const lang of ['fi','sv','en'] as const) {
    const guide=signpostedGuide(frames,lang,drive.record.inputs)!
    expect(guide.checks.map(c=>[c.key,c.tick])).toEqual([['mirror-1',turns[1]-120],['shoulder-1',turns[1]-45]])
    const label=lang==='en'?'0.75 s':'0,75 s'
    expect(guide.describe(frames[turns[1]]).reading).toContain(label)
    expect(guide.describe(frames[turns[2]]).reading).not.toContain(label)
    expect(guide.describe(frames[turns[2]]).reading).toContain({fi:'Ei havaintoa',sv:'Ingen kontroll registrerad',en:'No check recorded'}[lang])
  }
})
