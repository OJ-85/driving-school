import { crossingDraft, crossingTemplates, editorConditions, readAuthoredCrossing, type AuthoredCrossing } from '../content/authored-crossing'

export function createScenarioEditor(preview: (draft: AuthoredCrossing) => void) {
  const dialog = document.getElementById('scenario-editor') as HTMLDialogElement
  const form = document.getElementById('editor-form') as HTMLFormElement
  const upload = document.getElementById('editor-upload') as HTMLInputElement
  const status = document.getElementById('editor-status')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  const fields = ['title', 'brief', 'template', 'conditions', 'carKmh', 'walkerSpeed', 'pavementOffset'] as const
  for (const [name, options] of [['template', crossingTemplates], ['conditions', editorConditions]] as const) {
    field(name).replaceChildren(...Object.entries(options).map(([id, label]) => new Option(label, id)))
  }
  let template: AuthoredCrossing['template'] = 'walking'
  function populate(draft: AuthoredCrossing) {
    template = draft.template
    for (const name of fields) field(name).value = String(draft[name])
  }
  populate(crossingDraft('walking'))
  field('template').addEventListener('change', () => {
    const previous = crossingDraft(template)
    template = field('template').value as AuthoredCrossing['template']
    const defaults = crossingDraft(template)
    for (const name of ['title','brief','walkerSpeed','pavementOffset'] as const) {
      if (field(name).value === String(previous[name])) field(name).value = String(defaults[name])
    }
  })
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
      const draft = readAuthoredCrossing(JSON.parse(await file.text()))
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
      const data = Object.fromEntries(fields.map(name => {
        const node = field(name)
        return [name, node instanceof HTMLInputElement && node.type === 'number' ? node.valueAsNumber : node.value]
      }))
      const draft = readAuthoredCrossing({ ...data, kind:'crosswalk', formatVersion:1 })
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
