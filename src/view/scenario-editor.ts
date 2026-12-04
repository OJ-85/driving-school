import { adjustableJunction, crossingDraft, crossingTemplates, editorConditions, junctionDraft, maxEntryGapM, maxEntryKmh, readAuthoredScenario, roundaboutDraft, type AuthoredScenario } from '../content/authored-scenario'
import junctions from '../content/junctions.json'
import roundabout from '../content/roundabout.json'
import { densityNames } from '../sim/junction-flow'
import { cycleTurnDraft, leftTurnDraft, turnCarLength, turnLimits } from '../content/authored-turns'
import { nightDraft, nightFieldLimits } from '../content/authored-night'
import { sharedStreetDraft, streetUserLimits } from '../content/authored-shared-street'
import { lightLabels } from '../sim/traffic-lights'

export function createScenarioEditor(preview: (draft: AuthoredScenario) => void) {
  const dialog = document.getElementById('scenario-editor') as HTMLDialogElement
  const form = document.getElementById('editor-form') as HTMLFormElement
  const upload = document.getElementById('editor-upload') as HTMLInputElement
  const status = document.getElementById('editor-status')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  const templates = new Map<string, AuthoredScenario>()
  function templateId(draft: AuthoredScenario) {
    return draft.kind === 'crosswalk' ? draft.template : draft.kind + '-' + draft.template
  }
  function templateGroup(label: string, drafts: AuthoredScenario[]) {
    const group = document.createElement('optgroup')
    group.label = label
    for (const draft of drafts) {
      const id = templateId(draft)
      templates.set(id, draft)
      let title = draft.title
      if (draft.kind === 'crosswalk') title = crossingTemplates[draft.template]
      if (draft.kind === 'roundabout' && draft.template === 'standard') title = 'Toinen poistumisliittymä'
      group.append(new Option(title, id))
    }
    return group
  }
  field('template').replaceChildren(
    templateGroup('Suojatiet', (Object.keys(crossingTemplates) as (keyof typeof crossingTemplates)[]).map(crossingDraft)),
    templateGroup('Risteykset', (Object.keys(junctions.scenarios) as (keyof typeof junctions.scenarios)[]).map(junctionDraft)),
    templateGroup('Puistoympyrä', (['first','standard','third'] as const).map(roundaboutDraft)),
    templateGroup('Kääntyminen Lehmustielle', [
      cycleTurnDraft('standard'),cycleTurnDraft('scooter'),leftTurnDraft('standard'),leftTurnDraft('protected')]),
    templateGroup('Metsätie', (['meeting','moose','deer','reindeer'] as const).map(nightDraft)),
    templateGroup('Piha-, kävely- ja pyöräkadut', (['home','walk','cycle'] as const).map(sharedStreetDraft)))
  for (const [name,[min,max]] of Object.entries(nightFieldLimits)) {
    field(name).setAttribute('min',String(min))
    field(name).setAttribute('max',String(max))
  }
  field('entryGapM').setAttribute('max', String(maxEntryGapM))
  field('circulatingKmh').setAttribute('max', String(roundabout.map.limit))
  field('riderDistanceM').setAttribute('max',String(turnLimits.riderDistance))
  field('firstDistanceM').setAttribute('min',String(turnLimits.nearestOncoming))
  field('firstDistanceM').setAttribute('max',String(turnLimits.oncomingDistance-turnCarLength-1))
  for (const name of ['firstKmh','secondKmh']) field(name).setAttribute('max',String(turnLimits.oncomingKmh))
  function updateGapLimit() {
    const first = Number(field('firstDistanceM').value)
    field('oncomingGapM').setAttribute('max',String(turnLimits.oncomingDistance-first-turnCarLength))
  }
  field('firstDistanceM').addEventListener('input',updateGapLimit)
  for (const [name, options] of [['conditions', editorConditions], ['initialArrow',lightLabels], ['density', {scripted:'Tilanteen alkuperäinen liikenne', ...densityNames}]] as const) {
    field(name).replaceChildren(...Object.entries(options).map(([id, label]) => new Option(label, id)))
  }
  let defaults = templates.get('walking')!
  function populate(draft: AuthoredScenario, preserveEdits = false) {
    const id = templateId(draft)
    field('template').value = id
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('.editor-fields [name]').forEach(node => {
      const { name } = node
      node.disabled = !(name in draft) || (name === 'density' && draft.kind === 'junction' && !adjustableJunction(draft.template))
      node.closest('label')!.hidden = node.disabled
    })
    if (draft.kind === 'shared-street') {
      const limits = streetUserLimits(draft.template)
      field('streetUserKmh').setAttribute('min', String(limits.minKmh))
      field('streetUserKmh').setAttribute('max', String(limits.maxKmh))
      field('distancePastSignM').setAttribute('max', String(limits.maxDistanceM))
    }
    if (draft.kind === 'cycle-turn') field('riderKmh').setAttribute('max',draft.template === 'scooter' ? '25' : '35')
    field('carKmh').setAttribute('max', String(maxEntryKmh[draft.kind]))
    const previous: Record<string, unknown> = { ...defaults }
    for (const [name, value] of Object.entries(draft)) {
      if (name === 'kind' || name === 'template' || name === 'formatVersion') continue
      const node = field(name)
      if (!preserveEdits || node.disabled || !(name in previous) ||
          ((name === 'streetUserKmh' || name === 'distancePastSignM') && (draft.template === 'cycle') !== (defaults.template === 'cycle')) ||
          node.value === String(previous[name])) {
        node.value = String(value)
      }
    }
    if (draft.kind === 'left-turn') updateGapLimit()
    defaults = templates.get(id)!
  }
  populate(defaults)
  field('template').addEventListener('change', () => populate(templates.get(field('template').value)!, true))
  let revision = 0
  function open() {
    status.textContent = ''
    dialog.showModal()
  }
  form.addEventListener('input', () => { revision++; status.textContent = '' })
  dialog.addEventListener('close', () => { revision++ })
  upload.addEventListener('change', async () => {
    const file = upload.files?.[0]
    if (!file) return
    upload.value = ''
    const current = ++revision
    try {
      if (file.size > 64 * 1024) throw Error('Skenaariotiedosto on liian suuri.')
      const draft = readAuthoredScenario(JSON.parse(await file.text()))
      if (revision !== current || !dialog.open) return
      populate(draft)
      status.textContent = 'Avattu · ' + draft.title
    } catch (error) {
      if (revision === current) status.textContent = error instanceof SyntaxError ? 'Tiedosto ei ole kelvollista JSONia.' : String((error as Error).message)
    }
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
    revision++
    try {
      const data: Record<string, unknown> = { ...defaults }
      new FormData(form).forEach((value, name) => {
        if (name === 'template') return
        const node = field(name)
        data[name] = node instanceof HTMLInputElement && node.type === 'number' ? node.valueAsNumber : value
      })
      const draft = readAuthoredScenario(data)
      if (event.submitter?.id === 'editor-download') {
        const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], {type:'application/json'}))
        const link = document.createElement('a')
        link.download = (draft.title.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 80) || 'suojatie') + '.json'
        link.href = url
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
        status.textContent = 'Skenaario ladattavissa selaimen latauksissa.'
      } else {
        dialog.close()
        preview(draft)
      }
    } catch (error) { status.textContent = (error as Error).message }
  })
  document.getElementById('open-scenario-editor')!.addEventListener('click', open)
  document.getElementById('edit-preview')!.addEventListener('click', open)
}
