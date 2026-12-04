import { signUrl, type SignId } from '../content/traffic-signs'
import { readProgress, savePassedTask } from '../learning/progress'
import { answerLabel, signCards, signIds, signPassKey, signReference, signRound, type SignQuestion } from '../learning/sign-practice'

export function createSignPractice(dialog: HTMLDialogElement, group: HTMLSelectElement) {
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

  const pool = () => signIds.filter(id => id.startsWith(group.value))
  function updateMastery() {
    const ids = pool(), count = ids.filter(id => passed.has(signPassKey(id))).length
    el('sign-mastery').textContent = 'Tunnistettu ' + count + '/' + ids.length + ' merkkiä'
  }
  async function readMastery() {
    start.disabled = true
    try { for (const key of await readProgress()) passed.add(key) }
    catch { el('sign-storage').hidden = false }
    finally { start.disabled = false; updateMastery() }
  }
  function showQuestion() {
    const question = questions[index]
    form.hidden = false
    feedback.hidden = next.hidden = repeat.hidden = again.hidden = true
    el('sign-counter').textContent = 'Merkki ' + (index+1) + '/' + questions.length
    const guide = question.id.startsWith('F')
    heading.textContent = guide ? 'Mitä tämä opastusmerkki kertoo?' : 'Mitä liikennemerkki tarkoittaa?'
    const image = new Image(144,144)
    if (guide && parseInt(question.id.slice(1),10) <= 27) image.className = 'guide-board'
    image.alt = signCards[question.id].alt
    image.src = signUrl(question.id)
    picture.replaceChildren(image)
    const legend = document.createElement('legend')
    legend.textContent = 'Valitse yksi vastaus'
    options.replaceChildren(legend,...question.choices.map(id => {
      const row = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = 'sign-answer'
      radio.value = id
      radio.required = true
      row.append(radio,document.createTextNode(answerLabel(id)))
      return row
    }))
    options.disabled = false
    submit.hidden = false
    submit.disabled = true
    heading.focus()
  }
  function begin(ids: SignId[]) {
    questions = signRound(ids,passed)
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
    next.textContent = index+1 === questions.length ? 'Näytä kierroksen tulos' : 'Seuraava merkki'
    verdict.textContent = correct ? 'Oikein. ' + answerLabel(question.id) + '.' : 'Oikea vastaus on ”' + answerLabel(question.id) + '”.'
    el('sign-explanation').textContent = signCards[question.id].explanation
    el('sign-source').textContent = signReference(question.id)
    verdict.focus()
  })
  next.addEventListener('click',() => {
    index++
    if (index < questions.length) { showQuestion(); return }
    const correct = questions.filter(q => q.answer === q.id).length
    el('sign-counter').textContent = 'Kierroksen tulos'
    heading.textContent = correct + '/' + questions.length + ' oikein'
    form.hidden = feedback.hidden = next.hidden = true
    repeat.hidden = correct === questions.length
    again.hidden = false
    heading.focus()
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
