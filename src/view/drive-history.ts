import { ruleDetail } from './rule-detail'
import { showAchievements } from './achievements'
import { createProgressSharing } from './progress-sharing'
import { createInstructorPlans } from './instructor-plans'
import type { EntrySpeed } from '../content/braking-surfaces'
import { examFailure } from '../learning/assessment'
import { newestFirst, packReplay, progressByArea, unpackReplay, type DriveReport, type SavedReplay } from '../learning/history'
import { readDriveProgress, readReplay, saveDrive } from '../learning/progress'
import { needsCollisionEngine, type Recording } from '../sim/replay'
import { prepareCollisions } from '../sim/collisions'
import { HZ } from '../sim/vehicle'
import { exerciseChoices } from './exercises'
import { stoppingDistanceLesson } from '../content/risk-lessons'
import { riskCueText } from '../content/risk-cue-text'
import { riskReview } from '../content/risk-feedback'
import type { LessonLanguage } from '../content/lesson-translations'
import { finlandIds, finlandProgress } from '../content/finland-pack'
import { dailyProgress } from '../learning/daily-challenge'
import { reviewDateLabel } from '../learning/theory-review'

const el = (id: string) => document.getElementById(id)!
const date = new Intl.DateTimeFormat('fi-FI', { dateStyle: 'short', timeStyle: 'medium' })
const decimal = (n: number) => n.toLocaleString('fi-FI', { maximumFractionDigits: 1 })

