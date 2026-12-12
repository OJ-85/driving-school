import type { LessonLanguage } from '../content/lesson-translations'
import type { KallioEndpoints } from '../content/kallio-route-drive'
import { kallioCrossingSigns, kallioCrossings, kallioYieldText } from '../content/kallio-crossings'
import { kallioSharedPaths } from '../content/kallio-shared-paths'
import { busStopLabel, kallioBusStops } from '../content/kallio-bus-stops'
import busStopIcon from '../art/signs/E6.svg?url'
import { kallioRails } from '../content/kallio-tracks'

const sharedPathKey={
  fi:'Ruskea katkoviiva näyttää yhdistetyn pyörätien ja jalkakäytävän. Väylä haarautuu Itäiselle Papinkadulle ja Agricolankadun suojatielle.',
  sv:'Den bruna streckade linjen visar den gemensamma gång- och cykelbanan. Den förgrenar sig till Östra Prästgatan och övergångsstället vid Agricolagatan.',
  en:'Brown dashes show the shared walking and cycling path. Its branches lead to Itäinen Papinkatu and the crossing at Agricolankatu.',
}

const signKey={
  fi:{label:'Näytä suojatiemerkit',note:'Siniset neliöt näyttävät liikennemerkkien sijainnit. Ajonäkymän merkkien suunnat ovat arvioita.'},
  sv:{label:'Visa vägmärken för övergångsställen',note:'Blå rutor visar vägmärkenas lägen. Deras riktningar i körvyn är uppskattade.'},
  en:{label:'Show pedestrian crossing signs',note:'Blue squares show sign locations. Sign directions in the driving view are estimated.'},
}

const crossingKey = {
  fi:{label:'Suojatiet valitulla kadulla',legend:['◆ Merkitty suojatie','◇ Merkintätieto puuttuu','× Liittyvä kulkuväylä rakenteilla']},
  sv:{label:'Övergångsställen på vald gata',legend:['◆ Markerat övergångsställe','◇ Uppgift om markering saknas','× Anslutande passage under byggnad']},
  en:{label:'Crossings on the selected street',legend:['◆ Marked crossing','◇ Markings unspecified','× Connecting path under construction']},
}

const copy = {
  fi:{title:'Helsinki · Kallion katukartta',street:'Korosta katu',close:'Sulje',loading:'Ladataan karttaa…',error:'Kartta ei latautunut. Avaa kartta uudelleen.',one:'Nuolet näyttävät yksisuuntaisten osuuksien ajosuunnan.',two:'Kaksisuuntainen katu.'},
  sv:{title:'Helsingfors · Gatukarta över Berghäll',street:'Markera en gata',close:'Stäng',loading:'Laddar kartan…',error:'Kartan kunde inte laddas. Öppna den igen.',one:'Pilarna visar körriktningen på enkelriktade avsnitt.',two:'Dubbelriktad gata.'},
  en:{title:'Helsinki · Kallio street map',street:'Highlight a street',close:'Close',loading:'Loading map…',error:'The map could not be loaded. Open it again to retry.',one:'Arrows show the direction of travel on one-way sections.',two:'Two-way street.'},
}
type MapData = typeof import('../../data/osm/kallio-v1.json')

