import type { LessonLanguage } from '../content/lesson-translations'

// Street map of the Kamppi–Mannerheimintie OSM extract (data/osm/kamppi-v1.json, backlog B-67/B-82).
import type { KamppiMap, KamppiRoad as Road } from '../content/kamppi-routing'

const copy = {
  fi:{title:'Helsinki · Kampin ja Mannerheimintien katukartta',street:'Korosta katu',close:'Sulje',loading:'Ladataan karttaa…',
    error:'Kartta ei latautunut. Avaa kartta uudelleen.',lanes:'Kaistoja suuntaansa',turn:'Kaistaopasteet',bus:'Bussikaista',
    tram:'Raitiovaunu ajokaistalla',signals:'Liikennevaloja',noCars:'Vain joukkoliikenne',one:'Yksisuuntaisia osuuksia',
    view3d:'Näytä 3D-näkymä',view2d:'Näytä kartta',scene:'Kampin kadut, rakennukset, puut ja puistot kolmiulotteisena',
    help3d:'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −. Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet ovat kuusi kerrosta. Puut, nurmikot, puistot ja vesialtaat ovat OSM:n merkintöjen mukaisia, ja merkitsemättömien puiden korkeus on arvio.',
    error3d:'3D-näkymä ei latautunut. Ilman verkkoa se tarvitsee Helsingin 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',
    legend:'Leveys kertoo kaistamäärän ja oranssi valitun kadun. Tumma katkoviiva on raitiotie, punainen piste liikennevalot, vihreä neliö raitiovaunupysäkki ja sininen ympyrä bussipysäkki. Pohjoinen on ylhäällä.'},
  sv:{title:'Helsingfors · Gatukarta över Kampen och Mannerheimvägen',street:'Markera en gata',close:'Stäng',loading:'Laddar kartan…',
    error:'Kartan kunde inte laddas. Öppna den igen.',lanes:'Körfält per riktning',turn:'Körfältsanvisningar',bus:'Bussfil',
    tram:'Spårvagn i körfältet',signals:'Trafikljus',noCars:'Endast kollektivtrafik',one:'Enkelriktade avsnitt',
    view3d:'Visa 3D-vy',view2d:'Visa kartan',scene:'Gatorna, byggnaderna, träden och parkerna i Kampen i tre dimensioner',
    help3d:'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −. Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder är sex våningar. Träd, gräsmattor, parker och vattenbassänger följer OSM:s uppgifter, och höjden på träd utan uppgift är uppskattad.',
    error3d:'3D-vyn kunde inte laddas. Offline behöver den Helsingfors 3D-kartor, som du kan ladda ner under offline i inställningarna.',
    legend:'Bredden visar antalet körfält och orange den valda gatan. Mörk streckad linje är spårväg, röd punkt trafikljus, grön ruta spårvagnshållplats och blå cirkel busshållplats. Norr är uppåt.'},
  en:{title:'Helsinki · Kamppi and Mannerheimintie street map',street:'Highlight a street',close:'Close',loading:'Loading map…',
    error:'The map could not be loaded. Open it again to retry.',lanes:'Lanes per direction',turn:'Lane arrows',bus:'Bus lane',
    tram:'Tram in the traffic lane',signals:'Traffic lights',noCars:'Public transport only',one:'One-way sections',
    view3d:'Show 3D view',view2d:'Show map',scene:'Streets, buildings, trees and parks of Kamppi in three dimensions',
    help3d:'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −. Building heights come from OSM storeys and heights; missing heights are six storeys. Trees, lawns, parks and pools follow OSM; heights of untagged trees are estimates.',
    error3d:'The 3D view could not be loaded. Offline it needs the Helsinki 3D maps, which you can download under offline play in the settings.',
    legend:'Width shows the number of lanes and orange the selected street. Dark dashes are tram tracks, red dots traffic lights, green squares tram stops and blue circles bus stops. North is up.'},
}

