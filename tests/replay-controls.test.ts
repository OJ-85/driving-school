import {beforeAll,expect,it} from 'vitest'
import {roadScenarios} from '../src/content/road-scenarios'
import {prepareCollisions} from '../src/sim/collisions'
import {startPractice} from '../src/sim/practice'
import {newRecording,reconstruct} from '../src/sim/replay'
import {neutral} from '../src/sim/vehicle'
import {startExit} from '../src/sim/vehicle-exit'
import {replayControls} from '../src/view/replay-controls'
import {groupRoadMoments} from '../src/view/rural-entry-replay'

beforeAll(prepareCollisions)

it('keeps every fog light, hazard and horn transition in the road scenario catalog',()=>{
  for(const scenarios of Object.values(roadScenarios)) for(const id of scenarios.keys()) {
    const record=newRecording(85,id)
    record.inputs=[
      {...neutral,frontFog:true,hazardLights:true,horn:true},
      {...neutral,horn:true,rearFog:true},
      {...neutral,frontFog:false},
      {...neutral,hazardLights:false,rearFog:false},
    ]
    const frames=reconstruct(record)
    const transitions=replayControls(frames,'en').filter(({tick})=>tick>0)
    expect(transitions,id).toEqual([
      {tick:1,label:'Horn sounded'},
      {tick:1,label:'Hazard lights on'},
      {tick:1,label:'Front fog lights on'},
      {tick:2,label:'Rear fog light on'},
      {tick:3,label:'Horn released'},
      {tick:3,label:'Front fog lights off'},
      {tick:4,label:'Hazard lights off'},
      {tick:4,label:'Rear fog light off'},
    ])
    const grouped=groupRoadMoments([{tick:2,label:'Route marker',above:true}],transitions)
    expect([...grouped.labels.keys()],id).toEqual([1,2,3,4])
    expect(grouped.labels.get(2),id).toBe('Rear fog light on · Route marker')
    expect(grouped.overhead.has(2),id).toBe(true)
  }
})

it('uses the exit brake state and ignores repeated frames and inactive defaults',()=>{
  const car=startPractice()
  const applied={...car,tick:1,exit:startExit(85,1,true)}
  expect(replayControls([car,{...car,tick:1,frontFog:false,parkingBrake:false}],'fi')).toEqual([])
  expect(replayControls([car,applied,applied,{...applied,tick:2,parkingBrake:true,exit:{...applied.exit,parkingBrake:false}}],'fi'))
    .toEqual([{tick:1,label:'Seisontajarru kytketty'},{tick:2,label:'Seisontajarru vapautettu'}])
})
