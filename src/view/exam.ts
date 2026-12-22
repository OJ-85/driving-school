import { examImprovement, examRecommendation, examRoadDescription, examRoute, examStagesFor, examStageTitle, recommendedExamPacks, unfinishedReason, unsafeDepartureReason, type ExamAttempt, type ExamEvidence, type ExamReplaySummary, type finishExamStage, type SelfAssessment } from '../learning/exam'
import { failurePacks, type FailurePackId } from '../content/failure-packs'
import { areas, translateSavedAssessment, type RatedEvent, type Area, type Grade } from '../learning/assessment'
import { assessmentText } from '../content/assessment-translations'
import { examResultText, failurePackTitle } from '../content/exam-result-text'
import { guidedTaskText } from '../content/guided-task-translations'
import { inspectionText } from '../content/inspection-language'
import { isTechnicalInspection } from '../content/technical-checks'
import type { LessonLanguage } from '../content/lesson-translations'
import { progressCopy } from './lesson-progress-copy'
import { HZ } from '../sim/vehicle'
import { replayTime } from './replay-time'
import { assistedTicks } from '../sim/rural-assistance'
import { ruralSkipText } from './rural-skip'
import { ruleDetail } from './rule-detail'
import { exerciseChoices } from './exercises'

const el = (id: string) => document.getElementById(id)!

export function createSelfAssessment(id: string, submit: (answers: SelfAssessment) => void) {
  const form = el(id) as HTMLFormElement
  const fields = form.querySelector('div')!
  const inputs = areas.map((_, index) => {
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.id = id + '-rating-' + index
    label.htmlFor = select.id
    select.required = true
    for (const value of ['', '1', '2', '3', '4', '5', 'unsure']) select.add(new Option('',value))
    fields.append(label, select)
    return select
  })
  function render(language: LessonLanguage) {
    const copy = examResultText[language]
    form.lang = language
    if (form.hasAttribute('aria-label')) form.setAttribute('aria-label',copy.reflectionName)
    const description = form.querySelector('p')
    if (description) description.textContent = copy.help
    form.querySelector('button')!.textContent = copy.submit
    const options = [copy.choose,copy.low,'2','3','4',copy.high,copy.unsure]
    inputs.forEach((select,index) => {
      select.labels![0].textContent = assessmentText[language].areas[areas[index]]
      options.forEach((text,i) => { select.options[i].text = text })
    })
  }
  form.addEventListener('submit', event => {
    event.preventDefault()
    const answers = new Map<Area, Grade | null>()
    inputs.forEach((select, index) => {
      answers.set(areas[index], select.value === 'unsure' ? null : Number(select.value) as Grade)
    })
    submit(answers)
  })
  return {
    render,
    draft: () => inputs.map(input => input.value),
    reset(draft?: readonly string[]) {
      form.reset()
      if (draft) inputs.forEach((input,i) => { input.value = draft[i] })
    },
    focusNext() {
      const field = inputs.find(input => !input.value) ?? form.querySelector('button')!
      field.focus()
      field.scrollIntoView({block:'center'})
    },
  }
}

export function displayExamStage(id:string, language:LessonLanguage) {
  const title = examStageTitle(id) ?? id
  if (language === 'fi') return title
  if (isTechnicalInspection(id)) return inspectionText[language].examTitle
  if (id === examRoute.id) return language === 'sv' ? 'Provkörningsrutten i Koivula' : 'Koivula driving test route'
  if (id === 'koivula-rural-tour-generated-v1' || id === 'koivula-rural-tour') return language === 'sv' ? 'Från Harjuntie till Järvitie' : 'Harjuntie to Järvitie'
  return guidedTaskText({id,title,brief:''},language).title
}

export function showExamSummary(node:HTMLElement, attempt:ExamAttempt, language:LessonLanguage) {
  const copy = examResultText[language]
  const reason = attempt.reason
  const key = (['interruption','danger','gradeOne','gradeTwos'] as const).find(id => assessmentText.fi[id] === reason)
  const verdict = !reason ? copy.completed : reason === unsafeDepartureReason ? copy.unsafe
    : reason === unfinishedReason ? copy.unfinished : key ? assessmentText[language][key] : reason
  const message = document.createElement('span')
  message.lang = reason && verdict === reason ? 'fi' : language
  message.textContent = verdict
  const seconds = Math.round(attempt.ticks / HZ)
  node.lang = language
  node.replaceChildren(message,' '+copy.duration+' '+Math.floor(seconds/60)+' min '+seconds%60+' s.')
  if (attempt.route) {
    const {seed,description} = attempt.route
    const stage = examStagesFor('full',seed)[3]
    const currentRoute = description === examRoadDescription(seed)+' · '+stage.title
    const route = document.createElement('span')
    route.lang = currentRoute ? language : 'fi'
    route.textContent = currentRoute ? examRoadDescription(seed,language)+' · '+displayExamStage(stage.id,language) : description
    node.append(' '+copy.route+': ',route,'.')
  }
}

