import type { LessonLanguage } from '../content/lesson-translations'

// 3D looks at the imported Helsinki areas without a drive yet (backlog B-82): Länsisatama–Jätkäsaari
// with Ruoholahti and Länsiväylä, Kallio–Hakaniemi, Kehä I, the city centre (Keskusta), Katajanokka and Sörnäinen–Kalasatama. Map data and look only.

const lansisatama = {
  fi:{title:'Helsinki · Länsisatama, Jätkäsaari ja Länsiväylä 3D',street:'Keskitä katuun',close:'Sulje',loading:'Ladataan näkymää…',
    error:'Näkymä ei latautunut. Avaa se uudelleen. Ilman verkkoa se tarvitsee Helsingin 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',
    scene:'Länsisataman, Jätkäsaaren ja Ruoholahden kadut, rakennukset, rannat ja Länsiväylä Lauttasaaren sillalle kolmiulotteisena',
    help:'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −. Meri ja laiturit tulevat OSM:n rantaviivasta, rakennusten korkeudet OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet ovat kuusi kerrosta. Laiturin reunan korkeus ja sillat ovat mallinnusratkaisuja.'},
  sv:{title:'Helsingfors · Västra hamnen, Busholmen och Västerleden 3D',street:'Centrera på en gata',close:'Stäng',loading:'Laddar vyn…',
    error:'Vyn kunde inte laddas. Öppna den igen. Offline behöver den Helsingfors 3D-kartor, som du kan ladda ner under offline i inställningarna.',
    scene:'Gatorna, byggnaderna, stränderna i Västra hamnen, Busholmen och Gräsviken och Västerleden till Drumsö bro i tre dimensioner',
    help:'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −. Havet och kajerna kommer från OSM:s strandlinje, byggnadshöjderna från OSM:s uppgifter om våningar och höjd, och saknade höjder är sex våningar. Kajkantens höjd och broarna är modellval.'},
  en:{title:'Helsinki · Länsisatama, Jätkäsaari and Länsiväylä in 3D',street:'Centre on a street',close:'Close',loading:'Loading view…',
    error:'The view could not be loaded. Open it again to retry. Offline it needs the Helsinki 3D maps, which you can download under offline play in the settings.',
    scene:'Streets, buildings and shores of Länsisatama, Jätkäsaari and Ruoholahti and Länsiväylä to the Lauttasaari bridge in three dimensions',
    help:'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −. The sea and quays come from the OSM coastline, building heights from OSM storeys and heights; missing heights are six storeys. Quay edge height and bridges are modelling choices.'},
}

const hakaniemi = {
  fi:{title:'Helsinki · Kallio ja Hakaniemi 3D',street:'Keskitä katuun',close:'Sulje',loading:'Ladataan näkymää…',
    error:'Näkymä ei latautunut. Avaa se uudelleen. Ilman verkkoa se tarvitsee Helsingin 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',
    scene:'Kallion ja Hakaniemen kadut, raitiotiet, rakennukset, puistot ja Hakaniemen ranta kolmiulotteisena',
    help:'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −. Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet ovat kuusi kerrosta. Meri ja laiturit tulevat OSM:n rantaviivasta.'},
  sv:{title:'Helsingfors · Berghäll och Hagnäs 3D',street:'Centrera på en gata',close:'Stäng',loading:'Laddar vyn…',
    error:'Vyn kunde inte laddas. Öppna den igen. Offline behöver den Helsingfors 3D-kartor, som du kan ladda ner under offline i inställningarna.',
    scene:'Gatorna, spårvägarna, byggnaderna, parkerna och stranden i Berghäll och Hagnäs i tre dimensioner',
    help:'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −. Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder är sex våningar. Havet och kajerna kommer från OSM:s strandlinje.'},
  en:{title:'Helsinki · Kallio and Hakaniemi in 3D',street:'Centre on a street',close:'Close',loading:'Loading view…',
    error:'The view could not be loaded. Open it again to retry. Offline it needs the Helsinki 3D maps, which you can download under offline play in the settings.',
    scene:'Streets, tram lines, buildings, parks and the Hakaniemi shore of Kallio and Hakaniemi in three dimensions',
    help:'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −. Building heights come from OSM storeys and heights; missing heights are six storeys. The sea and quays come from the OSM coastline.'},
}

