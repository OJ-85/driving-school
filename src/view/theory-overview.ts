import { localizedTheoryQuestion } from '../content/theory'
import { theoryExamText } from '../content/theory-exam-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { theoryKinds, type TheoryItem } from '../learning/theory'

const symbols = {right:'✓', wrong:'×', skipped:'–'}

export function outcome(item:TheoryItem) {
  return item.answer === undefined ? 'skipped' : item.answer === item.question.correct ? 'right' : 'wrong'
}

function symbol(result:keyof typeof symbols) {
  const icon = document.createElement('b')
  icon.setAttribute('aria-hidden','true')
  icon.textContent = symbols[result]
  return icon
}

// One Tab stop per section. Measure the actual row so arrow keys keep working
// after resizing the page, rotating the device or zooming in.
function sectionKeys(buttons:HTMLButtonElement[]) {
  buttons.forEach((button,index)=>{
    button.tabIndex = index ? -1 : 0
    button.onfocus = () => {
      for (const other of buttons) other.tabIndex = other === button ? 0 : -1
    }
    button.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      let target = index
      switch (event.key) {
        case 'Home': target = 0; break
        case 'End': target = buttons.length-1; break
        case 'ArrowLeft': target--; break
        case 'ArrowRight': target++; break
        case 'ArrowUp':
        case 'ArrowDown': {
          const columns = buttons.findIndex(other=>other.offsetTop !== buttons[0].offsetTop)
          if (columns > 0) target += event.key === 'ArrowUp' ? -columns : columns
          break
        }
        default: return
      }
      event.preventDefault()
      buttons[target]?.focus()
    }
  })
}

export function showTheoryOverview(items:TheoryItem[], language:LessonLanguage, open:(index:number)=>void) {
  const copy = theoryExamText[language]
  document.getElementById('te-key')!.replaceChildren(...(['right','wrong','skipped'] as const).map(result=>{
    const row = document.createElement('li'), icon = symbol(result)
    icon.dataset.result = result
    row.append(icon,copy.outcomes[result])
    return row
  }))
  const sections = document.getElementById('te-overview-sections')!
  sections.replaceChildren(...theoryKinds.flatMap(kind=>{
    const heading = document.createElement('h2'), toolbar = document.createElement('div')
    heading.id = 'te-overview-'+kind
    heading.textContent = copy.kinds[kind]
    toolbar.setAttribute('role','toolbar')
    toolbar.setAttribute('aria-labelledby',heading.id)
    toolbar.setAttribute('aria-describedby','te-overview-help')
    const buttons = items.flatMap((item,index)=>{
      if (item.question.kind !== kind) return []
      const button = document.createElement('button')
      const result = outcome(item)
      const {question} = localizedTheoryQuestion(item.question,language)
      button.type = 'button'
      button.dataset.index = String(index)
      button.dataset.result = result
      button.append(String(index+1),symbol(result))
      button.title = copy.outcomes[result]+' · '+question.prompt
      button.setAttribute('aria-label',copy.reviewQuestion+' '+(index+1)+' · '+button.title)
      button.onclick = () => open(index)
      return [button]
    })
    sectionKeys(buttons)
    toolbar.append(...buttons)
    return [heading,toolbar]
  }))
}
