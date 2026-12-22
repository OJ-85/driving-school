import { localizedTheoryQuestion, theoryCitation, theoryExplanation, type TheoryQuestion } from '../content/theory'
import { answers, submitTheory, type TheoryItem } from '../learning/theory'
import { examProgress, examRetryProgress, examRetryRound, gradeTheoryExam, markCurrentQuestion, newTheoryExam, nextMarked, nextUnanswered, packTheoryExam, readTheoryExam, theoryExamRecord, theoryExamKey, type ExamRetryItem, type TheoryExam } from '../learning/theory-exam'
import type { LessonLanguage } from '../content/lesson-translations'
import { theoryExamText } from '../content/theory-exam-text'
import { currentDataReset } from '../controls/storage-keys'
import { showReviewedAnswers, showTheoryAnswers } from './theory-answers'
import { outcome, showTheoryOverview } from './theory-overview'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement

export interface ExamPractice {
  leave:()=>void
  resume:()=>void
}

export function createTheoryExam(showMedia: (q?: TheoryQuestion, contentLanguage?:LessonLanguage, practice?:ExamPractice) => void, restore: () => void,
  saveAnswers: (items: TheoryItem[], endedAt: number) => Promise<void>, language: () => LessonLanguage) {
  const panel = el('theory-exam-panel'), open = button('open-theory-exam'), heading = el('te-title')
  const questions = el('te-questions'), confirm = el('te-confirm'), result = el('te-result'), intro = el('te-intro')
  const review = el('te-review'), previous = button('te-review-prev'), next = button('te-review-next')
  const mistakes = el('te-mistakes') as HTMLDetailsElement
  const overview = el('te-overview') as HTMLDetailsElement
  let missedIndices:number[] = []
  const retryOpen = button('te-retry-open'), retryForm = el('te-retry-form') as HTMLFormElement
  const retryAnswers = el('te-retry-answers') as HTMLFieldSetElement, retryCheck = button('te-retry-check')
  let retryRound:ExamRetryItem[] = []
  type ReviewSource = 'all' | 'missed' | 'retry'
  let currentReview:{source:ReviewSource,position:number} | undefined
  const options = el('te-answers') as HTMLFieldSetElement, jump = el('te-jump') as HTMLSelectElement
  const mark = el('te-mark') as HTMLInputElement, markedList = el('te-marked') as HTMLDetailsElement
  const nextMark = button('te-next-marked')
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
  function focusHeading() {
    heading.focus()
    heading.scrollIntoView({block:'nearest',behavior:'instant'})
  }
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
    delete exam.marked
    persist()
    updateOpen()
    stopTimer()
    setWarning(0)
    if (!panel.hidden) showResult(exam)
    void saveAnswers(exam.items,expired ? exam.deadline : Date.now()).catch(()=>{
      reportNotice('reviewStorage')
    })
  }
  function resultTitle(attempt:TheoryExam) {
    const grades = gradeTheoryExam(attempt.items)
    heading.lang = language()
    heading.textContent = grades.every(row=>row.passed) ? copy().passTitle : copy().failTitle
    return grades
  }
  function updateRetry() {
    const total = missedIndices.length
    el('te-retry').hidden = !total
    const {pending,remaining,correct} = examRetryProgress(retryRound,total)
    retryOpen.hidden = !remaining
    retryOpen.textContent = !retryRound.length ? copy().retryStart : pending >= 0 ? copy().retryResume : copy().retryRemaining
    el('te-retry-progress').textContent = copy().retryScore+' · '+correct+'/'+total+(remaining ? '' : ' · '+copy().retryDone)
  }
  function openRetry() {
    if (!exam?.ended || panel.hidden || !missedIndices.length) return
    const {pending,remaining} = examRetryProgress(retryRound,missedIndices.length)
    if (!remaining) return
    if (pending < 0) retryRound = examRetryRound(exam,retryRound)
    const position = Math.max(0,pending)
    const {item,index} = retryRound[position]
    currentReview = undefined
    review.hidden = result.hidden = el('te-leave').hidden = true
    retryForm.hidden = counter.hidden = false
    const {question,language:contentLanguage} = localizedTheoryQuestion(item.question,language())
    counter.textContent = copy().retryTitle+' · '+(position+1)+'/'+retryRound.length+' · '+copy().retryNumber+' '+(index+1)
    heading.lang = contentLanguage
    heading.textContent = question.prompt
    heading.setAttribute('aria-describedby','te-counter')
    showTheoryAnswers(retryAnswers,item,'te-retry-answer',answerLabels(question),answerLanguage(question,contentLanguage))
    retryCheck.disabled = true
    showMedia(question,contentLanguage)
    focusHeading()
  }
  retryOpen.onclick = openRetry
  retryAnswers.onchange = event => {
    // Keep Tab and the pinned clip aligned with the selected answer in WebKit.
    if (event.target instanceof HTMLInputElement) event.target.focus({preventScroll:true})
    retryCheck.disabled = false
  }
  retryForm.onsubmit = event => {
    event.preventDefault()
    if (!exam?.ended || panel.hidden || retryForm.hidden) return
    const position = retryRound.findIndex(({item})=>item.answer === undefined)
    const answer = new FormData(retryForm).get('te-retry-answer')
    if (position < 0 || answer === null) return
    const {item} = retryRound[position]
    if (!submitTheory(item,Number(answer))) return
    // The existing answer queue serializes this after the original exam save.
    void saveAnswers([item],Date.now()).catch(()=>reportNotice('reviewStorage'))
    showReview('retry',position)
  }
  function returnFromRetry() {
    if (!exam?.ended) return
    currentReview = undefined
    showMedia()
    retryForm.hidden = review.hidden = counter.hidden = true
    result.hidden = el('te-leave').hidden = false
    heading.removeAttribute('aria-describedby')
    resultTitle(exam)
    updateRetry()
    const target = retryOpen.hidden ? el('te-retry-progress') : retryOpen
    target.focus()
  }
  button('te-retry-back').onclick = returnFromRetry
  // Review uses the original item indices, without moving the saved exam cursor.
  function showReview(source:ReviewSource,position:number) {
    if (!exam?.ended || panel.hidden) return
    const retry = source === 'retry'
    const index = retry ? retryRound[position]?.index : source === 'all' ? position : missedIndices[position]
    const item = retry ? retryRound[position]?.item : exam.items[index]
    if (!item) return
    const count = retry ? retryRound.length : source === 'all' ? exam.items.length : missedIndices.length
    currentReview = {source,position}
    result.hidden = retryForm.hidden = true
    el('te-leave').hidden = retry
    review.hidden = counter.hidden = false
    const {question,language:contentLanguage} = localizedTheoryQuestion(item.question,language())
    counter.textContent = (retry ? copy().retryTitle+' · '+copy().retryNumber+' '+(index+1)
      : copy().kinds[question.kind] + ' · ' + (index+1) + '/' + exam.items.length) +
      (item.answer === undefined ? '' : ' · '+copy().outcomes[outcome(item)])
    heading.setAttribute('aria-describedby','te-counter')
    heading.lang = contentLanguage
    heading.textContent = question.prompt
    el('te-review-missing').hidden = item.answer !== undefined
    showReviewedAnswers(el('te-review-choices'),item,answerLabels(question),answerLanguage(question,contentLanguage),copy())
    const reason = el('te-review-reason'), law = el('te-review-law') as HTMLAnchorElement
    reason.lang = law.lang = contentLanguage
    reason.textContent = theoryExplanation(question,contentLanguage)
    const citation = theoryCitation(question,contentLanguage)
    law.href = citation.url
    law.textContent = citation.title
    el('te-review-scope').textContent = (source === 'retry' ? copy().retryTitle : copy()[source])+' · '+(position+1)+'/'+count
    previous.hidden = retry
    next.hidden = retry && position === count-1
    previous.disabled = position === 0
    next.disabled = position === count-1
    showMedia(question,contentLanguage,{
      leave:hidePanel,
      resume:openExam,
    })
    focusHeading()
  }
  previous.onclick = () => { if (currentReview) showReview(currentReview.source,currentReview.position-1) }
  next.onclick = () => {
    if (currentReview?.source === 'retry') openRetry()
    else if (currentReview) showReview(currentReview.source,currentReview.position+1)
  }
  button('te-review-back').onclick = () => {
    if (!exam?.ended || review.hidden || !currentReview) return
    if (currentReview.source === 'retry') return returnFromRetry()
    showMedia()
    review.hidden = counter.hidden = true
    result.hidden = false
    heading.removeAttribute('aria-describedby')
    resultTitle(exam)
    const {source,position} = currentReview
    currentReview = undefined
    const list = source === 'all' ? overview : mistakes
    list.open = true
    list.querySelectorAll('button')[position]?.focus()
  }
  function clearReview() {
    currentReview = undefined
    retryRound = []
    retryForm.hidden = true
    el('te-leave').hidden = false
    missedIndices = []
    el('te-overview-sections').replaceChildren()
    mistakes.querySelector('ol')!.replaceChildren()
  }
  function showResult(attempt: TheoryExam) {
    heading.removeAttribute('aria-describedby')
    const {items} = attempt
    showMedia()
    intro.hidden = true
    questions.hidden = confirm.hidden = clock.hidden = counter.hidden = true
    result.hidden = false
    const grades = resultTitle(attempt)
    const missing = items.filter(item=>item.answer === undefined).length
    el('te-end-reason').textContent = (attempt.ended === 'expired' ? copy().expired : copy().submitted) + ' ' + copy().missing + ' ' + missing + '/' + items.length + '.'
    el('te-scores').replaceChildren(...grades.map(({kind,correct,count,minimum,passed})=>{
      const li = document.createElement('li')
      li.textContent = copy().kinds[kind] + ' · ' + correct + '/' + count + ' ' + copy().scored + ' · ' + copy().minimum + ' ' + minimum + ' · ' + (passed ? copy().passed : copy().failed)
      return li
    }))
    missedIndices = items.flatMap((item,index)=>item.answer !== item.question.correct ? [index] : [])
    updateRetry()
    overview.open = !missedIndices.length
    showTheoryOverview(items,language(),index=>showReview('all',index))
    mistakes.open = false
    mistakes.hidden = !missedIndices.length
    mistakes.querySelector('ol')!.replaceChildren(...missedIndices.map((index,position)=>{
      const item = items[index]
      const {question,language:contentLanguage} = localizedTheoryQuestion(item.question,language())
      const {answer} = item
      const li = document.createElement('li'), title = document.createElement('strong')
      li.value = index+1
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
      reason.textContent = theoryExplanation(question,contentLanguage)
      const citation = theoryCitation(question,contentLanguage)
      law.href = citation.url
      law.textContent = citation.title
      law.target = '_blank'; law.rel = 'noopener'
      const link = document.createElement('button')
      link.type = 'button'
      link.className = 'secondary'
      link.dataset.index = String(index)
      link.textContent = copy().reviewQuestion + ' ' + (index+1)
      link.onclick = () => showReview('missed',position)
      li.append(title,learner,correction,reason,law,link)
      return li
    }))
    focusHeading()
  }
  // Warnings at five and one minute, each with a one-press extension (WCAG 2.2.1).
  const warning = el('te-time-warning'), extend = button('te-extend')
  // The clock and translated button may wrap. Keep the currently visible answer
  // below them without stealing focus or pulling a reader back to an old question.
  const countdown = el('te-countdown')
  function fitCountdown(previousHeight=innerHeight) {
    const root = document.documentElement
    if (extend.hidden || panel.hidden) {
      root.style.removeProperty('--countdown-height')
      return
    }
    const bar = countdown.getBoundingClientRect()
    root.style.setProperty('--countdown-height', Math.ceil(bar.height) + 'px')
    const active = document.activeElement
    if (!active || !panel.contains(active) || countdown.contains(active)) return
    const target = active.closest('label') ?? active
    const box = target.getBoundingClientRect()
    if (box.bottom > bar.top && box.top < Math.max(previousHeight,innerHeight) + bar.height)
      target.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  new ResizeObserver(()=>fitCountdown()).observe(countdown)
  // The keyboard or a shorter window can hide an answer without changing
  // the warning bar's dimensions. Allow for the answer's previous position.
  let windowHeight=innerHeight
  window.addEventListener('resize',()=>{
    fitCountdown(windowHeight)
    windowHeight=innerHeight
  })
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
    focusHeading()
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
  function questionStatus(item:TheoryItem,index:number,marked=false) {
    const text=copy(),kind=text.kinds[item.question.kind]
    const answer=item.answer===undefined ? text.unanswered : text.answered
    // Keep both states visible at the start of a narrow native picker.
    const parts=marked ? [text.marked,answer,kind] : [kind,answer]
    return (index+1)+'. '+parts.join(' · ')
  }
  function optionLabel(item:TheoryItem,index:number) {
    return questionStatus(item,index,exam?.marked?.includes(index))
  }
  function updateMarks(attempt:TheoryExam) {
    const {index,items}=attempt
    mark.checked = attempt.marked?.includes(index) ?? false
    counter.textContent = copy().kinds[items[index].question.kind]+' · '+(index+1)+'/'+items.length+(mark.checked ? ' · '+copy().marked : '')
    nextMark.hidden = nextMarked(attempt)===undefined
  }
  mark.addEventListener('change',()=>{
    if(!exam || !checkTime()) return
    mark.focus({preventScroll:true})
    markCurrentQuestion(exam,mark.checked)
    jump.options[exam.index].text=optionLabel(exam.items[exam.index],exam.index)
    updateMarks(exam)
    persist()
  })
  nextMark.onclick=()=>{
    if(!exam) return
    const index=nextMarked(exam)
    if(index!==undefined) move(index)
  }
  function showMarked(attempt:TheoryExam) {
    const marked=attempt.marked ?? []
    markedList.hidden=!marked.length
    markedList.open=marked.length>0 && marked.length<=5
    markedList.querySelector('summary')!.textContent=copy().markedList+' ('+marked.length+')'
    markedList.querySelector('ul')!.replaceChildren(...marked.map(index=>{
      const row=document.createElement('li'),link=document.createElement('button')
      link.type='button'
      link.className='secondary'
      link.textContent=questionStatus(attempt.items[index],index)
      link.onclick=()=>move(index)
      row.append(link)
      return row
    }))
  }
  const nextOpen = button('te-next-open')
  function updateShortcut(attempt:TheoryExam) {
    const target = nextUnanswered(attempt)
    // The ordinary Next button already leads to an adjacent unanswered question.
    nextOpen.hidden = target === undefined || target === attempt.index+1
  }
  nextOpen.onclick = () => {
    if (!exam) return
    const target = nextUnanswered(exam)
    if (target !== undefined) move(target)
  }
  function showQuestion() {
    if (!exam || !checkTime()) return
    const {items,index} = exam, item = items[index]
    confirm.hidden = true
    counter.hidden = questions.hidden = false
    heading.setAttribute('aria-describedby','te-counter')
    const {question,language:contentLanguage} = localizedTheoryQuestion(item.question,language())
    heading.lang = contentLanguage
    heading.textContent = question.prompt
    showTheoryAnswers(options,item,'te-answer',answerLabels(question),answerLanguage(question,contentLanguage))
    jump.selectedIndex = index
    button('te-prev').disabled = index === 0
    button('te-next').hidden = index === items.length-1
    updateShortcut(exam)
    updateMarks(exam)
    showMedia(question,contentLanguage)
    focusHeading()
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
    clearReview()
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
  function openExam() {
    panel.hidden = false
    el('drive-panel').hidden = true
    document.body.classList.add('clips-open','theory-text')
    el('te-media').append(el('theory-media'))
    showMedia()
    intro.hidden = !!exam
    questions.hidden = confirm.hidden = result.hidden = review.hidden = counter.hidden = clock.hidden = true
    heading.lang = language()
    heading.textContent = copy().title
    focusHeading()
    if (exam?.ended) {
      showResult(exam)
      if (currentReview) showReview(currentReview.source,currentReview.position)
    }
    else if (exam) enterAttempt()
  }
  button('te-start').addEventListener('click',start)
  button('te-again').addEventListener('click',start)
  options.addEventListener('change',event=>{
    if (!exam || !checkTime()) return
    const radio = event.target as HTMLInputElement
    const answer = Number(radio.value)
    const item = exam.items[exam.index]
    if (!item.order.includes(answer)) return
    // WebKit can leave focus on the body after a pointer selection. The
    // countdown needs the active label to keep the selected answer visible.
    radio.focus({preventScroll:true})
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
    heading.removeAttribute('aria-describedby')
    const progress = examProgress(exam.items)
    const missing = progress.reduce((total,row)=>total+row.remaining.length,0)
    el('te-count').textContent = copy().confirmCount(missing,exam.items.length)
    showMarked(exam)
    el('te-sections').replaceChildren(...progress.map(({kind,count,remaining})=>{
      const row = document.createElement('li'), summary = document.createElement('span')
      const title = document.createElement('strong')
      title.textContent = copy().kinds[kind]
      summary.append(title,copy().remaining+' '+remaining.length+'/'+count)
      row.append(summary)
      if (remaining.length) {
        const first = remaining[0], link = document.createElement('button')
        link.type = 'button'
        link.className = 'secondary'
        link.textContent = copy().openFirst+' '+(first+1)
        link.onclick = () => move(first)
        row.append(link)
      }
      return row
    }))
    focusHeading()
  })
  button('te-back').addEventListener('click',showQuestion)
  button('te-submit').addEventListener('click',()=>{ if(checkTime()) finish(false) })
  function hidePanel() {
    heading.removeAttribute('aria-describedby')
    review.hidden = true
    showMedia()
    el('theory-form').before(el('theory-media'))
    panel.hidden = true
    setWarning(0)
    document.body.classList.remove('clips-open','theory-text')
    el('drive-panel').hidden = false
  }
  button('te-leave').addEventListener('click',()=>{
    if (exam?.ended) { clearReview(); exam = undefined; persist(); updateOpen() }
    hidePanel()
    restore()
    open.focus()
  })
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) checkTime() })
  return {
    openExam,
    setLanguage,
    exportAttempt: () => exam && theoryExamRecord(exam),
    restoreAttempt(attempt = exam) {
      if (!attempt) return
      if (reset === undefined || currentDataReset() !== reset) throw new Error('Teoriakokeen tallennustila ei ole käytettävissä.')
      sessionStorage.setItem(theoryExamKey,packTheoryExam(attempt,reset))
      exam = attempt
      clearReview()
      stopTimer()
    },
    get active() { return !panel.hidden },
  }
}
