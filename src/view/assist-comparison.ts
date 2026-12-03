import { advanceSession, startRecording, type Recording } from '../sim/replay'
import { HZ } from '../sim/vehicle'

export function compareAssists(record: Recording) {
  const rows = []
  for (const abs of [true,false]) for (const esc of [true,false]) {
    let state = startRecording({...record,assists:{abs,esc}})
    for (const input of record.inputs) {
      if (state.outcome !== 'driving') break
      state = advanceSession(state,input,record.version)
    }
    if (state.world !== 'course' || !state.assists) throw Error('Ajoavustimien vertailurata puuttuu.')
    const {lockTicks,maxSlip} = state.assists
    const result = state.outcome === 'finished' ? 'Rata suoritettu' : state.outcome === 'collision' ?
      (state.contact === 'cone' ? 'Kartio-osuma' : 'Osuma reunaan') : state.outcome === 'off-route' ? 'Portti jäi väliin' :
      state.outcome === 'timeout' ? 'Aika päättyi' : 'Ajo kesken tallenteen lopussa'
    rows.push({abs,esc,lockTicks,maxSlip,tick:state.tick,result,selected:abs === record.assists?.abs && esc === record.assists?.esc})
  }
  return rows
}

export function showAssistComparison(record?: Recording) {
  const section = document.getElementById('assist-comparison')!
  section.hidden = !record
  if (!record) return
  const body = section.querySelector('tbody')!
  body.replaceChildren()
  const seconds = (tick:number) => (tick/HZ).toLocaleString('fi',{maximumFractionDigits:2})+' s'
  for (const row of compareAssists(record)) {
    const tr = body.insertRow(), label = document.createElement('th')
    label.scope = 'row'
    label.textContent = 'ABS '+(row.abs ? 'päällä' : 'pois')+', ESC '+(row.esc ? 'päällä' : 'pois')
    if (row.selected) {
      label.textContent += ' (oma ajo)'
      tr.dataset.selected = ''
    }
    tr.append(label)
    tr.insertCell().textContent = seconds(row.lockTicks)
    tr.insertCell().textContent = (row.maxSlip*180/Math.PI).toLocaleString('fi',{maximumFractionDigits:1})+'°'
    tr.insertCell().textContent = row.result+' · '+seconds(row.tick)
  }
}
