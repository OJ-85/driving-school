import { localizedTheoryQuestion, theoryBank, theoryCitation, theoryExplanation, type TheoryQuestion } from '../content/theory'
import { theoryPictureUrl } from '../content/theory-picture-assets'
import { pitchTrack } from './body-pitch'
import { clipFrames, hazardClips, type HazardClip } from '../learning/hazard-clips'
import { theoryPracticeText } from '../content/theory-practice-text'
import { issueReportText } from '../content/issue-report-text'
import type { QuestionIssue } from './issue-report'
import { theoryExamText } from '../content/theory-exam-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { createTheoryExam, type ExamPractice } from './theory-exam'
import { showReviewedAnswers, showTheoryAnswers } from './theory-answers'
import { readTheoryProgress, saveTheoryAnswer, saveTheoryAnswers } from '../learning/progress'
import { answers, recommendedTheoryDrive, submitTheory, theoryKinds, theoryRound, type TheoryDrive, type TheoryItem } from '../learning/theory'
import { nextTheoryReview, reviewDay, reviewDateLabel, theoryPassKey, type TheoryReview } from '../learning/theory-review'
import { prepareCollisions } from '../sim/collisions'
import { needsCollisionEngine, supportedReplayVersion, type Session } from '../sim/replay'
import type { SirenPlayback } from './drive-audio'
import { HZ } from '../sim/vehicle'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement

async function loadPicture(id:string, description:string, language:LessonLanguage) {
  const image = new Image()
  image.alt = description
  image.src = theoryPictureUrl(id,language)
  await image.decode()
  // Inspection close-ups use the wider workshop canvas, including in exam review.
  image.width = image.naturalWidth
  image.height = image.naturalHeight
  return image
}

function pictureView(image:HTMLImageElement, language:LessonLanguage, label?:string) {
  const copy = theoryExamText[language]
  const frame = document.createElement(label ? 'figure' : 'div')
  if (label) {
    const caption = document.createElement('figcaption')
    caption.textContent = label
    frame.append(caption)
  }
  const viewport = document.createElement('div')
  viewport.className = 'picture-scroll'
  viewport.append(image)
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.lang = language
  toggle.className = 'secondary'
  const hint = document.createElement('small')
  hint.lang = language
  hint.textContent = copy.pan
  frame.append(toggle,hint,viewport)
  function resize(full:boolean) {
    const action = full ? copy.fit : copy.fullSize
    toggle.textContent = action
    toggle.setAttribute('aria-label',label ? action+' · '+label : action)
    hint.hidden = !full
    viewport.classList.toggle('full-size',full)
    if (full) {
      viewport.tabIndex = 0
      viewport.setAttribute('role','region')
      viewport.setAttribute('aria-label',copy.pan)
      viewport.focus()
      viewport.scrollLeft = (viewport.scrollWidth-viewport.clientWidth)/2
      viewport.scrollTop = (viewport.scrollHeight-viewport.clientHeight)/2
    } else {
      viewport.removeAttribute('tabindex')
      viewport.removeAttribute('role')
      viewport.removeAttribute('aria-label')
    }
  }
  toggle.onclick = () => resize(hint.hidden)
  viewport.onkeydown = event => {
    if (event.key === 'Escape') {
      resize(false)
      toggle.focus()
    }
  }
  resize(false)
  return frame
}

