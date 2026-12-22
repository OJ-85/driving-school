import {beforeAll,expect,it} from 'vitest'
import {leftTurnDraft} from '../src/content/authored-turns'
import {prepareCollisions} from '../src/sim/collisions'
import {behindOncomingLine,leftTurn,leftTurnLineDistance,oncomingClearedZ,type LeftTurnState} from '../src/sim/left-turn'
import {leftTurnExample} from '../src/sim/left-turn-example'
import {authoredRecording,newRecording,reconstruct,startRecording} from '../src/sim/replay'
import {protectedTurnLights} from '../src/sim/traffic-lights'
import {HZ,neutral} from '../src/sim/vehicle'
import {leftTurnGuide} from '../src/view/left-turn-guide'

beforeAll(prepareCollisions)

it.each(Object.values(leftTurn.scenarios))('compares $id without making oncoming drivers brake',variant=>{
  for (const seed of [0,85,1972,123456,2147483647]) {
    const source=newRecording(seed,variant.id)
    source.inputs.push({...neutral,gas:true})
    const original=structuredClone(source)
    const demo=leftTurnExample(source)!
    expect(source).toEqual(original)
    const frames=reconstruct(demo) as LeftTurnState[]
    expect(frames[0]).toEqual(startRecording(source))
    const last=frames.at(-1)!
    expect(last).toMatchObject({outcome:'finished',events:[],turnComplete:true,mirrorChecked:true,shoulderChecked:true,signal:'off'})
    expect(frames.every(f=>f.traffic.every(car=>!car.brakingForPlayer))).toBe(true)
    const guide=leftTurnGuide(frames,'en','Yellow car')!
    const at=(key:string)=>guide.timeline.find(m=>m.key===key)!.tick
    const arrow=last.signalOffsetSeconds!==undefined
    const order=['mirrorCheck','indicate','shoulderCheck','brake','stopped',arrow?'arrow-green':'cleared1',
      'lastMirror','resumed',...(arrow?['line']:[]),'lastShoulder','turn','complete','indicatorOff'].map(at)
    expect(order.every((tick,i)=>!i || tick>order[i-1])).toBe(true)
    const stop=at('stopped'),move=at('resumed')
    expect(frames.slice(stop,move).every(f=>f.speed===0 && leftTurnLineDistance(f)>0)).toBe(true)
    expect(frames.slice(at('indicate'),at('indicatorOff')).every(f=>f.signal==='left')).toBe(true)
    expect(guide.describe(frames[move]).reading).toContain('Stopped for '+((move-stop)/HZ).toLocaleString('en',{maximumFractionDigits:2})+' s')
    expect(guide.describe(last).message).toContain('Your result is unchanged')
    expect(guide.describe(last).reading).toMatch(/^Yellow car/)
    expect(frames[move].traffic[0].z).toBeGreaterThan(oncomingClearedZ)
    if (arrow) {
      for (const tick of [move,at('line'),at('turn')]) {
        const second=frames[tick].traffic[1]
        expect(protectedTurnLights(tick,last.signalOffsetSeconds!)).toEqual({player:'green',oncoming:'red',cross:'red'})
        expect(behindOncomingLine(second)).toBe(true)
        expect(second.speed).toBe(0)
      }
    } else {
      expect(guide.describe(frames[at('cleared0')]).message).toContain('The second car is')
      expect(frames[move].traffic[1].z).toBeGreaterThan(oncomingClearedZ)
      expect(frames.every(f=>f.traffic.every(car=>car.speed===car.cruise))).toBe(true)
    }
  }
})

it.each([1,7,36,78] as const)('uses the original simulation for version %s',version=>{
  const source={...newRecording(85,leftTurn.scenarios.standard.id),version}
  const demo=leftTurnExample(source)!
  expect(demo.version).toBe(version)
  expect(demo).toEqual(leftTurnExample(source))
  expect(reconstruct(demo).at(-1)).toMatchObject({outcome:'finished',events:[]})
})

it('excludes edited turns and unrelated exercises',()=>{
  expect(leftTurnExample(authoredRecording(leftTurnDraft('protected')))).toBeUndefined()
  expect(leftTurnExample(authoredRecording(leftTurnDraft('standard')))).toBeUndefined()
  expect(leftTurnExample(newRecording())).toBeUndefined()
})
