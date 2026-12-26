import { helsinkiRegions, regionIds } from '../content/helsinki-regions'
import type { LessonLanguage } from '../content/lesson-translations'
import { cityDriveCopy, cityDrivesIn, cityDriveText } from '../content/city-drives'
import type { Area } from './area-list'

// 3D looks at the imported Helsinki areas (backlog B-82), with buttons for the areas' drives. One dialog with an area
// picker serves every area (B-100); the areas themselves are listed in area-list.ts.

const copy = {
  fi: {open: 'Helsingin 3D-näkymät', area: 'Alue', street: 'Keskitä katuun', close: 'Sulje', loading: 'Ladataan näkymää…',
    error: 'Näkymä ei latautunut. Avaa se uudelleen tai valitse toinen alue. Ilman verkkoa se tarvitsee alueen 3D-kartat, jotka voit ladata asetusten offline-kohdasta.',
    help: 'Käännä näkymää vetämällä tai nuolinäppäimillä. Lähennä hiiren rullalla tai näppäimillä + ja −.',
    note: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista. Puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta, ja muuten ne ovat kuusi kerrosta.'},
  sv: {open: 'Helsingfors i 3D', area: 'Område', street: 'Centrera på en gata', close: 'Stäng', loading: 'Laddar vyn…',
    error: 'Vyn kunde inte laddas. Öppna den igen eller välj ett annat område. Offline behöver den områdets 3D-kartor, som du kan ladda ner under offline i inställningarna.',
    help: 'Vrid vyn genom att dra eller med piltangenterna. Zooma med mushjulet eller med + och −.',
    note: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd. Saknade höjder uppskattas utifrån byggnadens typ och storlek och är annars sex våningar.'},
  en: {open: 'Helsinki 3D views', area: 'Area', street: 'Centre on a street', close: 'Close', loading: 'Loading view…',
    error: 'The view could not be loaded. Open it again or choose another area. Offline it needs the 3D maps of that area, which you can download under offline play in the settings.',
    help: 'Drag or use the arrow keys to turn the view. Zoom with the mouse wheel or with + and −.',
    note: 'Building heights come from OSM storeys and heights. Missing heights are estimated from the type and size of the building and are otherwise six storeys.'},
}

const firstArea = 'keskusta'

type Network = {nodes: Record<string, number[]>, roads: {name: string | null, sv: string | null, nodes: number[]}[]}

/** The dialog with the 3D areas, opened from the tools menu. */
export function createAreaView(language: () => LessonLanguage, lowQuality: () => boolean = () => false,
  drive: (id: string) => void = () => {}) {
  const dialog = document.querySelector<HTMLDialogElement>('#helsinki-view')!
  const open = document.getElementById('open-helsinki-view')!
  const picker = dialog.querySelector<HTMLSelectElement>('#helsinki-area')!
  const select = dialog.querySelector<HTMLSelectElement>('#helsinki-street')!
  const info = dialog.querySelector<HTMLElement>('#helsinki-info')!
  const canvas = dialog.querySelector<HTMLCanvasElement>('#helsinki-3d')!
  let areas: Area[] = []
  let area: Area | undefined
  let network: Network | undefined
  let view: ReturnType<typeof import('./kamppi-3d').createKamppi3d> | undefined
  let visit = 0
  const drives = dialog.querySelector<HTMLElement>('#helsinki-drives')!
  let failed = false

  function focus() {
    if (!network || !view) return
    const points = network.roads.filter(r => r.name === select.value).flatMap(r => r.nodes).map(id => network!.nodes[id])
    view.focus(points.length ? points : [[0, 0]])
  }

  function renderPicker(lang: LessonLanguage) {
    picker.disabled = !areas.length
    picker.replaceChildren(...regionIds.flatMap(region => {
      const members = areas.filter(a => a.region === region)
      if (!members.length) return []
      const group = document.createElement('optgroup')
      group.label = helsinkiRegions[region][lang]
      group.append(...members.sort((a, b) => a.title[lang].localeCompare(b.title[lang], lang)).map(a => new Option(a.title[lang], a.id)))
      return [group]
    }))
    if (area) picker.value = area.id
  }

  function render() {
    const lang = language(), t = copy[lang]
    open.lang = dialog.lang = lang
    open.textContent = dialog.querySelector('h2')!.textContent = t.open
    dialog.querySelector('label[for=helsinki-area]')!.textContent = t.area
    dialog.querySelector('label[for=helsinki-street]')!.textContent = t.street
    dialog.querySelector('form button')!.textContent = t.close
    dialog.querySelector('#helsinki-help')!.textContent = t.help + ' ' + (area?.note?.[lang] ?? t.note)
    canvas.setAttribute('aria-label', area?.scene[lang] ?? t.open)
    info.textContent = failed ? t.error : view ? '' : t.loading
    info.hidden = !info.textContent
    renderPicker(lang)
    drives.replaceChildren(...cityDrivesIn(area?.id ?? '').map(id => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.drive = id
      button.textContent = cityDriveText[lang].start + ' · ' + cityDriveCopy[id][lang].title
      button.addEventListener('click', () => { dialog.close(); drive(id) })
      return button
    }))
    drives.hidden = !drives.childElementCount
    if (!network) { select.disabled = true; return }
    const previous = select.value
    const streets = new Map(network.roads.filter(r => r.name).map(r => [r.name!, lang === 'sv' ? r.sv || r.name! : r.name!]))
    select.replaceChildren(...[...streets].sort((a, b) => a[1].localeCompare(b[1], lang)).map(([id, name]) => new Option(name, id)))
    select.value = previous || area!.street
    select.disabled = false
  }

  function clear() {
    view?.dispose()
    view = undefined
    canvas.hidden = true
  }

  async function load(current: number) {
    const stale = () => !dialog.open || current !== visit
    try {
      areas = (await import('./area-list')).areas
      if (stale()) return
      area ??= areas.find(a => a.id === firstArea) ?? areas[0]
      render()
      // Network, landscape (trees, parks, sea, shoreline) and details share the extract's origin.
      const [[source, landscape, details, parts], {createKamppi3d}, {withDetails, withParts}] = await Promise.all([
        area.load(), import('./kamppi-3d'), import('../content/city-tiles')])
      if (stale()) return
      network = source.default as Network
      canvas.hidden = false
      // Building parts (towers, setbacks) replace the outlines they cover.
      type Map = Parameters<typeof createKamppi3d>[1]
      const map = withParts(withDetails({...source.default as object, ...landscape.default as object} as Map,
        details.default as Parameters<typeof withDetails>[1]), parts.default as Parameters<typeof withParts>[1])
      // Low graphics leaves the trees and benches out, as on the Kamppi drive.
      if (lowQuality()) { map.trees = []; map.benches = [] }
      // Open water leaves far tiles mostly empty; a shorter radius keeps the dense blocks in budget.
      view = createKamppi3d(canvas, map, {radius: 360})
      render()
      focus()
      return true
    } catch {
      if (stale()) return
      canvas.hidden = true
      failed = true
      render()
    }
  }

  open.addEventListener('click', async () => {
    const current = ++visit
    failed = false
    dialog.showModal()
    render()
    if (view || await load(current)) canvas.focus()
  })
  picker.addEventListener('change', () => {
    const current = ++visit
    clear()
    area = areas.find(a => a.id === picker.value)
    network = undefined
    failed = false
    select.replaceChildren()
    render()
    void load(current)
  })
  select.addEventListener('change', focus)
  // WebGL contexts are scarce: free the 3D view when the dialog closes.
  dialog.addEventListener('close', () => {
    if (dialog.open) return // A new visit can start before this event arrives.
    clear()
  })
  return render
}