const keha = {
  fi:{title:'Helsinki · Kehä I Tuusulanväylältä Lahdenväylälle 3D',street:'Keskitä katuun',close:'Sulje',loading:'Ladataan näkymää…',
    error:'Näkymä ei latautunut. Avaa se uudelleen. Ilman verkkoa se tarvitsee Helsingin 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',
    scene:'Kehä I liittymineen Tuusulanväylältä Lahdenväylälle sekä Maunulan, Pakilan, Malmin ja Pukinmäen kadut ja rakennukset kolmiulotteisena',
    help:'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −. Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat ja autotallit yksi kerros, pientalot kaksi ja muut kuusi. Eritasoliittymien sillat näkyvät tasossa.'},
  sv:{title:'Helsingfors · Ring I från Tusbyleden till Lahtisleden 3D',street:'Centrera på en gata',close:'Stäng',loading:'Laddar vyn…',
    error:'Vyn kunde inte laddas. Öppna den igen. Offline behöver den Helsingfors 3D-kartor, som du kan ladda ner under offline i inställningarna.',
    scene:'Ring I med anslutningar från Tusbyleden till Lahtisleden samt gatorna och byggnaderna i Månsas, Baggböle, Malm och Bocksbacka i tre dimensioner',
    help:'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −. Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd och garage en våning, småhus två och övriga sex. Broarna i planskilda korsningar visas i samma plan.'},
  en:{title:'Helsinki · Kehä I from Tuusulanväylä to Lahdenväylä in 3D',street:'Centre on a street',close:'Close',loading:'Loading view…',
    error:'The view could not be loaded. Open it again to retry. Offline it needs the Helsinki 3D maps, which you can download under offline play in the settings.',
    scene:'Kehä I with its junctions from Tuusulanväylä to Lahdenväylä and the streets and buildings of Maunula, Pakila, Malmi and Pukinmäki in three dimensions',
    help:'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −. Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds and garages one storey, houses two, others six. Interchange bridges are shown flat.'},
}

const keskusta = {
  fi:{title:'Helsinki · Keskusta, Kauppatori ja Eteläsatama 3D',street:'Keskitä katuun',close:'Sulje',loading:'Ladataan näkymää…',
    error:'Näkymä ei latautunut. Avaa se uudelleen. Ilman verkkoa se tarvitsee Helsingin 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',
    scene:'Helsingin keskusta Rautatientorilta Esplanadille, Kauppatorille ja Eteläsatamaan, sen kadut, raitiotiet ja rakennukset kolmiulotteisena',
    help:'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −. Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta.'},
  sv:{title:'Helsingfors · Centrum, Salutorget och Södra hamnen 3D',street:'Centrera på en gata',close:'Stäng',loading:'Laddar vyn…',
    error:'Vyn kunde inte laddas. Öppna den igen. Offline behöver den Helsingfors 3D-kartor, som du kan ladda ner under offline i inställningarna.',
    scene:'Helsingfors centrum från Järnvägstorget till Esplanaden, Salutorget och Södra hamnen, med gator, spårvägar och byggnader i tre dimensioner',
    help:'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −. Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje.'},
  en:{title:'Helsinki · City centre, Market Square and South Harbour in 3D',street:'Centre on a street',close:'Close',loading:'Loading view…',
    error:'The view could not be loaded. Open it again to retry. Offline it needs the Helsinki 3D maps, which you can download under offline play in the settings.',
    scene:'Central Helsinki from the Railway Square to the Esplanadi, the Market Square and the South Harbour, with its streets, tram lines and buildings in three dimensions',
    help:'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −. Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline.'},
}

const katajanokka = {
  fi:{title:'Helsinki · Katajanokka ja sen satama 3D',street:'Keskitä katuun',close:'Sulje',loading:'Ladataan näkymää…',error:'Näkymä ei latautunut. Avaa se uudelleen. Ilman verkkoa se tarvitsee Helsingin 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',scene:'Katajanokka, Katajanokan terminaali, Pohjoisranta ja Kruununhaan ranta kolmiulotteisena',help:'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −. Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta.'},
  sv:{title:'Helsingfors · Skatudden och dess hamn 3D',street:'Centrera på en gata',close:'Stäng',loading:'Laddar vyn…',error:'Vyn kunde inte laddas. Öppna den igen. Offline behöver den Helsingfors 3D-kartor, som du kan ladda ner under offline i inställningarna.',scene:'Skatudden, Skatuddsterminalen, Norra kajen och Kronohagens strand i tre dimensioner',help:'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −. Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje.'},
  en:{title:'Helsinki · Katajanokka and its harbour in 3D',street:'Centre on a street',close:'Close',loading:'Loading view…',error:'The view could not be loaded. Open it again to retry. Offline it needs the Helsinki 3D maps, which you can download under offline play in the settings.',scene:'Katajanokka, the Katajanokka ferry terminal, Pohjoisranta and the Kruununhaka shore in three dimensions',help:'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −. Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline.'},
}

