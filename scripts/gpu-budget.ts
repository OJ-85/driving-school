export const drives={
  course:'course-start-stop',
  school:'koivula-school-zone',
  free:'koivula-free-drive-v1',
  kamppi:'helsinki-kamppi-v1-station',
  rural:'koivula-rural-tour',
  night:'metsatie-night-meeting',
  exam:'koivula-exam-route',
}

export function sampleSeconds(exercise:string) {
  return exercise===drives.exam ? 20 : exercise===drives.night ? 13 : 5
}

export interface DriveSample {
  exercise:string
  quality:'standard'|'low'
  renderer:string
  pixels:number[]
  foreground:boolean
  contextLost:boolean
  minimumKmh:number
  metres:number|null
  schoolLimits?:number[]
  night?:{active:boolean,street:string,dipped:boolean,mainBeam:boolean,spotted:boolean,mirrorLinks:number}
  free?:{active:boolean,street:string,traffic:string,from:number,to:number}
  kamppi?:{active:boolean,street:string,minimumTiles:number,from:number,to:number}
  // Only the standalone device test has direct access to the traffic simulation.
  exam?:{active:boolean,stage:string,street:string,from:number,to:number,metOncoming?:boolean}
  frames:number
  milliseconds:number
  seconds:number[]
  fps:number
  p95Milliseconds:number
  visibleMirrors:number
  mirrorUpdates:number[]
  mirrorSeconds:number[][]
}

// Only claim the integrated target for identifiable integrated families.
// Keep raw renderer names in the report for other, ambiguous adapters.
export function adapterType(renderer:string) {
  if(/swiftshader|llvmpipe|softpipe|software|basic render|warp\b|lavapipe/i.test(renderer)) return 'software'
  if(/intel.*(?:\bU?HD Graphics|Iris(?!.*\bMAX\b)|integrated)|Apple M\d|Radeon (?:6[168]0M|7[468]0M|8[0489]0M)\b/i.test(renderer)) return 'integrated'
  if(/nvidia|radeon|intel|apple|adreno|mali/i.test(renderer)) return 'other'
  return 'unknown'
}

export type DriveProblem='samples'|'gpu'|'context'|'pixels'|'stopped'|'nightSpeed'|'school'|'night'|'shader'|
  'movement'|'free'|'kamppi'|'stage'|'meeting'|'frames'|'mirrors'

export function checkDrive(samples:DriveSample[],exercise:string) {
  return inspectDrive(samples,exercise).map(issue=>issue.message)
}

// The CLI and JSON report retain their messages. The on-device page uses
// stable problem codes so that it can explain the same failures in each language.
export function inspectDrive(samples:DriveSample[],exercise:string) {
  const issues:{exercise:string,quality:DriveSample['quality'],code:DriveProblem,message:string}[]=[]
  const duration=sampleSeconds(exercise)
  for(const quality of ['standard','low'] as const) {
    const matches=samples.filter(s=>s.quality===quality && s.exercise===exercise)
    if(matches.length!==1) {
      issues.push({exercise,quality,code:'samples',message:quality+' requires one sample of '+exercise})
      continue
    }
    const s=matches[0]
    const problem=(code:DriveProblem,reason:string)=>issues.push({exercise,quality,code,message:exercise+' · '+quality+' · '+reason})
    const type=adapterType(s.renderer)
    if(type!=='integrated') problem('gpu','Integrated GPU unverified ('+type+')')
    if(!s.foreground || s.contextLost) problem('context','Drive hidden or WebGL context lost')
    if(s.pixels[0]!==1280 || s.pixels[1]!==720) problem('pixels','Expected a 1280 × 720 drawing buffer')
    if(!Number.isFinite(s.minimumKmh) || s.minimumKmh<=0) problem('stopped','Car stopped during measurement')
    else if(exercise===drives.night && s.minimumKmh<40) problem('nightSpeed','Night drive below 40 km/h')
    if(exercise===drives.school) {
      if(s.schoolLimits?.[0]!==40 || s.schoolLimits[1]!==30) problem('school','School zone entry missing')
    } else if(exercise===drives.night) {
      const night=s.night
      if(!night?.active || night.street!=='Metsätie' || !night.dipped || !night.mainBeam ||
        !night.spotted) problem('night','Incomplete night meeting and pedestrian observation')
      if(night?.mirrorLinks!==0) problem('shader','Late mirror shader links during the night drive')
    } else if(s.metres===null || !Number.isFinite(s.metres) || s.metres<=0) {
      problem('movement','No recorded movement')
    } else if(exercise===drives.free) {
      const free=s.free
      // The library navigator counts down from 68 m to the first junction.
      if(!free?.active || free.street!=='Keskuskatu' || free.traffic!=='busy' ||
        !Number.isInteger(free.from) || !Number.isInteger(free.to) ||
        free.from>68 || free.from<45 || free.to<1 || free.to>40 ||
        free.from-free.to!==s.metres || s.metres<20)
        problem('free','Incomplete busy Keskuskatu approach to Torikatu')
    } else if(exercise===drives.kamppi) {
      const k=s.kamppi
      // The front bumper starts 40 m from the first line on Kaivokatu.
      if(!k?.active || k.street!=='Kaivokatu' || !Number.isInteger(k.minimumTiles) || k.minimumTiles<1 ||
        !Number.isInteger(k.from) || !Number.isInteger(k.to) || k.from>40 || k.from<30 || k.to<1 ||
        k.from-k.to!==s.metres || s.metres<18)
        problem('kamppi','Incomplete approach to the first signal in the loaded Kamppi district')
    } else if(exercise===drives.exam) {
      const exam=s.exam
      if(!exam?.active || !exam.stage.endsWith('2/2') || exam.street!=='Koivukatu')
        problem('stage','Expected the active residential stage of the short exam')
      if(!exam || exam.metOncoming===false || !Number.isInteger(exam.from) || !Number.isInteger(exam.to) ||
        exam.from<0 || exam.from>=35 || exam.to<80 || exam.to-exam.from!==s.metres)
        problem('meeting','Incomplete Koivukatu approach and pass')
    }
    if(!(s.milliseconds>=duration*1000) || !Number.isFinite(s.p95Milliseconds) || s.seconds.length!==duration ||
       s.seconds.some(n=>!Number.isInteger(n) || n<30) || !Number.isInteger(s.frames) || !(s.frames*1000/s.milliseconds>=30) ||
       s.seconds.reduce((a,b)=>a+b,0)>s.frames) problem('frames','Below 30 fps or incomplete frame sample')
    if(s.visibleMirrors!==3 || s.mirrorUpdates.length!==3 || s.mirrorSeconds.length!==3 ||
       s.mirrorSeconds.some((bins,i)=>{
         const count=bins.reduce((a,b)=>a+b,0)
         return bins.length!==duration || bins.some(n=>!Number.isInteger(n) || n<1) || !Number.isInteger(s.mirrorUpdates[i]) ||
           count<duration*(quality==='standard'?10:5) || count>s.mirrorUpdates[i]
       })) problem('mirrors','Three updating mirrors required throughout the drive')
  }
  return issues
}
