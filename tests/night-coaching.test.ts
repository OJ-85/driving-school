import {expect,it} from 'vitest'
import {nightDraft} from '../src/content/authored-night'
import {nightRoad,startNight,startAuthoredNight,stepNight,nightSight,type NightState} from '../src/sim/night-road'
import {neutral} from '../src/sim/vehicle'
import {nightGuidance} from '../src/view/night-coaching'

const languages=['fi','sv','en'] as const
const guide=(s:NightState,language:typeof languages[number]='en')=>nightGuidance(s,language,(k,l)=>l+'-'+k)

it.each(languages)('does not disclose the sighting window, species, movement or target location in %s',lang=>{
  const meeting=startNight()
  const animal=startNight('moose')
  const unchanged=guide(meeting,lang)
  expect(unchanged?.action).toContain(lang+'-spotHazard')
  for(const z of [-100,60,90,110,114]){
    expect(guide({...meeting,walkerZ:z},lang)).toEqual(unchanged)
    for(const species of ['deer','reindeer','moose'] as const){
      const other=startNight(species)
      expect(guide({...other,animal:{...other.animal!,z,x:1.75,startedAt:1,clearedAt:3}},lang)).toEqual(guide(animal,lang))
    }
  }
  expect(guide({...meeting,outcome:'finished'},lang)).toBeUndefined()
  expect(guide({...meeting,events:[{tick:7,rule:'missed'}]},lang)?.action).not.toContain('spotHazard')
  expect(guide({...meeting,parkingBrake:true},lang)?.action).toContain(lang+'-parkingBrake')
})

it('avoids repeated accelerator taps near the target speed',()=>{
  let s:NightState={...startNight(),speed:5.99}
  let changes=0,previous=false
  for(let i=0;i<120;i++){
    const gas=guide(s)!.action.includes('(en-gas)')
    if(gas!==previous)changes++
    previous=gas
    s=stepNight(s,{...neutral,gas})
  }
  expect(changes).toBe(2)
})

it('accounts for oncoming speed, keeps early dips and recovers from a late return to main beam',()=>{
  const draft=nightDraft('meeting')
  if(draft.template!=='meeting')throw Error('wrong template')
  const slow=startAuthoredNight({...draft,oncomingDistanceM:125,oncomingKmh:18},1)
  const fast=startAuthoredNight({...draft,oncomingDistanceM:125,oncomingKmh:60},1)
  expect(guide(slow)?.action).not.toContain('headlights')
  expect(guide(fast)?.action).toContain('(en-headlights)')
  expect(guide({...slow,highBeam:false})?.action).not.toContain('(en-headlights)')
  expect(guide({...fast,oncomingZ:fast.z-.01,highBeam:false})?.action).not.toContain('(en-headlights)')
  expect(guide({...fast,oncomingZ:fast.z,highBeam:false,spottedTick:1})?.action).toContain('(en-headlights)')
  expect(guide({...fast,oncomingZ:fast.z})?.action).not.toContain('(en-headlights)')
})

// Simulate a separate observer pressing the report key once, after actually
// seeing the target. Beam changes and pedals come only from the displayed text.
function drive(initial:NightState,lag:number,sample:number,analog:boolean,lang:typeof languages[number]){
  let s=initial,lastSwitch=false,reportAt=-1,firstBrake=-1,stopped=false
  const queue:string[]=[],switches:number[]=[]
  while(s.outcome==='driving'){
    if(reportAt<0 && nightSight(s,s.animal?.z ?? s.walkerZ,s.animal?.x)==='visible')
      reportAt=s.tick+(s.animal?150:30)
    if(s.tick%sample===0)queue.push(guide(s,lang)!.action)
    const cue=queue[Math.floor(s.tick/sample)-lag] ?? ''
    const press=cue.includes('('+lang+'-headlights)')
    const change=press && !lastSwitch
    if(change)switches.push(s.z-s.oncomingZ)
    lastSwitch=press
    const gas=cue.includes('('+lang+'-gas)'),brake=cue.includes('('+lang+'-brake)')
    if(brake && firstBrake<0)firstBrake=s.tick
    if(s.animal && !s.animal.clearedAt && !s.speed)stopped=true
    s=stepNight(s,{...neutral,gas:analog && gas ? .55 : gas,brake:analog && brake ? .7 : brake,
      analog:analog?true:undefined,highBeam:change?!s.highBeam:s.highBeam,spotHazard:s.tick===reportAt})
  }
  expect(s.outcome).toBe('finished')
  expect(s.events).toEqual([])
  expect(s.spottedTick).toBe(reportAt+1)
  return {s,switches,firstBrake,stopped}
}

it.each(['meeting','moose','deer','reindeer'] as const)('drives %s on delayed prompts in each language',variant=>{
  for(const lang of languages)for(const analog of [true,false])for(const sample of [6,12])
    for(const delay of [0,24,60]){
      const seed=delay===0 ? 1972 : delay===24 ? 85 : 1280
      const {switches,firstBrake,stopped,s}=drive(startNight(variant,seed),delay/sample,sample,analog,lang)
      if(variant==='meeting'){
        expect(switches).toHaveLength(2)
        expect(switches[0]).toBeGreaterThan(nightRoad.triggers.glareDistance)
        expect(switches[1]).toBeLessThanOrEqual(0)
        expect(s.highBeam).toBe(true)
      }else{
        expect(firstBrake).toBeGreaterThanOrEqual(s.spottedTick!)
        expect(firstBrake).toBeLessThan(s.animal!.clearedAt!)
        expect(stopped).toBe(true)
      }
    }
})

it('lets a custom animal reach its distance trigger even without a timer',()=>{
  const draft=nightDraft('reindeer')
  if(draft.template==='meeting')throw Error('wrong template')
  const s=startAuthoredNight({...draft,animalDistanceM:80,triggerDistanceM:18},85)
  const result=drive(s,2,12,false,'en')
  expect(result.s.animal!.startedAt).toBeGreaterThan(8*60)
  expect(result.stopped).toBe(true)
})