// Only the generated rural stage tracks control. Earlier recordings cannot
// tell a learner's inputs apart from identical fast-forward inputs.
export function showRuralTime(node:HTMLElement,language:LessonLanguage,total:number,automatic:number) {
  const copy=ruralSkipText[language]
  function duration(ticks:number) {
    const units=Math.round(ticks*100/HZ)
    const minutes=Math.floor(units/6000)
    return (minutes ? minutes+' min ' : '')+((units%6000)/100).toLocaleString(language,{maximumFractionDigits:2})+' s'
  }
  const line=document.createElement('span')
  line.className='rural-time'
  line.textContent=automatic ? copy.split(duration(total-automatic),duration(automatic)) : copy.solo
  node.append(line)
}

type OpenExercise = (id:string, returnFocus?:string) => void
type StageView = Pick<ExamReplaySummary,'scenarioId'|'assessment'> & {events:RatedEvent[], available?:boolean}

export function showExamGrades(body: HTMLElement, attempt: ExamAttempt, language:LessonLanguage, openExercise:OpenExercise) {
  const copy = examResultText[language], table = body.closest('table')!
  table.lang = language
  table.caption!.textContent = body.id === 'exam-grades' ? assessmentText[language].heading : copy.grades
  for (const [i,label] of [copy.area,copy.own,copy.game].entries()) table.tHead!.rows[0].cells[i].textContent=label
  body.replaceChildren(...attempt.scores.map(({ area, grade }) => {
    const row = document.createElement('tr')
    const label = document.createElement('th')
    label.scope = 'row'
    label.textContent = assessmentText[language].areas[area]
    row.append(label)
    row.insertCell().textContent = String(attempt.answers?.get(area) ?? copy.unsure)
    row.insertCell().textContent = String(grade ?? copy.noEvidence)
    return row
  }))
  const live = body.id === 'exam-grades'
  const next = el(live ? 'exam-next-practice' : 'history-exam-next-practice')
  const recommendation = examRecommendation(attempt)
  const task = recommendation && exerciseChoices.find(item => item.id === recommendation.practiceId)
  next.hidden = !task
  if (task && recommendation) {
    next.querySelector('span')!.textContent = copy.nextPractice + ' · ' + assessmentText[language].areas[recommendation.area] + ' · ' + recommendation.grade + '/5'
    const button = next.querySelector('button')!
    button.textContent = assessmentText[language].practise + ' · ' + guidedTaskText(task,language).title
    button.onclick = () => openExercise(task.id)
  }
  const evidence = el(live ? 'exam-evidence' : 'history-exam-evidence')
  const improvements = new Map<ExamEvidence,HTMLElement>()
  evidence.replaceChildren()
  evidence.hidden = !attempt.evidence?.length
  for (const kind of ['strength','improvement'] as const) {
    const list = document.createElement('ul')
    for (const item of attempt.evidence ?? []) {
      if (item.kind !== kind) continue
      const row = document.createElement('li'), text = document.createElement('span')
      const label = document.createElement('strong')
      label.textContent = assessmentText[language].areas[item.area] + ' · ' + displayExamStage(item.scenarioId,language)
      text.lang = item[language] ? language : 'fi'
      text.textContent = item[language] ?? item.fi
      row.append(label,document.createElement('br'),text)
      if (kind === 'improvement') improvements.set(item,row)
      list.append(row)
    }
    if (!list.childElementCount) continue
    const heading = document.createElement(live ? 'h2' : 'h4')
    heading.textContent = copy[kind]
    evidence.append(heading,list)
  }
  // Saved results can outlive their recordings. Keep the written feedback usable while loading the index.
  return (stages: StageView[], openReplay: OpenStage) => {
    for (const [advice,row] of improvements) {
      const match = examImprovement(attempt, advice, stages)
      if (!match) continue
      const {index,eventIndex,event,practiceId} = match
      const stage = stages[index], area = areas.indexOf(advice.area)
      const label = row.querySelector('strong')!
      label.id = evidence.id + '-area-' + area
      if (stage.available !== false) {
        const replay = document.createElement('button')
        replay.id = evidence.id + '-replay-' + area
        replay.type = 'button'
        replay.className = 'secondary'
        replay.setAttribute('aria-describedby',label.id)
        const title = document.createElement('span')
        title.textContent = stage.events[eventIndex].title
        title.lang = title.textContent === event.title ? 'fi' : language
        replay.append(progressCopy[language].review + ' · ' + replayTime(event.tick,language) + ' · ',title)
        replay.onclick = () => openReplay(index,replay.id,event)
        row.append(replay)
      }
      const exercise = practiceId && practiceId !== task?.id && exerciseChoices.find(choice => choice.id === practiceId)
      if (!exercise) continue
      const practice = document.createElement('button')
      practice.id = evidence.id + '-practice-' + area
      practice.type = 'button'
      practice.className = 'secondary'
      practice.setAttribute('aria-describedby',label.id)
      practice.textContent = assessmentText[language].practise + ' · ' + guidedTaskText(exercise,language).title
      practice.onclick = () => openExercise(exercise.id,'history-exam-evidence-practice-' + area)
      row.append(practice)
    }
  }
}

