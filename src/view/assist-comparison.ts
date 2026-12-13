import { advanceSession, startRecording, type Recording } from '../sim/replay'
import { HZ } from '../sim/vehicle'
import type { LessonLanguage } from '../content/lesson-translations'
import { riskCourseText } from '../content/risk-course-text'

export function compareAssists(record: Recording, language: LessonLanguage = 'fi') {
  const copy = riskCourseText[language]
  const rows = []
  for (const abs of [true,false]) for (const esc of [true,false]) {
    let state = startRecording({...record,assists:{abs,esc}})
    for (const input of record.inputs) {
      if (state.outcome !== 'driving') break
      state = advanceSession(state,input,record.version)
    }
    if (state.world !== 'course' || !state.assists) throw Error('Ajoavustimien vertailurata puuttuu.')
    const {lockTicks,maxSlip} = state.assists
    const result = state.outcome === 'finished' ? copy.finished : state.outcome === 'collision' ?
      (state.contact === 'cone' ? copy.cone : copy.edge) : state.outcome === 'off-route' ? copy.missed :
      state.outcome === 'timeout' ? copy.timeout : copy.incomplete
    rows.push({abs,esc,lockTicks,maxSlip,tick:state.tick,result,selected:abs === record.assists?.abs && esc === record.assists?.esc})
  }
  return rows
}

export function showAssistComparison(record: Recording | undefined, language: LessonLanguage) {
  const section = document.getElementById('assist-comparison')!
  section.hidden = !record
  if (!record) return
  const copy = riskCourseText[language]
  section.lang = language
  section.querySelector('h3')!.textContent = copy.heading
  section.querySelector('p')!.textContent = copy.note
  section.querySelectorAll('thead th').forEach((cell,i) => { cell.textContent = copy.columns[i] })
  const body = section.querySelector('tbody')!
  body.replaceChildren()
  const seconds = (tick:number) => (tick/HZ).toLocaleString(language,{maximumFractionDigits:2})+' s'
  for (const row of compareAssists(record, language)) {
    const tr = body.insertRow(), label = document.createElement('th')
    label.scope = 'row'
    label.textContent = 'ABS '+(row.abs ? copy.on : copy.off)+', ESC '+(row.esc ? copy.on : copy.off)
    if (row.selected) {
      label.textContent += ' ('+copy.own+')'
      tr.dataset.selected = ''
    }
    tr.append(label)
    tr.insertCell().textContent = seconds(row.lockTicks)
    tr.insertCell().textContent = (row.maxSlip*180/Math.PI).toLocaleString(language,{maximumFractionDigits:1})+'°'
    tr.insertCell().textContent = row.result+' · '+seconds(row.tick)
  }
}
