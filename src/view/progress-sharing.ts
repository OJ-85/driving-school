import { sharingText } from '../content/shared-progress-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { snapshotFragment, type ReportTitles } from '../learning/instructor-snapshot'
import { examSummary, lessonProgress, sharedObservations, summarizeProgress, type PathProgress } from '../learning/share-progress'
import { readExamAttempts, readProgress } from '../learning/progress'
import type { DriveReport } from '../learning/history'

type TranslatedReports = Partial<Record<'sv' | 'en', DriveReport['assessment']>>
type ReadTranslations = (report: DriveReport, needed: () => boolean) => Promise<TranslatedReports | undefined>

export function createProgressSharing(readTranslations: ReadTranslations) {
  const panel = document.getElementById('share-progress') as HTMLDetailsElement
  const dialog = document.getElementById('history') as HTMLDialogElement
  const create = document.getElementById('create-share') as HTMLButtonElement
  const copy = document.getElementById('copy-share')!
  const field = document.getElementById('share-url') as HTMLInputElement
  const preview = document.getElementById('preview-share') as HTMLAnchorElement
  const result = document.getElementById('share-result')!
  const status = document.getElementById('share-status')!
  let reports: readonly DriveReport[] = [], language: LessonLanguage = 'fi'
  let revision = 0

  create.addEventListener('click', async () => {
    const observations = sharedObservations(reports)
    const request = ++revision, labels = sharingText[language]
    const path: PathProgress = {}
    try { path.lessons = lessonProgress(await readProgress()) } catch { /* Shared without the lesson count. */ }
    try { path.exam = examSummary(await readExamAttempts()) } catch { /* Shared without the exam. */ }
    if (request !== revision) return
    const snapshot = summarizeProgress(reports, Date.now(), observations, path)
    if (!snapshot) return
    const needed = () => request === revision && dialog.open
    create.disabled = true
    create.textContent = labels.preparing
    result.hidden = true
    field.value = ''
    preview.removeAttribute('href')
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

  return (rows: readonly DriveReport[], locale: LessonLanguage) => {
    revision++
    reports = rows
    language = locale
    panel.lang = locale
    const labels = sharingText[locale]
    panel.querySelector('summary')!.textContent = labels.heading
    panel.querySelector('p')!.textContent = labels.help
    create.textContent = labels.create
    create.disabled = false
    field.labels![0].textContent = labels.label
    copy.textContent = labels.copy
    preview.textContent = labels.preview
    result.hidden = true
    field.value = ''
    preview.removeAttribute('href')
    status.textContent = ''
  }
}
