import type { LessonLanguage } from '../content/lesson-translations'

// Street map of the Kamppi–Mannerheimintie OSM extract (data/osm/kamppi-v1.json, backlog B-67/B-82).
type Side = {lanes:number,turn:string[]|null,tram:boolean[]|null,bus:number}|null
type Road = {id:number,nodes:number[],name:string|null,sv:string|null,direction:number|null,limit:string|null,
  forward:Side,backward:Side,cars?:boolean,estimatedLanes?:boolean,sharedLane?:boolean}
export type KamppiMap = {version:string,width:number,height:number,nodes:Record<string,number[]>,roads:Road[],
  tram:{id:number,nodes:number[]}[],controls:{id:number,kind:string}[],
  stops:{id:number,kind:string,name:string|null,sv:string|null,point:number[]}[],
  turns:unknown[],buildings:{id:string,outer:number[][][],inner:number[][][]}[]}

const copy = {
  fi:{title:'Helsinki · Kampin ja Mannerheimintien katukartta',street:'Korosta katu',close:'Sulje',loading:'Ladataan karttaa…',
    error:'Kartta ei latautunut. Avaa kartta uudelleen.',lanes:'Kaistoja suuntaansa',turn:'Kaistaopasteet',bus:'Bussikaista',
    tram:'Raitiovaunu ajokaistalla',signals:'Liikennevaloja',noCars:'Vain joukkoliikenne',one:'Yksisuuntaisia osuuksia',
    legend:'Leveys kertoo kaistamäärän ja oranssi valitun kadun. Tumma katkoviiva on raitiotie, punainen piste liikennevalot, vihreä neliö raitiovaunupysäkki ja sininen ympyrä bussipysäkki. Pohjoinen on ylhäällä.'},
  sv:{title:'Helsingfors · Gatukarta över Kampen och Mannerheimvägen',street:'Markera en gata',close:'Stäng',loading:'Laddar kartan…',
    error:'Kartan kunde inte laddas. Öppna den igen.',lanes:'Körfält per riktning',turn:'Körfältsanvisningar',bus:'Bussfil',
    tram:'Spårvagn i körfältet',signals:'Trafikljus',noCars:'Endast kollektivtrafik',one:'Enkelriktade avsnitt',
    legend:'Bredden visar antalet körfält och orange den valda gatan. Mörk streckad linje är spårväg, röd punkt trafikljus, grön ruta spårvagnshållplats och blå cirkel busshållplats. Norr är uppåt.'},
  en:{title:'Helsinki · Kamppi and Mannerheimintie street map',street:'Highlight a street',close:'Close',loading:'Loading map…',
    error:'The map could not be loaded. Open it again to retry.',lanes:'Lanes per direction',turn:'Lane arrows',bus:'Bus lane',
    tram:'Tram in the traffic lane',signals:'Traffic lights',noCars:'Public transport only',one:'One-way sections',
    legend:'Width shows the number of lanes and orange the selected street. Dark dashes are tram tracks, red dots traffic lights, green squares tram stops and blue circles bus stops. North is up.'},
}

export function streetSummary(map:KamppiMap,name:string,language:LessonLanguage) {
  const t = copy[language]
  const roads = map.roads.filter(r => r.name === name)
  const sides = roads.flatMap(r => [r.forward,r.backward]).filter((s):s is NonNullable<Side> => !!s)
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

export function createKamppiMap(language:() => LessonLanguage) {
  const dialog = document.querySelector<HTMLDialogElement>('#kamppi-map')!
  const open = document.getElementById('open-kamppi-map')!
  const select = dialog.querySelector<HTMLSelectElement>('#kamppi-street')!
  const drawing = dialog.querySelector('svg')!
  const info = dialog.querySelector<HTMLElement>('[role=status]')!
  let data:KamppiMap|undefined
  let failed = false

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
    const selected = select.value
    const lanes = (r:Road) => r.sharedLane ? 1 : (r.forward?.lanes ?? 0)+(r.backward?.lanes ?? 0)
    for (const road of [...map.roads.filter(r => r.name !== selected),...map.roads.filter(r => r.name === selected)]) {
      const active = road.name === selected
      line(road.nodes,active ? '#c8661a' : road.cars === false ? '#a3a98f' : '#738478',Math.max(3,lanes(road)*3.2)+(active ? 5 : 0))
        .setAttribute('data-way',String(road.id))
    }
    for (const track of map.tram) line(track.nodes,'#2b2b2b',0.9,{'stroke-dasharray':'4 2'})
    for (const c of map.controls) if (c.kind === 'signals' || c.kind === 'crossing' && (c as {crossing?:string}).crossing === 'traffic_signals') {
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
    info.textContent = [name,...streetSummary(map,selected,lang)].join(' · ')
  }

  function render() {
    const lang = language(), t = copy[lang]
    open.lang = dialog.lang = lang
    open.textContent = dialog.querySelector('h2')!.textContent = t.title
    dialog.querySelector('label[for=kamppi-street]')!.textContent = t.street
    dialog.querySelector('#kamppi-legend')!.textContent = t.legend
    dialog.querySelector('form button')!.textContent = t.close
    if (!data) { info.textContent = failed ? t.error : t.loading; return }
    const previous = select.value
    const streets = new Map(data.roads.filter(r => r.name).map(r => [r.name!,lang === 'sv' ? r.sv || r.name! : r.name!]))
    select.replaceChildren(...[...streets].sort((a,b) => a[1].localeCompare(b[1],lang)).map(([id,name]) => new Option(name,id)))
    select.value = previous || 'Mannerheimintie'
    select.disabled = false
    if (dialog.open) draw(data)
  }

  open.addEventListener('click',async () => {
    failed = false
    dialog.showModal()
    render()
    if (data) return
    try { data = (await import('../../data/osm/kamppi-v1.json')).default as unknown as KamppiMap }
    catch { failed = true }
    render()
  })
  select.addEventListener('change',() => { if (data) draw(data) })
  return render
}
