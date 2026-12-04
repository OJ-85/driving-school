import type { RatedEvent } from '../learning/assessment'
import { packReplay } from '../learning/history'
import type { Recording } from '../sim/replay'
import { HZ } from '../sim/vehicle'
import { assessmentText } from '../content/assessment-translations'
import { issueReportText } from '../content/issue-report-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { pickerText } from '../content/scenario-picker-text'

export interface ReportRun {
  title: string
  displayTitle: string
  record: Recording
  tick: number
  events: readonly RatedEvent[]
  displayEvents?: readonly RatedEvent[]
}

interface Target { run: ReportRun, event?: RatedEvent, displayEvent?: RatedEvent }
const el = (id: string) => document.getElementById(id)!
export function labelIssueButton(language: LessonLanguage, feedback: boolean) {
  const button = el('open-issue')
  button.lang = language
  button.textContent = feedback ? issueReportText[language].feedback : issueReportText[language].open
}

export function createIssueReporter(preferredLanguage: () => LessonLanguage,
  capture: (language: LessonLanguage) => { view: string, displayView: string, runs: ReportRun[] }) {
  const dialog = el('issue-dialog') as HTMLDialogElement
  const form = el('issue-form') as HTMLFormElement
  const picker = el('issue-target') as HTMLSelectElement
  const description = el('issue-description') as HTMLTextAreaElement
  const build = new URL(import.meta.url).pathname.split('/').pop()!
  const targets: Target[] = []
  let view = '', displayView = ''
  let language: LessonLanguage = 'fi'
  const seconds = (tick: number) => (tick / HZ).toLocaleString(language, { maximumFractionDigits: 2 }) + ' s'

  function contextLines({ run, event, displayEvent }: Target) {
    const { record } = run
    const tick = event?.tick ?? run.tick
    const copy = issueReportText[language], picker = pickerText[language], rating = assessmentText[language]
    const lines = [displayView + ' · ' + run.displayTitle, copy.scenario + ': ' + record.scenarioId,
      copy.time + ': ' + seconds(tick) + ' (' + copy.tick + ' ' + tick + ')', copy.seed + ': ' + record.seed, copy.build + ': ' + build]
    if (record.trafficDensity) lines.push(picker.density + ': ' + picker.traffic[record.trafficDensity])
    if (record.entryKmh) lines.push(copy.speed + ': ' + record.entryKmh + ' km/h')
    if (event) lines.push(copy.event + ': ' + (displayEvent ?? event).title,
      copy.rating + ': ' + rating.severity[event.severity] + ' · ' + rating.areas[event.area],
      copy.advice + ': ' + (displayEvent ?? event).tip,
      copy.reference + ': ' + (event.section === assessmentText.fi.goal ? rating.goal : event.section))
    return lines
  }
  const selected = () => targets[picker.selectedIndex]
  const refresh = () => { el('issue-context').textContent = contextLines(selected()).join('\n') }
  picker.addEventListener('change', refresh)
  description.addEventListener('invalid', () => {
    if (!description.value.trim()) description.setCustomValidity(issueReportText[language].required)
  })
  description.addEventListener('input', () => description.setCustomValidity(''))

  el('open-issue').addEventListener('click', () => {
    language = preferredLanguage()
    const copy = issueReportText[language]
    dialog.lang = language
    for (const item of Array.from(dialog.querySelectorAll<HTMLElement>('[data-issue-text]'))) {
      item.textContent = copy[item.dataset.issueText as keyof typeof copy]
    }
    const snapshot = capture(language)
    displayView = snapshot.displayView
    view = snapshot.view
    targets.length = 0
    picker.replaceChildren()
    form.reset()
    description.setCustomValidity('')
    let preferred = 0
    for (const run of snapshot.runs) {
      const group = document.createElement('optgroup')
      group.label = run.displayTitle
      const add = (text: string, event?: RatedEvent, displayEvent?: RatedEvent) => {
        group.append(new Option(text, String(targets.length)))
        targets.push({ run, event, displayEvent })
      }
      add(run.displayTitle + ' · ' + seconds(run.tick))
      for (const [index, event] of run.events.entries()) {
        const displayEvent = run.displayEvents?.[index] ?? event
        add(seconds(event.tick) + ' · ' + displayEvent.title, event, displayEvent)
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
      description.setCustomValidity(issueReportText[language].required)
      description.reportValidity()
      return
    }
    const target = selected()
    const { run } = target
    const lines = contextLines(target)
    if (event.submitter?.id === 'download-issue') {
      event.preventDefault()
      const report = { version: 1, build, description: note, view, exercise: run.title, language, context: lines,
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
    title.value = run.displayTitle + ' · ' + (target.displayEvent?.title ?? issueReportText[language].subject)
    body.value = note + '\n\n' + lines.join('\n')
  })
  return dialog
}
