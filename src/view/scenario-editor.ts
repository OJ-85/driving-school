import { adjustableJunction, crossingDraft, crossingTemplates, editorConditions, junctionDraft, maxEntryGapM, maxEntryKmh, readAuthoredScenario, roundaboutDraft, type AuthoredScenario } from '../content/authored-scenario'
import junctions from '../content/junctions.json'
import roundabout from '../content/roundabout.json'
import { pickerText } from '../content/scenario-picker-text'
import { translatedTask } from '../content/guided-task-translations'
import { cityCueText } from '../content/city-cue-text'
import { editorFields, editorRange, editorText, editorWeather, type EditorField } from '../content/scenario-editor-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { authoredRecording } from '../sim/replay'
import { cycleTurnDraft, leftTurnDraft, turnCarLength, turnLimits } from '../content/authored-turns'
import { nightDraft, nightFieldLimits } from '../content/authored-night'
import { sharedStreetDraft, streetUserLimits } from '../content/authored-shared-street'

export function createScenarioEditor(preview: (draft: AuthoredScenario) => void) {
  const dialog = document.getElementById('scenario-editor') as HTMLDialogElement
  const form = document.getElementById('editor-form') as HTMLFormElement
  const upload = document.getElementById('editor-upload') as HTMLInputElement
  const status = document.getElementById('editor-status')!
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  const openButton=document.getElementById('open-scenario-editor')!
  const editButton=document.getElementById('edit-preview')!
  const labels=Object.keys(editorFields.en).map(key=>{
    const name=key as EditorField
    const text=field(name).labels![0].firstChild!
    return {name,text,fi:text.textContent!}
  })
  const groups={
    crosswalk:(Object.keys(crossingTemplates) as (keyof typeof crossingTemplates)[]).map(crossingDraft),
    junction:(Object.keys(junctions.scenarios) as (keyof typeof junctions.scenarios)[]).map(junctionDraft),
    roundabout:(['first','standard','third'] as const).map(roundaboutDraft),
    turns:[cycleTurnDraft('standard'),cycleTurnDraft('scooter'),leftTurnDraft('standard'),leftTurnDraft('protected')],
    night:(['meeting','moose','deer','reindeer'] as const).map(nightDraft),
    shared:(['home','walk','cycle'] as const).map(sharedStreetDraft),
  }
  let language:LessonLanguage='fi'
  let copy=editorText.fi
  const templates = new Map<string, AuthoredScenario>()
  function templateId(draft: AuthoredScenario) {
    return draft.kind === 'crosswalk' ? draft.template : draft.kind + '-' + draft.template
  }
  function templateGroup(label: string, drafts: AuthoredScenario[]) {
    const group = document.createElement('optgroup')
    group.label = label
    for (const original of drafts) {
      const task=language==='fi' ? original : translatedTask(authoredRecording(original).scenarioId,language)!
      const draft={...original,title:task.title,brief:task.brief}
      const id = templateId(draft)
      templates.set(id, draft)
      let title = draft.title
      if (language==='fi' && draft.kind === 'crosswalk') title = crossingTemplates[draft.template]
      if (draft.kind === 'roundabout' && draft.template === 'standard') title = copy.second
      group.append(new Option(title, id))
    }
    return group
  }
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
  let defaults:AuthoredScenario
  const customText=new Set<string>()
  function populate(draft: AuthoredScenario, preserveEdits = false) {
    const id = templateId(draft)
    field('template').value = id
    for (const {name} of labels) field(name).setCustomValidity('')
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
      if (preserveEdits && customText.has(name)) continue
      if (!preserveEdits || node.disabled || !(name in previous) ||
          ((name === 'streetUserKmh' || name === 'distancePastSignM') && (draft.template === 'cycle') !== (defaults.template === 'cycle')) ||
          node.value === String(previous[name])) {
        node.value = String(value)
      }
    }
    if (draft.kind === 'left-turn') updateGapLimit()
    defaults = templates.get(id)!
  }
  field('template').addEventListener('change', () => populate(templates.get(field('template').value)!, true))
  let revision = 0
  function open() {
    status.textContent = ''
    dialog.showModal()
  }
  form.addEventListener('input', event => {
    revision++
    status.textContent = ''
    const node=event.target as HTMLInputElement
    node.setCustomValidity('')
    if (node.name==='firstDistanceM') field('oncomingGapM').setCustomValidity('')
    if (node.name==='title' || node.name==='brief') customText.add(node.name)
  })
  form.addEventListener('invalid', event=>{
    const node=event.target as HTMLInputElement
    const invalid=node.validity
    node.setCustomValidity(invalid.rangeOverflow || invalid.rangeUnderflow
      ? editorRange(language,node.labels![0].firstChild!.textContent!,Number(node.min),Number(node.max))
      : invalid.valueMissing ? copy.required : invalid.stepMismatch && node.name==='seed' ? copy.seed : copy.invalid)
  },true)
  dialog.addEventListener('close', () => { revision++ })
  upload.addEventListener('change', async () => {
    const file = upload.files?.[0]
    if (!file) return
    upload.value = ''
    const current = ++revision
    try {
      if (file.size > 64 * 1024) throw Error(copy.large)
      const draft = readAuthoredScenario(JSON.parse(await file.text()),language)
      if (revision !== current || !dialog.open) return
      customText.add('title')
      customText.add('brief')
      populate(draft)
      status.textContent = copy.opened+' · '+draft.title
    } catch (error) {
      if (revision === current) status.textContent = error instanceof SyntaxError ? copy.json :
        error instanceof DOMException ? copy.unreadable : (error as Error).message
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
      const draft = readAuthoredScenario(data,language)
      if (event.submitter?.id === 'editor-download') {
        const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], {type:'application/json'}))
        const link = document.createElement('a')
        link.download = (draft.title.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 80) || 'suojatie') + '.json'
        link.href = url
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
        status.textContent = copy.saved
      } else {
        dialog.close()
        preview(draft)
      }
    } catch (error) { status.textContent = (error as Error).message }
  })
  openButton.addEventListener('click',open)
  editButton.addEventListener('click',open)

  return function setLanguage(next:LessonLanguage) {
    if (language===next && templates.size) return
    language=next
    copy=editorText[language]
    dialog.lang=openButton.lang=editButton.lang=language
    openButton.textContent=document.getElementById('editor-title')!.textContent=copy.title
    editButton.textContent=copy.edit
    dialog.querySelector('form[method="dialog"] button')!.textContent=copy.close
    form.querySelector('button[type="submit"]')!.textContent=copy.drive
    document.getElementById('editor-download')!.textContent=copy.save
    upload.labels![0].firstChild!.textContent=copy.upload
    for (const {name,text,fi} of labels) text.textContent=language==='fi' ? fi : editorFields[language][name]
    const {quiet,busy}=pickerText[language].traffic
    const options={conditions:language==='fi' ? editorConditions : editorWeather[language],
      initialArrow:cityCueText[language].lights,density:{scripted:copy.scripted,quiet,busy}}
    for (const [name,values] of Object.entries(options)) {
      const node=field(name),previous=node.value
      node.replaceChildren(...Object.entries(values).map(([id,label])=>new Option(label,id)))
      if (previous) node.value=previous
    }
    const selected=field('template').value
    field('template').replaceChildren(...(Object.keys(groups) as (keyof typeof groups)[]).map(key=>templateGroup(copy.groups[key],groups[key])))
    populate(templates.get(selected || 'walking')!,!!selected)
  }
}
