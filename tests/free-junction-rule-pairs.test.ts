import {beforeAll,expect,it} from 'vitest'
import {freeCarPassText,freeText} from '../src/content/free-driving'
import {freeGuideText} from '../src/content/free-guide-text'
import {junctionFeedback} from '../src/content/junction-feedback'
import {eventsFor} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {junctionRules,junctions} from '../src/sim/intersection'
import {freeDriveGuide} from '../src/view/free-drive-guide'
import {freeRoute,torikatu} from './free-route'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

// Let the other car complete a lap so it reaches the square again while
// the learner approaches at 25 km/h without an unrelated speed violation.
function square(start:number,brake?:number) {
  return freeRoute(undefined,brake ? 5400 : 5250,(t,s)=>{
    const waiting=brake!==undefined && t>=brake && t<5160
    return {gas:t>=start && !waiting && s.speed<7,brake:waiting}
  })
}

it('distinguishes a priority car braking from a recorded failure to yield',()=>{
  const clean=square(4360,4971),bad=square(4360,4972)
  const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,'yield',junctionRules.yield,2)
  expect(cleanFrames[4970]).toEqual(faultFrames[4970])
  expect(feedback.tick).toBe(4996)
  expect(faultFrames[4996].neighbour).toMatchObject({forced:true,braking:true})
  expect(faultFrames[4997].neighbour).toMatchObject({forced:true,braking:false})
  for(const lang of ['fi','sv','en'] as const) {
    const text=freeGuideText[lang],guide=freeDriveGuide(faultFrames,lang,bad.record.inputs)!
    const [row]=eventsFor(bad.state,lang)
    expect(row.practiceId).toBe(junctions.right.id)
    expect(guide.describe(faultFrames[feedback.tick]).message).toBe(row.tip)
    expect(guide.describe(faultFrames[4997]).reading).not.toContain(text.other)
    for(const [frames,inputs] of [[cleanFrames,clean.record.inputs],[faultFrames,bad.record.inputs]] as const) {
      const replay=freeDriveGuide(frames,lang,inputs)!
      const markers=replay.timeline.filter(m=>/^(priority|trafficBrake)-/.test(m.key))
      expect(markers.map(m=>m.tick)).toEqual([4867,4956])
      expect(markers[0].label).toBe(text.fromRight+' · Torikatu')
      expect(replay.describe(frames[4867]).message).toBe(junctionFeedback[lang].yieldRight)
      expect(replay.describe(frames[4956]).reading).toContain(text.other)
      expect(replay.describe(frames[4956]).reading).toContain('Torikatu')
    }
  }
})

it.each([[4315,4316,45],[4315,4322,1],[4430,4425,10]])('compares a clean start at %i with a close pass at %i', (safe,start,cm)=>{
  const bad=square(start)
  const {faultFrames,feedback}=checkRulePair(square(safe),bad,'carNearMiss',
    {...junctionRules.nearMiss,...freeCarPassText.fi},1)
  const closest=faultFrames[feedback.tick]
  expect(closest.events).toEqual([])
  expect(closest.neighbour!.x>closest.x).toBe(start<4400)
  expect(feedback.tip).toContain(cm+' cm')
  expect(freeDriveGuide(faultFrames,'fi',bad.record.inputs)!.describe(closest).message).toBe(feedback.tip)
})

it('changes from a one-centimetre pass to an impact one start tick later',()=>{
  const bad=square(4323),copy=freeText.fi
  const {faultFrames,feedback}=checkRulePair(square(4315),bad,'contact',
    {...junctionRules.collision,title:copy.contact,tip:copy.contactTip,section:'4 §'},1)
  expect(feedback.tick).toBe(5063)
  expect(faultFrames[feedback.tick].outcome).toBe('collision')
  expect(faultFrames.at(-1)!.neighbour!.forced).toBe(false)
  expect(square(4322).state.events[0]).toMatchObject({tick:feedback.tick,rule:'carNearMiss'})
})

it('supports a STOP approach without turning its traffic into an equal junction',()=>{
  const drive=torikatu('right',1695,4051,4276),frames=replayDrive(drive)
  const guide=freeDriveGuide(frames,'en',drive.record.inputs)!
  const markers=guide.timeline.filter(m=>m.key.startsWith('priority-'))
  expect(markers.map(m=>m.label)).toEqual(['Car from the right · Torikatu','Car from the right · Puistokatu'])
  const marker=markers[1]
  expect(guide.describe(frames[marker.tick]).message).toBe(freeGuideText.en.yield)
  expect(guide.describe(frames[drive.state.eventTick!]).message).toBe(eventsFor(drive.state,'en')[0].tip)
})
