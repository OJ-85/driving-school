import {beforeAll,expect,it} from 'vitest'
import {junctionWinter,leftViewBlocked} from '../src/content/winter-junction'
import {prepareCollisions} from '../src/sim/collisions'
import {beforeJunction,neutral,passedPlayerLane,start,step,type State} from '../src/sim/intersection'
import {newRecording,reconstruct} from '../src/sim/replay'
import {packReplay,unpackReplay} from '../src/learning/history'
import {junctionGuide} from '../src/view/junction-guide'
import {snowbankGuidance} from '../src/view/snowbank-coaching'

beforeAll(prepareCollisions)
const winter=junctionWinter('winterYield')!
const languages=['fi','sv','en'] as const
const guide=(s:State,lang:typeof languages[number]='en')=>snowbankGuidance(s,lang,(k,l)=>l+'-'+k)

it.each(languages)('uses the accepted scans and remapped controls in %s',language=>{
  const s=start(85,'winterYield')
  const cue=(state:State)=>guide(state,language)!.action
  const clear={...s,z:8,speed:0}
  expect(cue({...s,speed:0,parkingBrake:true})).toContain(language+'-parkingBrake')
  expect(cue({...s,speed:0})).toContain(language+'-gas')
  expect(cue(s)).not.toContain('look')
  expect(cue({...s,traffic:[]})).toBe(cue(s))
  expect(cue(clear)).toContain(language+'-lookRight')
  expect(cue(clear)).not.toContain('lookLeft')
  expect(cue({...clear,sawRight:true})).toContain(language+'-lookLeft')
  expect(cue({...clear,sawLeft:true})).not.toContain('lookLeft')
  const checked={...clear,sawRight:true,sawLeft:true}
  for(const car of s.traffic)expect(cue({...checked,traffic:[car]})).toContain(language+'-brake')
  expect(cue({...checked,traffic:[],gaze:'left'})).toContain(language+'-brake')
  expect(cue({...checked,traffic:[]})).toContain(language+'-gas')
  expect(guide(start(85,'yield'))).toBeUndefined()
  expect(guide({...s,outcome:'finished'})).toBeUndefined()
})

it.each(['quiet','busy'] as const)('leaves gap selection to the driver in %s traffic',density=>{
  const s=start(85,'winterYield',density)
  const checked={...s,z:8,speed:0,sawLeft:true,sawRight:true}
  expect(guide(s)).toEqual(guide({...s,traffic:[]}))
  expect(guide(checked)!.action).toContain('only when the gap is long enough')
  expect(guide({...checked,traffic:[]})).toEqual(guide(checked))
})

// Sample the visible keys. The first glance is too early and an optional
// early stop leaves the driver behind the bank. Use short accelerator taps
// to move up, then wait for the last scripted vehicle to clear the lane.
function drive(lang:typeof languages[number],sample:number,lag:number,power:number,early:boolean){
  let s=start(85,'winterYield'),tap=0,stopped=false,blocked=false
  const queue:string[]=[],record=newRecording(85,'koivula-snowbank-yield')
  const label=[lang,sample,lag,power,early].join(' ')
  while(s.outcome==='driving'){
    if(s.tick%sample===0){
      const current=guide(s,lang)!.action
      if(!leftViewBlocked(s.x,s.z,winter) && beforeJunction(s.z) && current.includes('('+lang+'-gas)'))
        expect(s.sawLeft && s.sawRight && s.traffic.every(car=>passedPlayerLane(car,s.x)),label).toBe(true)
      queue.push(current)
    }
    const cue=queue[Math.floor(s.tick/sample)-lag] ?? ''
    const pressed=(k:string)=>cue.includes('('+lang+'-'+k+')')
    const forced=early && s.tick>=310 && s.tick<430
    const brake=forced || pressed('brake')
    const creeping=/Napauta|Tryck lätt|Tap the accelerator/.test(cue)
    tap=pressed('gas') && creeping ? tap+1 : 0
    const gas=pressed('gas') && !brake && tap<=12
    const input={...neutral,gas:gas ? power : 0,brake:brake ? power : 0,analog:power===1 ? undefined : true as const}
    input.look=s.tick<20 || pressed('lookLeft') ? -1 : pressed('lookRight') ? 1 : 0
    record.inputs.push(input)
    s=step(s,input,true,true,true,true)
    if(s.speed===0 && beforeJunction(s.z)){
      if(leftViewBlocked(s.x,s.z,winter))blocked=true
      else stopped=true
    }
  }
  expect(s.outcome,label).toBe('finished')
  expect(s.events,label).toEqual([])
  expect(s.sawLeft && s.sawRight,label).toBe(true)
  if(early && power===1)expect(blocked,label).toBe(true)
  if(!early)expect(stopped,label).toBe(true)
  return record
}

it.each(languages)('drives from delayed instructions in %s',lang=>{
  for(const early of [false,true])for(const sample of [1,6,12])for(const power of [1,.75,.5])
    for(const delay of [0,12,24,36,48,60])drive(lang,sample,delay/sample,power,early)
},20000)

it('distinguishes the two stop positions and actual looks when reconstructing a saved drive',()=>{
  const record=drive('en',6,4,1,true)
  const frames=reconstruct(unpackReplay(packReplay(record))) as State[]
  const guide=junctionGuide(frames,'en',record.inputs)!
  const moment=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
  const hidden=moment('hiddenStop'),open=moment('openStop')
  expect(hidden).toBeLessThan(moment('visible'))
  expect(open).toBeGreaterThanOrEqual(moment('visible'))
  expect(open).toBeLessThan(moment('entry'))
  expect(guide.describe(frames[hidden]).message).toContain('still hid')
  expect(guide.describe(frames[open]).message).toContain('checks in both directions')
  for(const tick of [hidden,open]){
    expect(frames[tick-1].speed).toBeGreaterThan(0)
    expect(frames[tick].speed).toBe(0)
  }
  expect(frames[hidden].sawLeft).toBe(false)
  expect(frames.at(-1)!.sawLeft).toBe(true)
})