export function streetSummary(map:KamppiMap,name:string,language:LessonLanguage) {
  const t = copy[language]
  const roads = map.roads.filter(r => r.name === name)
  const sides = roads.flatMap(r => [r.forward,r.backward]).filter(s => s!==null)
  const counts = [...new Set(sides.map(s => s.lanes))].sort((a,b) => a-b)
  const nodes = new Set(roads.flatMap(r => r.nodes))
  const facts = [
    ...[...new Set(roads.map(r => r.limit).filter(Boolean))].map(limit => limit+' km/h'),
    counts.length ? t.lanes+' '+(counts.length > 1 ? counts[0]+'–'+counts.at(-1) : counts[0]) : '',
    roads.some(r => r.direction) ? t.one : '',
    sides.some(s => s.turn) ? t.turn : '',
    sides.some(s => s.bus) ? t.bus : '',
    sides.some(s => s.tram?.some(Boolean)) ? t.tram : '',
    roads.some(r => r.cars === false) ? t.noCars : '',
    t.signals+' '+map.controls.filter(c => nodes.has(c.id) && (c.kind === 'signals')).length,
  ]
  return facts.filter(Boolean)
}

export function createKamppiMap(language:() => LessonLanguage,volume:()=>number,drive:(id:string)=>void) {
  const dialog = document.querySelector<HTMLDialogElement>('#kamppi-map')!
  const open = document.getElementById('open-kamppi-map')!
  const select = dialog.querySelector<HTMLSelectElement>('#kamppi-street')!
  const drawing = dialog.querySelector('svg')!
  const info = dialog.querySelector<HTMLElement>('[role=status]')!
  let data:KamppiMap|undefined
  let planner:ReturnType<typeof import('./kamppi-planner').createKamppiPlanner>|undefined
  let failed = false
  const canvas = dialog.querySelector<HTMLCanvasElement>('#kamppi-3d')!
  const toggle = dialog.querySelector<HTMLButtonElement>('#kamppi-view')!
  let view3d: ReturnType<typeof import('./kamppi-3d').createKamppi3d> | undefined
  let showing3d = false
  let viewRequest = 0
  function focus3d(map: KamppiMap) {
    const nodes = map.roads.filter(r => r.name === select.value).flatMap(r => r.nodes).map(id => map.nodes[id])
    view3d?.focus(nodes.length ? nodes : [[0, 0]])
  }
  function show3d(on: boolean) {
    showing3d = on
    canvas.hidden = !on
    drawing.style.display = on ? 'none' : ''
    const t = copy[language()]
    toggle.textContent = on ? t.view2d : t.view3d
    dialog.querySelector<HTMLElement>('#kamppi-3d-help')!.hidden = !on
  }

  function draw(map:KamppiMap) {
    const point = (id:number) => map.nodes[id].join(',')
    const parts:SVGElement[] = []
    const add = (tag:string,attributes:Record<string,string|number>) => {
      const shape = document.createElementNS('http://www.w3.org/2000/svg',tag)
      for (const [key,value] of Object.entries(attributes)) shape.setAttribute(key,String(value))
      parts.push(shape)
      return shape
    }
    const line = (ids:number[],stroke:string,width:number,extra:Record<string,string|number> = {}) =>
      add('path',{d:'M'+ids.map(point).join('L'),fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',...extra})
    drawing.setAttribute('viewBox',[-map.width/2,-map.height/2,map.width,map.height].join(' '))
    for (const b of map.buildings)
      add('path',{d:[...b.outer,...b.inner].map(r => 'M'+r.map(p => p.join(',')).join('L')+'Z').join(' '),
        fill:'#c3cabc',stroke:'#8f9b90','stroke-width':0.6,'fill-rule':'evenodd'})
    const selected = planner?.active ? '' : select.value
    const lanes = (r:Road) => r.sharedLane ? 1 : (r.forward?.lanes ?? 0)+(r.backward?.lanes ?? 0)
    for (const road of [...map.roads.filter(r => r.name !== selected),...map.roads.filter(r => r.name === selected)]) {
      const active = road.name === selected
      line(road.nodes,active ? '#c8661a' : road.cars === false ? '#a3a98f' : '#738478',Math.max(3,lanes(road)*3.2)+(active ? 5 : 0))
        .setAttribute('data-way',String(road.id))
    }
    for (const track of map.tram) line(track.nodes,'#2b2b2b',0.9,{'stroke-dasharray':'4 2'})
    for (const c of map.controls) if (c.kind === 'signals' || c.kind === 'crossing' && c.crossing === 'traffic_signals') {
      const [x,z] = map.nodes[c.id]
      add('circle',{cx:x,cy:z,r:1.8,fill:'#c8312b',stroke:'white','stroke-width':0.5})
    }
    for (const s of map.stops) {
      const [x,z] = s.point
      if (s.kind === 'tram') add('rect',{x:x-2.2,y:z-2.2,width:4.4,height:4.4,fill:'#1f7a3e',stroke:'white','stroke-width':0.6})
      else add('circle',{cx:x,cy:z,r:2.2,fill:'#155ab2',stroke:'white','stroke-width':0.6})
    }
    drawing.replaceChildren(...parts)
    const lang = language(), name = select.selectedOptions[0]?.text ?? ''
    drawing.setAttribute('aria-label',copy[lang].title+' · '+name)
    const legend=dialog.querySelector<HTMLElement>('#kamppi-legend')!
    legend.textContent=copy[lang].legend
    legend.hidden=false
    info.textContent = [name,...streetSummary(map,selected,lang)].join(' · ')
    planner?.draw(drawing)
  }

  function render() {
    const lang = language(), t = copy[lang]
    open.lang = dialog.lang = lang
    open.textContent = dialog.querySelector('h2')!.textContent = t.title
    dialog.querySelector('label[for=kamppi-street]')!.textContent = t.street
    dialog.querySelector('#kamppi-legend')!.textContent = t.legend
    dialog.querySelector('form button')!.textContent = t.close
    toggle.textContent = showing3d ? t.view2d : t.view3d
    toggle.hidden = !data
    canvas.setAttribute('aria-label', t.scene)
    dialog.querySelector('#kamppi-3d-help')!.textContent = t.help3d
    if (!data) { info.textContent = failed ? t.error : t.loading; return }
    const previous = select.value
    const streets = new Map(data.roads.filter(r => r.name).map(r => [r.name!,lang === 'sv' ? r.sv || r.name! : r.name!]))
    select.replaceChildren(...[...streets].sort((a,b) => a[1].localeCompare(b[1],lang)).map(([id,name]) => new Option(name,id)))
    select.value = previous || 'Mannerheimintie'
    select.disabled = false
    planner?.render()
    if (dialog.open) draw(data)
  }

  open.addEventListener('click',async () => {
    failed = false
    show3d(false)
    dialog.showModal()
    render()
    if (data) return
    try {
      const [source,ui]=await Promise.all([import('../../data/osm/kamppi-v1.json'),import('./kamppi-planner')])
      const map=source.default as unknown as KamppiMap
      planner ??= ui.createKamppiPlanner(map,language,volume,()=>{ if (dialog.open) draw(map) },id=>{dialog.close(); drive(id)})
      data=map
    }
    catch { failed = true }
    render()
  })
  select.addEventListener('change',() => { if (data) { draw(data); focus3d(data) } })
  toggle.addEventListener('click',async () => {
    if (!data) return
    const request = ++viewRequest
    const current = () => dialog.open && showing3d && request === viewRequest
    if (showing3d) { show3d(false); return }
    show3d(true)
    if (!view3d) {
      try {
        // Trees, parks and water come from a separate landscape extract on the same origin, and
        // footpaths, benches and roof shapes from the details extract.
        const [{createKamppi3d},landscape,details,parts,{withDetails,withParts}] = await Promise.all([import('./kamppi-3d'),
          import('../../data/osm/kamppi-landscape-v1.json'),import('../../data/osm/kamppi-details-v1.json'),
          import('../../data/osm/kamppi-parts-v1.json'),import('../content/city-tiles')])
        if (!current()) return
        // Building parts (towers, setbacks, the station clock tower) replace the outlines they cover.
        view3d = createKamppi3d(canvas,withParts(withDetails({...data,...landscape.default} as Parameters<typeof createKamppi3d>[1],details.default),parts.default))
      } catch {
        if (!current()) return
        // Offline without the optional Helsinki 3D maps (B-83): stay on the street map and say why.
        show3d(false)
        info.textContent = copy[language()].error3d
        return
      }
    }
    focus3d(data)
    canvas.focus()
  })
  // WebGL contexts are scarce: free the 3D view when the dialog closes.
  dialog.addEventListener('close',() => {
    if (dialog.open) return
    view3d?.dispose()
    view3d = undefined
    show3d(false)
  })
  return render
}
