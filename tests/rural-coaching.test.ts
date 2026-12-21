import {beforeAll,expect,it} from 'vitest'
import {keyboardSteer,stickSteer} from '../src/controls/steering'
import {prepareCollisions} from '../src/sim/collisions'
import {entryTraffic,ruralEntry,ruralEntryClearanceX,startRuralEntry,stepRuralEntry,validEntryLook,type RuralEntryState} from '../src/sim/rural-entry'
import {HZ,neutral} from '../src/sim/vehicle'
import {ruralEntryCue} from '../src/view/exercises'

beforeAll(prepareCollisions)
const left=startRuralEntry(85,ruralEntry.scenarios.left)
const waiting={...left,signal:'left' as const}
const cue=(s:RuralEntryState)=>ruralEntryCue(s,k=>k,'en')

it('tracks both rear bumpers at the replay clearance line, regardless of traffic order or elapsed time',()=>{
  const [near,far]=waiting.traffic
  const clear={...near,x:ruralEntryClearanceX+.01}
  expect(entryTraffic({...waiting,tick:900,traffic:[far,{...near,x:ruralEntryClearanceX}]})).toBe('left')
  expect(entryTraffic({...waiting,traffic:[clear,{...far,x:-ruralEntryClearanceX}]})).toBe('right')
  expect(entryTraffic({...waiting,traffic:[clear,{...far,x:-ruralEntryClearanceX-.01}]})).toBeUndefined()
  expect(entryTraffic({...waiting,turn:'right',traffic:[clear,far]})).toBeUndefined()
  expect(cue({...left,speed:2})).toContain('(brake)')
  expect(cue({...left,turn:'right',z:7,speed:.5})).not.toContain('(steerRight)')
  expect(cue(waiting)).not.toContain('(gas)')
  expect(cue({...waiting,traffic:[clear,far]})).toContain('from the right')
})

it('renews a look that would expire during the approach, but does not ask after entry',()=>{
  const clear={...waiting,traffic:[],tick:300,leftTick:90,rightTick:298}
  expect(validEntryLook(clear.tick+1,clear.leftTick)).toBe(true)
  expect(cue(clear)).toContain('left again (lookLeft)')
  expect(cue({...clear,leftTick:300,rightTick:90})).toContain('right again (lookRight)')
  expect(cue({...clear,leftTick:300})).toContain('(gas)')
  expect(cue({...clear,leftTick:300,z:16,rightTick:296})).toContain('(gas)')
  expect(cue({...clear,leftTick:300,speed:15})).toContain('(brake)')
  expect(cue({...clear,entered:true,z:6})).not.toContain('(look')
  expect(cue({...clear,entered:true,z:6,signal:'off'})).toContain('(signalLeft)')
})

it.each(['fi','sv','en'] as const)('uses assigned controls and keeps reduced remarks free of key hints in %s',language=>{
  const label=(s:RuralEntryState,coach=true)=>ruralEntryCue(s,(key,lang)=>lang+'-'+key,language,coach)
  expect(label(left)).toContain(language+'-signalLeft')
  expect(label({...left,hazardsSince:0})).toContain(language+'-hazardLights')
  const ready={...waiting,tick:400,leftTick:395,rightTick:399,traffic:[]}
  expect(label({...ready,gear:'N'})).toMatch(/-brake.*-drive/)
  expect(label({...ready,parkingBrake:true})).toContain(language+'-parkingBrake')
  const joined={...ready,entered:true,establishedTick:310,speed:23,heading:-Math.PI/2,z:-2.1,signal:'off' as const}
  expect(label(joined)).toContain(language+'-brake')
  expect(label({...joined,speed:21})).not.toContain(language+'-gas')
  expect(label({...joined,speed:16})).toContain(language+'-gas')
  expect(label(left,false)).toContain('Harjuntie')
  expect(label(left,false)).toBe(label(ready,false))
  expect(label(joined,false)).not.toContain(language+'-')
})

for(const direct of [false,true]) {
  it.each(['left','right'] as const)('joins to the %s from the displayed prompts ('+(direct?'stick':'keyboard')+')',turn=>{
    for(const sample of [1,6])for(let delay=0;delay*sample<=HZ/2;delay++){
      const language=(['fi','sv','en'] as const)[delay%3]
      let s=startRuralEntry(85+delay*7919,ruralEntry.scenarios[turn])
      let steer=0,peak=0,braked=false
      const cues:string[]=[]
      while(s.outcome==='driving'){
        if(s.tick%sample===0)cues.push(ruralEntryCue(s,k=>k,language,true,direct?'direct':'keyboard'))
        const c=cues[Math.floor(s.tick/sample)-delay]??''
        const d=c.includes('(steerRight)')?1:c.includes('(steerLeft)')?-1:0
        steer=direct?stickSteer(d,s.speed):keyboardSteer(steer,d,s.speed)
        s=stepRuralEntry(s,{...neutral,analog:direct?true:undefined,steer,
          gas:c.includes('(gas)'),brake:c.includes('(brake)'),
          look:c.includes('(lookLeft)')?-1:c.includes('(lookRight)')?1:0,
          signal:c.includes('(signalLeft)')?'left':c.includes('(signalRight)')?'right':undefined})
        peak=Math.max(peak,s.speed*3.6)
        braked ||= s.traffic.some(car=>car.braking)
      }
      const run='sample '+sample+', delay '+delay
      expect(s,run).toMatchObject({outcome:'finished',events:[],signal:'off'})
      expect(braked,run).toBe(false)
      expect(peak,run).toBeGreaterThan(73)
      expect(peak,run).toBeLessThanOrEqual(ruralEntry.map.mainLimit)
    }
  })
}
