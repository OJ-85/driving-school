import {beforeAll,expect,it} from 'vitest'
import {assess,translateSavedAssessment} from '../src/learning/assessment'
import {prepareCourseCollisions} from '../src/sim/course-collisions'
import {drills} from '../src/sim/practice'
import {advanceSession,newRecording,startRecording} from '../src/sim/replay'
import {neutral,type Input} from '../src/sim/vehicle'
import {checkFinding,replayDrive} from './rule-pair'

beforeAll(prepareCourseCollisions)

const checks:Partial<Input>[]=[
  {cabin:'door'},{cabin:'seat-middle'},{cabin:'belt'},
  {check:'mirror-left'},{check:'mirror-center'},{check:'mirror-right'},
]
function drive(actions:Partial<Input>[]) {
  const record=newRecording(85,drills.inspection.id)
  let state=startRecording(record)
  for(const action of [...actions,{cabin:'finish'} as const]){
    const input={...neutral,...action}
    record.inputs.push(input)
    state=advanceSession(state,input,record.version)
  }
  if(state.world!=='course') throw Error('Expected pre-drive inspection')
  return {record,state}
}

function pair(clean:Partial<Input>[],fault:Partial<Input>[],items:string) {
  const good=drive(clean),bad=drive(fault)
  expect(good.state).toMatchObject({outcome:'finished',eventTick:null})
  expect(assess(good.state).events).toEqual([])
  const cleanFrames=replayDrive(good),faultFrames=replayDrive(bad)
  expect(cleanFrames[0]).toEqual(faultFrames[0])
  const tick=good.state.tick
  expect(faultFrames[tick-1].eventTick).toBeNull()
  expect(faultFrames[tick]).toMatchObject({outcome:'finished',eventTick:tick})
  const event=checkFinding(bad.state,tick,{
    area:'Oman toiminnan hallinta',severity:'virhe',section:'Harjoitusradan tavoite',
    title:'Lähtötarkastus jäi kesken',tip:'Tarkista ennen lähtöä vielä '+items+'.',
  },3)
  expect(event.practiceId).toBe(drills.inspection.id)
  return bad.state
}

it.each(['ovi','istuin, peilit','turvavyö','vasen sivupeili','taustapeili','oikea sivupeili']
  .map((items,index)=>({items,index})))('isolates an omitted action and reports $items',({items,index})=>{
  pair(checks,checks.map((input,i)=>i===index?{}:input),items)
})

it('requires new observations only when the seat position changes',()=>{
  const repeat=[{check:'mirror-center'}] as const
  const end=pair([...checks,{cabin:'seat-middle'},...repeat],[...checks,{cabin:'seat-high'},...repeat],
    'vasen sivupeili, oikea sivupeili')
  expect(end.cabin.mirrors).toEqual(['mirror-center'])
  const saved=assess(end)
  for(const [language,items] of [['sv','vänster sidospegel, höger sidospegel'],['en','left side mirror, right side mirror']] as const){
    const translated=translateSavedAssessment(saved,end,language)
    expect(translated.events[0].tip).toContain(items)
    expect(translated.weakest!.worst).toEqual(translated.events[0])
    expect(translated.weakest!.grade).toBe(3)
  }
})

it('translates the exact earlier generic wording and leaves unfamiliar evidence alone',()=>{
  const end=drive(checks.slice(0,-1)).state
  const saved=assess(end)
  saved.events[0].tip='Tarkista ennen lähtöä vielä peilit.'
  const translated=translateSavedAssessment(saved,end,'en')
  expect(translated.events[0].tip).toContain('right side mirror')
  expect(translated.weakest!.worst).toEqual(translated.events[0])
  expect(saved.events[0].tip).toBe('Tarkista ennen lähtöä vielä peilit.')
  saved.events[0].tip='Aiempi yksilöllinen palaute'
  expect(translateSavedAssessment(saved,end,'sv').events[0]).toEqual(saved.events[0])
})
