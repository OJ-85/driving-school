import {expect,it} from 'vitest'
import {cycleCrossingId,unsignedCycleId,unsignedCycleText} from '../src/content/cycle-crossing-practice'
import {freePositionTips} from '../src/content/free-driving'
import {residentialRule} from '../src/content/residential-feedback'
import {assess,eventsFor,translateSavedAssessment} from '../src/learning/assessment'
import {cycleTurn} from '../src/sim/cycle-turn'
import {startFreeDrive,type FreeDriveState} from '../src/sim/free-driving'

const place={tick:60,street:'Keskuskatu'}
it('only cites the posted speed when the recording supplies the limit and speed',()=>{
  const end:FreeDriveState={...startFreeDrive(0),events:[
    {...place,rule:'speed',limit:30,speedKmh:30.02},
    {...place,rule:'speed'},
    {...place,rule:'contact'},
    {...place,rule:'lane'},
  ]}
  for(const lang of ['fi','sv','en'] as const) {
    const [speed,legacy,impact,lane]=eventsFor(end,lang)
    expect(speed).toMatchObject({section:'8 § ja liite 3.3, C32',lawCheckedOn:'2026-12-19'})
    expect(speed.tip).toContain('< 1')
    expect(legacy.section).toBe('Harjoituksen nopeusrajoitus')
    expect(legacy.lawCheckedOn).toBeUndefined()
    expect(impact).toMatchObject({section:'4 §',lawCheckedOn:'2026-12-19'})
    expect(lane).toMatchObject({tip:freePositionTips[lang].lane,lawCheckedOn:'2026-12-19'})
  }
})

for(const [scenarioId,rule] of [[cycleCrossingId,'cycleYield'],[cycleCrossingId,'cycleContact'],
  [unsignedCycleId,'cycleContact'],[cycleCrossingId,'lane']] as const) {
  it('preserves the original evidence in '+scenarioId+' archived '+rule+' reports',()=>{
    const end:FreeDriveState={...startFreeDrive(0),scenarioId,tick:60,events:[
      rule==='lane' ? {...place,rule,over:1.75} : {...place,rule},
    ]}
    const report=assess(end)
    const unsigned=scenarioId===unsignedCycleId
    const key=rule==='cycleYield' ? 'yield' : 'contact'
    const tip=(lang:'fi'|'sv'|'en')=>rule==='lane' ? freePositionTips[lang].lane :
      unsigned ? unsignedCycleText[lang].tip : residentialRule('turn',key,cycleTurn.rules[key],lang).tip
    const old={...report.events[0],tip:tip('fi'),section:rule==='lane' ? 'Tieliikennelaki 19 §' : unsigned ? '4 §' : 'liite 3.2, B7',
      lawCheckedOn:rule==='lane' ? undefined : '2026-12-05'}
    const note={...old,tip:'Oma huomio'}
    for(const lang of ['sv','en'] as const) {
      const current=eventsFor(end,lang)[0]
      expect(current.tip).not.toBe(tip(lang))
      const saved=translateSavedAssessment({...report,events:[old,note]},end,lang)
      expect(saved.events).toEqual([{...old,title:current.title,tip:tip(lang)},note])
      expect(translateSavedAssessment(report,end,lang).events).toEqual([current])
    }
  })
}
