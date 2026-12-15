import {freeLanes,freeRoad,freeText,freeTurn} from '../content/free-driving'
import type {LessonLanguage} from '../content/lesson-translations'
import {freeDirection,freeMetres,type FreeDriveState} from '../sim/free-driving'

const heading={fi:'Reittikartta',sv:'Ruttkarta',en:'Route map'}
const streets=freeRoad.segments.map(({from,to})=>'M'+from.x+' '+from.z+'L'+to.x+' '+to.z).join('')

export function freeItinerary(state:FreeDriveState,language:LessonLanguage) {
  if(!state.destination || state.arrived) return
  const copy=freeText[language]
  let lane=freeLanes[state.lane], metres=freeMetres(state)
  const start={x:lane.to.x-lane.dx*metres,z:lane.to.z-lane.dz*metres}
  const points=[start,lane.to]
  const steps=[copy.road+' · '+lane.street.name+' · '+metres+' m']
  // Follow the same tie-breaking choice as the voice prompt at every junction.
  let next=freeTurn(state.lane,state.destination)
  while(next) {
    steps.push(copy[freeDirection(lane,next)]+' · '+next.street.name+' · '+next.length+' m')
    metres+=next.length
    points.push(next.to)
    lane=next
    next=freeTurn(freeLanes.indexOf(lane),state.destination)
  }
  return {start,end:lane.to,points,steps,title:heading[language]+' · '+copy.places[state.destination]+' · '+metres+' m'}
}

export function renderFreeItinerary(panel:HTMLElement,state:FreeDriveState|undefined,language:LessonLanguage) {
  const route=state && freeItinerary(state,language)
  panel.hidden=!route
  if(!route) return
  panel.lang=language
  panel.querySelector('summary')!.textContent=route.title
  const [roads,flag]=Array.from(panel.querySelectorAll('path'))
  roads.setAttribute('d',streets)
  panel.querySelector('polyline')!.setAttribute('points',route.points.map(p=>p.x+','+p.z).join(' '))
  panel.querySelector('circle')!.setAttribute('cx',String(route.start.x))
  panel.querySelector('circle')!.setAttribute('cy',String(route.start.z))
  flag.setAttribute('transform','translate('+route.end.x+' '+route.end.z+')')
  panel.querySelector('ol')!.replaceChildren(...route.steps.map(label=>{
    const row=document.createElement('li')
    row.textContent=label
    return row
  }))
}
