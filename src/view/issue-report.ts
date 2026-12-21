import type { RatedEvent } from '../learning/assessment'
import { packReplay, type SavedReplay } from '../learning/history'
import { clipRecording, clipTiming, type HazardClip } from '../learning/hazard-clips'
import { hazardClipTranslations, hazardPlayerText } from '../content/hazard-clip-text'
import type { Recording } from '../sim/replay'
import { HZ } from '../sim/vehicle'
import { assessmentText } from '../content/assessment-translations'
import { issueReportText } from '../content/issue-report-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { pickerText } from '../content/scenario-picker-text'
import type { TheoryKind } from '../content/theory'
import { ruleReference } from './rule-detail'

// Only public question content belongs in a report. Never pass a learner's
// TheoryItem, attempt, answer order or progress to the issue composer.
export interface QuestionIssue {
  id: string
  kind: TheoryKind
  contentLanguage: LessonLanguage
  prompt: string
  expectedAnswer: string
  explanation: string
  citation: { title: string, url: string }
  clip?: string
  comparison?: string
}

export interface ReportRun {
  title: string
  displayTitle: string
  record: Recording
  tick: number
  events: readonly RatedEvent[]
  displayEvents?: readonly RatedEvent[]
  selectedFinding?: RatedEvent
}

interface ClipIssue {
  id: string
  title: string
  frame: number
  startTick: number
  onset: number
  deadline: number
  cue?: string
  explanation: string
  citation: { title: string, url: string }
}

