import { localizedTheoryQuestion, theoryCitation, type TheoryQuestion } from '../content/theory'
import { answers, type TheoryItem } from '../learning/theory'
import { gradeTheoryExam, newTheoryExam, packTheoryExam, readTheoryExam, theoryExamRecord, theoryExamKey, type TheoryExam } from '../learning/theory-exam'
import type { LessonLanguage } from '../content/lesson-translations'
import { theoryExamText } from '../content/theory-exam-text'
import { currentDataReset } from '../controls/storage-keys'
import { showTheoryAnswers } from './theory-answers'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement

export function createTheoryExam(showMedia: (q?: TheoryQuestion, contentLanguage?:LessonLanguage) => void, restore: () => void,
  saveAnswers: (items: TheoryItem[], endedAt: number) => Promise<void>, language: () => LessonLanguage) {
  const panel = el('theory-exam-panel'), open = button('open-theory-exam'), heading = el('te-title')
  const questions = el('te-questions'), confirm = el('te-confirm'), result = el('te-result'), intro = el('te-intro')
  const options = el('te-answers') as HTMLFieldSetElement, jump = el('te-jump') as HTMLSelectElement
  const clock = el('te-clock'), counter = el('te-counter'), notice = el('te-storage')
  let exam: TheoryExam | undefined, timer: number | undefined
  const reset = currentDataReset()
  try {
    const raw = sessionStorage.getItem(theoryExamKey)
    if (raw && reset !== undefined) {
      if ((JSON.parse(raw)?.reset ?? null) === reset) exam = readTheoryExam(raw)
      else sessionStorage.removeItem(theoryExamKey)
    }
  } catch { /* The tab can still run an exam in memory. */ }

  const copy = () => theoryExamText[language()]
  const answerLabels = (q:TheoryQuestion) => q.kind === 'picture' ? copy().yesNo : answers(q)
  const answerLanguage = (q:TheoryQuestion, contentLanguage:LessonLanguage) => q.kind === 'picture' ? language() : contentLanguage
  let noticeKey: 'storage' | 'reviewStorage' | undefined
  function reportNotice(key: 'storage' | 'reviewStorage') {
    noticeKey = key
    notice.hidden = false
    notice.textContent = copy()[key]
  }
  function updateOpen() {
    open.lang = language()
    open.textContent = exam?.ended ? copy().result : exam ? copy().resume : copy().open
  }
  function persist() {
    try {
      if (reset === undefined) { reportNotice('storage'); return }
      if (exam) sessionStorage.setItem(theoryExamKey,packTheoryExam(exam,reset))
      else sessionStorage.removeItem(theoryExamKey)
    } catch {
      reportNotice('storage')
    }
  }
  function stopTimer() { window.clearInterval(timer); timer = undefined }
  function finish(expired: boolean) {
    if (!exam || exam.ended) return
    const latestReset = currentDataReset()
    if (reset !== undefined && latestReset !== undefined && latestReset !== reset) return
    exam.ended = expired ? 'expired' : 'submitted'
    persist()
    updateOpen()
    stopTimer()
    setWarning(0)
    if (!panel.hidden) showResult(exam)
    void saveAnswers(exam.items,expired ? exam.deadline : Date.now()).catch(()=>{
      reportNotice('reviewStorage')
    })
  }
  function showResult(attempt: TheoryExam) {
    const {items} = attempt
    showMedia()
    intro.hidden = true
    questions.hidden = confirm.hidden = clock.hidden = counter.hidden = true
    result.hidden = false
    const grades = gradeTheoryExam(items)
    heading.lang = language()
    heading.textContent = grades.every(row=>row.passed) ? copy().passTitle : copy().failTitle
    const missing = items.filter(item=>item.answer === undefined).length
    el('te-end-reason').textContent = (attempt.ended === 'expired' ? copy().expired : copy().submitted) + ' ' + copy().missing + ' ' + missing + '/' + items.length + '.'
    el('te-scores').replaceChildren(...grades.map(({kind,correct,count,minimum,passed})=>{
      const li = document.createElement('li')
      li.textContent = copy().kinds[kind] + ' · ' + correct + '/' + count + ' ' + copy().scored + ' · ' + copy().minimum + ' ' + minimum + ' · ' + (passed ? copy().passed : copy().failed)
      return li
    }))
    const mistakes = el('te-mistakes') as HTMLDetailsElement
    const missed = items.filter(item=>item.answer !== item.question.correct)
    mistakes.open = false
    mistakes.hidden = !missed.length
    mistakes.querySelector('ol')!.replaceChildren(...missed.map(item=>{
      const {question,language:contentLanguage} = localizedTheoryQuestion(item.question,language())
      const {answer} = item
      const li = document.createElement('li'), title = document.createElement('strong')
      const learner = document.createElement('p'), correction = document.createElement('p'), reason = document.createElement('p')
      const law = document.createElement('a'), choices = answerLabels(question)
      title.lang = reason.lang = law.lang = contentLanguage
      title.textContent = question.prompt
      const choiceText = (index:number) => {
        const span = document.createElement('span')
        span.lang = answerLanguage(question,contentLanguage)
        span.textContent = choices[index]
        return span
      }
      if (answer === undefined) learner.textContent = copy().none
      else learner.append(copy().yourAnswer,choiceText(answer))
      correction.append(copy().correctAnswer,choiceText(question.correct))
      reason.textContent = question.explanation
      const citation = theoryCitation(question,contentLanguage)
      law.href = citation.url
      law.textContent = citation.title
      law.target = '_blank'; law.rel = 'noopener'
      li.append(title,learner,correction,reason,law)
      return li
    }))
    heading.focus()
  }
  // Warnings at five and one minute, each with a one-press extension (WCAG 2.2.1).
  const warning = el('te-time-warning'), extend = button('te-extend')
  function setWarning(minutes: number) {
    const message = minutes ? copy().warning(minutes) : ''
    if (warning.textContent !== message) warning.textContent = message
    extend.hidden = !minutes
  }
  extend.addEventListener('click', () => {
    if (!exam || !checkTime()) return
    exam.deadline += 5 * 60 * 1000
    persist()
    checkTime()
    heading.focus()
  })
  function checkTime() {
    if (!exam || exam.ended) return false
    const seconds = Math.ceil((exam.deadline-Date.now())/1000)
    if (seconds <= 0) { finish(true); return false }
    if (panel.hidden) return true
    clock.textContent = copy().time + ' ' + Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0')
    const due = seconds <= 60 ? 1 : seconds <= 300 ? 5 : 0
    setWarning(due)
    return true
  }
  function optionLabel(item: TheoryItem,index: number) {
    return (index+1) + '. ' + copy().kinds[item.question.kind] + ' · ' + (item.answer === undefined ? copy().unanswered : copy().answered)
  }
  function showQuestion() {
    if (!exam || !checkTime()) return
    const {items,index} = exam, item = items[index]
    confirm.hidden = true
    counter.hidden = questions.hidden = false
    counter.textContent = copy().kinds[item.question.kind] + ' · ' + (index+1) + '/' + items.length
    const {question,language:contentLanguage} = localizedTheoryQuestion(item.question,language())
    heading.lang = contentLanguage
    heading.textContent = question.prompt
    showTheoryAnswers(options,item,'te-answer',answerLabels(question),answerLanguage(question,contentLanguage))
    jump.selectedIndex = index
    button('te-prev').disabled = index === 0
    button('te-next').hidden = index === items.length-1
    showMedia(question,contentLanguage)
    heading.focus()
  }
  function enterAttempt() {
    if (!exam) return
    intro.hidden = result.hidden = true
    clock.hidden = false
    jump.replaceChildren(...exam.items.map((item,i)=>new Option(optionLabel(item,i),String(i))))
    showQuestion()
    if (!exam.ended && timer === undefined) timer = window.setInterval(checkTime,250)
  }
  function move(index: number) {
    if (!exam || !checkTime() || index < 0 || index >= exam.items.length) return
    exam.index = index
    persist()
    showQuestion()
  }
  function start() {
    exam = newTheoryExam(Date.now())
    persist()
    updateOpen()
    enterAttempt()
  }
  function setLanguage() {
    updateOpen()
    panel.lang = language()
    panel.setAttribute('aria-label',copy().title)
    clock.setAttribute('aria-label',copy().time)
    for (const element of Array.from(panel.querySelectorAll<HTMLElement>('[data-te-copy]'))) {
      const value = copy()[element.dataset.teCopy as keyof ReturnType<typeof copy>]
      if (typeof value === 'string') element.textContent = value
    }
    if (noticeKey) notice.textContent = copy()[noticeKey]
  }
  setLanguage()
  if (exam && !exam.ended) timer = window.setInterval(checkTime,250)
  open.addEventListener('click',()=>{
    panel.hidden = false
    el('drive-panel').hidden = true
    document.body.classList.add('clips-open','theory-text')
    el('te-media').append(el('theory-media'))
    showMedia()
    intro.hidden = !!exam
    questions.hidden = confirm.hidden = result.hidden = counter.hidden = clock.hidden = true
    heading.lang = language()
    heading.textContent = copy().title
    heading.focus()
    if (exam?.ended) showResult(exam)
    else if (exam) enterAttempt()
  })
  button('te-start').addEventListener('click',start)
  button('te-again').addEventListener('click',start)
  options.addEventListener('change',event=>{
    if (!exam || !checkTime()) return
    const answer = Number((event.target as HTMLInputElement).value)
    const item = exam.items[exam.index]
    if (!item.order.includes(answer)) return
    item.answer = answer
    jump.options[exam.index].text = optionLabel(item,exam.index)
    persist()
  })
  button('te-prev').addEventListener('click',()=>{ if (exam) move(exam.index-1) })
  button('te-next').addEventListener('click',()=>{ if (exam) move(exam.index+1) })
  el('te-navigation').addEventListener('submit',event=>{
    event.preventDefault()
    move(jump.selectedIndex)
  })
  button('te-finish').addEventListener('click',()=>{
    if (!exam || !checkTime()) return
    showMedia()
    questions.hidden = counter.hidden = true
    confirm.hidden = false
    heading.lang = language()
    heading.textContent = copy().confirm
    const missing = exam.items.filter(item=>item.answer === undefined).length
    el('te-count').textContent = copy().confirmCount(missing,exam.items.length)
    heading.focus()
  })
  button('te-back').addEventListener('click',showQuestion)
  button('te-submit').addEventListener('click',()=>{ if(checkTime()) finish(false) })
  button('te-leave').addEventListener('click',()=>{
    if (exam?.ended) { exam = undefined; persist(); updateOpen() }
    showMedia()
    el('theory-form').before(el('theory-media'))
    panel.hidden = true
    setWarning(0)
    document.body.classList.remove('clips-open','theory-text')
    el('drive-panel').hidden = false
    restore()
    open.focus()
  })
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) checkTime() })
  return {
    setLanguage,
    exportAttempt: () => exam && theoryExamRecord(exam),
    restoreAttempt(attempt = exam) {
      if (!attempt) return
      if (reset === undefined || currentDataReset() !== reset) throw new Error('Teoriakokeen tallennustila ei ole käytettävissä.')
      sessionStorage.setItem(theoryExamKey,packTheoryExam(attempt,reset))
      exam = attempt
      stopTimer()
    },
    get active() { return !panel.hidden },
  }
}
