import { beforeAll, expect, it } from 'vitest'
import { detourRoad } from '../src/content/road-scenarios'
import { readSignpostedRoad } from '../src/content/signposted-road'
import { prepareCollisions } from '../src/sim/collisions'
import { detour, missedRouteSign, signedDriveCue, stepSignposted } from '../src/sim/signposted'
import { newRecording, reconstruct, startSession } from '../src/sim/replay'
import { assess } from '../src/learning/assessment'
import { neutral, type Input } from '../src/sim/vehicle'

beforeAll(prepareCollisions)
const variant=detour.scenarios.koskela
const wrapped=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))

function drive(wrongAt=-1, indicate=true) {
  const record=newRecording(undefined,variant.id)
  const initial=startSession(variant.id)
  if (initial.world!=='signposted') throw Error('Expected signed route')
  let s=initial
  while (s.outcome==='driving') {
    const index=s.decisions.length, board=detourRoad.boards[index]
    const choice=board?.choices.find(c=>c.destinations.includes(variant.destination)===(index!==wrongAt))
    const entry=board?.incoming
    const toJunction=entry ? (entry.to.x-s.x)*entry.dx+(entry.to.z-s.z)*entry.dz : Infinity
    const turning=!!choice && toJunction < choice.turn*entry!.width/2+4.65+0.22*s.speed
    const lane=turning ? choice.lane : entry ?? detourRoad.boards.at(-1)!.choices[0].lane
    const side=(s.z-lane.start.z)*lane.dx-(s.x-lane.start.x)*lane.dz
    const heading=Math.atan2(lane.dx,-lane.dz)
    const correction=Math.abs(wrapped(heading-s.heading))>0.25 ? 0 : Math.max(-0.2,Math.min(0.2,-side*0.2))
    const predicted=s.heading+0.24*s.speed*Math.tan(s.steering)/2.65
    const error=wrapped(heading+correction-predicted)
    const input:Input={...neutral,gas:s.speed<5,brake:s.speed>5.3,steer:Math.abs(error)<0.02 ? 0 : Math.sign(error)}
    if (indicate && choice?.turn && toJunction<14 && toJunction>10) input.signal=choice.turn<0?'left':'right'
    record.inputs.push(input)
    s=stepSignposted(s,input)
  }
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
