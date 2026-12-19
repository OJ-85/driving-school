import {beforeAll,expect,it} from 'vitest'
import {cycleCrossingId} from '../src/content/cycle-crossing-practice'
import {freeCrossing,freeCycleCrossing,freeCyclePassText,freeCycleStrength} from '../src/content/free-driving'
import {freeGuideText} from '../src/content/free-guide-text'
import {assess,eventsFor} from '../src/learning/assessment'
import {prepareCollisions} from '../src/sim/collisions'
import {cycleTurn} from '../src/sim/cycle-turn'
import {junctionRules} from '../src/sim/intersection'
import {freeDriveGuide} from '../src/view/free-drive-guide'
import {freeTrafficTraces} from '../src/view/free-traffic-traces'
import {freeRoute} from './free-route'
import {checkRulePair,replayDrive} from './rule-pair'

beforeAll(prepareCollisions)

// Wait for the pedestrian, then vary only the accelerator on the B7 approach.
function crossing(release:number,resume=2501) {
  return freeRoute(undefined,2458,t=>({
    gas:t<=1810 ? t>240 && t<1190 && (t<445 || t%100<18) : t<release || t%100<18 || t>=resume,
    brake:t>=1190 && t<=1810,
  }))
}

it('explains and traces the moving road user while the two crossing decisions overlap',()=>{
  const drive=crossing(1931),frames=replayDrive(drive),trace=freeTrafficTraces(frames)
  expect(drive.state.events).toEqual([])
  for(const lang of ['fi','sv','en'] as const) {
    const guide=freeDriveGuide(frames,lang,drive.record.inputs)!,text=freeGuideText[lang]
    const moments=guide.timeline.filter(m=>/^(walker|bike|walked|cycled)-/.test(m.key))
    expect(moments.map(m=>m.tick)).toEqual([1050,2060,2091,2455])
    expect(moments.map(m=>m.label)).toEqual([text.walker,text.bike,text.walked,text.cycled])
    for(const [tick,z,message] of [[1050,freeCrossing.z,text.crossing],[2060,freeCycleCrossing.z,text.cycle],
      [2100,freeCycleCrossing.z,text.cycle]] as const) {
      expect(guide.describe(frames[tick]).message).toBe(message)
      const {future}=trace(frames[tick])
      expect(future.length).toBeGreaterThan(2)
      expect(future.every(p=>p.z===z)).toBe(true)
    }
    expect(guide.describe(frames[2091]).message).toBe(text.walked)
    expect(guide.describe(frames[2455]).message).toBe(text.cycled)
    expect(assess(drive.state,lang).scores.some(s=>s.strength?.includes(freeCycleStrength[lang]))).toBe(true)
  }
})

for(const [fault,release,resume] of [['cycleNearMiss',1927,2324],['cycleNearMiss',1930,2324],
  ['cycleContact',1932,2501],['cycleYield',1976,2501]] as const) {
  it(fault+' after an unobstructed pedestrian crossing, releasing at '+release,()=>{
    const safe=resume===2324 ? 1926 : 1931
    const clean=crossing(safe,resume),bad=crossing(release,resume)
    const rule=fault==='cycleNearMiss'
      ? {...junctionRules.nearMiss,...freeCyclePassText.fi,section:'Harjoituksen turvaväli pyöräilijään'}
      : {...cycleTurn.rules[fault==='cycleYield' ? 'yield' : 'contact'],section:'8 § ja liite 3.2, B7'}
    const {cleanFrames,faultFrames,feedback}=checkRulePair(clean,bad,fault,rule,fault==='cycleYield'?2:1)
    expect(cleanFrames[safe-1]).toEqual(faultFrames[safe-1])
    expect(clean.state.cyclist!.yielded).toBe(true)
    expect(bad.state.walker!.yielded).toBe(true)
    const frame=faultFrames[feedback.tick]
    if(fault==='cycleNearMiss') {
      expect(frame.cyclePass?.tick).toBe(feedback.tick)
      expect(frame.events).toEqual([])
      expect(feedback.tip).toContain((release===1927?'43':'1')+' cm')
    } else if(fault==='cycleContact') expect(frame.outcome).toBe('collision')
    else {
      expect(frame.cyclist!.braking).toBe(true)
      expect(faultFrames[feedback.tick-1].cyclist!.braking).toBe(false)
    }
    for(const lang of ['fi','sv','en'] as const) {
      const [row]=eventsFor(bad.state,lang)
      expect(row).toMatchObject({practiceId:cycleCrossingId,tick:feedback.tick,section:rule.section})
      const guide=freeDriveGuide(faultFrames,lang,bad.record.inputs)!
      expect(guide.timeline.some(m=>m.key.startsWith('walked-'))).toBe(true)
      expect(guide.timeline.some(m=>m.key.startsWith('cycled-'))).toBe(false)
      expect(guide.describe(frame).message).toBe(row.tip)
    }
  })
}