export function createKallioMap(language:() => LessonLanguage, chooseDrive:(selection?:KallioEndpoints)=>void,volume:()=>number,chooseCrossing:()=>void) {
  const dialog = document.querySelector<HTMLDialogElement>('#kallio-map')!
  const open = document.getElementById('open-kallio-map')!
  const select = dialog.querySelector<HTMLSelectElement>('#kallio-street')!
  const drawing = dialog.querySelector('svg')!
  const showSigns=dialog.querySelector<HTMLInputElement>('#kallio-show-signs')!
  const signNote=dialog.querySelector<HTMLElement>('#kallio-sign-note')!
  const info = dialog.querySelector<HTMLElement>('[role=status]')!
  const drive = document.getElementById('open-kallio-drive')!
  drive.addEventListener('click',()=>{ dialog.close(); chooseDrive() })
  const crossingDrive=document.getElementById('open-kallio-yield')!
  crossingDrive.addEventListener('click',()=>{ dialog.close(); chooseCrossing() })
  let data: MapData | undefined
  let planner:ReturnType<typeof import('./kallio-planner').createPlanner>|undefined
  let failed = false

  function draw(map:MapData) {
    const nodes:Record<string,number[]> = map.nodes
    const point = (id:number) => nodes[id].join(',')
    const selected = select.value
    const parts:SVGElement[] = []
    function path(d:string,fill:string,stroke:string,width:number) {
      const shape = document.createElementNS('http://www.w3.org/2000/svg','path')
      shape.setAttribute('d',d)
      shape.setAttribute('fill',fill)
      shape.setAttribute('fill-rule','evenodd')
      shape.setAttribute('stroke',stroke)
      shape.setAttribute('stroke-width',String(width))
      shape.setAttribute('stroke-linecap','round')
      shape.setAttribute('stroke-linejoin','round')
      parts.push(shape)
      return shape
    }
    drawing.setAttribute('viewBox',[-map.width/2,-map.height/2,map.width,map.height].join(' '))
    for (const building of map.buildings) {
      const rings = [...building.outer,...building.inner]
      path(rings.map(r => 'M'+r.map(point).join('L')+'Z').join(' '),'#c3cabc','#8f9b90',0.5)
    }
    const roads = map.roads.filter(r => r.name === selected)
    for (const section of kallioSharedPaths) {
      const trace=path('M'+section.points.map(p=>p.join(',')).join('L'),'none','#753f20',1.8)
      trace.setAttribute('stroke-dasharray','3 3')
      trace.setAttribute('data-shared-path',String(section.id))
    }
    const roadIds=new Set(roads.map(r=>r.id))
    const selectedCrossings=kallioCrossings.filter(c=>c.roads.some(id=>roadIds.has(id)))
    for (const road of [...map.roads.filter(r => r.name !== selected),...roads]) {
      const active = !planner?.active && road.name === selected
      path('M'+road.nodes.map(point).join('L'),'none',active ? '#154e48' : '#738478',active ? 6.5 : 3.5)
      if (!active || !road.direction) continue
      // Space arrowheads by distance along the way, including bends and short segments.
      let untilArrow = 4
      for (let i=1;i<road.nodes.length;i++) {
        const [x,z] = nodes[road.nodes[i-1]], [endX,endZ] = nodes[road.nodes[i]]
        const dx = endX-x, dz = endZ-z, length = Math.hypot(dx,dz)
        while (untilArrow <= length && length > 0) {
          const arrow = path('M-2.8,-1.9 L0,0 L-2.8,1.9','none','#fff',1.2)
          const angle = Math.atan2(dz*road.direction,dx*road.direction)*180/Math.PI
          arrow.setAttribute('transform',`translate(${x+dx*untilArrow/length} ${z+dz*untilArrow/length}) rotate(${angle})`)
          untilArrow += 12
        }
        untilArrow -= length
      }
    }
    for (const rail of kallioRails)
      path('M'+rail.map(p=>p.join(',')).join('L'),'none','#414949',0.35).setAttribute('data-tram-rail','')
    for (const crossing of kallioCrossings) {
      const [x,z]=crossing.point
      const outline=crossing.construction ? '#773823' : '#173951'
      const diamond=path(`M${x},${z-2.4}l2.4,2.4 -2.4,2.4 -2.4,-2.4Z`,crossing.marked && !crossing.construction ? outline : 'white',outline,0.7)
      diamond.setAttribute('data-crossing',String(crossing.id))
      if (crossing.construction)
        path(`M${x-1.6},${z-1.6}l3.2,3.2m0,-3.2l-3.2,3.2`,'none',outline,0.9)
    }
    if (showSigns.checked) for (const {id,point:[x,z]} of kallioCrossingSigns) {
      const marker=path(`M${x-1.6},${z-1.6}h3.2v3.2h-3.2Z`,'#155ab2','white',0.6)
      marker.setAttribute('data-crossing-sign',String(id))
    }
    signNote.hidden=!showSigns.checked
    for (const stop of kallioBusStops) {
      const marker=document.createElementNS('http://www.w3.org/2000/svg','image')
      marker.setAttribute('href',busStopIcon)
      marker.setAttribute('x',String(stop.point[0]-4))
      marker.setAttribute('y',String(stop.point[1]-2.2))
      marker.setAttribute('width','8')
      marker.setAttribute('height','4.4')
      marker.setAttribute('data-bus-stop',stop.ref)
      const title=document.createElementNS(marker.namespaceURI,'title')
      title.textContent=busStopLabel(stop,language())
      marker.append(title)
      parts.push(marker)
    }
    drawing.replaceChildren(...parts)
    const t = copy[language()], name = select.selectedOptions[0].text
    drawing.setAttribute('aria-label',t.title+' · '+name)
    drawing.setAttribute('aria-describedby','kallio-path-key kallio-stop-key'+(showSigns.checked ? ' '+signNote.id : ''))
    const limits = [...new Set(roads.map(r => r.limit).filter(Boolean))]
    const key=crossingKey[language()]
    const counts=[selectedCrossings.filter(c=>c.marked && !c.construction).length,
      selectedCrossings.filter(c=>!c.marked && !c.construction).length, selectedCrossings.filter(c=>c.construction).length]
    const breakdown=key.legend.map((label,i)=>label+' '+counts[i]).join(' · ')
    dialog.querySelector<HTMLElement>('#kallio-crossing-key')!.hidden=!planner?.active
    info.textContent = [name, ...limits.map(limit => limit+' km/h'), roads.some(r=>r.direction) ? t.one : t.two,
      key.label+' · '+selectedCrossings.length,breakdown].join(' · ')
    planner?.draw(drawing)
  }
  function render() {
    const lang = language(), t = copy[lang]
    dialog.querySelector('#kallio-sign-label')!.textContent=signKey[lang].label+' ('+kallioCrossingSigns.length+')'
    signNote.textContent=signKey[lang].note
    dialog.querySelector('#kallio-path-key')!.textContent=sharedPathKey[lang]
    const tracks={fi:'Ohuet harmaat viivat näyttävät raitiovaunukiskot.',sv:'De tunna grå linjerna visar spårvagnsspåren.',en:'Thin grey lines show the tram tracks.'}
    dialog.querySelector('#kallio-stop-key')!.textContent=kallioBusStops.map(s=>busStopLabel(s,lang)).join(' · ')+'. '+tracks[lang]
    crossingDrive.textContent=kallioYieldText[lang].title
    open.lang = dialog.lang = lang
    open.textContent = dialog.querySelector('h2')!.textContent = t.title
    dialog.querySelector('label[for=kallio-street]')!.textContent = t.street
    dialog.querySelector('form button')!.textContent = t.close
    drive.textContent = {fi:'Avaa Itäisen Papinkadun ajoharjoitus',sv:'Öppna körövningen på Östra Prästgatan',en:'Open the Itäinen Papinkatu driving exercise'}[lang]
    dialog.querySelector('#kallio-crossing-key')!.textContent=crossingKey[lang].legend.join(' · ')
    if (!data) { info.textContent = failed ? t.error : t.loading; return }
    const previous = select.value
    const streets = new Map(data.roads.filter(r=>r.name).map(r=>[r.name,lang==='sv' ? r.sv || r.name : r.name]))
    select.replaceChildren(...[...streets].sort((a,b)=>a[1].localeCompare(b[1],lang)).map(([id,name])=>new Option(name,id)))
    select.value = previous || 'Itäinen Papinkatu'
    select.disabled = false
    planner?.render()
    if (dialog.open) draw(data)
  }
  open.addEventListener('click',async () => {
    failed = false
    dialog.showModal()
    render()
    if (data) return
    try {
      const [map,ui] = await Promise.all([import('../../data/osm/kallio-v1.json'),import('./kallio-planner')])
      if (!data) {
        planner = ui.createPlanner(map.default,language,volume,()=>{ if (dialog.open) draw(map.default) },selection=>{dialog.close(); chooseDrive(selection)})
        data = map.default
      }
    }
    catch { failed = true }
    render()
  })
  select.addEventListener('change',() => { if (data) draw(data) })
  showSigns.addEventListener('change',()=>{ if (data) draw(data) })
  return render
}