const sornainen = {
  fi:{title:'Helsinki · Sörnäinen, Kalasatama ja Itäväylä 3D',street:'Keskitä katuun',close:'Sulje',loading:'Ladataan näkymää…',error:'Näkymä ei latautunut. Avaa se uudelleen. Ilman verkkoa se tarvitsee Helsingin 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',scene:'Sörnäinen, Kalasatama ja Itäväylän alku Kulosaaren sillalle, kadut, raitiotiet ja rakennukset kolmiulotteisena',help:'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −. Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.'},
  sv:{title:'Helsingfors · Sörnäs, Fiskehamnen och Österleden 3D',street:'Centrera på en gata',close:'Stäng',loading:'Laddar vyn…',error:'Vyn kunde inte laddas. Öppna den igen. Offline behöver den Helsingfors 3D-kartor, som du kan ladda ner under offline i inställningarna.',scene:'Sörnäs, Fiskehamnen och början av Österleden till Brändö bro, med gator, spårvägar och byggnader i tre dimensioner',help:'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −. Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.'},
  en:{title:'Helsinki · Sörnäinen, Kalasatama and Itäväylä in 3D',street:'Centre on a street',close:'Close',loading:'Loading view…',error:'The view could not be loaded. Open it again to retry. Offline it needs the Helsinki 3D maps, which you can download under offline play in the settings.',scene:'Sörnäinen, Kalasatama and the start of Itäväylä to the Kulosaari bridge, with streets, tram lines and buildings in three dimensions',help:'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −. Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline. Bridges are shown flat.'},
}

type Network = {nodes: Record<string, number[]>, roads: {name: string | null, sv: string | null, nodes: number[]}[]}

type Copy = typeof lansisatama
type Layers = [unknown, unknown, unknown, unknown]
interface Area {
  /** Prefix of the dialog's element ids: #<id>-view, #open-<id>-view, #<id>-street, #<id>-info, #<id>-3d, #<id>-help. */
  id: string
  copy: Copy
  street: string
  /** Network, landscape, details and parts extracts, all on the network's origin. */
  load: () => Promise<Layers>
  radius: number
}

const areas: Record<'lansisatama' | 'hakaniemi' | 'keha' | 'keskusta' | 'katajanokka' | 'sornainen', Area> = {
  // Open water leaves the far tiles mostly empty; a shorter radius keeps the dense blocks in budget.
  lansisatama: {id: 'lansisatama', copy: lansisatama, street: 'Tyynenmerenkatu', radius: 360, load: () => Promise.all([
    import('../../data/osm/lansisatama-v1.json'), import('../../data/osm/lansisatama-landscape-v1.json'),
    import('../../data/osm/lansisatama-details-v1.json'), import('../../data/osm/lansisatama-parts-v1.json')])},
  hakaniemi: {id: 'hakaniemi', copy: hakaniemi, street: 'Hämeentie', radius: 360, load: () => Promise.all([
    import('../../data/osm/kallio-hakaniemi-v1.json'), import('../../data/osm/kallio-hakaniemi-landscape-v1.json'),
    import('../../data/osm/kallio-hakaniemi-details-v1.json'), import('../../data/osm/kallio-hakaniemi-parts-v1.json')])},
  keha: {id: 'keha', copy: keha, street: 'Kehä I', radius: 360, load: () => Promise.all([
    import('../../data/osm/keha-i-v1.json'), import('../../data/osm/keha-i-landscape-v1.json'),
    import('../../data/osm/keha-i-details-v1.json'), import('../../data/osm/keha-i-parts-v1.json')])},
  keskusta: {id: 'keskusta', copy: keskusta, street: 'Pohjoisesplanadi', radius: 360, load: () => Promise.all([
    import('../../data/osm/keskusta-v1.json'), import('../../data/osm/keskusta-landscape-v1.json'),
    import('../../data/osm/keskusta-details-v1.json'), import('../../data/osm/keskusta-parts-v1.json')])},
  katajanokka: {id: 'katajanokka', copy: katajanokka, street: 'Katajanokanlaituri', radius: 360, load: () => Promise.all([
    import('../../data/osm/katajanokka-v1.json'), import('../../data/osm/katajanokka-landscape-v1.json'),
    import('../../data/osm/katajanokka-details-v1.json'), import('../../data/osm/katajanokka-parts-v1.json')])},
  sornainen: {id: 'sornainen', copy: sornainen, street: 'Kalasatamankatu', radius: 360, load: () => Promise.all([
    import('../../data/osm/sornainen-v1.json'), import('../../data/osm/sornainen-landscape-v1.json'),
    import('../../data/osm/sornainen-details-v1.json'), import('../../data/osm/sornainen-parts-v1.json')])},
}

