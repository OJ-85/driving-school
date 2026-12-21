import {expect,it} from 'vitest'
import {checkDrive,drives,type DriveSample} from '../scripts/gpu-budget'
import {deviceTests,qualities} from '../src/performance/drive'
import {assessDevice,deviceFeedback} from '../src/performance/results'

function practice(renderer='Intel UHD Graphics') {
  return deviceTests.standard.flatMap(route=>qualities.map((quality):DriveSample=>({
    exercise:drives[route],quality,renderer,pixels:[1280,720],foreground:true,contextLost:false,
    minimumKmh:12,metres:18,schoolLimits:route==='school'?[40,30]:undefined,
    frames:300,milliseconds:5000,seconds:Array(5).fill(60),fps:60,p95Milliseconds:17,visibleMirrors:3,
    mirrorUpdates:[50,50,50],mirrorSeconds:Array.from({length:3},()=>Array(5).fill(10)),
  })))
}

function feedback(samples:DriveSample[]) {
  const report=assessDevice('standard',samples)
  expect(report.issues).toEqual(deviceTests.standard.flatMap(route=>checkDrive(samples,drives[route])))
  expect(report.passed).toBe(!report.findings.length)
  return deviceFeedback({test:'standard',samples,...report})
}

it('keeps graphics identification separate from measured failures on the same drive',()=>{
  expect(feedback(practice())).toMatchObject({summary:'pass',adapter:undefined,suggestion:undefined,firstFailure:-1})
  const samples=practice('WebKit WebGL')
  expect(feedback(samples)).toMatchObject({summary:'indicative',adapter:'gpu',suggestion:undefined,firstFailure:-1})
  samples[2].seconds[4]=29
  samples[2].mirrorSeconds[1][2]=0
  const result=feedback(samples)
  expect(result).toMatchObject({summary:'fail',adapter:'gpu',suggestion:'tryLight',firstFailure:2})
  expect(result.rows).toEqual([[],[],['slowFrames','mirrorRate'],[],[],[]])
  samples[5].seconds[1]=27
  expect(feedback(samples).suggestion).toBe('tryLow')
})

it('only suggests a mirror setting when all its drives are complete',()=>{
  const samples=practice()
  samples[5].mirrorSeconds[0][0]=0
  expect(feedback(samples).suggestion).toBe('tryStandard')
  samples[2].schoolLimits=[40,40]
  const failed=feedback(samples)
  expect(failed.rows[2]).toEqual(['schoolZone'])
  expect(failed.suggestion).toBe('repeat')
  expect(feedback(samples.slice(1)).suggestion).toBe('repeat')
})

it('shows software rendering and measured issues together even with an incomplete sample',()=>{
  const samples=practice('ANGLE SwiftShader')
  Object.assign(samples[0],{contextLost:true,pixels:[1,1],minimumKmh:0,metres:0,seconds:[60,60]})
  const result=feedback(samples)
  expect(result).toMatchObject({summary:'fail',adapter:'software',suggestion:'acceleration'})
  expect(result.rows[0]).toEqual(['lost','resolution','stopped','frameSample'])
})
