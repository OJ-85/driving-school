import {beforeAll,expect,it} from 'vitest'
import {signedRoadFor} from '../src/content/road-scenarios'
import {prepareCollisions} from '../src/sim/collisions'
import {signDistance} from '../src/sim/signposted'
import {signpostedGuide} from '../src/view/signposted-guide'
import {replayDrive} from './rule-pair'
import {signedDrive} from './signposted-driver'

beforeAll(prepareCollisions)

it('places each diversion sign, turn and exit in order and keeps choices hidden until recorded',()=>{
  const drive=signedDrive('detour')
  const frames=replayDrive(drive)
  const guide=signpostedGuide(frames,'en',drive.record.inputs)!
  const {boards}=signedRoadFor(drive.state)
  const tick=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
  let last=0
  for(const [i,direction] of ['right','left','left','right'].entries()) {
    const sign=tick('sign-'+i),turn=tick('turn-'+i),exit=tick('decision-'+i)
    expect(sign).toBeGreaterThan(last)
    expect(signDistance(frames[sign-1],boards[i])).toBeGreaterThan(0)
    expect(signDistance(frames[sign],boards[i])).toBeLessThanOrEqual(0)
    expect(guide.describe(frames[sign]).reading).toContain('Koskela '+direction)
    expect(turn).toBeGreaterThan(sign)
    expect(guide.describe(frames[turn-1]).reading).not.toContain('Indicator before turn')
    expect(guide.describe(frames[turn]).reading).toContain('Indicator before turn')
    expect(exit).toBeGreaterThan(turn)
    expect(exit).toBe(drive.state.decisions[i].tick)
    expect(guide.describe(frames[exit-1]).reading).not.toContain('Your choice')
    expect(guide.describe(frames[exit]).reading).toContain('Your choice')
    last=exit
  }
  expect(tick('arrival')).toBe(drive.state.tick)
  expect(guide.describe(drive.state).message).toContain('Destination reached')
  expect(guide.timeline.map(m=>m.tick)).toEqual(guide.timeline.map(m=>m.tick).sort((a,b)=>a-b))
})

it('compares the recorded street with the sign at the missed exit',()=>{
  const drive=signedDrive('rantala',{wrongAt:0})
  const guide=signpostedGuide(replayDrive(drive),'sv',drive.record.inputs)!
  const {reading}=guide.describe(drive.state)
  expect(reading).toContain('Korsning 1 · Skyltens riktning · Rantala rakt fram')
  expect(reading).toContain('Ditt val · Kummuntie till höger')
  expect(guide.timeline.map(m=>m.key)).not.toContain('sign-1')
})

for(const board of [0,3]) {
  it('keeps the active sign on barrier contact at junction '+(board+1),()=>{
    const drive=signedDrive('detour',{wrongAt:board})
    const guide=signpostedGuide(replayDrive(drive),'fi',drive.record.inputs)!
    const {reading}=guide.describe(drive.state)
    expect(reading).toContain((board+1)+'. liittymä · Opasteen suunta · Koskela oikealle')
    expect(reading).toContain('Tie suljettu · Järvitie')
    expect(guide.timeline.filter(m=>m.key.startsWith('decision-'))).toHaveLength(board)
    expect(guide.timeline.map(m=>m.key)).not.toContain('arrival')
  })
}

it('uses the indicator before the turn even when it changes in the first graded frame',()=>{
  const tick=signedDrive('koskela',{indicate:false}).state.eventTick!
  const drive=signedDrive('koskela',{indicate:false,change:(s,i)=>{if(s.tick===tick-1)i.signal='left'}})
  const frames=replayDrive(drive)
  const guide=signpostedGuide(frames,'en',drive.record.inputs)!
  expect(guide.timeline.filter(m=>m.tick===tick).map(m=>m.key)).toEqual(['signal-'+tick,'turn-1','signal'])
  expect(guide.describe(frames[tick]).reading).toContain('Indicator before turn · Indicator off')
  expect(frames[tick].signal).toBe('left')
})

it('keeps pedal presses separate in a partial recording before the first sign',()=>{
  const drive=signedDrive('rantala',{change:(s,i)=>{if(s.tick<5)i.brake=s.tick!==2}})
  const frames=replayDrive(drive).slice(0,6)
  const guide=signpostedGuide(frames,'fi',drive.record.inputs)!
  expect(guide.observations.map(m=>m.key)).toEqual(['brake-1','brake-4'])
  expect(guide.describe(frames[0]).reading).toContain('60 km/h')
})
