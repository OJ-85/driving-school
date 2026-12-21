import {prepareCollisions} from '../sim/collisions'
import {createStreet} from '../view/street'
import {checkDrive,drives,type DriveSample} from '../../scripts/gpu-budget'
import {browserVersion,deviceDrive,deviceTests,measureDrive,mirrors,qualities,type DeviceTest,type Route,type Quality} from './drive'
import type {LessonLanguage} from '../content/lesson-translations'

function visibleMirrors() {
  return mirrors.filter(id=>{
    const mirror=document.getElementById(id)!,box=mirror.getBoundingClientRect()
    return box.width>0 && box.height>0 && box.left>=0 && box.right<=innerWidth &&
      box.top>=0 && box.bottom<=innerHeight && getComputedStyle(mirror).visibility==='visible'
  }).length
}

export function deviceRunner(canvas:HTMLCanvasElement,language:LessonLanguage) {
  let meter:ReturnType<typeof measureDrive>|undefined
  const render=createStreet(canvas,()=>false,()=>false,id=>meter?.mirror(id,performance.now()))
  const gl=canvas.getContext('webgl2')!
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const renderer:string=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown'
  const picker=document.getElementById('mirror-quality') as HTMLSelectElement

  function sample(route:Route,quality:Quality,signal:AbortSignal) {
    return new Promise<DriveSample>((resolve,reject)=>{
      const drive=deviceDrive(route)
      picker.value=quality
      let previous=0,request=0
      function cancel() {
        cancelAnimationFrame(request)
        meter=undefined
        reject(signal.reason)
      }
      function frame(now:number) {
        try {
          if(document.hidden || gl.isContextLost()) throw Error('Drive unavailable')
          const {state,pitch,ready}=drive.advance(previous?now-previous:0)
          previous=now
          render(state,'driver','live',drive.version,undefined,language,pitch)
          const rendered=performance.now()
          if(meter?.frame(state,rendered,visibleMirrors())) {
            signal.removeEventListener('abort',cancel)
            const pixels=[gl.drawingBufferWidth,gl.drawingBufferHeight]
            resolve(meter.result(state,pixels,!document.hidden,gl.isContextLost()))
            meter=undefined
            return
          }
          if(!meter && ready) meter=measureDrive(route,quality,renderer,state,rendered)
          request=requestAnimationFrame(frame)
        } catch(error) {
          meter=undefined
          signal.removeEventListener('abort',cancel)
          reject(error)
        }
      }
      signal.addEventListener('abort',cancel,{once:true})
      request=requestAnimationFrame(frame)
    })
  }
  return async (test:DeviceTest,signal:AbortSignal,announce:(route:Route,quality:Quality,index:number)=>void)=>{
    await prepareCollisions()
    const routes=deviceTests[test]
    const samples:DriveSample[]=[]
    const started=new Date().toISOString()
    for(const route of routes) for(const quality of qualities) {
      signal.throwIfAborted()
      announce(route,quality,samples.length+1)
      samples.push(await sample(route,quality,signal))
    }
    const issues=routes.flatMap(route=>checkDrive(samples,drives[route]))
    return {started,test,browser:browserVersion(navigator.userAgent,navigator.platform),
      build:new URL(import.meta.url).pathname.split('/').at(-1),mirrorOrder:mirrors,samples,issues,passed:!issues.length}
  }
}
