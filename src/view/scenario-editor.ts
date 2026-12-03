import { adjustableJunction, crossingDraft, crossingTemplates, editorConditions, junctionDraft, readAuthoredScenario, type AuthoredScenario } from '../content/authored-scenario'
import junctions from '../content/junctions.json'
import { densityNames } from '../sim/junction-flow'

export function createScenarioEditor(preview: (draft: AuthoredScenario) => void) {
  const dialog = document.getElementById('scenario-editor') as HTMLDialogElement
  const form = document.getElementById('editor-form') as HTMLFormElement
  const upload = document.getElementById('editor-upload') as HTMLInputElement
  const status = document.getElementById('editor-status')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  const templates = new Map<string, AuthoredScenario>()
  function templateGroup(label: string, drafts: AuthoredScenario[]) {
    const group = document.createElement('optgroup')
    group.label = label
    for (const draft of drafts) {
      const id = draft.kind === 'junction' ? 'junction-' + draft.template : draft.template
      templates.set(id, draft)
      const title = draft.kind === 'crosswalk' ? crossingTemplates[draft.template] : draft.title
      group.append(new Option(title, id))
    }
    return group
  }
  field('template').replaceChildren(
    templateGroup('Suojatiet', (Object.keys(crossingTemplates) as (keyof typeof crossingTemplates)[]).map(crossingDraft)),
    templateGroup('Risteykset', (Object.keys(junctions.scenarios) as (keyof typeof junctions.scenarios)[]).map(junctionDraft)))
  for (const [name, options] of [['conditions', editorConditions], ['density', {scripted:'Tilanteen alkuperäinen liikenne', ...densityNames}]] as const) {
    field(name).replaceChildren(...Object.entries(options).map(([id, label]) => new Option(label, id)))
  }
  let defaults = templates.get('walking')!
  function populate(draft: AuthoredScenario, preserveEdits = false) {
    const id = draft.kind === 'junction' ? 'junction-' + draft.template : draft.template
    field('template').value = id
    for (const name of ['conditions','walkerSpeed','pavementOffset','seed','density']) {
      const node = field(name)
      node.disabled = !(name in draft) || (name === 'density' && draft.kind === 'junction' && !adjustableJunction(draft.template))
      node.closest('label')!.hidden = node.disabled
    }
    field('carKmh').setAttribute('max', draft.kind === 'junction' ? '43.2' : '50')
    const previous: Record<string, unknown> = { ...defaults }
    for (const [name, value] of Object.entries(draft)) {
      if (name === 'kind' || name === 'template' || name === 'formatVersion') continue
      const node = field(name)
      if (!preserveEdits || node.disabled || !(name in previous) || node.value === String(previous[name])) {
        node.value = String(value)
      }
    }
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
