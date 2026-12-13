import { findStreetRoute, type Leg } from '../content/kallio-routing'
import { kamppiGraph, kamppiPlaces, kamppiSteps, type KamppiMap } from '../content/kamppi-routing'
import type { LessonLanguage } from '../content/lesson-translations'
import { routeVoice, words } from './route-preview'
import { queueText, stationChangeId, stationChangeText, stationFrom, stationId, stationQueueId, stationTo, stationWalkId, stationWalkText } from '../content/kamppi-station'

const copy={
  fi:{swap:'Vaihda lähtö ja määränpää',unnamed:'nimetön tie',car:'Henkilöauto',legend:'Sininen viiva näyttää henkilöauton reitin pisteestä A pisteeseen B. Karttaharjoitus perustuu rajattuun karttaotteeseen.'},
  sv:{swap:'Byt start och mål',unnamed:'namnlös väg',car:'Personbil',legend:'Den blå linjen visar rutten för en personbil från A till B. Kartövningen bygger på ett begränsat kartutsnitt.'},
  en:{swap:'Swap start and destination',unnamed:'unnamed road',car:'Passenger car',legend:'The blue line shows the passenger car route from A to B. This map exercise uses a limited street map.'},
}

const laneCopy={
  fi:{lane:'Kaista',or:' tai ',order:'vasemmalta',left:'Pysy vasemmalla',right:'Pysy oikealla'},
  sv:{lane:'Körfält',or:' eller ',order:'från vänster',left:'Håll till vänster på',right:'Håll till höger på'},
  en:{lane:'Lane',or:' or ',order:'from the left',left:'Keep left onto',right:'Keep right onto'},
}

function laneDiagram(choice:NonNullable<ReturnType<typeof kamppiSteps>[number]['choice']>,lang:LessonLanguage) {
  const t=laneCopy[lang],ns='http://www.w3.org/2000/svg'
  const row=document.createElement('span')
  row.className='kamppi-lanes'
  const strip=document.createElement('span')
  strip.setAttribute('aria-hidden','true')
  for (const [i,arrows] of choice.arrows.entries()) {
    const lane=document.createElementNS(ns,'svg')
    lane.setAttribute('viewBox','0 0 32 36')
    if (choice.lanes.includes(i+1)) lane.setAttribute('data-selected','')
    for (const arrow of arrows) {
      const path=document.createElementNS(ns,'path')
      path.setAttribute('d',arrow==='through' ? 'M16 31V5M10 11L16 5L22 11' : 'M16 31V23Q16 16 24 16H28M23 11L28 16L23 21')
      if (arrow==='left') path.setAttribute('transform','translate(32 0) scale(-1 1)')
      lane.append(path)
    }
    strip.append(lane)
  }
  row.append(strip,t.lane+' '+choice.lanes.join(t.or)+' '+t.order+'. ')
  return row
}

function traceRoute(svg:SVGSVGElement,legs:Leg[],map:KamppiMap) {
  const ns='http://www.w3.org/2000/svg'
  const outline=document.createElementNS(ns,'path')
  outline.setAttribute('d','M'+legs[0].start.join(',')+legs.map(l=>'L'+l.end.join(',')).join(''))
  outline.setAttribute('fill','none')
  outline.setAttribute('stroke-linejoin','round')
  outline.setAttribute('stroke','white')
  outline.setAttribute('stroke-width','11')
  const line=outline.cloneNode() as SVGPathElement
  line.setAttribute('stroke','#1248a1')
  line.setAttribute('stroke-width','7')
  line.setAttribute('data-route','')
  svg.append(outline,line)
  const start=legs[0].start,end=legs[legs.length-1].end
  const clamp=(n:number,size:number)=>Math.max(20-size/2,Math.min(n,size/2-20))
  const points=[start,end].map(([x,y])=>[clamp(x,map.width),clamp(y,map.height)])
  // Use leaders where an endpoint is on the map border or markers would overlap.
  if (Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1])<40) {
    points[1][1]=points[0][1]+(points[0][1]>0 ? -42 : 42)
  }
  for (const [i,[x,y]] of points.entries()) {
    const marker=document.createElementNS(ns,'g')
    const pin=document.createElementNS(ns,'path'),dot=document.createElementNS(ns,'circle'),label=document.createElementNS(ns,'text')
    marker.setAttribute('transform','translate('+x+' '+y+')')
    const target=i ? end : start
    pin.setAttribute('d','M0 0L'+(target[0]-x)+','+(target[1]-y))
    pin.setAttribute('stroke','#112c42')
    pin.setAttribute('stroke-width','4')
    dot.setAttribute('r','17')
    dot.setAttribute('fill','#112c42')
    dot.setAttribute('stroke','white')
    dot.setAttribute('stroke-width','2')
    label.setAttribute('text-anchor','middle')
    label.setAttribute('y','8')
    label.setAttribute('font-size','23')
    label.setAttribute('fill','white')
    label.textContent=i ? 'B' : 'A'
    marker.append(pin,dot,label)
    svg.append(marker)
  }
}

