import { freeDriveId, freeText } from '../content/free-driving'
import { ruleDetail } from './rule-detail'
import { appendRetryGrade } from './assessment'
import { showAchievements } from './achievements'
import { createProgressSharing, sharedPractice } from './progress-sharing'
import { createInstructorPlans } from './instructor-plans'
import { practiceSettings, type PracticeSettings } from '../learning/practice-settings'
import { riskCourseText } from '../content/risk-course-text'
import { examFailure, translateSavedAssessment, type RatedEvent } from '../learning/assessment'
import { assessmentText } from '../content/assessment-translations'
import { driveHistoryText } from '../content/drive-history-text'
import { sharedReportText } from '../content/shared-progress-text'
import { recentObservations } from '../learning/lesson-evidence'
import { pickerText } from '../content/scenario-picker-text'
import { milestoneText } from '../content/learner-milestones'
import { guidedTaskText } from '../content/guided-task-translations'
import { savedTranslatedTask } from './saved-lesson'
import { savedDriveTitle } from '../learning/saved-drive-title'
import { attemptEvents, attemptScore, newestFirst, packReplay, progressByArea, unpackReplay, type DriveReport, type SavedReplay } from '../learning/history'
import { keptReplays, readDriveProgress, readReplay, saveDrive } from '../learning/progress'
import { validSharedDrive } from '../learning/drive-sync'
import { advanceSession, hasAdjustableTraffic, startRecording, needsCollisionEngine, type Recording } from '../sim/replay'
import { isJunctionTraffic, type JunctionTraffic } from '../sim/junction-flow'
import { prepareCollisions } from '../sim/collisions'
import { HZ } from '../sim/vehicle'
import { minuteTicks, replayTime } from './replay-time'
import { exerciseChoices } from './exercises'
import { stoppingDistanceLesson } from '../content/risk-lessons'
import { riskCueText } from '../content/risk-cue-text'
import { riskReview } from '../content/risk-feedback'
import type { LessonLanguage } from '../content/lesson-translations'
import { practicePacks, packProgress, type PracticePack } from '../content/practice-packs'
import { dailyProgress } from '../learning/daily-challenge'
import { reviewDateLabel } from '../learning/theory-review'
import { driveClip, hazardProgress, type HazardClip } from '../learning/hazard-catalog'
import { hazardClipTranslations, hazardPlayerText } from '../content/hazard-clip-text'

const el = (id: string) => document.getElementById(id)!
const decimal = (n: number, language: LessonLanguage) => n.toLocaleString(language, { maximumFractionDigits: 1 })
const historyTime = (tick:number, language:LessonLanguage) =>
  tick >= minuteTicks ? replayTime(tick,language) : decimal(tick / HZ,language)+' s'

type PracticeOptions = PracticeSettings & { lesson?: number }
type ReplaySource = { report: DriveReport, index: number } & (
  { from: 'report' | 'recommendation' | 'recurring' } | { from: 'plan', lesson: number }
)

function findingTitle(node: HTMLElement, event: RatedEvent, language: LessonLanguage, replayTitle?: string) {
  const saved = language === 'fi' ? undefined : event.titles?.[language]
  const translated = replayTitle && replayTitle !== event.title ? replayTitle : saved
  node.lang = translated ? language : 'fi'
  node.textContent = translated || event.title
}

function trafficLabel(traffic: JunctionTraffic, language: LessonLanguage) {
  const copy = pickerText[language]
  return copy.density + ' · ' + copy.traffic[traffic === 'scripted' ? '' : traffic]
}

function practiceLabel(settings: PracticeSettings, language: LessonLanguage) {
  if (settings.traffic) return trafficLabel(settings.traffic, language)
  if (settings.entryKmh) return settings.entryKmh + ' km/h'
  if (settings.assists) {
    const copy = riskCourseText[language]
    return 'ABS ' + (settings.assists.abs ? copy.on : copy.off) + ', ESC ' + (settings.assists.esc ? copy.on : copy.off)
  }
}

function attemptLabel(report:DriveReport, language:LessonLanguage) {
  const copy = driveHistoryText[language]
  return report.clipId ? copy.clip.retry+' · ' : report.retryFromTick === undefined ? '' : copy.retry+' · '
}

