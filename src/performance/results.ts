import {adapterType,drives,inspectDrive,type DriveProblem,type DriveSample} from '../../scripts/gpu-budget'
import {deviceTests,type DeviceTest} from './drive'

export function assessDevice(test:DeviceTest,samples:DriveSample[]) {
  const findings=deviceTests[test].flatMap(route=>inspectDrive(samples,drives[route]))
  return {
    passed:findings.length===0,
    issues:findings.map(issue=>issue.message),
    findings:findings.map(({exercise,quality,code})=>({exercise,quality,code})),
  }
}

type Report=ReturnType<typeof assessDevice> & {samples:DriveSample[],test:DeviceTest}

function reason(code:DriveProblem,sample:DriveSample) {
  switch(code) {
    case 'frames': return sample.seconds.some(n=>n<30)?'slowFrames':'frameSample'
    case 'mirrors': return 'mirrorRate'
    case 'context': return 'lost'
    case 'pixels': return 'resolution'
    case 'school': return 'schoolZone'
    case 'stage': return 'examStage'
    case 'meeting': return sample.exam?.metOncoming===false?'noPass':'shortDrive'
    case 'stopped':
    case 'movement': return 'stopped'
    default: return 'incomplete'
  }
}

// Adapter identification is a requirement for certification, but it doesn't
// explain a slow drive. Keep this warning separate from measured failures.
export function deviceFeedback({samples,findings,test,passed}:Report) {
  const failures=findings.filter(f=>f.code!=='gpu')
  const rows=samples.map(sample=>{
    const reasons=failures.filter(f=>f.exercise===sample.exercise && f.quality===sample.quality)
      .map(f=>reason(f.code,sample))
    return [...new Set(reasons)]
  })
  const software=samples.some(s=>adapterType(s.renderer)==='software')
  const adapter=software?'software':findings.some(f=>f.code==='gpu')?'gpu':undefined
  const summary=passed?(test==='exam'?'examPass':'pass'):failures.length?'fail':'indicative'
  const firstFailure=rows.findIndex(row=>row.length>0)
  function suggestion() {
    if(software) return 'acceleration'
    if(!failures.length) return
    if(failures.some(f=>f.code!=='frames' && f.code!=='mirrors')) return 'repeat'
    // Only recommend a mirror setting that worked across the whole test.
    if(failures.every(f=>f.quality==='standard')) return 'tryLight'
    if(failures.every(f=>f.quality==='low')) return 'tryStandard'
    return 'tryLow'
  }
  return {summary,adapter,suggestion:suggestion(),rows,firstFailure} as const
}
