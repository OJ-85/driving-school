import { answers, type TheoryItem } from '../learning/theory'

export function showTheoryAnswers(options: HTMLFieldSetElement, {question,order,answer}: TheoryItem, name: string) {
  const legend = options.querySelector('legend')!
  options.replaceChildren(legend,...order.map(i => {
    const row = document.createElement('label'), radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = name
    radio.value = String(i)
    radio.checked = i === answer
    radio.required = true
    row.append(radio,document.createTextNode(answers(question)[i]))
    return row
  }))
}
