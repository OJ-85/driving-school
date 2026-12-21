import { signUrl, type SignId } from '../content/traffic-signs'
import type { LessonLanguage } from '../content/lesson-translations'
import { libraryText, signStudyCard } from '../content/sign-library-text'
import { trafficActEditions } from '../content/law-reviews'
import { readProgress, savePassedTask } from '../learning/progress'
import { answerLabel, retrySigns, signPassKey, signReference, signRound, type SignQuestion } from '../learning/sign-practice'

export function signSource(link: HTMLAnchorElement, language: LessonLanguage) {
  const act = trafficActEditions[language]
  link.href = act.url
  link.hreflang = act.language
}

export function createSignPractice(dialog: HTMLDialogElement, pool: () => SignId[], language: () => LessonLanguage) {
  const el = (id: string) => dialog.querySelector<HTMLElement>('#'+id)!
  const button = (id: string) => dialog.querySelector<HTMLButtonElement>('#'+id)!
  const catalog = el('sign-catalog'), panel = el('sign-practice'), picture = el('sign-picture')
  const heading = el('sign-question'), verdict = el('sign-verdict'), feedback = el('sign-feedback')
  const form = dialog.querySelector<HTMLFormElement>('#sign-answer-form')!
  const options = dialog.querySelector<HTMLFieldSetElement>('#sign-answers')!
  const start = button('sign-start'), submit = button('sign-submit'), next = button('sign-next')
  const find = button('sign-find')
  let launcher = start
  const repeat = button('sign-repeat'), again = button('sign-new')
  const passed = new Set<string>()
  let questions: SignQuestion[] = [], index = 0

  let loading = false
  const copy = () => libraryText[language()]
  function updateMastery() {
    const ids = pool(), count = ids.filter(id => passed.has(signPassKey(id))).length
    find.disabled = start.disabled = loading || ids.length === 0
    el('sign-mastery').textContent = ids.length ? copy().progress(count, ids.length) : copy().empty
  }
  async function readMastery() {
    loading = true
    find.disabled = start.disabled = true
    try { for (const key of await readProgress()) passed.add(key) }
    catch { el('sign-storage').hidden = false }
    finally { loading = false; updateMastery() }
  }
  function focusQuestion() {
    heading.focus({preventScroll:true})
    el('sign-counter').scrollIntoView({block:'start',behavior:'instant'})
  }
  function signImage(id: SignId) {
    const image = new Image(144,144)
    if (id.startsWith('F') && parseInt(id.slice(1),10) <= 27) image.className = 'guide-board'
    image.lang = language()
    image.alt = signStudyCard(id, language()).alt
    // Let the description wrap instead of clipping it inside a broken image.
    image.onerror = () => { image.replaceWith(image.alt) }
    image.src = signUrl(id)
    return image
  }
  function showQuestion() {
    const question = questions[index], pictures = launcher === find
    form.hidden = false
    feedback.hidden = next.hidden = repeat.hidden = again.hidden = true
    el('sign-counter').textContent = copy().counter + ' ' + (index+1) + '/' + questions.length
    form.classList.toggle('picture-choices',pictures)
    picture.hidden = pictures
    if (pictures) {
      heading.textContent = answerLabel(question.id,language())
      heading.removeAttribute('aria-describedby')
      options.setAttribute('aria-describedby',heading.id)
      picture.replaceChildren()
    } else {
      heading.textContent = question.id.startsWith('F') ? copy().guide : copy().question
      heading.setAttribute('aria-describedby',picture.id)
      options.removeAttribute('aria-describedby')
      picture.replaceChildren(signImage(question.id))
    }
    const legend = document.createElement('legend')
    legend.textContent = pictures ? copy().pickImage : copy().choose
    options.replaceChildren(legend,...question.choices.map(id => {
      const row = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = 'sign-answer'
      radio.value = id
      radio.required = true
      row.append(radio,pictures ? signImage(id) : answerLabel(id, language()))
      return row
    }))
    options.disabled = false
    submit.hidden = false
    submit.disabled = true
    focusQuestion()
  }
  function begin(round: SignQuestion[]) {
    questions = round
    index = 0
    catalog.hidden = true
    panel.hidden = false
    showQuestion()
  }
  function newRound() { begin(signRound(pool(),passed,Math.random,language())) }
  for (const control of [start,find]) control.addEventListener('click',() => {
    launcher = control
    newRound()
  })
  again.addEventListener('click',newRound)
  repeat.addEventListener('click',() => begin(retrySigns(questions,language())))
  options.addEventListener('change',() => { submit.disabled = false })
  function explain(id: SignId, prefix: string) {
    const explanation = el(prefix+'-explanation')
    explanation.lang = language()
    explanation.textContent = signStudyCard(id, language()).explanation
    const source = el(prefix+'-source') as HTMLAnchorElement
    source.textContent = signReference(id, language())
    signSource(source, language())
  }
  form.addEventListener('submit',event => {
    event.preventDefault()
    const question = questions[index]
    const choice = new FormData(form).get('sign-answer')
    const answer = question?.choices.find(id => id === choice)
    if (!answer || question.answer !== undefined) return
    question.answer = answer
    const correct = answer === question.id
    if (correct) {
      const key = signPassKey(question.id)
      passed.add(key)
      updateMastery()
      void savePassedTask(key).catch(() => { el('sign-storage').hidden = false })
    }
    options.disabled = true
    options.querySelectorAll('input').forEach(radio => {
      radio.parentElement!.classList.toggle('correct',radio.value === question.id)
    })
    submit.hidden = true
    feedback.hidden = next.hidden = false
    next.textContent = index+1 === questions.length ? copy().result : copy().next
    const label = answerLabel(question.id, language())
    verdict.textContent = correct ? copy().correct + label + '.' : copy().answer + label + '.'

    explain(question.id,'sign')
    el('sign-chosen').hidden = correct
    el('sign-correct-picture').replaceChildren()
    if (!correct) {
      el('sign-correct-picture').append(signImage(question.id))
      el('sign-choice-title').textContent = copy().chosen + ' · ' + answerLabel(answer,language())
      el('sign-choice-picture').replaceChildren(signImage(answer))
      explain(answer,'sign-choice')
    }
    verdict.focus({preventScroll:true})
    verdict.scrollIntoView({block:'start',behavior:'instant'})
  })
  next.addEventListener('click',() => {
    index++
    if (index < questions.length) { showQuestion(); return }
    const correct = questions.filter(q => q.answer === q.id).length
    el('sign-counter').textContent = copy().summary
    heading.removeAttribute('aria-describedby')
    heading.textContent = correct + '/' + questions.length + ' ' + copy().score
    form.hidden = feedback.hidden = next.hidden = true
    repeat.hidden = correct === questions.length
    again.hidden = false
    focusQuestion()
  })
  function browse() {
    panel.hidden = true
    catalog.hidden = false
    picture.replaceChildren()
    questions = []
    updateMastery()
  }
  el('sign-back').addEventListener('click',() => { browse(); launcher.focus() })
  dialog.addEventListener('close',browse)
  return {updateMastery,readMastery}
}
