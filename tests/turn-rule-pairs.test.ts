import {beforeAll,it,expect} from 'vitest'
import {assess} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {leftTurn} from '../src/sim/left-turn'
import {cycleTurn} from '../src/sim/cycle-turn'
import {advanceSession,newRecording,startRecording,reconstruct} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {turnCue} from '../src/view/exercises'

beforeAll(prepareCollisions)

const scenarios={
  left:leftTurn.scenarios.standard,arrow:leftTurn.scenarios.protected,
  bike:cycleTurn.scenarios.standard,scooter:cycleTurn.scenarios.scooter,
}
type Scenario=keyof typeof scenarios
type Maneuver={wait:number,omit?:'mirror'|'signal'|'shoulder',steer?:(tick:number)=>number|undefined}

function drive(scenario:Scenario,{wait,omit,steer}:Maneuver) {
  const record=newRecording(85,scenarios[scenario].id)
  let state=startRecording(record)
  while(state.outcome==='driving') {
    if(state.world!=='left-turn' && state.world!=='cycle-turn') throw Error('Wrong world')
    const left=state.world==='left-turn',t=state.tick
    const cue=turnCue(state)
    const input:Input={...neutral,gas:t>=wait,brake:t<wait,
      steer:steer?.(t) ?? (cue.startsWith('Ohjaa oikealle') ? 1 : cue.startsWith('Ohjaa vasemmalle') ? -1 : 0)}
    if(t===2 && omit!=='signal') input.signal=left?'left':'right'
    if(t===5 && omit!=='mirror') input.check=left?'mirror-left':'mirror-right'
    if(t===10 && omit!=='shoulder') input.check=left?'shoulder-left':'shoulder-right'
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if(state.world!=='left-turn' && state.world!=='cycle-turn') throw Error('Wrong world')
  return {state,record}
}

// Each case changes a single part of a clean drive. The simulation starts at the
// authored spawn, without injected poses, fabricated events or altered traffic.
type Case<S extends Scenario>=Maneuver & {scenario:S,grade:1|2|3,outcome?:'collision'|'off-route'}
const left={scenario:'left',wait:100} as const
const bike={scenario:'bike',wait:100} as const
const scooter={scenario:'scooter',wait:100} as const
const arrow={scenario:'arrow',wait:540} as const
const clean={left,bike,scooter,arrow}

// Brief steering corrections reach the paint and return to the approach lane.
// A sustained steering input instead crosses the kerb and ends the drive.
function leftDrift(t:number) {
  if(t>=160 && t<168) return -1
  if(t>=224 && t<232) return 1
}
function rightDrift(t:number) {
  if(t>=130 && t<136) return -1
  if(t>=136 && t<162) return 1
  if(t>=162 && t<174) return 0
  if(t>=174 && t<194) return -1
}

// Adding a rule to either simulator requires a matching pair here.
const leftCases:Record<keyof typeof leftTurn.rules,Case<'left'|'arrow'>>={
  mirror:{...left,grade:3,omit:'mirror'},
  shoulder:{...left,grade:3,omit:'shoulder'},
  signal:{...left,grade:3,omit:'signal'},
  position:{...left,grade:3,steer:t=>t>=220 && t<227 ? 1 : undefined},
  yield:{...left,grade:2,wait:176},
  nearMiss:{...left,grade:1,wait:22},
  contact:{...left,grade:1,wait:15,outcome:'collision'},
  route:{...left,grade:2,steer:()=>1,outcome:'off-route'},
  solidLine:{...left,grade:3,steer:leftDrift},
  laneArrow:{...left,grade:2,steer:()=>0,outcome:'off-route'},
  redLight:{...arrow,grade:2,wait:22},
  amberLight:{...arrow,grade:3,wait:890},
}
const rightCases:Record<keyof typeof cycleTurn.rules,Case<'bike'|'scooter'>>={
  mirror:{...bike,grade:3,omit:'mirror'},
  shoulder:{...bike,grade:3,omit:'shoulder'},
  signal:{...bike,grade:3,omit:'signal'},
  yield:{...bike,grade:2,wait:0},
  nearMiss:{...bike,grade:1,wait:26},
  contact:{...bike,grade:1,wait:15,outcome:'collision'},
  scooterYield:{...scooter,grade:2,wait:0},
  scooterNearMiss:{...scooter,grade:1,wait:26},
  scooterContact:{...scooter,grade:1,wait:15,outcome:'collision'},
  route:{...bike,grade:2,steer:()=>1,outcome:'off-route'},
  solidLine:{...bike,grade:3,steer:rightDrift},
  laneArrow:{...bike,grade:2,steer:()=>0,outcome:'off-route'},
}

for(const [world,rules,cases] of [['left-turn',leftTurn.rules,leftCases],['cycle-turn',cycleTurn.rules,rightCases]] as const) {
  const plans:Record<string,Case<Scenario>>=cases
  for(const [key,rule] of Object.entries(rules)) {
    it(world+' · '+key+' distinguishes a clean drive from one isolated fault',()=>{
      const plan=plans[key]
      const good=drive(plan.scenario,clean[plan.scenario])
      const bad=drive(plan.scenario,plan)
      expect(good.state).toMatchObject({world,outcome:'finished',events:[],eventTick:null})
      expect(assess(good.state)).toMatchObject({events:[],weakest:undefined})
      expect(bad.record.scenarioId).toBe(good.record.scenarioId)
      expect(bad.state).toMatchObject({world,outcome:plan.outcome ?? 'finished'})
      expect(bad.state.events.map(e=>e.rule)).toEqual([key])
      const [event]=bad.state.events
      expect(bad.state.eventTick).toBe(event.tick)
      // Both input recordings must produce identical results on playback.
      for(const {record,state} of [good,bad]) expect(reconstruct(record).at(-1)).toEqual(state)
      const {events:rated,weakest,scores}=assess(bad.state)
      expect(weakest).toMatchObject({area:rule.area,grade:plan.grade})
      expect(scores.filter(row=>row.worst)).toHaveLength(1)
      expect(rated).toHaveLength(1)
      expect(rated[0]).toMatchObject({tick:event.tick,area:rule.area,severity:rule.severity,section:rule.section})
      expect(rated[0].title).toContain(rule.title)
      expect(rated[0].tip).toContain(rule.tip)
    })
  }
}
