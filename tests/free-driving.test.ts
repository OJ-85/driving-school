import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { freeDestinations, freeDriveId, freeLanes, freeTurn } from '../src/content/free-driving'
import { freeCue, freeNavigation, startFreeDrive, stepFreeDrive } from '../src/sim/free-driving'
import freeVoice from '../src/content/free-driving-voice.json'
import { navigationSpeech } from '../src/view/driving-speech'
import { freeItinerary } from '../src/view/free-itinerary'
import { newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { playRecording } from '../src/sim/headless'
import { packReplay } from '../src/learning/history'
import { neutral } from '../src/sim/vehicle'
import type { Check } from '../src/sim/observation'
import { assess } from '../src/learning/assessment'

beforeAll(prepareCollisions)

it('preserves the selected destination through a packed headless replay and rejects mismatched headers',async () => {
  const record = newRecording(123456,freeDriveId)
  record.freeDestination = 'market'
  record.inputs.push({...neutral,cabin:'finish'})
  const result = await playRecording(packReplay(record))
  expect(result.seed).toBe(123456)
  expect(result.state).toMatchObject({world:'free-drive',destination:3,outcome:'finished'})
  expect(() => startRecording({...record,freeDestination:'unknown'})).toThrow()
  expect(() => startRecording({...record,version:1})).toThrow()
})

it('provides a matching Finnish recording and caption for every approach, destination and arrival',() => {
  const spoken = new Set<string>()
  const transcripts:Record<string,string> = freeVoice
  expect(freeNavigation(startFreeDrive(0))).toBeUndefined()
  for (const [lane] of freeLanes.entries()) for (const destination of [1,2,3]) {
    for (const arrived of [false,true]) {
      const state = {...startFreeDrive(destination),lane,arrived}
      const cue = freeNavigation(state)!
      expect(transcripts[cue.voice]).toBeTruthy()
      expect(freeCue(state,'fi')).toContain(transcripts[cue.voice])
      expect(navigationSpeech(state,'fi')).toEqual({recording:'free-driving/'+cue.voice, text:transcripts[cue.voice], approach:arrived ? undefined : lane})
      spoken.add(cue.voice)
    }
  }
  expect([...spoken].sort()).toEqual(Object.keys(transcripts).sort())
  expect(Object.keys(import.meta.glob('/src/audio/fi/free-driving/*.mp3',{query:'?url'})).sort())
    .toEqual([...spoken].map(cue=>'/src/audio/fi/free-driving/'+cue+'.mp3').sort())
})

it('previews the navigator from the current position through to each destination',()=>{
  expect(freeItinerary(startFreeDrive(0),'fi')).toBeUndefined()
  expect(freeItinerary({...startFreeDrive(1),arrived:true},'sv')).toBeUndefined()
  for(const [lane,road] of freeLanes.entries()) for(const destination of [1,2,3]) {
    const state={...startFreeDrive(destination),lane,x:road.to.x-27*road.dx,z:road.to.z-27*road.dz}
    const route=freeItinerary(state,'en')!
    expect(route.start).toEqual({x:state.x,z:state.z})
    expect(route.end.id).toBe(freeDestinations[destination])
    expect(route.steps[0]).toBe('Current street · '+road.street.name+' · 27 m')
    expect(route.points).toHaveLength(route.steps.length+1)
    if(route.steps.length>1) {
      const instruction=freeNavigation(state)!
      const action={left:'Turn left',right:'Turn right',ahead:'Continue straight',arrived:''}
      expect(route.steps[1]).toBe(action[instruction.action]+' · '+instruction.street+' · 90 m')
      expect(route.points[2]).not.toBe(road.from)
    }
  }
})

it('routes from every legal approach to each destination and allows the driver to take a different turn',() => {
  for (const [index,lane] of freeLanes.entries()) {
    for (let dest=1;dest<freeDestinations.length;dest++) {
      let at = index
      const seen = new Set<number>()
      while (freeLanes[at].to.id !== freeDestinations[dest]) {
        expect(seen.has(at)).toBe(false)
        seen.add(at)
        const next = freeTurn(at,dest)!
        expect(next.from.id).toBe(freeLanes[at].to.id)
        at = freeLanes.indexOf(next)
      }
    }
    expect(freeTurn(index,0)).toBeUndefined()
    expect(lane.street.limit).toBe(30)
  }
  const start = startFreeDrive(1), planned = freeTurn(start.lane,1)!
  const other = freeLanes.find(l => l.from.id === 'square' && l.to.id !== planned.to.id && l.to.id !== 'south')!
  const car = stepFreeDrive({...start,x:other.start.x+12*other.dx,z:other.start.z+12*other.dz,heading:Math.atan2(other.dx,-other.dz)},neutral)
  expect(car.outcome).toBe('driving')
  expect(car.lane).toBe(freeLanes.indexOf(other))
  expect(freeCue(car,'en')).toContain('Library')
  expect(freeCue(car,'en')).not.toBe(freeCue(start,'en'))
})

it('can drive to the library via the park, through four connected junctions, using ordinary controls',() => {
  const waypoints = [[2.5,6],[4,3],[10,2.5],[84,2.5],[89,1],[92,-3],[92.5,-11],
    [92.5,-82],[91,-88],[87,-91],[81,-92.5],[0,-92.5],[-85,-92.5]]
  let car=startFreeDrive(1), waypoint=0
  const streets = new Set<string>()
  const checks:Partial<Record<number,Check>>={970:'mirror-left',975:'shoulder-left',980:'mirror-right',990:'shoulder-right'}
  for (let t=0;t<12000 && !car.arrived && car.outcome==='driving';t++) {
    const [x,z]=waypoints[waypoint]
    if (Math.hypot(x-car.x,z-car.z)<4 && waypoint<waypoints.length-1) waypoint++
    const [toX,toZ]=waypoints[waypoint]
    const bearing=Math.atan2(toX-car.x,car.z-toZ)
    const difference=bearing-car.heading
    const steer=Math.max(-1,Math.min(1,2.6*Math.atan2(Math.sin(difference),Math.cos(difference))))
    car=stepFreeDrive(car,{...neutral,gas:car.speed<3.2,steer,check:checks[t]})
    streets.add(freeLanes[car.lane].street.name)
  }
  expect({arrived:car.arrived,outcome:car.outcome,streets:[...streets]}).toEqual({
    arrived:true,outcome:'driving',streets:['Keskuskatu','Torikatu','Puistokatu','Kirjastokatu'],
  })
  const observations=car.events.filter(e=>e.rule==='turnObservation')
  expect(observations.map(e=>[e.street,e.missed])).toEqual([
    ['Puistokatu','mirror'],['Puistokatu','shoulder'],['Kirjastokatu','mirror'],['Kirjastokatu','shoulder'],
  ])
  expect(car.distance).toBeGreaterThan(390)
  expect(car.events.filter(e=>e.rule==='signal').map(e=>e.street)).toEqual(['Torikatu','Puistokatu','Kirjastokatu'])
})

it('keeps driving on arrival, records speed on the actual street, and replays voluntary completion',() => {
  const arrived = stepFreeDrive({...startFreeDrive(2),x:88,z:-87},neutral)
  expect(arrived.arrived).toBe(true)
  expect(arrived.outcome).toBe('driving')
  expect(freeCue(arrived,'sv')).toContain('Du är framme')
  const record = newRecording(85,freeDriveId)
  record.freeDestination = 'none'
  record.inputs = [...Array(400).fill({...neutral,gas:true}),{...neutral,cabin:'finish'}]
  const end = reconstruct(record).at(-1)!
  if(end.world !== 'free-drive') throw Error('Wrong world')
  expect(end.outcome).toBe('finished')
  expect(end.arrived).toBe(false)
  expect(end.events.map(e=>e.rule)).toEqual(['speed'])
  expect(assess(end,'en').events[0].title).toContain('Keskuskatu')
  expect(assess(stepFreeDrive(startFreeDrive(1),{...neutral,cabin:'finish'})).scores.every(row=>row.grade===null)).toBe(true)
  expect(stepFreeDrive({...arrived,x:35,z:35},neutral).events.at(-1)?.rule).toBe('edge')
})
