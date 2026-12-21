import { planLessons } from '../content/instructor-plans'
import { instructorNotes } from '../content/instructor-plan-translations'
import { guidedTaskText } from '../content/guided-task-translations'
import { lessonOverview, type LessonLanguage } from '../content/lesson-translations'
import type { DriveReport } from '../learning/history'
import type { RatedEvent } from '../learning/assessment'
import type { Lesson } from '../learning/lessons'
import { lessonEvidence } from '../learning/lesson-evidence'
import { exerciseChoices } from './exercises'

const el = (id: string) => document.getElementById(id)!
const labels = {
  fi: {
    feedback: 'Näytä ajopalaute',
    title: 'Opetuslupaopettajan tuntisuunnitelmat', choose: 'Valitse tuntisuunnitelma',
    headings: ['Tunnin tavoite', 'Ennen harjoitusta', 'Seuraa tunnilla', 'Keskustelkaa lopuksi'],
    tasks: 'Simulaattoriharjoitukset', observations: 'Oppilaan toistuvat havainnot',
    empty: 'Tähän tuntiin liittyviä ajoja ei vielä ole tässä selaimessa.', noRepeat: 'Sama havainto ei toistunut eri ajoissa.',
    sample: (n:number,date:string) => `Ajoja tarkastelussa · ${n} (enintään viisi viimeisintä). Viimeisin ${date}.`,
    frequency: (n:number,total:number) => `${n}/${total} ajossa`, replay: 'Katso viimeisin havainto uusinnasta',
  },
  sv: {
    feedback: 'Visa återkoppling',
    title: 'Lektionsplaner för undervisning med undervisningstillstånd', choose: 'Välj lektionsplan',
    headings: ['Lektionens mål', 'Före övningen', 'Observera under körningen', 'Diskutera efteråt'],
    tasks: 'Simulatorövningar', observations: 'Återkommande observationer i elevens körningar',
    empty: 'Det finns ännu inga körningar för den här lektionen i webbläsaren.', noRepeat: 'Ingen observation återkom i flera körningar.',
    sample: (n:number,date:string) => `Granskade körningar · ${n} (högst de fem senaste). Senast ${date}.`,
    frequency: (n:number,total:number) => `i ${n} av ${total} körningar`, replay: 'Visa den senaste observationen i reprisen',
  },
  en: {
    feedback: 'Show drive feedback',
    title: 'Lesson plans for teaching permit holders', choose: 'Choose a lesson plan',
    headings: ['Lesson objective', 'Before the exercise', 'What to watch during the drive', 'Discuss afterwards'],
    tasks: 'Simulator exercises', observations: 'Recurring observations in the learner’s drives',
    empty: 'This browser has no drives for this lesson yet.', noRepeat: 'No observation occurred in more than one drive.',
    sample: (n:number,date:string) => `Drives reviewed · ${n} (up to the five most recent). Most recent drive on ${date}.`,
    frequency: (n:number,total:number) => `in ${n} of ${total} drives`, replay: 'Watch the latest observation in the replay',
  },
}

function action(label: string, click: () => void) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'secondary'
  button.textContent = label
  button.addEventListener('click', click)
  return button
}

type ReadAssessment = (report: DriveReport, language: LessonLanguage, needed: () => boolean) => Promise<DriveReport['assessment']>

export function createInstructorPlans(practice: (task: Lesson['tasks'][number], lesson: number) => void,
  replay: (report: DriveReport, index: number, lesson: number) => void, readAssessment: ReadAssessment,
  canReplay: (id: string) => boolean) {
  let reports: readonly DriveReport[] = []
  let language: LessonLanguage = 'fi'
  let revision = 0
  const picker = el('plan-lesson') as HTMLSelectElement
  const panel = el('instructor-plans') as HTMLDetailsElement
  const dialog = el('history') as HTMLDialogElement

  function render() {
    const current = ++revision
    if (!picker.value) return
    const buttons = new Map<RatedEvent, HTMLButtonElement>()
    const copy = labels[language], lesson = planLessons[picker.selectedIndex]
    const notes = instructorNotes[language][lesson.number]
    el('plan-goal').textContent = lessonOverview(lesson, language).goal
    el('plan-prepare').textContent = notes.prepare
    el('plan-observe').textContent = notes.observe
    el('plan-debrief').textContent = notes.debrief
    el('plan-tasks').replaceChildren(...lesson.tasks.map(task => {
      const choice = exerciseChoices.find(item => item.id === task.id)!
      const item = document.createElement('li')
      item.append(action(guidedTaskText(choice, language).title + (task.entryKmh ? ' · ' + task.entryKmh + ' km/h' : ''), () => practice(task, lesson.number)))
      return item
    }))
    const { recent, recurring } = lessonEvidence(lesson, reports)
    el('plan-evidence').textContent = recent.length
      ? copy.sample(recent.length, new Intl.DateTimeFormat(language, {dateStyle:'short', timeStyle:'short'}).format(recent[0].endedAt)) : copy.empty
    el('plan-no-repeat').hidden = recent.length < 2 || recurring.length > 0
    const needed = () => current === revision && panel.open && dialog.open
    const readings = new Map<string, ReturnType<ReadAssessment>>()
    el('plan-observations').replaceChildren(...recurring.map(({ event, reportId, count }) => {
      const item = document.createElement('li'), tip = document.createElement('p')
      const title = document.createElement('span'), replayTitle = document.createElement('span')
      const report = recent.find(row => row.id === reportId)!
      const index = report.assessment.events.indexOf(event)
      const jump = action((canReplay(reportId) ? copy.replay : copy.feedback) + ' · ', () => replay(report, index, lesson.number))
      buttons.set(event, jump)
      function show(text: typeof event) {
        title.textContent = replayTitle.textContent = text.title
        title.lang = replayTitle.lang = text.title === event.title ? 'fi' : language
        tip.textContent = text.tip
        tip.lang = text.tip === event.tip ? 'fi' : language
      }
      show(event)
      jump.append(replayTitle)
      item.append(title, ' · ' + copy.frequency(count, recent.length), tip, jump)
      if (needed() && language !== 'fi' && lesson.tasks.some(task => task.id === report.scenarioId)) {
        const reading = readings.get(reportId) ?? readAssessment(report, language, needed)
        readings.set(reportId, reading)
        void reading.then(assessment => { if (needed()) show(assessment.events[index]) })
      }
      return item
    }))
    return buttons
  }
  picker.addEventListener('change', render)
  panel.addEventListener('toggle', () => { if (panel.open) render() })
  return (rows: readonly DriveReport[], locale: LessonLanguage) => {
    reports = rows
    if (locale !== language || !picker.length) {
      language = locale
      const copy = labels[language], selected = picker.value
      panel.lang = language
      panel.querySelector('summary')!.textContent = copy.title
      picker.labels![0].textContent = copy.choose
      picker.replaceChildren(...planLessons.map(lesson => new Option(lesson.number + '. ' + lessonOverview(lesson, language).title, String(lesson.number))))
      if (selected) picker.value = selected
      panel.querySelectorAll('dt').forEach((term, i) => { term.textContent = copy.headings[i] })
      panel.querySelectorAll('h3')[0].textContent = copy.tasks
      panel.querySelectorAll('h3')[1].textContent = copy.observations
      el('plan-no-repeat').textContent = copy.noRepeat
    }
    return render()
  }
}
