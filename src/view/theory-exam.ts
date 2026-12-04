import { kindNames, theoryCitation, type TheoryQuestion } from '../content/theory'
import { answers, type TheoryItem } from '../learning/theory'
import { gradeTheoryExam, newTheoryExam, packTheoryExam, readTheoryExam, theoryExamKey, type TheoryExam } from '../learning/theory-exam'
import { showTheoryAnswers } from './theory-answers'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement

export function createTheoryExam(showMedia: (q?: TheoryQuestion) => void, restore: () => void,
  saveAnswers: (items: TheoryItem[], endedAt: number) => Promise<void>) {
  const panel = el('theory-exam-panel'), open = button('open-theory-exam'), heading = el('te-title')
  const questions = el('te-questions'), confirm = el('te-confirm'), result = el('te-result'), intro = el('te-intro')
  const options = el('te-answers') as HTMLFieldSetElement, jump = el('te-jump') as HTMLSelectElement
  const clock = el('te-clock'), counter = el('te-counter'), notice = el('te-storage')
  let exam: TheoryExam | undefined, timer: number | undefined
  try { exam = readTheoryExam(sessionStorage.getItem(theoryExamKey)) } catch { /* Memory-only tab. */ }

  function updateOpen() {
    open.textContent = exam?.ended ? 'Teorian harjoituskokeen tulos' : exam ? 'Jatka teorian harjoituskoetta' : 'Teorian harjoituskoe'
  }
  function persist() {
    try {
      if (exam) sessionStorage.setItem(theoryExamKey,packTheoryExam(exam))
      else sessionStorage.removeItem(theoryExamKey)
    } catch {
      notice.hidden = false
      notice.textContent = 'Selaimen väliaikaistallennus ei ole käytettävissä. Pidä sivu avoinna kokeen ajan.'
    }
  }
  function stopTimer() { window.clearInterval(timer); timer = undefined }
  function finish(expired: boolean) {
    if (!exam || exam.ended) return
    exam.ended = expired ? 'expired' : 'submitted'
    persist()
    updateOpen()
    stopTimer()
    if (!panel.hidden) showResult(exam)
    void saveAnswers(exam.items,expired ? exam.deadline : Date.now()).catch(()=>{
      notice.hidden = false
      notice.textContent = 'Vastauksia ei voitu tallentaa välikertausta varten.'
    })
  }
  function showResult(attempt: TheoryExam) {
    const {items} = attempt
    showMedia()
    intro.hidden = true
    questions.hidden = confirm.hidden = clock.hidden = counter.hidden = true
    result.hidden = false
    const grades = gradeTheoryExam(items)
    heading.textContent = grades.every(row=>row.passed) ? 'Harjoituskoe hyväksytty' : 'Harjoituskoe hylätty'
    const missing = items.filter(item=>item.answer === undefined).length
    el('te-end-reason').textContent = (attempt.ended === 'expired' ? 'Vastausaika päättyi.' : 'Palautit kokeen.') + ' Vastaamatta jäi ' + missing + '/70.'
    el('te-scores').replaceChildren(...grades.map(({kind,correct,count,minimum,passed})=>{
      const li = document.createElement('li')
      li.textContent = kindNames[kind] + ' · ' + correct + '/' + count + ' oikein · vähintään ' + minimum + ' · ' + (passed?'hyväksytty':'hylätty')
      return li
    }))
    const mistakes = el('te-mistakes') as HTMLDetailsElement
    const missed = items.filter(item=>item.answer !== item.question.correct)
    mistakes.open = false
    mistakes.hidden = !missed.length
    mistakes.querySelector('ol')!.replaceChildren(...missed.map(({question,answer})=>{
      const li = document.createElement('li'), title = document.createElement('strong')
      const learner = document.createElement('p'), correction = document.createElement('p'), reason = document.createElement('p')
      const law = document.createElement('a'), choices = answers(question)
      title.textContent = question.prompt
      learner.textContent = answer === undefined ? 'Ei vastausta.' : 'Vastasit: ' + choices[answer]
      correction.textContent = 'Oikea vastaus: ' + choices[question.correct]
      reason.textContent = question.explanation
      const citation = theoryCitation(question)
      law.href = citation.url
      law.textContent = citation.title
      law.target = '_blank'; law.rel = 'noopener'
      li.append(title,learner,correction,reason,law)
      return li
    }))
    heading.focus()
  }
  function checkTime() {
    if (!exam || exam.ended) return false
    const seconds = Math.ceil((exam.deadline-Date.now())/1000)
    if (seconds <= 0) { finish(true); return false }
    clock.textContent = 'Aikaa jäljellä ' + Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0')
    return true
  }
  function optionLabel(item: TheoryItem,index: number) {
    return (index+1) + '. ' + kindNames[item.question.kind] + ' · ' + (item.answer === undefined ? 'avoin' : 'vastattu')
  }
  function showQuestion() {
    if (!exam || !checkTime()) return
    const {items,index} = exam, item = items[index]
    confirm.hidden = true
    counter.hidden = questions.hidden = false
    counter.textContent = kindNames[item.question.kind] + ' · ' + (index+1) + '/' + items.length
    heading.textContent = item.question.prompt
    showTheoryAnswers(options,item,'te-answer')
    jump.selectedIndex = index
    button('te-prev').disabled = index === 0
    button('te-next').hidden = index === items.length-1
    showMedia(item.question)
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
  updateOpen()
  if (exam && !exam.ended) timer = window.setInterval(checkTime,250)
  open.addEventListener('click',()=>{
    panel.hidden = false
    el('drive-panel').hidden = true
    document.body.classList.add('clips-open','theory-text')
    el('te-media').append(el('theory-media'))
    showMedia()
    intro.hidden = !!exam
    questions.hidden = confirm.hidden = result.hidden = counter.hidden = clock.hidden = true
    heading.textContent = 'B-luokan teorian harjoituskoe'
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
  jump.addEventListener('change',()=>move(jump.selectedIndex))
  button('te-finish').addEventListener('click',()=>{
    if (!exam || !checkTime()) return
    showMedia()
    questions.hidden = counter.hidden = true
    confirm.hidden = false
    heading.textContent = 'Palautetaanko koe?'
    const missing = exam.items.filter(item=>item.answer === undefined).length
    el('te-count').textContent = 'Vastaamatta on ' + missing + '/70. Palautuksen jälkeen vastauksia ei voi muuttaa.'
    heading.focus()
  })
  button('te-back').addEventListener('click',showQuestion)
  button('te-submit').addEventListener('click',()=>{ if(checkTime()) finish(false) })
  button('te-leave').addEventListener('click',()=>{
    if (exam?.ended) { exam = undefined; persist(); updateOpen() }
    showMedia()
    el('theory-form').before(el('theory-media'))
    panel.hidden = true
    document.body.classList.remove('clips-open','theory-text')
    el('drive-panel').hidden = false
    restore()
    open.focus()
  })
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) checkTime() })
  return {get active(){return !panel.hidden}}
}
