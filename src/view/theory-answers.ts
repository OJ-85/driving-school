import { answers, type TheoryItem } from '../learning/theory'

/** Reuse the submitted order and indices even when the learner changes language. */
export function showReviewedAnswers(list:HTMLElement, item:TheoryItem, labels:readonly string[],
  language:string, copy:{correctAnswer:string, yourAnswer:string}) {
  list.replaceChildren(...item.order.map(i=>{
    const row = document.createElement('li'), choice = document.createElement('span')
    if (i === item.question.correct || i === item.answer) {
      row.dataset.answer = i === item.question.correct ? 'correct' : 'learner'
      const label = document.createElement('strong')
      label.textContent = i === item.question.correct ? copy.correctAnswer : copy.yourAnswer
      row.append(label)
    }
    choice.lang = language
    choice.textContent = labels[i]
    row.append(choice)
    return row
  }))
}

export function showTheoryAnswers(options: HTMLFieldSetElement, item: TheoryItem, name: string,
  labels:readonly string[] = answers(item.question), language = 'fi') {
  const {order,answer} = item
  const legend = options.querySelector('legend')!
  options.replaceChildren(legend,...order.map(i => {
    const row = document.createElement('label'), radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = name
    radio.value = String(i)
    radio.checked = i === answer
    radio.required = true
    row.lang = language
    row.append(radio,document.createTextNode(labels[i]))
    return row
  }))
}
