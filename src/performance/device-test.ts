import '../style.css'
import './device.css'
import {drives,type DriveSample} from '../../scripts/gpu-budget'
import {deviceFeedback} from './results'
import {deviceText} from './text'
import {deviceTests,routes,qualities} from './drive'
import {deviceRunner} from './run'

export function openDeviceCheck() {
  const preferred=new URLSearchParams(location.search).get('lang') ?? document.documentElement.lang
  const language=preferred==='sv'||preferred==='en'?preferred:'fi'
  document.documentElement.lang=language
  const t=deviceText[language]
  const by=(id:string)=>document.getElementById(id)!
  const shell=document.createElement('div')
  shell.id='device-test'
  document.title='Ajovuoro · '+t.title
  shell.innerHTML=`
    <header><div class="brand"><i aria-hidden="true"></i>Ajovuoro</div><a href="./">${t.back}</a></header>
    <section id="device-info">
      <h1>${t.title}</h1>
      <p>${t.intro}</p><p>${t.goal}</p>
      <fieldset id="device-choice">
        <legend>${t.choose}</legend>
        <label><input type="radio" name="device-test" value="standard" checked>
          <span>${t.basic}<small>${t.practice}</small></span></label>
        <label><input type="radio" name="device-test" value="exam" id="device-exam">
          <span>${t.exam}<small>${t.meeting}</small></span></label>
      </fieldset>
      <div id="device-result" role="status" tabindex="-1"></div>
      <p class="device-actions"><button id="device-start">${t.start}</button>
      <a id="device-save" hidden>${t.save}</a></p>
      <div id="device-table" hidden>
        <p id="device-system"></p>
        <table class="device-summary">
          <thead><tr><th scope="col">${t.route}</th><th scope="col">${t.result}</th><th scope="col">${t.slow}</th><th scope="col">${t.average}</th><th scope="col">${t.updates}<small>${t.mirrors}</small></th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <details id="device-details" hidden>
        <summary>${t.details}</summary>
        <label for="device-sample">${t.route}</label>
        <select id="device-sample"></select>
        <p>${t.limits}</p>
        <table>
          <thead><tr><th>${t.second}</th><th>${t.frames}</th><th>${t.left}</th><th>${t.centre}</th><th>${t.right}</th></tr></thead>
          <tbody></tbody>
        </table>
      </details>
      <p>${t.privacy}</p>
    </section>
    <section id="device-run" hidden>
      <div id="device-bar"><strong id="device-step" role="status"></strong>
        <button id="device-stop">${t.stop}</button></div>
      <div id="device-road"><canvas aria-label="${t.title}"></canvas></div>
    </section>`
  const info=shell.querySelector<HTMLElement>('#device-info')!
  const panel=shell.querySelector<HTMLElement>('#device-run')!
  const road=shell.querySelector<HTMLElement>('#device-road')!
  const canvas=road.querySelector('canvas')!
  const start=shell.querySelector<HTMLButtonElement>('#device-start')!
  const exam=shell.querySelector<HTMLInputElement>('#device-exam')!
  const stop=shell.querySelector<HTMLButtonElement>('#device-stop')!
  const save=shell.querySelector<HTMLAnchorElement>('#device-save')!
  const quality=by('mirror-quality')
  quality.hidden=true
  road.append(by('mirrors'),by('gaze'),quality)
  document.body.replaceChildren(shell)
  const status=by('device-result'),step=by('device-step'),table=by('device-table')
  const rows=table.querySelector('tbody')!
  const details=shell.querySelector<HTMLDetailsElement>('#device-details')!
  const picker=shell.querySelector<HTMLSelectElement>('#device-sample')!
  const seconds=details.querySelector('tbody')!
  function showSeconds(sample:DriveSample) {
    seconds.replaceChildren()
    for(const [i,count] of sample.seconds.entries()) {
      const row=seconds.insertRow()
      const label=document.createElement('th')
      label.scope='row'
      label.textContent=String(i+1)
      row.append(label)
      const values=[count,...sample.mirrorSeconds.map(mirror=>mirror[i])]
      for(const [column,value] of values.entries()) {
        const cell=row.insertCell()
        cell.textContent=String(value)
        if(value<(column===0?30:1)) cell.className='below'
      }
    }
  }
  let active:AbortController|undefined,run:ReturnType<typeof deviceRunner>|undefined
  function cancel() {active?.abort()}
  stop.onclick=cancel
  window.addEventListener('keydown',event=>{if(event.key==='Escape') cancel()})
  window.addEventListener('pagehide',cancel)
  window.addEventListener('resize',cancel)
  canvas.addEventListener('webglcontextlost',cancel)
  document.addEventListener('visibilitychange',()=>{if(document.hidden) cancel()})

  start.onclick=async ()=>{
    if(active) return
    const controller=active=new AbortController()
    info.hidden=true
    panel.hidden=false
    shell.classList.add('running')
    step.textContent=t.preparing
    status.classList.remove('passed')
    if(save.href) URL.revokeObjectURL(save.href)
    save.removeAttribute('href')
    save.hidden=table.hidden=details.hidden=true
    details.open=false
    stop.focus()
    try {
      // Use whole CSS pixels with an exact 16:9 aspect even at fractional zoom.
      const unit=Math.floor(Math.min(80,innerWidth/16,(innerHeight-100)/9))
      if(unit<24) {
        status.textContent=t.small
        return
      }
      road.style.width=16*unit+'px'
      road.style.height=9*unit+'px'
      run??=deviceRunner(canvas,language)
      const test=exam.checked?'exam':'standard'
      const report=await run(test,controller.signal,(route,quality,index)=>{
        step.textContent=index+' / '+deviceTests[test].length*qualities.length+' · '+t.routes[route]+' · '+t[quality]
      })
      const feedback=deviceFeedback(report)
      status.replaceChildren()
      for(const key of [feedback.summary,feedback.adapter,feedback.suggestion]) {
        if(!key) continue
        const line=document.createElement('div')
        line.textContent=t[key]
        status.append(line)
      }
      status.classList.toggle('passed',report.passed)
      by('device-system').textContent=report.browser+' · '+report.samples[0].renderer
      rows.replaceChildren()
      picker.replaceChildren()
      for(const [index,sample] of report.samples.entries()) {
        const name=routes.find(route=>drives[route]===sample.exercise)!
        const row=rows.insertRow()
        const label=document.createElement('th')
        label.scope='row'
        label.textContent=t.routes[name]+(sample.exam?' · '+sample.exam.from+'–'+sample.exam.to+' m':'')
        const quality=document.createElement('small')
        quality.textContent=t[sample.quality]
        label.append(quality)
        row.append(label)
        picker.add(new Option(t.routes[name]+' · '+t[sample.quality],String(index)))
        const outcome=row.insertCell()
        const reasons=feedback.rows[index]
        if(!reasons.length) outcome.textContent=t.within
        else {
          outcome.className='below'
          for(const reason of reasons) {
            const line=document.createElement('div')
            line.textContent=t[reason]
            outcome.append(line)
          }
        }
        const slow=Math.min(...sample.seconds)
        const cell=row.insertCell()
        cell.dataset.metric=t.slow
        cell.textContent=slow+' '+t.unit
        if(slow<30) cell.className='below'
        const average=row.insertCell()
        average.dataset.metric=t.average
        average.textContent=sample.fps.toLocaleString(language,{maximumFractionDigits:1})+' '+t.unit
        const updates=row.insertCell()
        updates.dataset.metric=t.updates+' · '+t.mirrors
        updates.textContent=sample.mirrorUpdates.join(' / ')
      }
      picker.selectedIndex=Math.max(0,feedback.firstFailure)
      const updateSeconds=()=>showSeconds(report.samples[picker.selectedIndex])
      picker.onchange=updateSeconds
      updateSeconds()
      table.hidden=details.hidden=false
      const data=JSON.stringify(report,null,2)
      save.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
      save.download='ajovuoro-'+report.started.replace(/[:.]/g,'-')+'.json'
      save.hidden=false
      start.textContent=t.again
    } catch(error) {
      status.textContent=controller.signal.aborted?t.interrupted:t.error
      if(!controller.signal.aborted) console.error(error)
    } finally {
      active=undefined
      panel.hidden=true
      info.hidden=false
      shell.classList.remove('running')
      status.focus({preventScroll:true})
      status.scrollIntoView({block:'nearest'})
    }
  }
}