type ContentIssue = { view: 'theory', question: QuestionIssue }
  | { view: 'hazard-clip', clip: ClipIssue, tick: number, replay: SavedReplay }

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
  let content: ContentIssue | undefined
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
    if (event) {
      const reference = ruleReference(event, language)
      lines.push(copy.event + ': ' + (displayEvent ?? event).title,
        copy.rating + ': ' + rating.severity[event.severity] + ' · ' + rating.areas[event.area],
        copy.advice + ': ' + (displayEvent ?? event).tip,
        copy.reference + ': ' + reference.title)
      if (reference.act) lines.push(reference.dateLabel, reference.act.url)
    }
    return lines
  }
  const selected = () => targets[picker.selectedIndex]
  function draftLines() {
    if (!content) return contextLines(selected())
    const copy = issueReportText[language]
    if (content.view === 'hazard-clip') {
      const {clip, tick, replay} = content
      return [clip.title + ' · ' + clip.id, copy.scenario + ': ' + replay.scenarioId,
        copy.clipTime + ': ' + seconds(clip.frame) + ' (' + copy.tick + ' ' + clip.frame + ')',
        copy.time + ': ' + seconds(tick) + ' (' + copy.tick + ' ' + tick + ')',
        hazardPlayerText[language].interval + ' · ' + seconds(clip.onset) + ' – ' + seconds(clip.deadline),
        copy.reference + ': ' + clip.citation.title, clip.citation.url, copy.build + ': ' + build]
    }
    const {question} = content
    return [question.id + ' · ' + question.contentLanguage, question.prompt,
      copy.reference + ': ' + question.citation.title, copy.build + ': ' + build]
  }
  const refresh = () => { el('issue-context').textContent = draftLines().join('\n') }
  picker.addEventListener('change', refresh)
  description.addEventListener('invalid', () => {
    if (!description.value.trim()) description.setCustomValidity(issueReportText[language].required)
  })
  description.addEventListener('input', () => description.setCustomValidity(''))

  function prepare(issue?: ContentIssue) {
    content = issue
    language = preferredLanguage()
    const copy = issueReportText[language]
    dialog.lang = language
    const labels = issue?.view === 'hazard-clip' ? {...copy, open:copy.clip, details:copy.clipDetails, sharing:copy.clipSharing}
      : issue ? {...copy, open:copy.question, details:copy.questionDetails, sharing:copy.questionSharing} : copy
    for (const item of Array.from(dialog.querySelectorAll<HTMLElement>('[data-issue-text]'))) {
      item.textContent = labels[item.dataset.issueText as keyof typeof labels]
    }
    targets.length = 0
    picker.replaceChildren()
    picker.hidden = form.querySelector<HTMLLabelElement>('label[for="issue-target"]')!.hidden = !!issue
    form.querySelector('details')!.open = !!issue
    form.reset()
    description.setCustomValidity('')
  }

  dialog.addEventListener('close', () => {
    description.value = ''
    for (const field of Array.from(form.querySelectorAll<HTMLInputElement>('input[type=hidden]'))) field.value = ''
  })

  function reportContent(issue: ContentIssue) {
    prepare(issue)
    refresh()
    dialog.showModal()
    description.focus()
  }

  function reportQuestion(question: QuestionIssue) {
    reportContent({view:'theory',question})
  }

  function reportClip(source: HazardClip, frame: number, citation: ClipIssue['citation']) {
    const locale = preferredLanguage()
    const text = locale === 'fi' ? source : hazardClipTranslations[source.id]?.[locale] ?? source
    // Clip time starts after the trimmed lead-in. The simulator needs the full
    // original inputs and an absolute tick to reconstruct the selected frame.
    const {onset,deadline} = clipTiming(source,null)
    const clip = {id:source.id, title:text.title, frame, startTick:source.start, onset, deadline,
      cue:text.cue, explanation:text.explanation, citation}
    reportContent({view:'hazard-clip',clip,tick:source.start+frame,replay:packReplay(clipRecording(source))})
  }

  el('open-issue').addEventListener('click', () => {
    prepare()
    const snapshot = capture(language)
    displayView = snapshot.displayView
    view = snapshot.view
    let preferred = 0
    for (const run of snapshot.runs) {
      const group = document.createElement('optgroup')
      group.label = run.displayTitle
      const add = (text: string, event?: RatedEvent, displayEvent?: RatedEvent) => {
        group.append(new Option(text, String(targets.length)))
        targets.push({ run, event, displayEvent })
      }
      add(run.displayTitle + ' · ' + seconds(run.tick))
      // Multiple findings can share a frame. Without a selected row, report
      // the frame itself unless the time identifies a single finding.
      const atFrame = run.events.filter(event => event.tick === run.tick)
      const finding = atFrame.length === 1 ? atFrame[0] : run.selectedFinding
      for (const [index, event] of run.events.entries()) {
        const displayEvent = run.displayEvents?.[index] ?? event
        add(seconds(event.tick) + ' · ' + displayEvent.title, event, displayEvent)
        if (event === finding && event.tick === run.tick && preferred === 0) preferred = targets.length - 1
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
    const lines = draftLines()
    if (event.submitter?.id === 'download-issue') {
      event.preventDefault()
      const base = { version: 1, build, description: note, language, context: lines }
      const report = { ...base, ...(content ?? driveDetails(selected())) }
      const url = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      const id = content?.view === 'theory' ? content.question.id : content?.clip.id ?? selected().run.record.scenarioId
      link.download = 'ajovuoro-' + id + '-virheraportti.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      return
    }
    // Only the two named fields go to the project's issue composer on native form submission.
    const title = el('issue-subject') as HTMLInputElement
    const body = el('issue-body') as HTMLInputElement
    title.value = content?.view === 'theory' ? issueReportText[language].question + ' · ' + content.question.id
      : content ? issueReportText[language].clip + ' · ' + content.clip.id
      : selected().run.displayTitle + ' · ' + (selected().displayEvent?.title ?? issueReportText[language].subject)
    body.value = note + '\n\n' + lines.join('\n')
  })
  function driveDetails({run, event}: Target) {
    return { view, exercise: run.title, tick: event?.tick ?? run.tick, event, replay: packReplay(run.record) }
  }
  return {dialog, reportQuestion, reportClip}
}
