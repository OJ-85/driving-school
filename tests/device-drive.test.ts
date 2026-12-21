import {beforeAll,expect,it} from 'vitest'
import {checkDrive,drives} from '../scripts/gpu-budget'
import {browserVersion,deviceDrive,measureDrive,mirrors,qualities,routes} from '../src/performance/drive'
import {prepareCollisions} from '../src/sim/collisions'
import {visibleOncoming} from '../src/sim/exam-route'
import {examStagesFor} from '../src/learning/exam'

beforeAll(prepareCollisions)

it('keeps Windows WebKit separate from Safari and omits the rest of the user agent',()=>{
  const agent='Mozilla/5.0 (device) AppleWebKit/605.1.15 Version/26.6 Safari/605.1.15'
  expect(browserVersion(agent,'Win32')).toBe('Windows WebKit/26.6')
  expect(browserVersion(agent,'MacIntel')).toBe('Safari/26.6')
  expect(browserVersion(agent,'Linux')).toBe('WebKit/26.6')
  expect(browserVersion('device Chrome/158.0.0.0 Edg/159.1','Win32')).toBe('Edg/159.1')
  expect(browserVersion('device Chrome/158.0.0.0','Linux')).toBe('Chrome/158.0.0.0')
  expect(browserVersion('device Firefox/155.0','Win32')).toBe('Firefox/155.0')
  expect(browserVersion('device','Win32')).toBe('unknown')
})
it.each(routes)('measures a complete moving %s sample at both mirror settings',route=>{
  const duration=route==='exam'?20:5
  const ticks=duration*60
  const samples=qualities.map(quality=>{
    const drive=deviceDrive(route)
    let step=drive.advance(0)
    while(!step.ready && step.state.tick<300) step=drive.advance(1000/60)
    expect(step.ready).toBe(true)
    const start=step.state
    const meter=measureDrive(route,quality,'Intel UHD Graphics',start,500)
    for(let i=1;i<=ticks;i++) {
      step=drive.advance(1000/60)
      const now=500+i*1000/60
      if(i%(quality==='standard'?3:6)===0) for(const mirror of mirrors) meter.mirror(mirror,now)
      expect(meter.frame(step.state,now,3)).toBe(i===ticks)
    }
    const result=meter.result(step.state,[1280,720],true,false)
    expect(step.state.tick-start.tick).toBe(ticks)
    expect(result.seconds).toEqual(Array(duration).fill(60))
    expect(result.minimumKmh).toBeGreaterThan(0)
    expect(result.metres).toBeGreaterThan(5)
    expect(result.fps).toBe(60)
    expect(result.mirrorUpdates).toEqual(Array(3).fill(duration*(quality==='standard'?20:10)))
    if(route==='school') expect(result.schoolLimits).toEqual([40,30])
    if(route==='exam') {
      expect(drive.exercise).toBe(examStagesFor('short')[1].id)
      if(start.world!=='exam-road' || step.state.world!=='exam-road') throw Error('Expected the exam road')
      expect(visibleOncoming(start)[0].at).toBeGreaterThan(start.distance)
      expect(visibleOncoming(step.state)[0].at).toBeLessThan(step.state.distance)
      expect(step.state.events).toEqual([])
      expect(result.exam).toEqual({active:true,stage:'2/2',street:'Koivukatu',from:8,to:97,metOncoming:true})
      expect(result.metres).toBe(89)
    } else expect(result.exam).toBeUndefined()
    return result
  })
  expect(checkDrive(samples,drives[route])).toEqual([])
})

it('does not count a different car behind the driver as the measured meeting',()=>{
  const drive=deviceDrive('exam')
  const start=drive.advance(0).state
  if(start.world!=='exam-road') throw Error('Expected the exam road')
  const meter=measureDrive('exam','standard','Intel UHD Graphics',start,0)
  // At this later tick the next car in the stream has already passed.
  const another={...start,tick:60*80,distance:97}
  expect(visibleOncoming(another)[0].at).toBeLessThan(another.distance)
  meter.frame(another,20000,3)
  expect(meter.result(another,[1280,720],true,false).exam?.metOncoming).toBe(false)
})

it('rejects a sample that leaves the exam road even for a single frame',()=>{
  const other=deviceDrive('rural').advance(100).state
  const samples=qualities.map(quality=>{
    const drive=deviceDrive('exam')
    let step=drive.advance(0)
    while(!step.ready && step.state.tick<300) step=drive.advance(100)
    const meter=measureDrive('exam',quality,'Intel UHD Graphics',step.state,0)
    for(let i=1;i<=600;i++) {
      step=drive.advance(1000/30)
      const time=i*1000/30
      if(i%3===0) for(const mirror of mirrors) meter.mirror(mirror,time)
      meter.frame(i===300?other:step.state,time,3)
    }
    return meter.result(step.state,[1280,720],true,false)
  })
  expect(checkDrive(samples,drives.exam)).toEqual(qualities.map(q=>
    drives.exam+' · '+q+' · Expected the active residential stage of the short exam'))
})

it('accepts exactly 30 completed frames per second without counting the warm-up frame',()=>{
  const samples=qualities.map(quality=>{
    const drive=deviceDrive('school'),start=drive.advance(0).state
    const meter=measureDrive('school',quality,'Intel UHD Graphics',start,0)
    let state=start
    for(let i=1;i<=150;i++) {
      state=drive.advance(1000/30).state
      const time=i*1000/30
      if(i%3===0) for(const mirror of mirrors) meter.mirror(mirror,time)
      meter.frame(state,time,3)
    }
    const sample=meter.result(state,[1280,720],true,false)
    expect(sample.seconds).toEqual([30,30,30,30,30])
    expect(sample.mirrorSeconds[0]).toEqual([10,10,10,10,10])
    return sample
  })
  expect(checkDrive(samples,drives.school)).toEqual([])
})

it('rejects a stalled second, hidden mirror, missing updates and unverified adapter',()=>{
  const drive=deviceDrive('school'),start=drive.advance(0).state
  const samples=qualities.map(quality=>{
    const meter=measureDrive('school',quality,'unknown',start,0)
    for(let i=0;i<500;i++) {
      if(i>=100 && i<200) continue
      meter.mirror('mirror-left',(i+1)*10)
      meter.frame(start,(i+1)*10,i===300?2:3)
    }
    const result=meter.result(start,[1280,720],true,false)
    expect(result.fps).toBeGreaterThan(60)
    expect(result.visibleMirrors).toBe(2)
    expect(result.seconds).toEqual([100,0,100,100,100])
    expect(result.mirrorUpdates).toEqual([400,0,0])
    return result
  })
  const errors=checkDrive(samples,drives.school).join(' ')
  for(const error of ['Integrated GPU unverified','Three updating mirrors','Below 30 fps','School zone entry missing'])
    expect(errors).toContain(error)
})
