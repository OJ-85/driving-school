import {describe,expect,it} from 'vitest'
import {clipCompletionKeys, clipPassKey, hazardClips, hazardProgress, nextUnfinishedClip} from '../src/learning/hazard-catalog'

describe('hazard practice recommendations',()=>{
  const [first,second,third] = hazardClips
  it('only counts known completions and prefers the recommended driving situation',()=>{
    const passed = new Set(['5/'+first.scenarioId,'teoria/riski-koulu','riskiklippi/obsolete'])
    expect(hazardProgress(passed,third.scenarioId)).toEqual({
      completed:0,total:hazardClips.length,suggested:third,matchesPractice:true,
    })
    passed.add(clipPassKey(third))
    expect(hazardProgress(passed,third.scenarioId)).toMatchObject({completed:1,suggested:first,matchesPractice:false})
    expect(hazardProgress(passed,'course-inspection').suggested).toBe(first)
  })
  it('distinguishes recordings of the same railway exercise',()=>{
    const [a,b] = hazardClips.filter(clip=>clip.scenarioId==='koivula-railway-train')
    expect(hazardProgress(new Set([clipPassKey(a)]),a.scenarioId).suggested).toBe(b)
    expect(hazardProgress(new Set([clipPassKey(b)]),a.scenarioId).suggested).toBe(a)
  })
  it('skips the active clip and completed ones, wraps once, and stops when finished',()=>{
    const passed = new Set(clipCompletionKeys)
    passed.delete(clipPassKey(first))
    passed.delete(clipPassKey(third))
    expect(nextUnfinishedClip(passed,first)).toBe(third)
    expect(nextUnfinishedClip(passed,third)).toBe(first)
    passed.add(clipPassKey(third))
    expect(nextUnfinishedClip(passed,first)).toBeUndefined()
    expect(nextUnfinishedClip(passed,second)).toBe(first)
    passed.add(clipPassKey(first))
    expect(nextUnfinishedClip(passed,second)).toBeUndefined()
    expect(hazardProgress(passed,first.scenarioId)).toMatchObject({
      completed:hazardClips.length,suggested:undefined,matchesPractice:false,
    })
  })
})
