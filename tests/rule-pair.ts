import {expect} from 'vitest'
import {assess} from '../src/learning/assessment'
import {packReplay,unpackReplay} from '../src/learning/history'
import {reconstruct,type Recording,type Session} from '../src/sim/replay'

type Drive<S>={record:Recording,state:S}
type Rule={area:string,severity:string,section:string,title:string,tip:string}
type Graded=Extract<Session,{events:readonly {rule:string,tick:number}[],eventTick:number|null}>

export function replayDrive<S extends Session>({record,state}:Drive<S>) {
  const saved=packReplay(record)
  const frames=reconstruct(unpackReplay(saved)) as S[]
  expect(frames.at(-1)).toEqual(state)
  return frames
}

// Change only the driver's inputs. A second fault could mask the grade or
// advice being checked, so require exactly one finding and one affected area.
export function checkRulePair<S extends Graded>(good:Drive<S>,bad:Drive<S>,key:string,rule:Rule,grade:number,firstWarning?:number) {
  expect(good.state).toMatchObject({outcome:'finished',events:[],eventTick:null})
  expect(assess(good.state)).toMatchObject({events:[],weakest:undefined})
  expect({...bad.record,inputs:[]}).toEqual({...good.record,inputs:[]})
  expect(bad.state.events.map(e=>e.rule)).toEqual([key])
  const [event]=bad.state.events
  expect(bad.state.eventTick).toBe(event.tick)
  const cleanFrames=replayDrive(good),faultFrames=replayDrive(bad)
  expect(faultFrames[0]).toEqual(cleanFrames[0])
  // A close pass can be reported live before the final replay marks the minimum gap.
  const warning=firstWarning ?? event.tick
  expect(warning).toBeLessThanOrEqual(event.tick)
  expect(faultFrames[warning-1].events).toEqual([])

  const feedback=checkFinding(bad.state,event.tick,rule,grade)
  return {cleanFrames,faultFrames,feedback}
}

// Some drills store their raw findings in a subtask, such as the parked car.
export function checkFinding(state:Session,tick:number,rule:Rule,grade:number) {
  const {events,weakest,scores}=assess(state)
  expect(weakest).toMatchObject({area:rule.area,grade})
  expect(scores.filter(row=>row.worst)).toHaveLength(1)
  expect(events).toHaveLength(1)
  const [feedback]=events
  expect(feedback).toMatchObject({tick,area:rule.area,severity:rule.severity,section:rule.section})
  expect(feedback.title).toContain(rule.title)
  expect(feedback.tip).toContain(rule.tip)
  return feedback
}
