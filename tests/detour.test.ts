import { beforeAll, expect, it } from 'vitest'
import { detourRoad } from '../src/content/road-scenarios'
import { readSignpostedRoad } from '../src/content/signposted-road'
import { prepareCollisions } from '../src/sim/collisions'
import { detour, missedRouteSign, signedDriveCue } from '../src/sim/signposted'
import { reconstruct, startSession } from '../src/sim/replay'
import { assess } from '../src/learning/assessment'
import { signedDrive } from './signposted-driver'

beforeAll(prepareCollisions)
const variant=detour.scenarios.koskela
function drive(wrongAt=-1, indicate=true) {
  const {state:s,record}=signedDrive('detour',{wrongAt,indicate})
  return {s,record}
}

it('follows all four temporary directions and reproduces the return to Järvitie from recorded inputs',()=>{
  const {s,record}=drive()
  expect(s).toMatchObject({outcome:'finished',events:[]})
  expect(missedRouteSign(s)).toBeUndefined()
  expect(s.decisions.map(d=>d.to)).toEqual(['mill','orchard','join','north'])
  const frames=reconstruct(record)
  expect(frames.at(-1)).toEqual(s)
  for(const [index,d] of s.decisions.entries()) expect(frames[d.tick]).toMatchObject({decisions:s.decisions.slice(0,index+1)})
  expect(s.z).toBeLessThanOrEqual(-36-detour.triggers.finishDistance)
})
it('grades the physical closure separately from choosing an open side road or missing signals',()=>{
  const hit=drive(0).s
  expect(hit).toMatchObject({outcome:'collision',events:[{rule:'closed'}]})
  expect(missedRouteSign(hit)).toEqual({number:1,direction:'oikealle'})
  expect(assess(hit).events[0]).toMatchObject({tick:hit.tick,title:detour.closedRule.title})
  const otherEnd=drive(3).s
  expect(otherEnd).toMatchObject({outcome:'collision',events:[{rule:'closed'}]})
  expect(missedRouteSign(otherEnd)).toEqual({number:4,direction:'oikealle'})
  const wrong=drive(1).s
  expect(wrong).toMatchObject({outcome:'off-route',events:[{rule:'direction'}]})
  expect(wrong.decisions.map(d=>d.to)).toEqual(['mill','quarry'])
  expect(missedRouteSign(wrong)).toEqual({number:2,direction:'vasemmalle'})
  const unsignalled=drive(-1,false).s
  expect(unsignalled).toMatchObject({outcome:'finished',events:[{rule:'signal'}]})
  expect(missedRouteSign(unsignalled)).toBeUndefined()
})
it('presents each arrow relative to the arriving driver and checks the authored closure',()=>{
  const s=startSession(variant.id)
  if(s.world!=='signposted') throw Error('Expected signed route')
  const decisions=[]
  for(const [i,board] of detourRoad.boards.entries()) {
    const approach={...s,x:board.x,z:board.z,decisions:[...decisions]}
    const cue=signedDriveCue(approach)
    const right=i===0 || i===3
    expect(signedDriveCue(approach,'en')).toContain('Yellow diversion sign: Koskela '+(right?'right':'left')+'.')
    expect(signedDriveCue(approach,'sv')).toContain('Koskela till '+(right?'höger':'vänster')+'.')
    expect(cue).toContain('Koskela '+(['oikealle','vasemmalle','vasemmalle','oikealle'][i])+'.')
    expect(cue).not.toContain('Suljettu tie')
    decisions.push({board:i,to:board.choices[0].lane.to.id,tick:i+1})
  }
  const file=structuredClone(detour)
  file.map.closure.setback=0
  expect(()=>readSignpostedRoad(file)).toThrow('closure')
})
