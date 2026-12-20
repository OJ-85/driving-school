import {beforeAll,expect,it} from 'vitest'
import {cycleTurnDraft,leftTurnDraft} from '../src/content/authored-turns'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {cycleTurn,startCycleTurn,stepCycleTurn,type CycleTurnState} from '../src/sim/cycle-turn'
import {leftTurn,startLeftTurn,stepLeftTurn,type LeftTurnState} from '../src/sim/left-turn'
import {advanceSession,authoredRecording,newRecording,reconstruct,retryBeforeEvent,startRecording,type Recording} from '../src/sim/replay'
import {turnStreet} from '../src/sim/turn-route'
import {HZ,neutral,type Input} from '../src/sim/vehicle'
import {cycleTurnGuide} from '../src/view/cycle-turn-guide'
import {turnCue} from '../src/view/exercises'
import {leftTurnGuide} from '../src/view/left-turn-guide'

beforeAll(prepareCollisions)
type Turn=CycleTurnState|LeftTurnState

it.each(['right','left'])('compares the unrounded speed at the end of the %s turn approach step',side=>{
  const coast=(excess:number)=>{
    const speed=30/3.6+0.45/HZ+excess
    return side==='left' ? stepLeftTurn({...startLeftTurn(),speed},neutral) : stepCycleTurn({...startCycleTurn(),speed},neutral)
  }
  expect(coast(0)).toMatchObject({speed:30/3.6,events:[]})
  const above=coast(.001)
  expect(above.events).toEqual([{tick:1,rule:'speed',limit:30,speedKmh:above.speed*3.6}])
})

function finish(record:Recording,initial:Turn,correct=false) {
  let s=initial
  const side=s.world==='left-turn'?'left':'right'
  while(s.outcome==='driving') {
    // This driver applies full steering directly without the keyboard ramp.
    const cue=turnCue(s,undefined,'fi',true,'direct'),wait=s.tick<400
    const input:Input={...neutral,brake:wait,
      gas:!wait && (!correct || s.speed*3.6<turnStreet(s.world,s).limit-2),
      steer:cue.startsWith('Ohjaa vasemmalle') ? -1 : cue.startsWith('Ohjaa oikealle') ? 1 : 0}
    if(s.tick===2) input.signal=side
    if(s.tick===5) input.check=side==='left'?'mirror-left':'mirror-right'
    if(s.tick===10) input.check=side==='left'?'shoulder-left':'shoulder-right'
    record.inputs.push(input)
    s=advanceSession(s,input,record.version) as Turn
  }
  expect(s.outcome).toBe('finished')
  return s
}

it.each([
  [cycleTurn.scenarios.standard.id,cycleTurnDraft('standard'),34,76,2],
  [cycleTurn.scenarios.scooter.id,cycleTurnDraft('scooter'),34,76,2],
  [leftTurn.scenarios.standard.id,leftTurnDraft('standard'),36,78,50],
  [leftTurn.scenarios.protected.id,leftTurnDraft('protected'),36,78,50],
] as const)('uses the 30 to 40 transition in %s, including its edited and saved drives',(id,draft,legacy,version,count)=>{
  const stock=newRecording(85,id),editor=authoredRecording(draft)
  expect([stock.version,editor.version]).toEqual([version,version+1])
  for(const record of [stock,editor]) {
    const end=finish(record,startRecording(record) as Turn)
    const frames=reconstruct(unpackReplay(packReplay(record))) as Turn[]
    expect(frames.at(-1)).toEqual(end)
    const tick=frames.findIndex(f=>f.speed>30/3.6)
    const exit=frames.findIndex(f=>turnStreet(f.world,f).name==='Lehmustie')
    expect(exit-tick).toBe(count)
    expect(end.events).toEqual([{tick,rule:'speed',speedKmh:frames[tick].speed*3.6,limit:30}])
    expect(end.eventTick).toBe(tick)
    const original=assess(end)
    expect(original.weakest).toMatchObject({grade:3,practiceId:id})
    expect(original.events[0].lawCheckedOn).toBeTruthy()
    for(const lang of ['fi','sv','en'] as const) {
      const guide=leftTurnGuide(frames,lang) ?? cycleTurnGuide(frames,lang)!
      const detail=(t:number)=>{
        const frame=frames[t]
        if(guide.world==='left-turn' && frame.world==='left-turn') return guide.describe(frame)
        if(guide.world==='cycle-turn' && frame.world==='cycle-turn') return guide.describe(frame)
        throw Error('Wrong turn guide')
      }
      const event=translateSavedAssessment(original,end,lang).events[0]
      expect(guide.timeline.filter(m=>m.key==='speed')).toEqual([expect.objectContaining({tick,label:event.title})])
      expect(detail(tick).message).toContain(event.tip)
      expect(detail(exit-1).reading).toContain('Koivukatu 30 km/h')
      expect(detail(exit).reading).toContain('Lehmustie 40 km/h')
    }
    const retry=retryBeforeEvent(record,tick)
    const fixed=finish(retry.record,retry.state as Turn,true)
    expect(fixed.events).toEqual([])
    expect(fixed.speed).toBeGreaterThan(30/3.6)
    expect(reconstruct(retry.record).at(-1)).toEqual(fixed)
    const old={...record,version:(legacy+(record.authored?1:0)) as Recording['version']}
    expect(reconstruct(unpackReplay(packReplay(old))).at(-1)).toEqual({...end,events:[],eventTick:null})
  }
  const other=version===76 ? 78 : 76
  for(const wrong of [editor.version,other]) expect(()=>startRecording({...stock,version:wrong})).toThrow()
  for(const wrong of [stock.version,version===76 ? 79 : 77] as const) expect(()=>startRecording({...editor,version:wrong})).toThrow()
})
