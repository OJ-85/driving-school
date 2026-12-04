import { kindNames, theoryBank, theoryCitation, type TheoryQuestion } from '../content/theory'
import { theoryPictureUrl } from '../content/theory-pictures'
import { clipFrames, hazardClips } from '../learning/hazard-clips'
import { theoryExamText } from '../content/theory-exam-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { createTheoryExam } from './theory-exam'
import { showTheoryAnswers } from './theory-answers'
import { readTheoryProgress, saveTheoryAnswer, saveTheoryAnswers } from '../learning/progress'
import { answers, recommendedTheoryDrive, submitTheory, theoryKinds, theoryRound, type TheoryDrive, type TheoryItem } from '../learning/theory'
import { nextTheoryReview, reviewDay, reviewDateLabel, theoryPassKey, type TheoryReview } from '../learning/theory-review'
import { prepareCollisions } from '../sim/collisions'
import { needsCollisionEngine, supportedReplayVersion, type Session } from '../sim/replay'
import type { SirenPlayback } from './drive-audio'
import { HZ } from '../sim/vehicle'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement

async function loadPicture(id:string, description:string) {
  const image = new Image(800,600)
  image.alt = description
  image.src = theoryPictureUrl(id)
  await image.decode()
  return image
}

function captionedPicture(image:HTMLImageElement, label:string) {
  const figure = document.createElement('figure'), caption = document.createElement('figcaption')
  caption.textContent = label
  figure.append(caption, image)
  return figure
}