/** A 3D look at an imported Helsinki area in its own dialog from the tools menu. */
export function createAreaView(name: keyof typeof areas, language: () => LessonLanguage, lowQuality: () => boolean = () => false) {
  const area = areas[name], copy = area.copy, id = area.id
  const dialog = document.querySelector<HTMLDialogElement>('#' + id + '-view')!
  const open = document.getElementById('open-' + id + '-view')!
  const select = dialog.querySelector<HTMLSelectElement>('#' + id + '-street')!
  const info = dialog.querySelector<HTMLElement>('#' + id + '-info')!
  const canvas = dialog.querySelector<HTMLCanvasElement>('#' + id + '-3d')!
  let network: Network | undefined
  let view: ReturnType<typeof import('./kamppi-3d').createKamppi3d> | undefined
  let visit = 0
  let failed = false

  function focus() {
    if (!network || !view) return
    const points = network.roads.filter(r => r.name === select.value).flatMap(r => r.nodes).map(id => network!.nodes[id])
    view.focus(points.length ? points : [[0, 0]])
  }

  function render() {
    const lang = language(), t = copy[lang]
    open.lang = dialog.lang = lang
    open.textContent = dialog.querySelector('h2')!.textContent = t.title
    dialog.querySelector('label[for=' + id + '-street]')!.textContent = t.street
    dialog.querySelector('form button')!.textContent = t.close
    dialog.querySelector('#' + id + '-help')!.textContent = t.help
    canvas.setAttribute('aria-label', t.scene)
    info.textContent = failed ? t.error : view ? '' : t.loading
    info.hidden = !info.textContent
    if (!network) { select.disabled = true; return }
    const previous = select.value
    const streets = new Map(network.roads.filter(r => r.name).map(r => [r.name!, lang === 'sv' ? r.sv || r.name! : r.name!]))
    select.replaceChildren(...[...streets].sort((a, b) => a[1].localeCompare(b[1], lang)).map(([id, name]) => new Option(name, id)))
    select.value = previous || area.street
    select.disabled = false
  }

  open.addEventListener('click', async () => {
    const current = ++visit
    failed = false
    dialog.showModal()
    render()
    if (view) { canvas.focus(); return }
    try {
      // Network, landscape (trees, parks, sea, shoreline) and details share the extract's origin.
      const [[source, landscape, details, parts], {createKamppi3d}, {withDetails, withParts}] = await Promise.all([
        area.load(), import('./kamppi-3d'), import('../content/city-tiles')]) as unknown as [{default: unknown}[],
        typeof import('./kamppi-3d'), typeof import('../content/city-tiles')]
      if (!dialog.open || current !== visit) return
      network = source.default as Network
      canvas.hidden = false
      // Building parts (towers, setbacks) replace the outlines they cover.
      type Map = Parameters<typeof createKamppi3d>[1]
      const map = withParts(withDetails({...source.default as object, ...landscape.default as object} as Map,
        details.default as Parameters<typeof withDetails>[1]), parts.default as Parameters<typeof withParts>[1])
      // Low graphics leaves the trees and benches out, as on the Kamppi drive.
      if (lowQuality()) { map.trees = []; map.benches = [] }
      view = createKamppi3d(canvas, map, {radius: area.radius})
      render()
      focus()
      canvas.focus()
    } catch {
      if (!dialog.open || current !== visit) return
      canvas.hidden = true
      failed = true
      render()
    }
  })
  select.addEventListener('change', focus)
  // WebGL contexts are scarce: free the 3D view when the dialog closes.
  dialog.addEventListener('close', () => {
    if (dialog.open) return // A new visit can start before this event arrives.
    view?.dispose()
    view = undefined
    canvas.hidden = true
  })
  return render
}
