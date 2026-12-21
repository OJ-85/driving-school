import { sharedReportText, sharingText } from '../content/shared-progress-text'
import { translatedTask, type GuidedTask } from '../content/guided-task-translations'
import { riskLessons } from '../content/risk-lessons'
import type { LessonLanguage } from '../content/lesson-translations'
import { areas, areaLabels, type Area } from '../learning/areas'
import { lessons as pathLessons } from '../learning/lessons'
import { snapshotFragment, type PracticeRecommendation, type ReportTitles } from '../learning/instructor-snapshot'
import { examSummary, lessonProgress, sharedObservations, summarizeProgress, type PathProgress } from '../learning/share-progress'
import { readExamHistory, readProgress } from '../learning/progress'
import type { DriveReport } from '../learning/history'

type TranslatedReports = Partial<Record<'sv' | 'en', DriveReport['assessment']>>
type ReadTranslations = (report: DriveReport, needed: () => boolean) => Promise<TranslatedReports | undefined>

export function sharedPractice(area: Area, task: GuidedTask): PracticeRecommendation {
  // The suggested exercise can differ from the drive that triggered it.
  const plans = [...pathLessons, ...riskLessons].filter(lesson => lesson.tasks.some(item => item.id === task.id))
  const titles: ReportTitles = {}
  for (const language of ['sv','en'] as const) {
    const title = translatedTask(task.id, language)?.title
    if (title) titles[language] = title
  }
  return { area: areas.indexOf(area), title: task.title, titles,
    ...(plans.length === 1 && { lesson: plans[0].number }) }
}

export function createProgressSharing(readTranslations: ReadTranslations) {
  const panel = document.getElementById('share-progress') as HTMLDetailsElement
  const dialog = document.getElementById('history') as HTMLDialogElement
  const create = document.getElementById('create-share') as HTMLButtonElement
  const options = document.getElementById('share-options')!
  const recent = document.getElementById('share-recent') as HTMLInputElement
  const lessons = document.getElementById('share-lessons') as HTMLInputElement
  const exam = document.getElementById('share-exam') as HTMLInputElement
  const practice = document.getElementById('share-recommendation') as HTMLInputElement
  const copy = document.getElementById('copy-share')!
  const field = document.getElementById('share-url') as HTMLInputElement
  const preview = document.getElementById('preview-share') as HTMLAnchorElement
  const result = document.getElementById('share-result')!
  const status = document.getElementById('share-status')!
  let reports: readonly DriveReport[] = [], language: LessonLanguage = 'fi'
  let recommendation: PracticeRecommendation | undefined
  let revision = 0

  function clearLink() {
    revision++
    create.disabled = false
    create.textContent = sharingText[language].create
    result.hidden = true
    field.value = ''
    preview.removeAttribute('href')
    status.textContent = ''
  }
  options.addEventListener('change',clearLink)
  dialog.addEventListener('close',clearLink)

  create.addEventListener('click', async () => {
    clearLink()
    const request = revision, labels = sharingText[language]
    const needed = () => request === revision && dialog.open
    const observations = sharedObservations(reports)
    const path: PathProgress = {}
    create.disabled = true
    create.textContent = labels.preparing
    try {
      if (lessons.checked) path.lessons = lessonProgress(await readProgress())
      if (!needed()) return
      if (exam.checked) {
        const {attempts,latestDamage} = await readExamHistory()
        // A partial history cannot establish both the total and latest result.
        if (latestDamage !== undefined) {
          if (needed()) {
            clearLink()
            status.textContent = labels.incompleteExams
            exam.focus()
          }
          return
        }
        path.exam = examSummary(attempts.map(({id,endedAt,kind,reason,answers}) => ({id,endedAt,kind,reason,submitted:!!answers})))
      }
    } catch {
      if (needed()) {
        clearLink()
        status.textContent = labels.unavailable
      }
      return
    }
    if (!needed()) return
    const snapshot = summarizeProgress(reports, Date.now(), observations, path)
    if (!snapshot) return clearLink()
    if (!recent.checked) delete snapshot.recent
    if (practice.checked && recommendation) snapshot.recommendation = recommendation
    const readings = new Map<string, ReturnType<ReadTranslations>>()
    await Promise.all(observations.map(async ({event,reportId}, i) => {
      if (event.titles?.sv && event.titles.en) return
      const report = reports.find(row => row.id === reportId)!
      const reading = readings.get(reportId) ?? readTranslations(report, needed)
      readings.set(reportId, reading)
      const translated = await reading
      const index = report.assessment.events.indexOf(event)
      const titles: ReportTitles = {}
      for (const locale of ['sv','en'] as const) {
        const title = translated?.[locale]?.events[index]?.title
        if (title && title !== event.title) titles[locale] = title.slice(0,200)
      }
      if (Object.keys(titles).length) snapshot.observations[i].titles = titles
    }))
    if (request !== revision) return
    create.textContent = labels.create
    create.disabled = false
    if (!needed()) return
    const url = new URL('opettaja.html', location.href)
    if (language !== 'fi') url.searchParams.set('lang', language)
    url.hash = snapshotFragment(snapshot)
    field.value = preview.href = url.href
    result.hidden = false
    status.textContent = labels.ready
    if (panel.open) { field.focus(); field.select() }
  })

  copy.addEventListener('click', async () => {
    const link = field.value, labels = sharingText[language]
    try {
      await navigator.clipboard.writeText(link)
      if (field.value === link) status.textContent = labels.copied
    } catch {
      if (field.value !== link || !dialog.open || !panel.open) return
      field.focus()
      field.select()
      status.textContent = labels.manual
    }
  })

  return (rows: readonly DriveReport[], locale: LessonLanguage, suggestion?: PracticeRecommendation) => {
    reports = rows
    language = locale
    recommendation = suggestion
    clearLink()
    panel.lang = locale
    const labels = sharingText[locale]
    panel.querySelector('summary')!.textContent = labels.heading
    panel.querySelector('p')!.textContent = labels.help
    options.querySelector('legend')!.textContent = labels.options
    practice.checked = false
    practice.labels![0].hidden = !suggestion
    const description = practice.labels![0].querySelector('span')!
    description.textContent = ''
    if (suggestion) {
      const title = locale === 'fi' ? suggestion.title : suggestion.titles?.[locale] ?? suggestion.title
      description.textContent = [labels.recommendation, areaLabels[locale][areas[suggestion.area]], title,
        suggestion.lesson && sharedReportText[locale].lesson(suggestion.lesson)].filter(Boolean).join(' · ')
    }
    for (const [control,label] of [[recent,labels.recent],[lessons,labels.lessons],[exam,labels.exam]] as const) {
      control.checked = control.defaultChecked
      control.labels![0].querySelector('span')!.textContent = label
    }
    field.labels![0].textContent = labels.label
    copy.textContent = labels.copy
    preview.textContent = labels.preview
  }
}