export function createDriveHistory(play: (record: Recording, report: DriveReport, tick?: number) => void, practice: (id: string, entryKmh?: EntrySpeed) => void, openExams: () => void, continueFinland: (id: string) => void, lessonLanguage: () => LessonLanguage) {
  const dialog = el('history') as HTMLDialogElement
  const picker = el('history-drive') as HTMLSelectElement
  const status = el('history-status')
  const sessionReports = new Map<string, DriveReport>()
  const pending = new Map<string, { replay: SavedReplay, passKey?: string, writing?: Promise<void> }>()
  let displayed = new Map<string, DriveReport>()
  let generation = 0

  const refreshSharing = createProgressSharing()
  const refreshPlans = createInstructorPlans(task => {
    dialog.close()
    practice(task.id, task.entryKmh)
  }, (id, tick) => { select(id); void openReplay(tick) })

  function persist(report: DriveReport) {
    const item = pending.get(report.id)
    if (!item) return
    if (!item.writing) {
      item.writing = saveDrive(report, item.replay, item.passKey).then(() => {
        pending.delete(report.id)
      }).catch(() => {
        item.writing = undefined
      }).finally(() => {
        el('history-save-status').hidden = !Array.from(pending.values()).some(entry => !entry.writing)
      })
    }
    return item.writing
  }

  async function openReplay(tick?: number) {
    const report = displayed.get(picker.value)
    if (!report) return
    const request = ++generation
    try {
      const saved = pending.get(report.id)?.replay ?? await readReplay(report.id)
      if (!saved) throw new Error('Uusintaa ei löydy.')
      if (needsCollisionEngine(saved.version)) await prepareCollisions()
      if (!dialog.open || request !== generation) return
      play(unpackReplay(saved), report, tick)
      dialog.close()
      el('play').focus()
    } catch {
      if (request === generation) status.textContent = 'Tallennettua uusintaa ei voitu avata. Ajopalaute on luettavissa alla.'
    }
  }

  function select(id: string) {
    generation++
    picker.value = id
    const report = displayed.get(id)
    if (!report) return
    dialog.querySelectorAll<HTMLButtonElement>('.history-sample').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.drive === id))
    })
    const { assessment } = report
    const outcome = { finished: 'Tehtävä päättyi', timeout: 'Aika päättyi', collision: 'Osuma', danger: 'Vaaratilanne', 'off-route': 'Reitti keskeytyi' }[report.outcome]
    const activity = report.dailyDay !== undefined ? 'Päivän haaste ' + reviewDateLabel(report.dailyDay)
      : report.lesson ? 'Tunti ' + report.lesson : 'Skenaario'
    el('history-outcome').textContent = [activity, outcome,
      decimal(report.ticks / HZ) + ' s', assessment.events.length + ' kirjattua tapahtumaa'].join(' · ')
    el('saved-grades').replaceChildren(...assessment.scores.map(row => {
      const group = document.createElement('div')
      const term = document.createElement('dt'), evidence = document.createElement('dd')
      term.textContent = row.area + (row.grade ? ' · ' + row.grade + '/5' : '')
      evidence.textContent = row.worst?.title ?? row.strength ?? 'Ei arviointinäyttöä'
      group.append(term, evidence)
      return group
    }))
    const criterion = examFailure(assessment.scores.map(row => row.grade), assessment.events.some(e => e.severity === 'vaaratilanne'), false)
    el('saved-criterion').hidden = !criterion
    el('saved-criterion').textContent = criterion
    el('saved-events').replaceChildren(...assessment.events.map(event => {
      const item = document.createElement('li'), jump = document.createElement('button')
      jump.type = 'button'
      jump.className = 'secondary'
      jump.textContent = decimal(event.tick / HZ) + ' s · ' + event.title
      jump.addEventListener('click', () => void openReplay(event.tick))
      item.append(jump, ruleDetail(event))
      return item
    }))
  }

  function render(rows: DriveReport[], selectedId?: string) {
    const {completed, next} = finlandProgress(rows)
    el('finland-progress-title').textContent = 'Suomi-skenaariopaketti · ' + completed + '/' + finlandIds.length + ' suoritettu'
    const resume = el('continue-finland')
    resume.hidden = !next
    if (next) {
      resume.textContent = 'Harjoittele · ' + exerciseChoices.find(item => item.id === next)!.title
      resume.onclick = () => { dialog.close(); continueFinland(next) }
    }
    el('finland-progress').hidden = false
    refreshSharing(rows)
    refreshPlans(rows)
    displayed = new Map(rows.map(row => [row.id, row]))
    el('history-content').hidden = !rows.length
    if (!rows.length) return
    const stops = el('history-stops')
    const language = lessonLanguage(), copy = riskReview[language]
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
    const { trends, weakest } = progressByArea(rows)
    const body = el('history-trends').querySelector('tbody')!
    body.replaceChildren(...trends.map(trend => {
      const tr = document.createElement('tr'), name = document.createElement('th')
      name.scope = 'row'
      name.textContent = trend.area
      tr.append(name)
      const samples = tr.insertCell()
      if (!trend.samples.length) samples.textContent = 'Ei arvioita'
      for (const { report, grade } of trend.samples) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'history-sample'
        button.dataset.drive = report.id
        button.textContent = String(grade)
        button.style.setProperty('--fill', grade * 20 + '%')
        button.title = report.title + ' · ' + date.format(report.endedAt)
        button.setAttribute('aria-label', trend.area + ' ' + grade + '/5 · ' + button.title)
        button.addEventListener('click', () => { select(report.id); picker.focus() })
        samples.append(button)
      }
      tr.insertCell().textContent = trend.average === null ? '–' : decimal(trend.average)
      return tr
    }))
    const button = el('history-practice')
    const suggestion = exerciseChoices.find(item => item.id === weakest?.practiceId)
    button.hidden = !suggestion
    el('history-weakest').hidden = !suggestion
    if (suggestion) {
      el('history-weakest').textContent = 'Alin arvioiden keskiarvo · ' + weakest.area + ' · ' + decimal(weakest.average!) + '/5'
      button.textContent = 'Harjoittele · ' + suggestion.title
      button.title = weakest.area
      button.onclick = () => { dialog.close(); practice(suggestion.id) }
    }
    picker.replaceChildren(...rows.map(row => new Option(date.format(row.endedAt) + ' · ' +
      (row.dailyDay === undefined ? '' : 'Päivän haaste · ') + row.title, row.id)))
    select(selectedId && displayed.has(selectedId) ? selectedId : rows[0].id)
  }

  function availableReports(stored: readonly DriveReport[] = []) {
    const unique = new Map(stored.map(report => [report.id, report]))
    for (const [id, report] of sessionReports) unique.set(id, report)
    return unique.values()
  }

  async function open(selectedId?: string) {
    if (!dialog.open) dialog.showModal()
    el('achievements').hidden = true
    el('finland-progress').hidden = true
    el('instructor-plans').hidden = true
    openExams()
    const request = ++generation
    status.textContent = 'Luetaan ajohistoriaa…'
    el('history-content').hidden = true
    await Promise.all([...pending.keys()].map(id => persist(sessionReports.get(id)!)))
    const stored = await readDriveProgress().catch(() => undefined)
    const readFailed = !stored
    if (!dialog.open || request !== generation) return
    const rows = [...availableReports(stored?.reports)].sort(newestFirst)
    status.textContent = readFailed || pending.size ? 'Selaintallennus ei ole käytettävissä. Näet saatavilla olevat suoritukset.'
      : rows.length ? 'Suorituksia tässä selaimessa · ' + rows.length : 'Ajohistoria on tyhjä. Tee harjoitus, niin näet sen arvion täällä.'
    const passed = stored?.passed ?? new Set<string>()
    for (const item of pending.values()) if (item.passKey) passed.add(item.passKey)
    showAchievements(rows, passed, readFailed)
    el('achievements').hidden = false
    render(rows, selectedId)
    el('instructor-plans').hidden = false
  }

  picker.addEventListener('change', () => select(picker.value))
  el('open-history').addEventListener('click', () => void open())
  el('history-replay').addEventListener('click', () => void openReplay())
  dialog.addEventListener('close', () => { generation++ })
  return {
    open,
    async daily(day: number) {
      const stored = await readDriveProgress().catch(() => undefined)
      return { ...dailyProgress(availableReports(stored?.reports), day), partial: !stored }
    },
    record(report: DriveReport, record: Recording, passKey?: string) {
      sessionReports.set(report.id, report)
      pending.set(report.id, { replay: packReplay(record), passKey })
      void persist(report)
    },
  }
}
