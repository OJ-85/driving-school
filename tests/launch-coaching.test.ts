import { beforeAll, expect, it } from 'vitest'
import type { LessonLanguage } from '../src/content/lesson-translations'
import { keyboardClutch } from '../src/controls/steering'
import { prepareCollisions } from '../src/sim/collisions'
import { startPractice, stepPractice, type PracticeState } from '../src/sim/practice'
import { stopMargins } from '../src/sim/stop-bay'
import { neutral } from '../src/sim/vehicle'
import { launchGuidance } from '../src/view/launch-coaching'

beforeAll(prepareCollisions)

const guide=(s:PracticeState,lang:LessonLanguage='en')=>launchGuidance(s,lang,(action,locale)=>{
  if (lang!==locale) throw Error('Wrong binding language')
  return action
})

// Repeat short taps with a pause between them. The gas and brake are continuous,
// while selecting gears and setting the parking brake are keydown events.
function follow(s:PracticeState, lang:LessonLanguage, tap:number, delay:number) {
  const queue:string[]=[]
  let last='', held=0, pause=0
  for (let i=0;i<1800 && s.outcome==='driving';i++) {
    queue.push(guide(s,lang).action)
    if (queue.length<=delay) {
      s=stepPractice(s,neutral)
      continue
    }
    const next=queue.shift()!
    const on=(name:string)=>next.includes('('+name+')')
    const press=(name:string)=>on(name) && !last.includes('('+name+')')
    const tapping=/Napauta|Tryck kort|Tap to/.test(next)
    if (pause>0) pause--
    if (on('clutchLift') && (!tapping || !pause)) held++
    else held=0
    const clutch=press('clutchDown') ? 1 : held ? keyboardClutch(s.manual!.clutch,held) : undefined
    if (tapping && held===tap) pause=tap+1
    s=stepPractice(s,{...neutral,gas:on('gas'),brake:on('brake'),restart:press('restart'),clutch,
      selectGear:press('drive')?'D':press('neutral')?'N':undefined,
      parkingBrake:press('parkingBrake') ? !s.parkingBrake : undefined})
    last=next
  }
  expect(s.outcome,last+' at z='+s.z).toBe('finished')
  expect(stopMargins(s).inside).toBe(true)
  expect(s.gear).toBe('N')
  if (s.manual?.hill) expect(s.parkingBrake).toBe(true)
  return s
}

for (const variant of ['manual','hillStart'] as const) {
  it.each(['fi','sv','en'] as const)('guides '+variant+' in %s with short taps and delayed responses',lang=>{
    for (const tap of [6,10,12]) for (const delay of [0,12,24]) {
      const s=follow(startPractice(variant),lang,tap,delay)
      expect(s.manual?.stalls).toEqual([])
      expect(s.manual?.hill?.maxRollback ?? 0).toBe(0)
    }
  })

  it('recovers from a stalled '+variant+' and an early stop',()=>{
    let s=stepPractice(startPractice(variant),{...neutral,clutch:1,selectGear:'D'})
    s=stepPractice(s,{...neutral,clutch:0})
    expect(s.manual?.running).toBe(false)
    expect(guide(s).action).toContain('(clutchDown)')
    s=stepPractice(s,{...neutral,clutch:1})
    expect(guide(s).action).toContain('(neutral)')
    expect(follow(s,'en',10,12).manual?.stalls).toHaveLength(1)

    s=stepPractice(startPractice(variant),{...neutral,clutch:1,selectGear:'D'})
    for(let i=0;i<120;i++) s=stepPractice(s,{...neutral,clutch:.25,gas:true,parkingBrake:false})
    s=stepPractice(s,{...neutral,clutch:0})
    for(let i=0;i<90;i++) s=stepPractice(s,{...neutral,clutch:1,brake:true})
    expect(s.manual?.launched).toBe(true)
    expect(s.speed).toBe(0)
    expect(stopMargins(s).inside).toBe(false)
    expect(follow(s,'sv',12,12).manual?.stalls).toEqual([])
  })
}

it('stops rollback and secures the car before asking for first gear',()=>{
  let s=startPractice('hillStart')
  for(let i=0;i<160;i++) s=stepPractice(s,{...neutral,parkingBrake:false})
  expect(s.speed).toBeLessThan(0)
  expect(guide(s).action).toContain('(brake)')
  for(let i=0;i<60;i++) s=stepPractice(s,{...neutral,brake:true})
  expect(guide(s).action).toContain('(parkingBrake)')
  expect(guide(s).hint).not.toContain('rolling backwards')
  expect(follow(s,'fi',10,12).manual?.stalls).toEqual([])
})

it('waits for gas at the biting point before releasing the hill brake',()=>{
  let s=stepPractice(startPractice('hillStart'),{...neutral,clutch:1,selectGear:'D'})
  s=stepPractice(s,{...neutral,clutch:.38})
  expect(guide(s).action).toBe('Hold the gas (gas) · Keep the clutch here')
  for(let i=0;i<30;i++) s=stepPractice(s,{...neutral,gas:true})
  expect(guide(s).action).toContain('Release the parking brake (parkingBrake)')
  expect(follow(s,'en',6,12).manual?.hill?.maxRollback).toBe(0)
})

it('offers a retry after passing the bay in the forward-only exercise',()=>{
  const s=startPractice('manual')
  expect(guide({...s,z:-14}).action).toContain('(retry)')
})
