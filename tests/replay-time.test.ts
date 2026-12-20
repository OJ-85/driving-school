import {expect,it} from 'vitest'
import {minuteTicks,ReplayCursor,replayTime,timelineClock} from '../src/view/replay-time'

it('plays the five seconds before the exact frame, including after a pause and speed change',()=>{
  const cursor=new ReplayCursor(112793)
  cursor.seek(100037)
  cursor.leadUp()
  expect(cursor.tick).toBe(99737)
  cursor.advance(3/60,0.25)
  expect(cursor.tick).toBe(99737)
  cursor.advance(1/60,0.25)
  expect(cursor.tick).toBe(99738)
  cursor.pause()
  cursor.advance(4,1)
  expect(cursor.tick).toBe(99738)
  expect(cursor.target).toBe(100037)
  cursor.toggle()
  cursor.advance(2,2)
  expect(cursor.tick).toBe(99978)
  cursor.advance(0.5,2)
  expect(cursor.tick).toBe(100037)
  expect(cursor.playing).toBe(false)
  expect(cursor.target).toBeUndefined()
  cursor.toggle()
  cursor.advance(1,0.5)
  expect(cursor.tick).toBe(100067)
})

it('limits the lead-up to the recorded frames and can return immediately',()=>{
  const cursor=new ReplayCursor(217)
  cursor.leadUp()
  expect(cursor.playing).toBe(false)
  cursor.seek(217)
  cursor.leadUp()
  expect(cursor.tick).toBe(0)
  cursor.advance(1,1)
  cursor.leadUp()
  expect(cursor.tick).toBe(217)
  expect(cursor.playing).toBe(false)
  cursor.toggle()
  expect(cursor.tick).toBe(0)
  cursor.advance(10,1)
  expect(cursor.tick).toBe(217)
  expect(cursor.playing).toBe(false)
})

it('drops the previous stop when seeking to another event',()=>{
  const cursor=new ReplayCursor(1000)
  cursor.seek(378)
  cursor.leadUp()
  cursor.seek(360)
  expect(cursor.target).toBeUndefined()
  expect(cursor.playing).toBe(false)
  cursor.toggle()
  cursor.advance(1,1)
  expect(cursor.tick).toBe(420)
  expect(cursor.playing).toBe(true)
})

it('uses seconds for short clips and carries rounded tenths into the next minute',()=>{
  expect(timelineClock(239,'fi').at(217)).toEqual({display:'3,6 s / 4,0 s',accessible:'3,6 sekuntia, kesto 4 sekuntia'})
  expect(timelineClock(minuteTicks-1,'sv').long).toBe(false)
  const clock=timelineClock(minuteTicks,'en')
  expect(clock.long).toBe(true)
  expect(clock.at(0).display).toBe('0:00.0 / 1:00.0')
  expect(clock.at(minuteTicks-4).display).toBe('0:59.9 / 1:00.0')
  expect(clock.at(minuteTicks-3).display).toBe('1:00.0 / 1:00.0')
  expect(replayTime(minuteTicks*60+60,'sv')).toBe('60:01,0')
  expect(replayTime(minuteTicks+1,'en',true,2)).toBe('1:00.02')
})

it.each([
  ['fi','1:01,5 / 31:19,9','1 minuutti 1,5 sekuntia, kesto 31 minuuttia 19,9 sekuntia'],
  ['sv','1:01,5 / 31:19,9','1 minut 1,5 sekunder, längd 31 minuter 19,9 sekunder'],
  ['en','1:01.5 / 31:19.9','1 minute 1.5 seconds, duration 31 minutes 19.9 seconds'],
] as const)('exposes elapsed time and duration in %s', (language,display,accessible)=>{
  expect(timelineClock(112793,language).at(3690)).toEqual({display,accessible})
  expect(replayTime(3690,language)).toBe(display.split(' / ')[0])
})
