import { signUrl, type SignId } from '../content/traffic-signs'
import type { LessonLanguage } from '../content/lesson-translations'
import { libraryText, signStudyCard } from '../content/sign-library-text'
import { trafficActEditions } from '../content/law-reviews'
import { readProgress, savePassedTask } from '../learning/progress'
import { answerLabel, signPassKey, signReference, signRound, type SignQuestion } from '../learning/sign-practice'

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
  const repeat = button('sign-repeat'), again = button('sign-new')
  const passed = new Set<string>()
  let questions: SignQuestion[] = [], index = 0

  let loading = false
  const copy = () => libraryText[language()]
  function updateMastery() {
    const ids = pool(), count = ids.filter(id => passed.has(signPassKey(id))).length
    start.disabled = loading || ids.length === 0
    el('sign-mastery').textContent = ids.length ? copy().progress(count, ids.length) : copy().empty
  }
  async function readMastery() {
    loading = true
    start.disabled = true
    try { for (const key of await readProgress()) passed.add(key) }
    catch { el('sign-storage').hidden = false }
    finally { loading = false; updateMastery() }
  }
  function focusQuestion() {
    heading.focus({preventScroll:true})
    el('sign-counter').scrollIntoView({block:'start',behavior:'instant'})
  }
  function showQuestion() {
    const question = questions[index]
    form.hidden = false
    feedback.hidden = next.hidden = repeat.hidden = again.hidden = true
    el('sign-counter').textContent = copy().counter + ' ' + (index+1) + '/' + questions.length
    const guide = question.id.startsWith('F')
    heading.textContent = guide ? copy().guide : copy().question
    const image = new Image(144,144)
    if (guide && parseInt(question.id.slice(1),10) <= 27) image.className = 'guide-board'

    image.lang = language()
    image.alt = signStudyCard(question.id, language()).alt
    // Let the description wrap instead of clipping it inside a broken image.
    image.onerror = () => { image.replaceWith(image.alt) }
    image.src = signUrl(question.id)
    picture.replaceChildren(image)
    heading.setAttribute('aria-describedby', picture.id)
    const legend = document.createElement('legend')
    legend.textContent = copy().choose
    options.replaceChildren(legend,...question.choices.map(id => {
      const row = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = 'sign-answer'
      radio.value = id
      radio.required = true
      row.append(radio,document.createTextNode(answerLabel(id, language())))
      return row
    }))
    options.disabled = false
    submit.hidden = false
    submit.disabled = true
    focusQuestion()
  }
  function begin(ids: SignId[]) {
    questions = signRound(ids,passed,Math.random,language())
    index = 0
    catalog.hidden = true
    panel.hidden = false
    showQuestion()
  }
  start.addEventListener('click',() => begin(pool()))
  again.addEventListener('click',() => begin(pool()))
  repeat.addEventListener('click',() => begin(questions.filter(q => q.answer !== q.id).map(q => q.id)))
  options.addEventListener('change',() => { submit.disabled = false })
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

    el('sign-explanation').lang = language()
    el('sign-explanation').textContent = signStudyCard(question.id, language()).explanation
    const source = el('sign-source') as HTMLAnchorElement
    source.textContent = signReference(question.id, language())
    signSource(source, language())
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
  el('sign-back').addEventListener('click',() => { browse(); start.focus() })
  dialog.addEventListener('close',browse)
  return {updateMastery,readMastery}
}