function historyTitle(report: DriveReport, language: LessonLanguage) {
  const title = savedDriveTitle(report, language)
  return isJunctionTraffic(report.junctionTraffic) && hasAdjustableTraffic(report.scenarioId)
    ? title + ' · ' + trafficLabel(report.junctionTraffic, language) : title
}

// One Tab stop per assessment area. Exploring a row leaves the open report
// and its replay alone until the learner activates a grade.
function gradeRow(cell: HTMLTableCellElement, area: string, buttons: HTMLButtonElement[]) {
  const group = document.createElement('div')
  group.className = 'history-grades'
  group.setAttribute('role','toolbar')
  group.setAttribute('aria-label',area)
  const preview = document.createElement('span')
  preview.className = 'history-preview'
  preview.hidden = true
  preview.setAttribute('aria-hidden','true') // Included in each button's accessible name.
  buttons.forEach((button,index) => {
    button.tabIndex = index ? -1 : 0
    button.addEventListener('focus', () => {
      for (const item of buttons) item.tabIndex = item === button ? 0 : -1
      if (!button.matches(':focus-visible')) return
      preview.textContent = button.title
      preview.hidden = false
      cell.closest('tr')?.scrollIntoView({block:'nearest'})
    })
    button.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const last = buttons.length - 1
      const next = event.key === 'ArrowLeft' ? Math.max(0,index - 1) :
        event.key === 'ArrowRight' ? Math.min(last,index + 1) :
        event.key === 'Home' ? 0 : event.key === 'End' ? last : undefined
      if (next === undefined) return
      event.preventDefault()
      buttons[next].focus()
    })
  })
  group.append(...buttons)
  cell.append(group,preview)
}