export function createKamppiPlanner(map:KamppiMap,language:()=>LessonLanguage,volume:()=>number,redraw:()=>void,drive:(id:string)=>void) {
  const graph=kamppiGraph(map)
  const panel=document.querySelector<HTMLDetailsElement>('#kamppi-planner')!
  const from=document.querySelector<HTMLSelectElement>('#kamppi-from')!,to=document.querySelector<HTMLSelectElement>('#kamppi-to')!
  const swap=document.getElementById('kamppi-swap')!,list=document.getElementById('kamppi-directions')!
  const info=document.getElementById('kamppi-info')!
  const station=document.getElementById('kamppi-station-route')!,start=document.getElementById('drive-kamppi-station')!
  station.addEventListener('click',()=>{
    from.value=stationFrom
    to.value=stationTo
    redraw()
    start.focus()
  })
  const queue=document.getElementById('drive-kamppi-queue')!
  const walk=document.getElementById('drive-kamppi-walk')!
  const change=document.getElementById('drive-kamppi-change')!
  change.addEventListener('click',()=>drive(stationChangeId))
  walk.addEventListener('click',()=>drive(stationWalkId))
  start.addEventListener('click',()=>drive(stationId))
  queue.addEventListener('click',()=>drive(stationQueueId))
  const {silence,updateVoice}=routeVoice(panel,list,document.querySelector<HTMLButtonElement>('#kamppi-listen')!,language,volume)
  const nodes=new Map(kamppiPlaces(graph.places,'fi').map(p=>[p.id,p.nodes]))
  swap.addEventListener('click',()=>{
    const start=from.value
    from.value=to.value
    to.value=start
    redraw()
  })
  for (const select of [from,to]) select.addEventListener('change',redraw)
  panel.addEventListener('toggle',redraw)
  panel.hidden=false

  function render() {
    const lang=language(),t=words[lang],places=kamppiPlaces(graph.places,lang)
    panel.querySelector('summary')!.textContent=t.title
    panel.querySelector('label[for=kamppi-from]')!.textContent=t.from
    panel.querySelector('label[for=kamppi-to]')!.textContent=t.to
    swap.textContent=copy[lang].swap
    station.textContent={fi:'Näytä Asema-aukion ajoharjoitus',sv:'Visa körövningen till Stationsplatsen',en:'Show the Asema-aukio driving exercise'}[lang]
    start.textContent={fi:'Aja Asema-aukiolle',sv:'Kör till Stationsplatsen',en:'Drive to Asema-aukio'}[lang]
    queue.textContent=queueText[lang].start
    walk.textContent=stationWalkText[lang].start
    change.textContent=stationChangeText[lang].start
    for (const [select,defaultId] of [[from,'Mannerheimintie · pohjoisreuna'],[to,'Annankatu / Eerikinkatu']] as const) {
      const selected=select.value || defaultId
      select.replaceChildren(...places.map(p=>new Option(p.label,p.id)))
      select.value=selected
    }
  }

  function draw(svg:SVGSVGElement) {
    silence()
    document.getElementById('kamppi-street-choice')!.hidden=panel.open
    station.hidden=from.value===stationFrom && to.value===stationTo
    change.hidden=walk.hidden=queue.hidden=start.hidden=!station.hidden
    list.replaceChildren()
    list.hidden=true
    updateVoice()
    if (!panel.open) return
    const lang=language(),t=words[lang],local=copy[lang]
    const legs=findStreetRoute(graph,nodes.get(from.value)!,nodes.get(to.value)!)
    const metres=(n:number)=>Math.round(n).toLocaleString(lang)+' m'
    const distance=legs?.reduce((sum,leg)=>sum+leg.length,0)
    info.textContent=distance ? [local.car,t.distance,metres(distance)].join(' · ') : legs ? t.same : t.missing
    svg.setAttribute('aria-label',[from.selectedOptions[0].text,to.selectedOptions[0].text,info.textContent].join(' · '))
    if (!legs?.length) {
      document.getElementById('kamppi-legend')!.hidden=true
      return
    }
    traceRoute(svg,legs,map)
    document.getElementById('kamppi-legend')!.textContent=local.legend
    for (const {maneuver,road,length,exit,choice,fork} of kamppiSteps(graph,legs)) {
      const li=document.createElement('li')
      const name=(lang==='sv' && road.sv) || road.name || local.unnamed
      let action=exit ? {fi:'Liikenneympyrästä '+exit+'. liittymä',sv:'I cirkulationsplatsen, ta avfart '+exit+' mot',
        en:'At the roundabout take exit '+exit+' onto'}[lang] : t[maneuver]
      if (choice?.move==='through' && lang==='en') action='Continue straight on'
      if (fork && (maneuver==='left' || maneuver==='right')) action=laneCopy[lang][maneuver]
      const direction=road.roundabout ? {fi:'Jatka liikenneympyrässä pisteeseen B',sv:'Fortsätt i cirkulationsplatsen till B',
        en:'Follow the roundabout to B'}[lang] : action+(lang==='fi' ? ' · ' : ' ')+name
      if (choice) li.append(laneDiagram(choice,lang))
      li.append(direction+' · '+metres(length))
      list.append(li)
    }
    list.hidden=false
    updateVoice()
  }
  return {render,draw,get active(){return panel.open}}
}