export function createTheoryPractice(redraw: () => void, restore: () => void, canRender: () => boolean,
  driveTitle: (id:string, language?:LessonLanguage) => string, openDrive: (suggestion:TheoryDrive) => void,
  audio: SirenPlayback, preferredLanguage: () => LessonLanguage, openClip: (clip:HazardClip,resume:()=>void) => void,
  reportQuestion: (issue: QuestionIssue) => void) {
  const panel = el('theory-panel'), heading = el('theory-question'), feedback = el('theory-feedback')
  const description = el('theory-description') as HTMLDetailsElement
  const picture = el('theory-picture')
  const form = el('theory-form') as HTMLFormElement, options = el('theory-answers') as HTMLFieldSetElement
  const play = button('theory-play'), submit = button('theory-submit'), next = button('theory-next')
  const again = button('theory-new'), repeat = button('theory-repeat'), scores = el('theory-scores')
  const resultList = el('theory-round'), resultItems = el('theory-round-items')
  const reviewedChoices = el('theory-review-choices'), reviewNav = el('theory-review-nav')
  const previousAnswer = button('theory-review-previous'), nextAnswer = button('theory-review-next')
  const backToResult = button('theory-review-back')
  const mediaStatus = el('theory-media-status'), summary = el('theory-review-summary')
  let passed = new Set<string>(), reviews = new Map<string,TheoryReview>()
  let saved = Promise.resolve(), unsaved = false
  const open = button('open-theory'), timedClip = button('theory-clip'), examClip = button('te-review-clip')
  const openReview = button('open-theory-review'), reviewDue = button('theory-due')
  let launcher = open, dueOnly = false
  let round: TheoryItem[] = [], index = 0, generation = 0
  // Keep the submission cursor at the end of the round while browsing answers.
  let reviewIndex: number | undefined
  const scheduledItems = new WeakSet<TheoryItem>()
  let frames: Session[] = [], position = 0, version = 1, playing = false
  let pitches = new Float32Array()

  let mediaLanguage: LessonLanguage = 'fi'
  const mediaCopy = () => theoryExamText[mediaLanguage]

  const copy = () => theoryPracticeText[preferredLanguage()]
  const shared = () => theoryExamText[preferredLanguage()]
  const choices = (q:TheoryQuestion) => q.kind === 'picture' ? shared().yesNo : answers(q)
  const dateLabel = (day:number) => reviewDateLabel(day,{fi:'fi-FI',sv:'sv-FI',en:'en-GB'}[preferredLanguage()])

  function stopMedia() {
    generation++
    if (playing) audio.siren()
    playing = false
    frames = []
    position = 0
    description.open = false
    picture.replaceChildren()
    timedClip.hidden = examClip.hidden = true
    timedClip.onclick = examClip.onclick = null
    button('theory-drive').onclick = button('te-review-drive').onclick = null
    button('theory-issue').onclick = button('te-review-issue').onclick = null
    picture.hidden = description.hidden = play.hidden = mediaStatus.hidden = true
    document.body.classList.add('theory-text')
  }

  async function scene(question: Exclude<TheoryQuestion,{kind:'text'}>, contentLanguage:LessonLanguage, practice?:ExamPractice) {
    mediaLanguage = preferredLanguage()
    el('theory-media').lang = mediaLanguage
    description.querySelector('summary')!.textContent = mediaCopy().description
    description.querySelector('p')!.lang = picture.lang = contentLanguage
    const current = generation
    const comparison = question.kind === 'picture' ? question.comparison : undefined
    description.querySelector('p')!.textContent = comparison
      ? [comparison.primaryLabel + '. ' + question.scene.description,
         comparison.referenceLabel + '. ' + comparison.reference.description].join('\n\n')
      : question.scene.description
    description.hidden = mediaStatus.hidden = false
    mediaStatus.textContent = mediaCopy().loading
    try {
      if (question.kind === 'picture') {
        const [image, reference] = await Promise.all([
          loadPicture(question.id, question.scene.description, contentLanguage),
          comparison && loadPicture(comparison.reference.id, comparison.reference.description, contentLanguage),
        ])
        if (current !== generation) return
        if (comparison && reference) {
          picture.replaceChildren(pictureView(image,mediaLanguage,comparison.primaryLabel),
            pictureView(reference,mediaLanguage,comparison.referenceLabel))
        } else picture.replaceChildren(pictureView(image,mediaLanguage))
        picture.hidden = false
        mediaStatus.hidden = true
        return
      }
      const clip = hazardClips.find(entry => entry.id === question.scene.clip)
      if (!canRender() || !clip || !supportedReplayVersion(clip.version)) throw Error()
      if (needsCollisionEngine(clip.version)) await prepareCollisions()
      if (current !== generation) return
      frames = clipFrames(clip)
      pitches = pitchTrack(frames)
      position = 0
      if (!frames[position]) throw Error()
      version = clip.version
      document.body.classList.remove('theory-text')
      mediaStatus.hidden = true
      play.hidden = false
      play.textContent = mediaCopy().play
      if (practice || !panel.hidden) {
        const target = practice ? examClip : timedClip
        target.hidden = false
        target.onclick = () => {
          if (practice) practice.leave()
          else hidePanel()
          openClip(clip,practice?.resume ?? openPractice)
        }
      }
      redraw()
      // Loading a clip inserts the sticky road view above the question.
      // Preserve the reader's place if they have already moved on.
      const active = document.activeElement
      if (active?.matches('#theory-question, #te-title'))
        active.scrollIntoView({block:'nearest',behavior:'instant'})
    } catch {
      if (current !== generation) return
      description.open = true
      const fallback = practice || (!panel.hidden && reviewIndex !== undefined) ? mediaCopy().reviewFallback : mediaCopy().fallback
      mediaStatus.textContent = (question.kind === 'picture' ? mediaCopy().imageError : mediaCopy().clipError) + ' ' + fallback
    }
  }

  function showQuestion() {
    stopMedia()
    const position = reviewIndex ?? index
    const item = round[position]
    const {question,language} = localizedTheoryQuestion(item.question,preferredLanguage())
    const reviewing = reviewIndex !== undefined
    form.hidden = reviewing
    resultList.hidden = true
    reviewedChoices.hidden = reviewNav.hidden = !reviewing
    feedback.hidden = next.hidden = repeat.hidden = again.hidden = scores.hidden = summary.hidden = reviewDue.hidden = true
    const review = reviews.get(question.id)
    const due = review && review.dueDay <= reviewDay()
    const mode = reviewing ? copy().browse : due ? copy().review : ''
    el('theory-counter').textContent = shared().kinds[question.kind] + ' · ' + (position+1) + '/' + round.length + (mode ? ' · ' + mode : '')
    heading.lang = language
    heading.textContent = question.prompt
    const answerLanguage = question.kind === 'picture' ? preferredLanguage() : language
    if (reviewing) {
      showReviewedAnswers(reviewedChoices,item,choices(question),answerLanguage,shared())
      previousAnswer.disabled = position === 0
      nextAnswer.disabled = position === round.length-1
      showFeedback(item)
    } else {
      showTheoryAnswers(options,item,'theory-answer',choices(question),answerLanguage)
      options.disabled = submit.hidden = false
      submit.disabled = true
    }
    if (question.kind !== 'text') void scene(question,language)
    heading.focus()
    // The loading title may already have focus, so focus() alone will not scroll.
    heading.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  function showSchedule() {
    const day = reviewDay()
    const active = theoryBank.flatMap(q => reviews.get(q.id) ?? [])
    const due = active.filter(review => review.dueDay <= day).length
    reviewDue.hidden = !due
    summary.hidden = !active.length && !dueOnly
    if (!active.length) {
      summary.textContent = round.length ? copy().reviewed : copy().empty
      return
    }
    summary.textContent = due ? copy().due(due)
      : copy().scheduled(dateLabel(Math.min(...active.map(review => review.dueDay))))
  }
  function begin(retryPool?: TheoryQuestion[]) {
    resultList.hidden = true
    resultItems.replaceChildren()
    round = theoryRound(passed,retryPool ? {pool:retryPool} : {reviews,dueOnly})
    again.textContent = dueOnly ? copy().mixed : copy().again
    index = 0
    if (round.length) { showQuestion(); return }
    stopMedia()
    form.hidden = feedback.hidden = next.hidden = repeat.hidden = scores.hidden = true
    again.hidden = false
    el('theory-counter').textContent = copy().review
    heading.lang = preferredLanguage()
    heading.textContent = dueOnly ? copy().noDue : copy().done
    showSchedule()
    heading.focus()
  }
  async function freshRound(review=false) {
    const request = ++generation
    again.disabled = reviewDue.disabled = repeat.disabled = true
    try {
      await saved
      if (!unsaved) {
        const progress = await readTheoryProgress()
        if (generation !== request) return
        passed = progress.passed
        reviews = progress.reviews
      }
    } catch { el('theory-storage').hidden = false }
    finally { again.disabled = reviewDue.disabled = repeat.disabled = false }
    if (generation === request) {
      dueOnly = review
      begin()
    }
  }
  function openPractice(review=false) {
    panel.hidden = false
    el('drive-panel').hidden = true
    document.body.classList.add('clips-open','theory-text')
    if (round.length) {
      // Rebuild the submitted question after a drive or clip without grading it again.
      showQuestion()
      if (reviewIndex === undefined) showFeedback(round[index])
      else focusVerdict()
      return
    }
    launcher = review ? openReview : open
    heading.lang = preferredLanguage()
    heading.textContent = review ? copy().reviewTitle : copy().title
    heading.focus()
    void freshRound(review)
  }
  function showAnswerSchedule(item:TheoryItem) {
    const schedule = el('theory-schedule'), scheduled = reviews.get(item.question.id)
    schedule.hidden = !scheduled && !scheduledItems.has(item)
    schedule.textContent = scheduled ? copy().scheduled(dateLabel(scheduled.dueDay)) : copy().reviewed
  }
  options.addEventListener('change',() => { submit.disabled = false })
  form.addEventListener('submit',event => {
    event.preventDefault()
    const item = round[index], selected = new FormData(form).get('theory-answer')
    if (!item || selected === null || !submitTheory(item,Number(selected))) return
    const {question} = item, correct = item.answer === question.correct
    const day = reviewDay(), prior = reviews.get(question.id)
    if (prior) scheduledItems.add(item)
    const updateSchedule = (scheduled: TheoryReview | undefined) => {
      if (scheduled) reviews.set(question.id,scheduled)
      else reviews.delete(question.id)
    }
    updateSchedule(nextTheoryReview(question.id,prior,correct,day))
    if (correct) passed.add(theoryPassKey(question.id))
    saved = saved.then(async () => {
      const committed = await saveTheoryAnswer(question.id,correct,day)
      if (!unsaved && round.includes(item)) {
        updateSchedule(committed)
        if (round[reviewIndex ?? index] === item) showAnswerSchedule(item)
        else if (!scores.hidden) showSchedule()
      }
    }).catch(() => {
      unsaved = true
      el('theory-storage').hidden = false
    })
    showFeedback(item)
  })
  function offerDrive(question:TheoryQuestion, language:LessonLanguage, practice?:ExamPractice) {
    const prefix = practice ? 'te-review' : 'theory'
    const goal = el(prefix+'-drive-goal'), drive = button(prefix+'-drive')
    const suggestion = recommendedTheoryDrive(question,preferredLanguage())
    goal.lang = question.kind === 'text' ? language : preferredLanguage()
    goal.textContent = suggestion.goal
    const unavailable = el(prefix+'-drive-unavailable')
    const playable = canRender()
    drive.hidden = !playable
    unavailable.hidden = playable
    const title = document.createElement(playable ? 'span' : 'strong')
    title.textContent = driveTitle(suggestion.id,preferredLanguage())
    title.lang = title.textContent === driveTitle(suggestion.id) ? 'fi' : preferredLanguage()
    if (!playable) {
      unavailable.replaceChildren(title,' · '+copy().driveUnavailable)
      drive.onclick = null
      return
    }
    drive.replaceChildren(copy().drive + ' · ',title)
    drive.onclick = () => {
      if (practice) practice.leave()
      else {
        hidePanel()
        open.textContent = copy().resume
      }
      openDrive(suggestion)
    }
  }
  function offerReport(id:string, question:TheoryQuestion, contentLanguage:LessonLanguage) {
    const report = button(id)
    report.textContent = issueReportText[preferredLanguage()].question
    report.onclick = () => {
      pause()
      reportQuestion({
        id: question.id, kind: question.kind, contentLanguage, prompt: question.prompt,
        expectedAnswer: choices(question)[question.correct], explanation: theoryExplanation(question,contentLanguage),
        citation: theoryCitation(question,contentLanguage),
        clip: question.kind === 'risk' ? question.scene.clip : undefined,
        comparison: question.kind === 'picture' ? question.comparison?.reference.id : undefined,
      })
    }
  }
  function showFeedback(item:TheoryItem) {
    const {question,language} = localizedTheoryQuestion(item.question,preferredLanguage())
    const correct = item.answer === question.correct
    options.disabled = submit.hidden = true
    feedback.hidden = false
    next.hidden = reviewIndex !== undefined
    showAnswerSchedule(item)
    if (reviewIndex === undefined) {
      const answer = document.createElement('span')
      answer.lang = question.kind === 'picture' ? preferredLanguage() : language
      answer.textContent = choices(question)[question.correct]
      el('theory-verdict').replaceChildren(correct ? copy().correct : copy().correction,answer)
    } else {
      // The list above already identifies the correct choice in its original position.
      el('theory-verdict').textContent = correct ? copy().right : copy().wrong
    }
    el('theory-reason').lang = language
    el('theory-reason').textContent = theoryExplanation(question,language)
    const law = el('theory-law') as HTMLAnchorElement
    law.lang = language
    const citation = theoryCitation(question,language)
    law.href = citation.url
    law.textContent = citation.title
    offerReport('theory-issue',question,language)
    const reading = el('theory-reading')
    reading.hidden = !question.reading
    if (question.reading) {
      const link = reading.querySelector('a')!
      link.lang = 'fi'
      link.href = question.reading.url
      link.textContent = question.reading.title
    }
    el('theory-recommendation').hidden = correct
    if (!correct) offerDrive(question,language)
    next.textContent = index+1 === round.length ? copy().result : shared().next
    if (reviewIndex === undefined) focusVerdict()
  }
  function focusVerdict() {
    const verdict = el('theory-verdict')
    verdict.focus()
    verdict.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  next.addEventListener('click',() => {
    if (round[index]?.answer === undefined) return
    index++
    if (index < round.length) { showQuestion(); return }
    showRoundResult()
  })
  function reviewAnswer(position:number) {
    if (index !== round.length || round[position]?.answer === undefined) return
    reviewIndex = position
    showQuestion()
  }
  previousAnswer.onclick = () => { if (reviewIndex !== undefined) reviewAnswer(reviewIndex-1) }
  nextAnswer.onclick = () => { if (reviewIndex !== undefined) reviewAnswer(reviewIndex+1) }
  backToResult.onclick = () => { if (reviewIndex !== undefined) showRoundResult() }
  function showRoundResult() {
    const returning = reviewIndex
    reviewIndex = undefined
    stopMedia()
    reviewedChoices.hidden = reviewNav.hidden = true
    form.hidden = next.hidden = feedback.hidden = true
    scores.hidden = again.hidden = resultList.hidden = false
    again.textContent = dueOnly ? copy().mixed : copy().again
    const right = (items: TheoryItem[]) => items.filter(item => item.answer === item.question.correct).length
    scores.replaceChildren(...theoryKinds.flatMap(kind => {
      const items = round.filter(item => item.question.kind === kind)
      if (!items.length) return []
      const li = document.createElement('li')
      li.textContent = shared().kinds[kind] + ' · ' + right(items) + '/' + items.length
      return [li]
    }))
    heading.lang = preferredLanguage()
    heading.textContent = right(round) + '/' + round.length + ' ' + shared().scored
    el('theory-counter').textContent = copy().summary
    repeat.hidden = right(round) === round.length
    showSchedule()
    el('theory-round-title').textContent = copy().browse
    resultItems.replaceChildren(...round.map((item,position) => {
      const {question,language} = localizedTheoryQuestion(item.question,preferredLanguage())
      const row = document.createElement('li'), openAnswer = document.createElement('button')
      const label = document.createElement('strong'), status = document.createElement('span')
      const prompt = document.createElement('span')
      const correct = item.answer === question.correct
      openAnswer.type = 'button'
      openAnswer.className = 'secondary'
      openAnswer.dataset.result = correct ? 'right' : 'wrong'
      status.textContent = correct ? copy().right : copy().wrong
      label.append((position+1)+'. '+shared().kinds[question.kind],status)
      prompt.lang = language
      prompt.textContent = question.prompt
      openAnswer.append(label,prompt)
      openAnswer.onclick = () => reviewAnswer(position)
      row.append(openAnswer)
      return row
    }))
    if (returning === undefined) heading.focus()
    else resultItems.querySelectorAll('button')[returning].focus()
  }
  again.addEventListener('click',()=>void freshRound())
  reviewDue.addEventListener('click',()=>void freshRound(true))
  repeat.addEventListener('click',() => begin(round.filter(item => item.answer !== item.question.correct).map(item => item.question)))
  function hidePanel() {
    stopMedia()
    // A drive or hazard clip can return to this exact question. Keep a single
    // resume action until the learner has left the unfinished round.
    openReview.hidden = !!round.length
    panel.hidden = true
    document.body.classList.remove('clips-open','theory-text')
    el('drive-panel').hidden = false
  }
  el('theory-leave').addEventListener('click',() => {
    round = []
    reviewIndex = undefined
    resultList.hidden = reviewedChoices.hidden = reviewNav.hidden = true
    resultItems.replaceChildren()
    hidePanel()
    form.hidden = feedback.hidden = next.hidden = repeat.hidden = again.hidden = scores.hidden = summary.hidden = reviewDue.hidden = true
    el('theory-counter').textContent = ''
    open.textContent = copy().title
    restore()
    launcher.focus()
  })
  function pause() {
    if (!playing) return
    audio.siren()
    playing = false
    redraw()
    play.textContent = position >= frames.length-1 ? mediaCopy().replay : mediaCopy().continueClip
  }
  play.addEventListener('click',() => {
    if (playing) { pause(); return }
    if (position >= frames.length-1) position = 0
    audio.activateSiren(frames[Math.floor(position)])
    playing = true
    play.textContent = mediaCopy().pause
    redraw()
  })
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',() => { if (document.hidden) pause() })
  const exam = createTheoryExam((question,contentLanguage = 'fi',practice) => {
    stopMedia()
    if (question && practice) offerReport('te-review-issue',question,contentLanguage)
    el('te-review-practice').hidden = !practice
    if (question && practice) offerDrive(question,contentLanguage,practice)
    if (question && question.kind !== 'text') void scene(question,contentLanguage,practice)
  },restore,(items,endedAt) => {
    const day = reviewDay(new Date(endedAt))
    const entries = items.filter(item => item.answer !== undefined).map(({question,answer}) => ({
      id:question.id,correct:answer === question.correct,
    }))
    const commit = saved.then(async () => {
      const updates = await saveTheoryAnswers(entries,day)
      for (const {id,correct} of entries) {
        const updated = updates.get(id)
        if (updated) reviews.set(id,updated)
        else reviews.delete(id)
        if (correct) passed.add(theoryPassKey(id))
      }
    })
    saved = commit.catch(() => {})
    return commit
  },preferredLanguage)
  function setLanguage() {
    exam.setLanguage()
    panel.lang = open.lang = openReview.lang = preferredLanguage()
    openReview.textContent = copy().reviewTitle
    reviewDue.textContent = copy().reviewNow
    panel.setAttribute('aria-label',copy().title)
    open.textContent = round.length ? copy().resume : copy().title
    options.querySelector('legend')!.textContent = shared().choose
    submit.textContent = copy().check
    timedClip.textContent = examClip.textContent = copy().timedClip
    repeat.textContent = copy().retry
    previousAnswer.textContent = shared().previous
    nextAnswer.textContent = shared().next
    backToResult.textContent = shared().backToResult
    again.textContent = copy().again
    el('theory-leave').textContent = shared().leave
    el('theory-storage').textContent = copy().storage
  }
  setLanguage()
  return {
    openPractice, openExam: exam.openExam,
    setLanguage,
    exportExam: exam.exportAttempt,
    restoreExam: exam.restoreAttempt,
    get active() { return !panel.hidden || exam.active },
    get frame() { return frames[Math.floor(position)] },
    get playing() { return playing },
    get pitch() { return pitches[Math.floor(position)] },
    get version() { return version },
    advance(elapsed: number) {
      if (!playing) return
      position = Math.min(position + elapsed*HZ,frames.length-1)
      if (position >= frames.length-1) pause()
      else audio.siren(frames[Math.floor(position)])
      redraw()
    },
  }
}