export function createTheoryPractice(redraw: () => void, restore: () => void, canRender: () => boolean,
  driveTitle: (id:string) => string, openDrive: (suggestion:TheoryDrive) => void, audio: SirenPlayback, preferredLanguage: () => LessonLanguage) {
  const panel = el('theory-panel'), heading = el('theory-question'), feedback = el('theory-feedback')
  const description = el('theory-description') as HTMLDetailsElement
  const picture = el('theory-picture')
  const form = el('theory-form') as HTMLFormElement, options = el('theory-answers') as HTMLFieldSetElement
  const play = button('theory-play'), submit = button('theory-submit'), next = button('theory-next')
  const again = button('theory-new'), repeat = button('theory-repeat'), scores = el('theory-scores')
  const mediaStatus = el('theory-media-status'), summary = el('theory-review-summary')
  let passed = new Set<string>(), reviews = new Map<string,TheoryReview>()
  let saved = Promise.resolve(), unsaved = false
  const open = button('open-theory'), drive = button('theory-drive')
  let round: TheoryItem[] = [], index = 0, generation = 0
  let frames: Session[] = [], position = 0, version = 1, playing = false

  let mediaLanguage: LessonLanguage = 'fi'
  const mediaCopy = () => theoryExamText[mediaLanguage]

  function stopMedia() {
    generation++
    if (playing) audio.siren()
    playing = false
    frames = []
    position = 0
    description.open = false
    picture.replaceChildren()
    picture.hidden = description.hidden = play.hidden = mediaStatus.hidden = true
    document.body.classList.add('theory-text')
  }

  async function scene(question: Exclude<TheoryQuestion,{kind:'text'}>, language:LessonLanguage = 'fi') {
    mediaLanguage = language
    el('theory-media').lang = language
    description.querySelector('summary')!.textContent = mediaCopy().description
    description.querySelector('p')!.lang = picture.lang = 'fi'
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
          loadPicture(question.id, question.scene.description),
          comparison && loadPicture(comparison.reference.id, comparison.reference.description),
        ])
        if (current !== generation) return
        if (comparison && reference) {
          picture.replaceChildren(captionedPicture(image, comparison.primaryLabel),
            captionedPicture(reference, comparison.referenceLabel))
        } else picture.replaceChildren(image)
        picture.hidden = false
        mediaStatus.hidden = true
        return
      }
      const clip = hazardClips.find(entry => entry.id === question.scene.clip)
      if (!canRender() || !clip || !supportedReplayVersion(clip.version)) throw Error()
      if (needsCollisionEngine(clip.version)) await prepareCollisions()
      if (current !== generation) return
      frames = clipFrames(clip)
      position = 0
      if (!frames[position]) throw Error()
      version = clip.version
      document.body.classList.remove('theory-text')
      mediaStatus.hidden = true
      play.hidden = false
      play.textContent = mediaCopy().play
      redraw()
    } catch {
      if (current !== generation) return
      description.open = true
      mediaStatus.textContent = (question.kind === 'picture' ? mediaCopy().imageError : mediaCopy().clipError) + ' ' + mediaCopy().fallback
    }
  }

  function showQuestion() {
    stopMedia()
    const {question} = round[index]
    form.hidden = false
    feedback.hidden = next.hidden = repeat.hidden = again.hidden = scores.hidden = summary.hidden = true
    const review = reviews.get(question.id)
    const due = review && review.dueDay <= reviewDay()
    el('theory-counter').textContent = kindNames[question.kind] + ' · ' + (index+1) + '/' + round.length + (due ? ' · Välikertaus' : '')
    heading.textContent = question.prompt
    showTheoryAnswers(options,round[index],'theory-answer')
    options.disabled = submit.hidden = false
    submit.disabled = true
    if (question.kind !== 'text') void scene(question)
    heading.focus()
  }
  function showSchedule() {
    const day = reviewDay()
    const active = theoryBank.flatMap(q => reviews.get(q.id) ?? [])
    summary.hidden = !active.length
    if (!active.length) return
    const due = active.filter(review => review.dueDay <= day).length
    summary.textContent = due ? 'Kerrattavissa nyt: ' + due + ' kpl.'
      : 'Seuraava välikertaus ' + reviewDateLabel(Math.min(...active.map(review => review.dueDay))) + '.'
  }
  function begin(retryPool?: TheoryQuestion[]) {
    round = theoryRound(passed,retryPool ? {pool:retryPool} : {reviews})
    index = 0
    if (round.length) { showQuestion(); return }
    stopMedia()
    form.hidden = feedback.hidden = next.hidden = repeat.hidden = scores.hidden = true
    again.hidden = false
    el('theory-counter').textContent = 'Välikertaus'
    heading.textContent = 'Tämän päivän kysymykset on tehty'
    showSchedule()
    heading.focus()
  }
  async function freshRound() {
    const request = ++generation
    again.disabled = true
    try {
      await saved
      if (!unsaved) {
        const progress = await readTheoryProgress()
        if (generation !== request) return
        passed = progress.passed
        reviews = progress.reviews
      }
    } catch { el('theory-storage').hidden = false }
    finally { again.disabled = false }
    if (generation === request) begin()
  }
  open.addEventListener('click',() => {
    panel.hidden = false
    el('drive-panel').hidden = true
    document.body.classList.add('clips-open','theory-text')
    if (round.length) {
      // The learner is returning from a suggested drive. Keep the submitted answer and its feedback.
      const {question} = round[index]
      if (question.kind !== 'text') void scene(question)
      el('theory-verdict').focus()
      return
    }
    heading.textContent = 'Teoriaharjoitus'
    heading.focus()
    void freshRound()
  })
  options.addEventListener('change',() => { submit.disabled = false })
  form.addEventListener('submit',event => {
    event.preventDefault()
    const item = round[index], selected = new FormData(form).get('theory-answer')
    if (!item || selected === null || !submitTheory(item,Number(selected))) return
    const {question} = item, correct = item.answer === question.correct
    const day = reviewDay(), prior = reviews.get(question.id)
    const showAnswerSchedule = (scheduled: TheoryReview | undefined) => {
      if (scheduled) reviews.set(question.id,scheduled)
      else reviews.delete(question.id)
      const schedule = el('theory-schedule')
      schedule.hidden = !scheduled && !prior
      schedule.textContent = scheduled ? 'Seuraava välikertaus ' + reviewDateLabel(scheduled.dueDay) + '.'
        : prior ? 'Välikertaus suoritettu.' : ''
    }
    showAnswerSchedule(nextTheoryReview(question.id,prior,correct,day))
    if (correct) passed.add(theoryPassKey(question.id))
    saved = saved.then(async () => {
      const committed = await saveTheoryAnswer(question.id,correct,day)
      if (!unsaved && round[index] === item) showAnswerSchedule(committed)
    }).catch(() => {
      unsaved = true
      el('theory-storage').hidden = false
    })
    options.disabled = submit.hidden = true
    feedback.hidden = next.hidden = false
    el('theory-verdict').textContent = (correct ? 'Oikein. ' : 'Oikea vastaus on: ') + answers(question)[question.correct]
    el('theory-reason').textContent = question.explanation
    const law = el('theory-law') as HTMLAnchorElement
    const citation = theoryCitation(question)
    law.href = citation.url
    law.textContent = citation.title
    const reading = el('theory-reading')
    reading.hidden = !question.reading
    if (question.reading) {
      const link = reading.querySelector('a')!
      link.href = question.reading.url
      link.textContent = question.reading.title
    }
    el('theory-recommendation').hidden = correct
    if (!correct) {
      const suggestion = recommendedTheoryDrive(question)
      el('theory-drive-goal').textContent = suggestion.goal
      drive.textContent = 'Avaa ajoharjoitus · ' + driveTitle(suggestion.id)
    }
    next.textContent = index+1 === round.length ? 'Näytä kierroksen tulos' : 'Seuraava kysymys'
    el('theory-verdict').focus()
  })
  next.addEventListener('click',() => {
    if (round[index]?.answer === undefined) return
    index++
    if (index < round.length) { showQuestion(); return }
    stopMedia()
    form.hidden = next.hidden = feedback.hidden = true
    scores.hidden = again.hidden = false
    const right = (items: TheoryItem[]) => items.filter(item => item.answer === item.question.correct).length
    scores.replaceChildren(...theoryKinds.flatMap(kind => {
      const items = round.filter(item => item.question.kind === kind)
      if (!items.length) return []
      const li = document.createElement('li')
      li.textContent = kindNames[kind] + ' · ' + right(items) + '/' + items.length
      return [li]
    }))
    heading.textContent = right(round) + '/' + round.length + ' oikein'
    el('theory-counter').textContent = 'Kierroksen tulos'
    repeat.hidden = right(round) === round.length
    showSchedule()
    heading.focus()
  })
  again.addEventListener('click',freshRound)
  repeat.addEventListener('click',() => begin(round.filter(item => item.answer !== item.question.correct).map(item => item.question)))
  function hidePanel() {
    stopMedia()
    panel.hidden = true
    document.body.classList.remove('clips-open','theory-text')
    el('drive-panel').hidden = false
  }
  drive.addEventListener('click',() => {
    const item = round[index]
    if (!item || item.answer === undefined || item.answer === item.question.correct) return
    hidePanel()
    open.textContent = 'Jatka teoriaharjoitusta'
    openDrive(recommendedTheoryDrive(item.question))
  })
  el('theory-leave').addEventListener('click',() => {
    hidePanel()
    form.hidden = feedback.hidden = next.hidden = repeat.hidden = again.hidden = scores.hidden = summary.hidden = true
    el('theory-counter').textContent = ''
    round = []
    open.textContent = 'Teoriaharjoitus'
    restore()
    open.focus()
  })
  function pause() {
    if (!playing) return
    audio.siren()
    playing = false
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
  const exam = createTheoryExam(question => {
    stopMedia()
    if (question && question.kind !== 'text') void scene(question,preferredLanguage())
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
  return {
    setExamLanguage:exam.setLanguage,
    get active() { return !panel.hidden || exam.active },
    get frame() { return frames[Math.floor(position)] },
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
