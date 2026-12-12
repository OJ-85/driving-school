import { expect, it } from 'vitest'
import { defaultKallioRoute, plannedKallioId, plannedRoute, routePoint } from '../src/content/kallio-route-drive'
import { kallioId } from '../src/content/kallio-approach'
import { plannedNavigation, startKallio, stepKallio } from '../src/sim/kallio'
import { neutral } from '../src/sim/vehicle'
import { newRecording, startRecording } from '../src/sim/replay'
import { packReplay } from '../src/learning/history'
import { playRecording } from '../src/sim/headless'
import { navigationSpeech } from '../src/view/driving-speech'

it('drives the three-street default route using steering and pedals and replays its turn and arrival',async()=>{
  const record=newRecording(85,plannedKallioId),route=plannedRoute(record.kallioRoute!)
  const phases=new Set<string>()
  let state=startKallio(defaultKallioRoute),firstRight=0
  for (let i=0;i<5000 && state.outcome==='driving';i++) {
    const cue=plannedNavigation(state)
    phases.add(cue.action)
    if (!firstRight && cue.action==='right') firstRight=state.tick
    const target=routePoint(route,Math.min(route.length,state.along+7),1.75)
    const dx=target.x-state.x,dz=target.z-state.z,angle=Math.atan2(dx,-dz)-state.heading
    const steer=Math.max(-1,Math.min(1,Math.atan2(5.3*Math.sin(angle),Math.hypot(dx,dz))/0.52))
    const stop=route.length-5.5
    const input={...neutral,analog:true as const,steer,gas:state.speed<4.2 && state.along<stop-0.8,brake:state.along>=stop-state.speed**2/13-0.4}
    record.inputs.push(input)
    state=stepKallio(state,input)
  }
  expect([...phases]).toEqual(['follow','straight','right','bay','stop'])
  expect(state).toMatchObject({outcome:'finished',speed:0,events:[]})
  const replay=packReplay(record)
  expect((await playRecording(replay)).state).toEqual(state)
  const turn=(await playRecording(replay,firstRight)).state
  expect(navigationSpeech(turn,'sv')).toMatchObject({recording:'kallio/right',text:'Sväng höger · Femte Linjen'})
})

it('distinguishes a wrong street from leaving the carriageway and requires the whole car in the destination bay',()=>{
  const route=plannedRoute(defaultKallioRoute),state=startKallio(defaultKallioRoute)
  const other=plannedRoute({from:'1525997449',to:'edge-75731410-1-1'})
  expect(stepKallio({...state,...routePoint(other,other.length-12,1.75)},neutral)).toMatchObject({outcome:'off-route',events:[{rule:'miss'}]})
  expect(stepKallio({...state,...routePoint(route,40,9)},neutral)).toMatchObject({outcome:'collision',events:[{rule:'kerb'}]})
  for (const [at,right] of [[route.bayStart,1.75],[route.bayEnd,1.75],[route.length-5,-1.75]]) {
    expect(stepKallio({...state,...routePoint(route,at,right)},neutral).outcome).toBe('driving')
  }
})

it('rejects unknown, forbidden and missing route selections along with route data on unrelated recordings',()=>{
  const record=newRecording(85,plannedKallioId)
  for (const selection of [undefined,{}, {from:'missing',to:'1525997444'},{from:'1525997444',to:'1525997449'},
    {from:defaultKallioRoute.to,to:defaultKallioRoute.from},{from:'1525997444',to:'1525997444'}]) {
    expect(()=>startRecording({...record,kallioRoute:selection})).toThrow()
  }
  for (const scenarioId of [kallioId,'koivula-practice']) expect(()=>startRecording({...record,scenarioId})).toThrow()
})
