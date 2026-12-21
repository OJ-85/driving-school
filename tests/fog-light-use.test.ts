import {beforeAll,expect,it} from 'vitest'
import {crossingDraft} from '../src/content/authored-scenario'
import {ruleReviewDates,sectionLabel} from '../src/content/law-reviews'
import {assess} from '../src/learning/assessment'
import {packReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {startCrossing} from '../src/sim/crossing'
import {clearWeatherFogLights} from '../src/sim/fog-light-use'
import {playRecording} from '../src/sim/headless'
import {newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'

beforeAll(prepareCollisions)

it.each(['koivula-right','koivula-pedestrian','koivula-pedestrian-night','koivula-pedestrian-dusk',
  'koivula-pedestrian-low-sun','metsatie-night-meeting','metsatie-moose'])('checks the active switches while driving on %s',id=>{
  const moving={...startRecording(newRecording(85,id)),speed:4}
  expect(clearWeatherFogLights(moving)).toBeUndefined()
  expect(clearWeatherFogLights({...moving,frontFog:true})).toBe('front')
  expect(clearWeatherFogLights({...moving,rearFog:true,speed:-1})).toBe('rear')
  expect(clearWeatherFogLights({...moving,frontFog:true,rearFog:true})).toBe('both')
  expect(clearWeatherFogLights({...moving,frontFog:true,rearFog:true,speed:0})).toBeUndefined()
})

it.each(['koivula-rain-yield','koivula-snowbank-yield','koivula-pedestrian-fog','koivula-pedestrian-snowfall',
  'koivula-pedestrian-slush','koivula-pedestrian-leaves','koivula-pedestrian-cold-start',
  'soratie-kelirikko','course-braking-dry','course-braking-wet'])('withholds the clear-weather advice on %s',id=>{
  const frame=startRecording(newRecording(85,id))
  expect(clearWeatherFogLights({...frame,speed:4,frontFog:true,rearFog:true})).toBeUndefined()
})

it('uses the editor weather even when the template is dry',()=>{
  for(const conditions of ['day','night','fog','snowfall','leaves','slush'] as const) {
    const frame=startCrossing('walking',85,{...crossingDraft('walking'),conditions})
    expect(clearWeatherFogLights({...frame,speed:2,rearFog:true})).toBe(
      conditions==='day' || conditions==='night' ? 'rear' : undefined)
  }
})

it('keeps the first moving frame after switch-off and reconstructs it without changing grades',async()=>{
  const record=newRecording(85,'metsatie-night-meeting')
  record.inputs=Array.from({length:850},(_,i)=>({...neutral,gas:true,
    ...(i===12 && {frontFog:true,rearFog:true}),...(i===14 && {frontFog:false,rearFog:false}),
    ...(i===32 && {rearFog:true}),...(i===37 && {rearFog:false})}))
  const frames=reconstruct(record)
  const evidence={tick:13,lights:'both'}
  expect(frames[12].firstFogUseInClearWeather).toBeUndefined()
  expect(frames[13].firstFogUseInClearWeather).toEqual(evidence)
  const end=frames.at(-1)!
  expect(end.firstFogUseInClearWeather).toEqual(evidence)
  expect(end.rearFog).toBe(false)
  const saved=packReplay(record)
  expect((await playRecording(saved,13)).state.firstFogUseInClearWeather).toEqual(evidence)
  const clean=reconstruct({...record,inputs:record.inputs.map(()=>({...neutral,gas:true}))}).at(-1)!
  expect(clean.firstFogUseInClearWeather).toBeUndefined()
  expect(assess(end)).toEqual(assess(clean))
  expect(ruleReviewDates.get('lighting.clearFog')).toBe('2026-12-21')
  expect(sectionLabel('49 § 4 mom.','en')).toBe('section 49, subsection 4')
})
