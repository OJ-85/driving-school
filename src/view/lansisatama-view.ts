import type { LessonLanguage } from '../content/lesson-translations'

// A 3D look at the Länsisatama–Jätkäsaari, Ruoholahti and Länsiväylä OSM extract (backlog B-82).
// Map data and look only: the sea, quays, bridges, streets, buildings, trees and parks. No drive yet.

const copy = {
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

type Network = {nodes: Record<string, number[]>, roads: {name: string | null, sv: string | null, nodes: number[]}[]}

export function createLansisatamaView(language: () => LessonLanguage, lowQuality: () => boolean = () => false) {
  const dialog = document.querySelector<HTMLDialogElement>('#lansisatama-view')!
  const open = document.getElementById('open-lansisatama-view')!
  const select = dialog.querySelector<HTMLSelectElement>('#lansisatama-street')!
  const info = dialog.querySelector<HTMLElement>('#lansisatama-info')!
  const canvas = dialog.querySelector<HTMLCanvasElement>('#lansisatama-3d')!
  let network: Network | undefined
  let view: ReturnType<typeof import('./kamppi-3d').createKamppi3d> | undefined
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
    dialog.querySelector('label[for=lansisatama-street]')!.textContent = t.street
    dialog.querySelector('form button')!.textContent = t.close
    dialog.querySelector('#lansisatama-help')!.textContent = t.help
    canvas.setAttribute('aria-label', t.scene)
    info.textContent = failed ? t.error : network ? '' : t.loading
    info.hidden = !info.textContent
    if (!network) { select.disabled = true; return }
    const previous = select.value
    const streets = new Map(network.roads.filter(r => r.name).map(r => [r.name!, lang === 'sv' ? r.sv || r.name! : r.name!]))
    select.replaceChildren(...[...streets].sort((a, b) => a[1].localeCompare(b[1], lang)).map(([id, name]) => new Option(name, id)))
    select.value = previous || 'Tyynenmerenkatu'
    select.disabled = false
  }

  open.addEventListener('click', async () => {
    failed = false
    dialog.showModal()
    render()
    if (view) return
    try {
      // Network, landscape (trees, parks, sea, shoreline) and details share the extract's origin.
      const [source, landscape, details, parts, {createKamppi3d}, {withDetails, withParts}] = await Promise.all([
        import('../../data/osm/lansisatama-v1.json'), import('../../data/osm/lansisatama-landscape-v1.json'),
        import('../../data/osm/lansisatama-details-v1.json'), import('../../data/osm/lansisatama-parts-v1.json'),
        import('./kamppi-3d'), import('../content/city-tiles')])
      if (!dialog.open) return
      network = source.default as unknown as Network
      canvas.hidden = false
      // Building parts (towers, setbacks) replace the outlines they cover.
      const map = withParts(withDetails({...source.default, ...landscape.default} as unknown as Parameters<typeof createKamppi3d>[1],
        details.default as unknown as Parameters<typeof withDetails>[1]), parts.default)
      // Low graphics leaves the trees and benches out, as on the Kamppi drive.
      if (lowQuality()) { map.trees = []; map.benches = [] }
      view = createKamppi3d(canvas, map,
        // Open water leaves the far tiles mostly empty; a shorter radius keeps the dense blocks in budget.
        {radius: 360})
      render()
      focus()
      canvas.focus()
    } catch { failed = true; render() }
  })
  select.addEventListener('change', focus)
  // WebGL contexts are scarce: free the 3D view when the dialog closes.
  dialog.addEventListener('close', () => { view?.dispose(); view = undefined; canvas.hidden = true })
  return render
}