export function showExamPracticePacks(id:string, attempt:ExamAttempt, open:(id:FailurePackId)=>void, language:LessonLanguage) {
  const packs = recommendedExamPacks(attempt), copy = examResultText[language]
  const section = el(id)
  section.lang = language
  section.hidden = !packs.length
  section.querySelector('h3, h4')!.textContent = attempt.practicePacks?.length ? copy.practice : copy.recommended
  section.querySelector('div')!.replaceChildren(...packs.map(pack => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'secondary'
    button.textContent = failurePackTitle(pack,language)+' · '+failurePacks[pack].exercises.length+' '+copy.exercises
    button.onclick = () => open(pack)
    return button
  }))
}

type OpenStage = (index: number, origin: string, finding?: RatedEvent) => void

export function showExamReport(stages: ReturnType<typeof finishExamStage>[], attempt: ExamAttempt, openReplay: OpenStage, openPack: (id: FailurePackId) => void, language:LessonLanguage, openExercise:OpenExercise) {
  const copy = examResultText[language]
  el('exam-report').lang = el('title').lang = language
  el('title').textContent = attempt.reason ? copy.failTitle : copy.passTitle
  showExamSummary(el('description'),attempt,language)
  for(const {record} of stages) {
    const automatic=assistedTicks(record.assisted)
    if(automatic!==undefined) showRuralTime(el('description'),language,record.inputs.length,automatic)
  }
  const linkImprovements = showExamGrades(el('exam-grades'),attempt,language,openExercise)
  showExamPracticePacks('exam-practice-packs',attempt,openPack,language)
  el('exam-tasks-title').textContent = copy.tasks
  const views = stages.map(({assessment,record,end}) => ({
    scenarioId:record.scenarioId, assessment, events:translateSavedAssessment(assessment,end,language).events,
  }))
  linkImprovements(views,openReplay)
  showExamStages(el('exam-runs'),'exam-run',views,language,openReplay)
}

export function showExamStages(list: HTMLElement, prefix: string,
  stages: StageView[], language:LessonLanguage,
  openReplay:OpenStage) {
  list.replaceChildren(...stages.map(({scenarioId,assessment,events,available=true},index) => {
    const original = assessment.events
    const row = document.createElement('li')
    const stageId = prefix + '-' + index
    function replayButton(id: string, finding?: RatedEvent) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'secondary'
      button.id = id
      button.onclick = () => openReplay(index,id,finding)
      return button
    }
    const stage = available ? replayButton(stageId) : document.createElement('strong')
    const label = available ? progressCopy[language].review : examResultText[language].noReplay
    stage.textContent = label+' · '+displayExamStage(scenarioId,language)
    row.append(stage)
    const eventList = document.createElement('ul')
    for (const [i,event] of events.entries()) {
      const item = document.createElement('li')
      const button = available ? replayButton(stageId + '-event-' + i,original[i]) : document.createElement('span')
      const title = document.createElement('span')
      title.lang = event.title === original[i].title ? 'fi' : language
      title.textContent = event.title
      button.append(replayTime(event.tick,language) + ' · ',title)
      item.append(button,ruleDetail(event,language,event.tip === original[i].tip ? 'fi' : language))
      eventList.append(item)
    }
    if (eventList.childElementCount) row.append(eventList)
    return row
  }))
}
