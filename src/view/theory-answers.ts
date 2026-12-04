import { answers, type TheoryItem } from '../learning/theory'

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