export function createDriveHistory(play: (record: Recording, report: DriveReport, onClose: () => void, finding?: RatedEvent, lessonNumber?: number) => (()=>void)|undefined,
  practice: (id: string, options?: PracticeOptions) => void, openExams: (selectedExam?:string,focusId?:string) => void,
  continuePack: (pack: PracticePack, id: string) => void, lessonLanguage: () => LessonLanguage,
  openClip: (clip:HazardClip,onReturn:()=>void) => void) {
  const dialog = el('history') as HTMLDialogElement
  // Collapsing on blur would move the next target between pointerdown and click.
  function closeGradePreview() {
    const preview = dialog.querySelector<HTMLElement>('.history-preview:not([hidden])')
    if (preview) preview.hidden = true
  }
  dialog.addEventListener('click', closeGradePreview, true)
  dialog.addEventListener('keydown', event => { if (event.key === 'Tab') closeGradePreview() })
  const picker = el('history-drive') as HTMLSelectElement
  const status = el('history-status')
  const sessionReports = new Map<string, DriveReport>()
  const pending = new Map<string, { replay: SavedReplay, passKey?: string, writing?: Promise<void> }>()
  let displayed = new Map<string, DriveReport>()
  let generation = 0
  let replayIds = new Set<IDBValidKey>()
  let temporary: { id: string, endedAt: number, replay: SavedReplay } | undefined
  const canReplay = (id: string) => replayIds.has(id) || temporary?.id === id
  const replayStatus = el('history-replay-status')
  const backup = el('history-backup') as HTMLButtonElement
  const file = el('history-backup-file') as HTMLInputElement
  const translations = new WeakMap<DriveReport, Partial<Record<LessonLanguage, DriveReport['assessment']>>>()

  function updateSaveStatus() {
    const notice = el('history-save-status')
    notice.hidden = pending.size === 0
    if (notice.hidden) return
    const language = lessonLanguage()
    notice.lang = language
    const copy = driveHistoryText[language]
    notice.textContent = [...pending.values()].some(entry => !entry.writing) ? copy.saveError : copy.saving
  }

  function updateLanguage() {
    const language = lessonLanguage(), copy = driveHistoryText[language]
    for (const [id, label] of [['open-history', copy.progress], ['history-title', copy.title],
      ['history-drives', copy.drives], ['history-replay', copy.replay],
      ['history-trends-title', copy.trends], ['history-trends-help', copy.help]]) {
      el(id).lang = language
      el(id).textContent = label
    }
    updateSaveStatus()
    const close = dialog.querySelector<HTMLButtonElement>('.history-heading button')!
    close.lang = language
    close.textContent = copy.close
    for (const id of ['history-status','history-trends','history-weakest','history-practice','history-detail']) el(id).lang = language
    picker.labels![0].textContent = copy.choose
    el('history-trends').querySelectorAll('thead th').forEach((th,i) => { th.textContent = copy.columns[i] })
  }
  updateLanguage()
  el('lesson-language').addEventListener('change', updateLanguage)

  const refreshSharing = createProgressSharing(readTranslations)
  const refreshPlans = createInstructorPlans((task, lesson) => {
    dialog.close()
    practice(task.id, { entryKmh: task.entryKmh, lesson })
  }, (report, index, lesson) => {
    void openReplay({from:'plan', report, index, lesson})
  }, translatedAssessment, canReplay)

  function persist(report: DriveReport) {
    const item = pending.get(report.id)
    if (!item) return
    if (!item.writing) {
      item.writing = saveDrive(report, item.replay, item.passKey).then(() => {
        pending.delete(report.id)
      }).catch(() => {
        item.writing = undefined
      }).finally(updateSaveStatus)
      updateSaveStatus()
    }
    return item.writing
  }

  async function savedRecording(id: string) {
    return temporary?.id === id ? temporary.replay : pending.get(id)?.replay ?? readReplay(id)
  }

  async function loadRecording(report: DriveReport) {
    const saved = await savedRecording(report.id)
    // Validate compressed input lengths before allocating frames for playback or translation.
    if (!saved || !validSharedDrive({report,replay:saved})) throw new Error('Uusintaa ei voitu lukea.')
    if (needsCollisionEngine(saved.version)) await prepareCollisions()
    return unpackReplay(saved)
  }

  async function checkBackup(report: DriveReport, chosen: File) {
    const request = ++generation
    const current = () => dialog.open && request === generation && picker.value === report.id
    const copy = driveHistoryText[lessonLanguage()]
    backup.disabled = true
    replayStatus.textContent = copy.reading
    try {
      const { readDriveBackup } = await import('../learning/drive-backup')
      const data: unknown = JSON.parse(await chosen.text())
      if (!current()) return
      await prepareCollisions()
      if (!current()) return
      const replay = readDriveBackup(data, report)
      if (!replay) throw new Error('No matching replay')
      temporary = { id: report.id, endedAt: report.endedAt, replay }
    } catch {
      if (!current()) return
      replayStatus.textContent = copy.invalid
      backup.disabled = false
      backup.focus()
      return
    }
    select(report.id)
    refreshObservations([...displayed.values()], lessonLanguage())
    el('history-replay').focus()
  }

  function focusFinding(index: number) {
    const item = el('saved-events').children.item(index)
    if (!(item instanceof HTMLElement)) return replayStatus.focus()
    const target = item.querySelector('button') ?? item
    if (target === item) item.tabIndex = -1
    target.focus()
    target.scrollIntoView({block:'center'})
  }

  async function openReplay(source?: ReplaySource) {
    const report = source?.report ?? displayed.get(picker.value)
    if (!report) return
    if (source && !canReplay(report.id)) {
      select(report.id)
      if (source.from === 'plan') replayStatus.focus()
      else focusFinding(source.index)
      return
    }
    const request = ++generation
    try {
      const record = await loadRecording(report)
      if (!dialog.open || request !== generation) return
      const onClose = () => { void open({id:report.id, source}) }
      const finding = source && report.assessment.events[source.index]
      const focusEvent=play(record, report, onClose, finding, source?.from === 'plan' ? source.lesson : undefined)
      dialog.close()
      // The replay cannot receive focus while the history dialog is modal.
      if (focusEvent) focusEvent()
      else el('play').focus()
    } catch {
      if (!dialog.open || request !== generation) return
      replayIds.delete(report.id)
      if (temporary?.id === report.id) temporary = undefined
      select(report.id)
      refreshObservations([...displayed.values()], lessonLanguage())
      if (source?.from === 'recommendation' || source?.from === 'recurring') focusFinding(source.index)
      else replayStatus.focus()
    }
  }

  function showJunctionPractice(report: DriveReport, language: LessonLanguage) {
    const button = el('history-junction')
    button.hidden = true
    button.onclick = null
    if (!hasAdjustableTraffic(report.scenarioId)) return
    function offer(traffic: JunctionTraffic) {
      button.textContent = driveHistoryText[language].repeatJunction + ' · ' + trafficLabel(traffic, language)
      button.onclick = () => {
        dialog.close()
        practice(report.scenarioId, { traffic })
      }
      button.hidden = false
    }
    if (isJunctionTraffic(report.junctionTraffic)) return offer(report.junctionTraffic)
    // Older reports can recover the setting from the selected recording only.
    if (!canReplay(report.id)) return
    const request = generation
    void savedRecording(report.id).then(saved => {
      if (!dialog.open || request !== generation || saved?.scenarioId !== report.scenarioId) return
      const traffic = saved.trafficDensity ?? 'scripted'
      if (isJunctionTraffic(traffic)) offer(traffic)
    }).catch(() => { /* Keep the written feedback available. */ })
  }

  function focusDrive() {
    picker.focus({ preventScroll: true })
    el('history-drives').scrollIntoView({ block: 'start' })
  }

  function select(id: string) {
    generation++
    picker.value = id
    const report = displayed.get(id)
    if (!report) return
    dialog.querySelectorAll<HTMLButtonElement>('.history-sample').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.drive === id))
    })
    el('history-recurring').querySelectorAll('button').forEach(button=>{
      button.setAttribute('aria-current',String(button.dataset.drive===id))
    })
    const language = lessonLanguage(), copy = driveHistoryText[language]
    el('history-drive-title').textContent = historyTitle(report, language)
    const available = canReplay(id)
    showJunctionPractice(report, language)
    const clip = driveClip(report)
    const source = el('history-source-clip') as HTMLButtonElement
    source.hidden = !clip
    source.disabled = (el('open-clips') as HTMLButtonElement).disabled
    source.textContent = clip ? copy.clip.open + ' · ' + clipTitle(clip,language) : ''
    source.onclick = clip ? () => revisitClip(clip,source) : null
    const fromBackup = temporary?.id === id
    el('history-replay').hidden = !available
    el('history-replay').textContent = fromBackup ? copy.playBackup : copy.replay
    replayStatus.classList.toggle('restored', fromBackup)
    replayStatus.textContent = fromBackup ? copy.temporary : available ? '' : copy.unavailable(keptReplays)
    backup.hidden = available
    backup.disabled = false
    backup.textContent = copy.backup
    const activity = clip ? copy.clip.retry : report.scenarioId === freeDriveId ? freeText[language].mode : report.dailyDay !== undefined ? copy.daily + ' ' + reviewDateLabel(report.dailyDay, language)
      : report.lesson ? copy.lesson + ' ' + report.lesson : copy.scenario
    const retry = report.retryFromTick === undefined ? [] :
      [(clip ? copy.clip : copy).resumed(decimal(report.retryFromTick / HZ, language)), copy.newEvents(attemptEvents(report).length)]
    el('history-outcome').textContent = [activity, copy.outcomes[report.outcome],
      historyTime(report.ticks,language), copy.events(report.assessment.events.length), ...retry].join(' · ')
    const cached = translations.get(report)?.[language]
    if (cached || !available || language === 'fi' || !savedTranslatedTask(report)) {
      renderEvidence(report, cached ?? report.assessment, language)
      return
    }
    // Read only the selected replay. The report remains usable if its recording is unavailable.
    el('saved-grades').replaceChildren()
    el('saved-events').replaceChildren()
    el('saved-criterion').hidden = true
    const selected = () => dialog.open && displayed.get(picker.value) === report && lessonLanguage() === language
    return translatedAssessment(report, language, selected).then(assessment => {
      if (selected()) renderEvidence(report, assessment, language)
    })
  }

  async function translatedAssessment(report: DriveReport, language: LessonLanguage, needed: () => boolean) {
    if (language === 'fi') return report.assessment
    return (await readTranslations(report, needed))?.[language] ?? report.assessment
  }

  async function readTranslations(report: DriveReport, needed: () => boolean) {
    const cached = translations.get(report)
    if (cached) return cached
    if (!canReplay(report.id)) return
    try {
      const record = await loadRecording(report)
      if (!needed()) return
      const available = translations.get(report)
      if (available) return available
      let frame = startRecording(record)
      for (const input of record.inputs) frame = advanceSession(frame, input, record.version)
      const result = {
        sv: translateSavedAssessment(report.assessment, frame, 'sv'),
        en: translateSavedAssessment(report.assessment, frame, 'en'),
      }
      translations.set(report, result)
      return result
    } catch { /* Older reports can exist without a readable replay. */ }
  }

  function renderEvidence(report: DriveReport, assessment: DriveReport['assessment'], language: LessonLanguage) {
    const copy = assessmentText[language]
    el('saved-grades').replaceChildren(...assessment.scores.map((row, i) => {
      const group = document.createElement('div')
      const term = document.createElement('dt'), evidence = document.createElement('dd')
      term.textContent = copy.areas[row.area] + (row.grade ? ' · ' + row.grade + '/5' : '')
      const original = report.assessment.scores[i]
      if (original.worst) {
        const score = attemptScore(original, report.assessment.events, report.retryFromTick)
        if (score === original) findingTitle(evidence,original.worst,language,row.worst?.title)
        else {
          const previous = document.createElement('span'), fresh = document.createElement('span')
          findingTitle(previous,original.worst,language,row.worst?.title)
          evidence.append(driveHistoryText[language].wholeDrive + ' · ',previous)
          if (score.worst) {
            const index = report.assessment.events.indexOf(score.worst)
            findingTitle(fresh,score.worst,language,assessment.events[index]?.title)
          }
          appendRetryGrade(evidence,score,language,report.clipId,fresh)
        }
      } else {
        evidence.textContent = row.strength ?? copy.none
        evidence.lang = row.strength && row.strength === original.strength ? 'fi' : language
      }
      group.append(term, evidence)
      return group
    }))
    const criterion = examFailure(assessment.scores.map(row => row.grade), assessment.events.some(e => e.severity === 'vaaratilanne'), false, language)
    el('saved-criterion').hidden = !criterion
    el('saved-criterion').textContent = criterion
    el('saved-events').replaceChildren(...assessment.events.map((event, i) => {
      const item = document.createElement('li')
      const jump = document.createElement(canReplay(report.id) ? 'button' : 'span')
      if (jump instanceof HTMLButtonElement) {
        jump.type = 'button'
        jump.className = 'secondary'
        jump.addEventListener('click', () => void openReplay({from:'report',report,index:i}))
      }
      const original = report.assessment.events[i]
      const title = document.createElement('span')
      findingTitle(title,original,language,event.title)
      if (report.retryFromTick && event.tick <= report.retryFromTick) jump.append((report.clipId ? driveHistoryText[language].clip : driveHistoryText[language]).inherited + ' · ')
      jump.append(historyTime(event.tick,language) + ' · ', title)
      item.append(jump, ruleDetail(event, language, event.tip === original.tip ? 'fi' : language))
      return item
    }))
  }

  function clipTitle(clip:HazardClip, language:LessonLanguage) {
    return language === 'fi' ? clip.title : hazardClipTranslations[clip.id]?.[language].title ?? clip.title
  }

  function revisitClip(clip:HazardClip, focus:HTMLElement) {
    const selectedId = picker.value
    dialog.close()
    openClip(clip,async () => {
      await open({id:selectedId})
      if (dialog.open && picker.value === selectedId && !focus.hidden) focus.focus()
    })
  }

  function showClips(passed:ReadonlySet<string>, weakest:ReturnType<typeof progressByArea>['weakest']) {
    const language = lessonLanguage(), copy = hazardPlayerText[language]
    const {completed,total,suggested,matchesPractice} = hazardProgress(passed,weakest?.practiceId)
    const section = el('history-clips'), button = el('history-clip') as HTMLButtonElement
    const bar = el('history-clips-bar') as HTMLProgressElement
    section.lang = language
    section.hidden = false
    el('history-clips-title').textContent = copy.title
    el('history-clips-count').textContent = copy.progress + ' · ' + completed + '/' + total
    bar.max = total
    bar.value = completed
    el('history-clips-goal').textContent = !suggested ? copy.allDone : matchesPractice
      ? copy.related + ' · ' + assessmentText[language].areas[weakest.area] : copy.practise
    button.hidden = !suggested
    button.disabled = (el('open-clips') as HTMLButtonElement).disabled
    if (!suggested) { button.onclick = null; return }
    button.textContent = copy.next + ' · ' + clipTitle(suggested,language)
    button.onclick = () => revisitClip(suggested,el('history-clips-title'))
  }

  async function showRecommendation(weakest: ReturnType<typeof progressByArea>['weakest'], language: LessonLanguage,
    suggestion: typeof exerciseChoices[number] | undefined) {
    const button = el('history-practice')
    const label = el('history-weakest')
    const evidence = el('history-evidence')
    evidence.hidden = button.hidden = label.hidden = true
    evidence.onclick = button.onclick = null
    if (!suggestion || !weakest?.practiceReport) return
    const report = weakest.practiceReport
    let settings = practiceSettings(suggestion.id, report)
    if (!settings && canReplay(report.id)) {
      // Selecting another row only changes the detail panel. Reopening
      // Progress, however, replaces the whole set of recommendations.
      const reports = displayed
      const saved = await savedRecording(report.id).catch(() => undefined)
      if (!dialog.open || reports !== displayed) return
      settings = practiceSettings(suggestion.id, report, saved)
    }
    const options = settings ?? practiceSettings(suggestion.id)!
    const copy = assessmentText[language]
    label.textContent = driveHistoryText[language].lowest + ' · ' + copy.areas[weakest.area] + ' · ' + decimal(weakest.average!, language) + '/5'
    button.textContent = [copy.practise, guidedTaskText(suggestion, language).title, practiceLabel(options,language)].filter(Boolean).join(' · ')
    button.title = copy.areas[weakest.area]
    button.onclick = () => { dialog.close(); practice(suggestion.id, options) }
    button.hidden = label.hidden = false
    const event = weakest.practiceEvent
    if (!event) return
    const title = document.createElement('span')
    findingTitle(title,event,language)
    evidence.lang = language
    evidence.replaceChildren(driveHistoryText[language].evidence + ' · ' + historyTime(event.tick,language) + ' · ', title)
    evidence.hidden = false
    // The selected drive can differ from the one behind the recommendation.
    const index = report.assessment.events.indexOf(event)
    evidence.onclick = () => void openReplay({from:'recommendation',report,index})
    return event
  }

  function refreshObservations(rows:DriveReport[],language:LessonLanguage) {
    const plan=refreshPlans(rows,language)
    const recurring=new Map<RatedEvent,HTMLButtonElement>()
    const panel=el('history-recurring')
    const {total,groups}=recentObservations(rows)
    const copy=sharedReportText[language], history=driveHistoryText[language]
    panel.hidden=!groups.length
    panel.lang=language
    panel.querySelector('summary')!.textContent=copy.observations+' · '+groups.length
    panel.querySelector('p')!.textContent=copy.window(total)+' '+history.compare
    const date=new Intl.DateTimeFormat(language,{dateStyle:'short',timeStyle:'medium'})
    panel.querySelector('ol')!.replaceChildren(...groups.map((group,i)=>{
      const item=document.createElement('li'), heading=document.createElement('h4')
      heading.id='recurring-title-'+i
      const event=group[0].event
      findingTitle(heading,event,language)
      const area=document.createElement('p')
      area.textContent=assessmentText[language].areas[event.area]+' · '+copy.frequency(group.length,total)
      item.append(heading,area)
      for(const {report,event} of group) {
        const index=report.assessment.events.indexOf(event)
        const button=document.createElement('button')
        button.type='button'
        button.className='secondary'
        button.dataset.drive=report.id
        button.setAttribute('aria-current',String(report.id===picker.value))
        button.setAttribute('aria-describedby',heading.id)
        const title=document.createElement('span'), when=document.createElement('small'), action=document.createElement('span')
        title.textContent=historyTitle(report,language)
        when.textContent=attemptLabel(report,language)+date.format(report.endedAt)
        action.textContent=(canReplay(report.id) ? history.recording : history.written)+' · '+historyTime(event.tick,language)
        button.append(title,when,action)
        button.onclick=()=>void openReplay({from:'recurring',report,index})
        recurring.set(event,button)
        item.append(button)
      }
      return item
    }))
    return {plan,recurring}
  }

  function render(rows: DriveReport[], passed:ReadonlySet<string> | undefined) {
    const language = lessonLanguage(), milestones = milestoneText[language]
    for (const id of ['koivula','finland'] as const) {
      const {completed, next} = packProgress(id, rows)
      const pack = el(id + '-progress')
      pack.lang = language
      pack.querySelector('p')!.textContent = milestones.packGoal + (id === 'koivula' ? ' ' + milestones.coreGoal : '')
      el(id + '-progress-title').textContent = milestones[id] + ' · ' + completed + '/' + practicePacks[id].length + ' ' + milestones.packDone
      const resume = el('continue-' + id)
      resume.hidden = !next
      if (next) {
        const task = exerciseChoices.find(item => item.id === next)!
        resume.textContent = assessmentText[language].practise + ' · ' + guidedTaskText(task, language).title
        resume.onclick = () => { dialog.close(); continuePack(id, next) }
      }
      pack.hidden = false
    }
    displayed = new Map(rows.map(row => [row.id, row]))
    const { trends, weakest } = progressByArea(rows)
    const suggestion = weakest?.practiceReport && exerciseChoices.find(item => item.id === weakest.practiceId)
    refreshSharing(rows, language, suggestion && sharedPractice(weakest.area, suggestion))
    if (passed) showClips(passed,weakest)
    el('history-content').hidden = !rows.length
    if (!rows.length) return
    const stops = el('history-stops')
    const copy = riskReview[language]
    stops.lang = language
    el('history-stops-title').textContent = copy.historyTitle
    stops.querySelector('p')!.textContent = copy.historyNote
    stops.querySelectorAll('thead th').forEach((th,i) => { th.textContent = copy.historyColumns[i] })
    const measured = stoppingDistanceLesson.tasks.flatMap(task => {
      const run = rows.find(row => row.lesson === stoppingDistanceLesson.number &&
        row.scenarioId === task.id && row.braking?.entryKmh === task.entryKmh)?.braking
      if (!run) return []
      const tr = document.createElement('tr'), name = document.createElement('th')
      name.scope = 'row'
      name.textContent = riskCueText[language].surfaces[run.surface] + ' · ' + run.entryKmh + ' km/h'
      tr.append(name)
      for (const metres of [run.beforeBrake, run.afterBrake, run.beforeBrake + run.afterBrake]) {
        tr.insertCell().textContent = metres.toLocaleString(language,{maximumFractionDigits:1}) + ' m'
      }
      return [tr]
    })
    stops.querySelector('tbody')!.replaceChildren(...measured)
    stops.hidden = !measured.length
    const historyCopy = driveHistoryText[language], assessment = assessmentText[language]
    const date = new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'medium' })
    const driveLabel = (row: DriveReport) => date.format(row.endedAt) + ' · ' +
      attemptLabel(row,language) +
      (row.dailyDay === undefined ? '' : historyCopy.daily + ' · ') + historyTitle(row, language)
    const body = el('history-trends').querySelector('tbody')!
    body.replaceChildren(...trends.map(trend => {
      const tr = document.createElement('tr'), name = document.createElement('th')
      name.scope = 'row'
      name.textContent = assessment.areas[trend.area]
      tr.append(name)
      const samples = tr.insertCell()
      if (!trend.samples.length) samples.textContent = historyCopy.noGrades
      else gradeRow(samples, name.textContent, trend.samples.map(({ report, grade }) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'history-sample'
        button.dataset.drive = report.id
        button.textContent = String(grade)
        button.style.setProperty('--fill', grade * 20 + '%')
        button.title = driveLabel(report)
        button.setAttribute('aria-label', assessment.areas[trend.area] + ' ' + grade + '/5 · ' + button.title)
        button.addEventListener('click', () => { select(report.id); focusDrive() })
        return button
      }))
      tr.insertCell().textContent = trend.average === null ? '–' : decimal(trend.average, language)
      return tr
    }))
    picker.replaceChildren(...rows.map(row => new Option(driveLabel(row), row.id)))
    return showRecommendation(weakest, language, suggestion)
  }

  function availableReports(stored: readonly DriveReport[] = []) {
    const unique = new Map(stored.map(report => [report.id, report]))
    for (const [id, report] of sessionReports) unique.set(id, report)
    return unique.values()
  }

  async function open(drive?: {id:string, source?:ReplaySource},selectedExam?:string,examFocus?:string) {
    if (!dialog.open) dialog.showModal()
    const initialFocus = document.activeElement
    el('history-clips').hidden = true
    el('achievements').hidden = true
    el('koivula-progress').hidden = el('finland-progress').hidden = true
    el('instructor-plans').hidden = true
    openExams(selectedExam,examFocus)
    const request = ++generation
    const copy = driveHistoryText[lessonLanguage()]
    status.textContent = copy.loading
    el('history-content').hidden = true
    await Promise.all([...pending.keys()].map(id => persist(sessionReports.get(id)!)))
    const stored = await readDriveProgress().catch(() => undefined)
    const partial = !stored || stored.partial
    if (!dialog.open || request !== generation) return
    const rows = [...availableReports(stored?.reports)].sort(newestFirst)
    replayIds = stored?.replayIds ?? new Set()
    for (const id of pending.keys()) replayIds.add(id)
    if (temporary && (replayIds.has(temporary.id) ||
        !rows.some(row => row.id === temporary?.id && row.endedAt === temporary.endedAt))) temporary = undefined
    status.textContent = !stored || pending.size ? copy.partial : stored.partial ? copy.damaged
      : rows.length ? copy.count + ' · ' + rows.length : copy.empty
    const passed = stored?.passed ?? new Set<string>()
    for (const item of pending.values()) if (item.passKey) passed.add(item.passKey)
    showAchievements(rows, passed, partial, lessonLanguage())
    el('achievements').hidden = false
    const recommendation = render(rows, stored?.passed)
    const observations = refreshObservations(rows, lessonLanguage())
    el('instructor-plans').hidden = false
    if (!rows.length) return
    const report = drive && displayed.get(drive.id)
    const ready = select(report?.id ?? rows[0].id)
    if (!report || document.activeElement !== initialFocus) return
    const source = drive?.source
    if (!source) return focusDrive()
    // Reopening reads fresh objects. A tick alone can identify several findings.
    const event = report.assessment.events[source.index]
    const previous = source.report.assessment.events[source.index]
    if (report.endedAt !== source.report.endedAt || !event || event.tick !== previous.tick ||
        event.title !== previous.title || event.area !== previous.area || event.section !== previous.section) return focusDrive()
    // The suggestion can change while a replay is open. Only return to it
    // when it still refers to this exact report and finding.
    const selection = generation
    const canFocus = () => dialog.open && generation === selection && document.activeElement === initialFocus
    let observation: HTMLElement | undefined
    if (source.from === 'recommendation') {
      if (await recommendation === event) observation = el('history-evidence')
      if (!canFocus()) return
    } else if (source.from === 'plan' || source.from === 'recurring') {
      observation = observations[source.from]?.get(event)
    }
    if (observation && observation.getClientRects().length) {
      observation.focus()
      observation.scrollIntoView({block:'center'})
      return
    }
    // A translated report may still be reconstructing its replay. Respect the
    // learner if they closed the dialog or moved to another control meanwhile.
    await ready
    if (canFocus()) focusFinding(source.index)
  }

  backup.addEventListener('click', () => {
    const report = displayed.get(picker.value)
    if (!report || canReplay(report.id)) return
    const request = generation
    file.onchange = () => {
      const chosen = file.files?.[0]
      file.value = ''
      if (chosen && dialog.open && request === generation) void checkBackup(report, chosen)
    }
    file.click()
  })
  picker.addEventListener('change', () => select(picker.value))
  el('open-history').addEventListener('click', () => void open())
  el('history-replay').addEventListener('click', () => void openReplay())
  // Windows WebKit can stall during native select key handling if the
  // dialog closes synchronously. Let the picker finish processing Escape.
  dialog.addEventListener('cancel', event => {
    if (!event.cancelable || event.defaultPrevented || document.activeElement !== picker) return
    event.preventDefault()
    const visit = generation
    setTimeout(() => {
      if (dialog.open && generation === visit) dialog.close()
    }, 0)
  })
  // The queued close event can belong to a previous visit to this dialog.
  dialog.addEventListener('close', () => { if (!dialog.open) generation++ })
  return {
    open,
    async daily(day: number) {
      const stored = await readDriveProgress().catch(() => undefined)
      return { ...dailyProgress(availableReports(stored?.reports), day), partial: !stored || stored.partial }
    },
    record(report: DriveReport, record: Recording, passKey?: string) {
      sessionReports.set(report.id, report)
      pending.set(report.id, { replay: packReplay(record), passKey })
      void persist(report)
    },
  }
}
