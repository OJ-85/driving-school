import {beforeAll,expect,it} from 'vitest'
import {freeGuideText} from '../src/content/free-guide-text'
import {freeCrossing,freeCycleCrossing,freeDriveId,freeSignalText} from '../src/content/free-driving'
import {neutral} from '../src/sim/vehicle'
import {cycleCrossingId,unsignedCycleId} from '../src/content/cycle-crossing-practice'
import {eventsFor} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {type FreeDriveState} from '../src/sim/free-driving'
import {newRecording,reconstruct} from '../src/sim/replay'
import {freeDriveGuide} from '../src/view/free-drive-guide'
import {freeTrafficTraces} from '../src/view/free-traffic-traces'
import {freeRoute,torikatu} from './free-route'
import {replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

it('distinguishes changing the destination from missing a turn, even on the exit tick',()=>{
  const {record}=freeRoute(undefined,1050)
  record.freeDestination='library'
  const original=reconstruct(record) as FreeDriveState[]
  const exit=original.findIndex(f=>f.lane!==original[0].lane)
  expect(exit).toBeGreaterThan(0)
  record.inputs[exit-1]={...record.inputs[exit-1],navigate:'park'}
  record.inputs[exit]={...record.inputs[exit],navigate:'none'}
  record.inputs[exit+1]={...record.inputs[exit+1],navigate:'none'}
  const frames=reconstruct(record) as FreeDriveState[]
  for(const language of ['fi','sv','en'] as const) {
    const guide=freeDriveGuide(frames,language,record.inputs)!
    const changes=guide.observations.filter(m=>m.label.includes(freeGuideText[language].destinationChanged))
    expect(changes.map(m=>m.tick)).toEqual([exit,exit+1])
    expect(guide.timeline.some(m=>m.label.includes(freeGuideText[language].rerouted))).toBe(false)
  }
  const guide=freeDriveGuide(frames,'en',record.inputs)!
  expect(guide.describe(frames[exit]).reading).toContain('Library → Park')
  expect(guide.describe(frames[exit+1]).reading).toContain('Park → No directions')
  expect(guide.describe(frames[exit-1]).reading).not.toContain('→')
})

it('explains an alternate exit without changing the assessed events or duplicating a turn button',()=>{
  for(const side of ['right',undefined] as const) {
    const {record,state}=freeRoute(side,1200)
    record.freeDestination='library'
    const frames=reconstruct(record) as FreeDriveState[]
    const exit=frames.findIndex(f=>f.lane!==frames[0].lane)
    expect(exit).toBeGreaterThan(0)
    expect(frames.at(-1)!.events).toEqual(state.events)
    for(const language of ['fi','sv','en'] as const) {
      const guide=freeDriveGuide(frames,language,record.inputs)!,text=freeGuideText[language]
      const changes=guide.observations.filter(m=>m.key.startsWith('reroute-'))
      expect(changes.map(m=>m.tick)).toEqual([exit])
      const buttons=guide.timeline.filter(m=>m.tick===exit)
      expect(buttons).toHaveLength(1)
      expect(buttons[0].label).toContain(text.rerouted)
      // The navigator can switch lanes before the steering has straightened.
      if(side) expect(guide.timeline.filter(m=>m.label.includes(text.exit)).map(m=>m.tick)).toEqual([861])
      const {reading,message}=guide.describe(frames[exit])
      expect(reading).toContain(text.suggested+' · '+text.left+' · Torikatu')
      expect(reading).toContain(text.chosen+' · '+(side ? text.right+' · Torikatu' : text.ahead+' · Keskuskatu'))
      expect(reading+message).toContain((side ? 'Puisto' : 'Kirjasto')+(language==='fi' ? 'kadulle' : 'katu'))
      if(side) expect(message).toBe(text.check)
      expect(guide.describe(frames[exit+179]).reading).toContain(text.suggested)
      for(const tick of [exit-1,exit+180]) expect(guide.describe(frames[tick]).reading).not.toContain(text.suggested)
    }
  }
})

it('omits route changes with guidance off, on the planned exit and after arrival',()=>{
  const {record}=freeRoute('right',1000)
  for(const destination of ['none','park','library'] as const) {
    record.freeDestination=destination
    const frames=reconstruct(record) as FreeDriveState[]
    if(destination==='library') for(const frame of frames) frame.arrived=true
    const guide=freeDriveGuide(frames,'en',record.inputs)!
    expect(guide.observations.some(m=>m.key.startsWith('reroute-'))).toBe(false)
  }
})

for(const [side,onset,exit,brake] of [['right',792,861,1695],['left',843,964,1810]] as const) {
  it(side+' · shows the confirmed exit and the stop, restart and crossing in order',()=>{
    const drive=torikatu(side,brake),frames=replayDrive(drive)
    for(const lang of ['fi','sv','en'] as const) {
      const guide=freeDriveGuide(frames,lang,drive.record.inputs)!,text=freeGuideText[lang]
      const at=(key:string)=>guide.timeline.find(m=>m.key.startsWith(key+'-'))!.tick
      expect(at('turn')).toBe(onset)
      expect(at('exit')).toBe(exit)
      expect(guide.describe(frames[onset]).reading).toContain(text.shoulder+' · '+text.yes)
      expect(at('brake')).toBe(brake)
      expect(guide.describe(frames[brake]).message).toBe(text.stop)
      expect(at('halt')).toBe(frames.find(f=>f.stop!.stopped)!.tick)
      expect(at('halt')).toBeLessThan(at('move'))
      expect(at('move')).toBeLessThan(at('line'))
      expect(guide.describe(frames[at('halt')]).message).toBe(text.yield)
      expect(guide.describe(frames[at('line')]).reading).toContain(text.after)
      expect(guide.observations.filter(m=>m.key.startsWith('limit-')).map(m=>m.label)).toEqual([
        text.limit+' · 40 km/h',text.limit+' · 30 km/h',
      ])
    }
  })
}

it.each([
  [813,'left',undefined,'0.5 s before',undefined],
  [814,'left',undefined,'0.48 s before','late'],
  [843,'left',undefined,'as the turn began','late'],
  [858,'left',undefined,'0.25 s after','late'],
  [858,'right','left','You signalled right and turned left.','wrong'],
  [858,'off','left','went off 0.25 s after','cancelled'],
] as const)('compares the turn with the signal change at %i to %s, including a later correction',(at,signal,early,evidence,fault)=>{
  const drive=freeRoute('left',1000,t=>({signal:t===at ? signal : t===700 ? early : t===870 && early ? 'left' : undefined}))
  const frames=replayDrive(drive)
  expect(frames[964].events.map(e=>e.rule)).toEqual(fault ? ['signal'] : [])
  for(const lang of ['fi','sv','en'] as const) {
    const guide=freeDriveGuide(frames,lang,drive.record.inputs)!
    const reading=guide.describe(frames[at]).reading
    const turn=guide.describe(frames[843]).reading
    if(lang==='en') {
      expect(reading).toContain(evidence)
      expect(turn).toContain(evidence)
    }
    const buttons=guide.timeline.filter(m=>m.tick===at)
    expect(buttons).toHaveLength(1)
    if(fault) {
      expect(buttons[0].label).toContain(freeSignalText[lang][fault])
      const tip=guide.describe(frames[964]).message
      expect(tip).toBe(eventsFor(drive.state,lang)[0].tip)
      const detail=tip.split('. ')[0]
      expect(reading).toContain(detail)
      expect(turn).toContain(detail)
      expect(guide.describe(frames[870]).reading).not.toContain(detail)
    }
  }
})

it('preserves version 83 turn observations and the original signal advice from the saved exit',()=>{
  const drive=freeRoute('right',1000,t=>({signal:t===820?'right':undefined,check:t===793?'mirror-right':undefined}))
  const frames=reconstruct({...drive.record,version:83}) as FreeDriveState[]
  const guide=freeDriveGuide(frames,'en',drive.record.inputs)!
  expect(guide.describe(frames[792]).reading).toContain('Mirror · too late')
  expect(guide.describe(frames[820]).reading).not.toContain('0.47 s')
  expect(guide.describe(frames[861]).message).toBe('Signal before turning and keep the indicator on through the turn.')
  expect(frames[861].events.find(e=>e.rule==='signal')).not.toHaveProperty('timing')
})

it('distinguishes a late mirror from a missing shoulder check at one turn and preserves the version 66 report',()=>{
  const drive=freeRoute('right',1000,t=>({check:t===793?'mirror-right':undefined}))
  const frames=replayDrive(drive),guide=freeDriveGuide(frames,'en',drive.record.inputs)!
  expect(frames[792].events).toEqual([])
  const buttons=guide.timeline.filter(m=>m.tick===792)
  expect(buttons).toHaveLength(1)
  expect(buttons[0].label).toContain('Mirror checked too late')
  expect(buttons[0].label).toContain('Right blind spot check missed')
  expect(buttons[0].label.match(/Torikatu/g)).toHaveLength(1)
  const report=guide.describe(frames[793])
  expect(report.reading).toContain('Mirror · too late')
  expect(guide.timeline.find(m=>m.tick===793)?.label).toContain('too late')
  expect(report.message).toContain('0.02 s after the turn began')
  expect(report.reading).toContain('Blind spot · missed')
  expect(guide.describe(frames[792]).message).toBe(eventsFor(drive.state,'en').map(e=>e.tip).join(' '))
  const legacy=reconstruct({...drive.record,version:66}) as FreeDriveState[]
  const old=freeDriveGuide(legacy,'en',drive.record.inputs)!
  expect(old.timeline.find(m=>m.tick===792)?.label).toContain('Right mirror check missed')
  expect(old.describe(legacy[793]).reading).toContain('Mirror · missed')
  expect(old.describe(legacy[793]).message).not.toContain('0.02 s')
})

it.each([1684,1708])('locates the actual halt when braking at %i misses the window',brake=>{
  const drive=torikatu('right',brake),frames=replayDrive(drive)
  const guide=freeDriveGuide(frames,'en',drive.record.inputs)!
  const halt=guide.timeline.find(m=>m.key.startsWith('outside-'))!
  const line=guide.timeline.find(m=>m.key.startsWith('line-'))!
  expect(frames[halt.tick].speed).toBe(0)
  expect(halt.tick<line.tick).toBe(brake===1684)
  expect(line.tick).toBe(drive.state.eventTick)
  expect(line.label).toBe(eventsFor(drive.state,'en')[0].title)
  expect(guide.describe(frames[halt.tick]).reading).toContain(brake===1684?'to STOP line':'past line')
})

it.each(['walker','bike'])('tracks the %s through contact in busy traffic without continuing past impact',actor=>{
  const record=newRecording(85,freeDriveId,'busy')
  const bike=actor==='bike'
  for(let t=1;t<=2600;t++) {
    const brake=bike && t>=1190 && t<=1810
    record.inputs.push({...neutral,gas:!brake && t>240 && (t<445 || t%100<18 || t>1810 && t<1938),brake})
  }
  const frames=reconstruct(record) as FreeDriveState[],end=frames.at(-1)!
  expect(end.outcome).toBe('collision')
  const guide=freeDriveGuide(frames,'en',record.inputs)!
  const start=guide.timeline.find(m=>m.key.startsWith(actor+'-'))!.tick
  expect(start).toBe(frames.find(f=>bike ? f.cyclist!.started : f.walker!.started)!.tick)
  const traffic=freeTrafficTraces(frames)(end)
  expect(traffic.past.length).toBeGreaterThan(0)
  expect(traffic.past.every(p=>p.z===(bike?freeCycleCrossing.z:freeCrossing.z))).toBe(true)
  expect(traffic.future).toEqual([])
  expect(guide.describe(end).message).toContain(eventsFor(end,'en').at(-1)!.tip)
})

it('follows the car at the closest recorded clearance, including the original event time',()=>{
  const drive=torikatu('right',1695,4198,4423),frames=replayDrive(drive)
  const guide=freeDriveGuide(frames,'en',drive.record.inputs)!
  const tick=guide.timeline.find(m=>m.key.startsWith('carNearMiss-'))!.tick
  expect(frames[tick].events).toEqual([])
  expect(guide.describe(frames[tick]).message).toContain('49 cm')
  const traffic=freeTrafficTraces(frames)
  expect(traffic(frames[tick]).past[0]).toMatchObject({x:frames[tick-240].neighbour!.x,z:frames[tick-240].neighbour!.z})
  expect(traffic(frames.at(-1)!).future).toEqual([])
})

it('omits unsupported observations, changing speed signs and STOP lines in older drives',()=>{
  const {record}=torikatu('right',1708)
  const frames=reconstruct({...record,version:21}) as FreeDriveState[]
  const guide=freeDriveGuide(frames,'en',record.inputs)!
  expect(guide.timeline.some(m=>/^(turn|exit|limit|halt|line)-/.test(m.key))).toBe(false)
  expect(guide.describe(frames[1748]).reading).toBe('Torikatu · 30 km/h')
  expect(freeTrafficTraces(frames)(frames[792])).toEqual({past:[],future:[]})
})

it('omits a steering correction and leaves the cycle path exercises to their own guide',()=>{
  const drive=freeRoute(undefined,1000,t=>({steer:t>=720&&t<756 ? t<738 ? 1 : -1 : 0}))
  const frames=replayDrive(drive)
  expect(frames.some(f=>f.turnObservation?.bend)).toBe(true)
  expect(freeDriveGuide(frames,'fi',drive.record.inputs)!.timeline.some(m=>m.key.startsWith('turn-'))).toBe(false)
  for(const id of [cycleCrossingId,unsignedCycleId]) expect(freeDriveGuide(reconstruct(newRecording(85,id)),'fi',[])).toBeUndefined()
})
