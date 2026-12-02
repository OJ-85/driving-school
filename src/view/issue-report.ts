import type { RatedEvent } from '../learning/assessment'
import { packReplay } from '../learning/history'
import type { Recording } from '../sim/replay'
import { HZ } from '../sim/vehicle'
import { densityNames } from '../sim/junction-flow'

export interface ReportRun {
  title: string
  record: Recording
  tick: number
  events: readonly RatedEvent[]
}

interface Target { run: ReportRun, event?: RatedEvent }
const el = (id: string) => document.getElementById(id)!
const seconds = (tick: number) => (tick / HZ).toLocaleString('fi', { maximumFractionDigits: 2 }) + ' s'

export function createIssueReporter(capture: () => { view: string, runs: ReportRun[] }) {
  const dialog = el('issue-dialog') as HTMLDialogElement
  const form = el('issue-form') as HTMLFormElement
  const picker = el('issue-target') as HTMLSelectElement
  const description = el('issue-description') as HTMLTextAreaElement
  const build = new URL(import.meta.url).pathname.split('/').pop()!
  const targets: Target[] = []
  let view = ''

  function contextLines({ run, event }: Target) {
    const { record } = run
    const tick = event?.tick ?? run.tick
    const lines = [view + ' · ' + run.title, 'Skenaario: ' + record.scenarioId,
      'Ajohetki: ' + seconds(tick) + ' (askel ' + tick + ')', 'Siemen: ' + record.seed, 'Peliversio: ' + build]
    if (record.trafficDensity) lines.push('Liikennetiheys: ' + densityNames[record.trafficDensity])
    if (record.entryKmh) lines.push('Lähtönopeus: ' + record.entryKmh + ' km/h')
    if (event) lines.push('Tapahtuma: ' + event.title, 'Arvio: ' + event.severity + ' · ' + event.area,
      'Pelin ohje: ' + event.tip, 'Sääntöviite: ' + event.section)
    return lines
  }
  const selected = () => targets[picker.selectedIndex]
  const refresh = () => { el('issue-context').textContent = contextLines(selected()).join('\n') }
  picker.addEventListener('change', refresh)
  description.addEventListener('input', () => description.setCustomValidity(''))

  el('open-issue').addEventListener('click', () => {
    const snapshot = capture()
    view = snapshot.view
    targets.length = 0
    picker.replaceChildren()
    form.reset()
    description.setCustomValidity('')
    let preferred = 0
    for (const run of snapshot.runs) {
      const group = document.createElement('optgroup')
      group.label = run.title
      const add = (text: string, event?: RatedEvent) => {
        group.append(new Option(text, String(targets.length)))
        targets.push({ run, event })
      }
      add(run.title + ' · ' + seconds(run.tick))
      for (const event of run.events) {
        add(seconds(event.tick) + ' · ' + event.title, event)
        if (event.tick === run.tick && preferred === 0) preferred = targets.length - 1
      }
      picker.append(group)
    }
    picker.selectedIndex = preferred
    refresh()
    dialog.showModal()
  })

  form.addEventListener('submit', event => {
    const note = description.value.trim()
    if (!note) {
      event.preventDefault()
      description.setCustomValidity('Kuvaile havaitsemasi ongelma.')
      description.reportValidity()
      return
    }
    const target = selected()
    const { run } = target
    const lines = contextLines(target)
    if (event.submitter?.id === 'download-issue') {
      event.preventDefault()
      const report = { version: 1, build, description: note, view, exercise: run.title,
        tick: target.event?.tick ?? run.tick, event: target.event, replay: packReplay(run.record) }
      const url = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'ajovuoro-' + run.record.scenarioId + '-virheraportti.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      return
    }
    // Only the two named fields go to the project's issue composer on native form submission.
    const title = el('issue-subject') as HTMLInputElement
    const body = el('issue-body') as HTMLInputElement
    title.value = run.title + ' · ' + (target.event?.title ?? 'Virheilmoitus')
    body.value = note + '\n\n' + lines.join('\n')
  })
  return dialog
}
