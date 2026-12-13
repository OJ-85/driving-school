import { expect,it } from 'vitest'
import { readSignpostedRoad } from '../src/content/signposted-road'
import { signpostedRoad } from '../src/content/road-scenarios'
import { detour,missedRouteSign,signposted,signedDriveCue,startSignposted,stepSignposted } from '../src/sim/signposted'
import { newRecording,reconstruct,startSession } from '../src/sim/replay'
import { assess,translateSavedAssessment } from '../src/learning/assessment'
import { driveReport } from '../src/learning/history'
import { savedTranslatedTask } from '../src/view/saved-lesson'
import { neutral,type Input } from '../src/sim/vehicle'

function drive(key:'koskela'|'rantala',turn:-1|0|1,intersection=1,signal=true) {
  const variant=signposted.scenarios[key], recording=newRecording(85,variant.id)
  let s=startSignposted(variant),turnAt:number|undefined,released=false
  const junction=signpostedRoad.boards[intersection].incoming.to
  while(s.outcome==='driving'){
    const t=s.tick, i:Input={...neutral,brake:t<41,gas:t>=41&&t%52<9}
    if (turn && s.z<junction.z+turn*2.25+4.65+.22*s.speed && turnAt===undefined) {
      turnAt=t
      if(signal) i.signal=turn===1?'right':'left'
    }
    if(turnAt!==undefined){
      if(Math.abs(s.heading+s.speed*.24*Math.tan(s.steering)/2.65)>Math.PI/2) released=true
      i.steer=released?0:turn
    }
    recording.inputs.push(i)
    s=stepSignposted(s,i)
  }
  return {s,recording}
}

it.each([['koskela',-1],['rantala',1]] as const)('drives to %s by the indicated exits and reproduces both decisions', (key,turn)=>{
  const {s,recording}=drive(key,turn)
  expect(s).toMatchObject({outcome:'finished',events:[]})
  expect(missedRouteSign(s)).toBeUndefined()
  expect(s.decisions.map(d=>d.to)).toEqual(['kylat',key])
  const replay=reconstruct(recording)
  expect(replay.at(-1)).toEqual(s)
  for(const [i,d] of s.decisions.entries()) expect(replay[d.tick]).toMatchObject({decisions:s.decisions.slice(0,i+1)})
})
it('records the actual road chosen at either junction, including continuing straight beyond the second sign',()=>{
  for(const [turn,junction,road] of [[1,0,'kumpula'],[-1,1,'koskela'],[0,1,'niemela']] as const){
    const {s}=drive('rantala',turn,junction)
    expect(s).toMatchObject({outcome:'off-route',events:[{rule:'direction',tick:s.decisions.at(-1)!.tick}]})
    expect(s.decisions.at(-1)?.to).toBe(road)
    expect(missedRouteSign(s)).toEqual({number:junction+1,direction:junction===0?'suoraan':'oikealle'})
  }
})
it('reports driving faults independently of choosing the correct village',()=>{
  expect(drive('rantala',1,1,false).s).toMatchObject({outcome:'finished',events:[{rule:'signal'}]})
  const s=startSignposted(signposted.scenarios.koskela)
  expect(stepSignposted({...s,x:5},neutral)).toMatchObject({outcome:'off-route',events:[{rule:'edge'}]})
  expect(stepSignposted({...s,x:-2},neutral).events[0].rule).toBe('lane')
  expect(stepSignposted({...s,speed:19,overLimitTicks:59},neutral).events[0].rule).toBe('speed')
  const timeout=stepSignposted({...s,tick:60*signposted.triggers.timeLimitSeconds-1},neutral)
  expect(timeout.outcome).toBe('timeout')
  expect(missedRouteSign(timeout)).toBeUndefined()
})
it('shows only the board on approach and presents every option for either destination',()=>{
  const s=startSignposted(signposted.scenarios.koskela)
  expect(signedDriveCue(s)).not.toContain('suoraan')
  const near={...s,z:75}
  expect(signedDriveCue(near)).toContain('Koskela ja Rantala suoraan · Kumpula oikealle')
  expect(signedDriveCue({...near,destination:'Rantala'}).split('Suunnistustaulu')[1]).toBe(signedDriveCue(near).split('Suunnistustaulu')[1])
  expect(signedDriveCue(near,'sv')).toContain('Koskela och Rantala rakt fram · Kumpula till höger')
  expect(signedDriveCue(near,'en')).toContain('Koskela and Rantala straight ahead · Kumpula right')
  const second={...s,z:-76,decisions:[{board:0,to:'kylat',tick:123}]}
  expect(signedDriveCue(second)).toContain('Niemelä suoraan · Koskela vasemmalle · Rantala oikealle')
  expect(signedDriveCue(second,'sv')).toContain('Niemelä rakt fram · Koskela till vänster · Rantala till höger')
  expect(signedDriveCue(second,'en')).toContain('Niemelä straight ahead · Koskela left · Rantala right')
  const files=Object.keys(import.meta.glob('/src/audio/fi/signposted/*.mp3',{query:'?url'}))
  expect(files.sort()).toEqual(Object.values(signposted.scenarios).map(v=>'/src/audio/fi/signposted/'+v.id+'.mp3').sort())
})
it.each([...Object.values(signposted.scenarios),detour.scenarios.koskela])('preserves scores when reopening $id in another language',variant=>{
  const frame=startSession(variant.id)
  if(frame.world!=='signposted') throw Error('Expected signed route')
  const end={...frame,outcome:'finished' as const}
  const report=driveReport(end,variant.id,variant.title)
  expect(savedTranslatedTask(report)?.id).toBe(variant.id)
  const original=report.assessment
  expect(original.scores.filter(row=>row.strength)).toHaveLength(Object.keys(variant.goals).length)
  for(const language of ['sv','en'] as const){
    const saved=translateSavedAssessment(original,end,language)
    expect(saved).toEqual(assess(end,language))
    for(const [i,row] of original.scores.entries()){
      expect(saved.scores[i].grade).toBe(row.grade)
      if(row.strength){
        expect(saved.scores[i].strength).toBeTruthy()
        expect(saved.scores[i].strength).not.toBe(row.strength)
      }
    }
  }
  expect(report.assessment).toEqual(assess(end,'fi'))
})
it('rejects a disconnected sign, an ambiguous destination and a missing route continuation',()=>{
  let file=structuredClone(signposted)
  file.map.boards[0].choices[0].to='niemela'
  expect(()=>readSignpostedRoad(file)).toThrow('.exit')
  file=structuredClone(signposted)
  file.map.boards[0].choices[1].destinations=['Koskela']
  expect(()=>readSignpostedRoad(file)).toThrow('.choices')
  file=structuredClone(signposted)
  file.scenarios.rantala.destination='Kumpula'
  expect(()=>readSignpostedRoad(file)).toThrow('.destination')
})
