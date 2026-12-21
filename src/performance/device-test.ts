import '../style.css'
import './device.css'
import {adapterType,drives} from '../../scripts/gpu-budget'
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
      <p id="device-result" role="status"></p>
      <div id="device-table" hidden>
        <p id="device-system"></p>
        <table>
          <thead><tr><th>${t.route}</th><th>${t.slow}</th><th>${t.average}</th><th>${t.updates}<small>${t.mirrors}</small></th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <p class="device-actions"><button id="device-start">${t.start}</button>
      <a id="device-save" hidden>${t.save}</a></p>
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
    save.hidden=table.hidden=true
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
      const integrated=report.samples.every(s=>adapterType(s.renderer)==='integrated')
      const pass=test==='exam'?t.examPass:t.pass
      status.textContent=report.passed?pass:!integrated?t.gpu:t.fail
      status.classList.toggle('passed',report.passed)
      by('device-system').textContent=report.browser+' · '+report.samples[0].renderer
      rows.replaceChildren()
      for(const sample of report.samples) {
        const name=routes.find(route=>drives[route]===sample.exercise)!
        const row=rows.insertRow()
        const label=document.createElement('th')
        label.scope='row'
        label.textContent=t.routes[name]+(sample.exam?' · '+sample.exam.from+'–'+sample.exam.to+' m':'')
        const quality=document.createElement('small')
        quality.textContent=t[sample.quality]
        label.append(quality)
        row.append(label)
        const slow=Math.min(...sample.seconds)
        const cell=row.insertCell()
        cell.textContent=slow+' '+t.unit
        if(slow<30) cell.className='below'
        row.insertCell().textContent=sample.fps.toLocaleString(language,{maximumFractionDigits:1})+' '+t.unit
        row.insertCell().textContent=sample.mirrorUpdates.join(' / ')
      }
      table.hidden=false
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
      start.focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  }
}
