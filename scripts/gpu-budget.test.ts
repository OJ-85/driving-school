import {expect,it} from 'vitest'
import {adapterType,checkDrive,drives,type DriveSample} from './gpu-budget'

const exercise='koivula-rural-tour'
function sample(quality:DriveSample['quality']):DriveSample {
  const hz=quality==='standard'?20:10
  return {exercise,quality,renderer:'ANGLE (Intel, Intel(R) UHD Graphics, D3D11)',pixels:[1280,720],
    foreground:true,contextLost:false,metres:61,minimumKmh:40,frames:300,milliseconds:5000,seconds:[60,60,60,60,60],
    fps:60,p95Milliseconds:17,visibleMirrors:3,mirrorUpdates:[5*hz,5*hz,5*hz],
    mirrorSeconds:Array.from({length:3},()=>Array(5).fill(hz))}
}
const validate=(change:Partial<DriveSample>)=>checkDrive([{...sample('standard'),...change},sample('low')],exercise)

function freeSample(quality:DriveSample['quality']) {
  return {...sample(quality),exercise:drives.free,minimumKmh:20,metres:30,
    free:{active:true,street:'Keskuskatu',traffic:'busy',from:59,to:29}}
}

it('requires busy free driving towards the first junction on both mirror settings',()=>{
  const baseline=freeSample('standard')
  const check=(patch:Partial<DriveSample>)=>checkDrive([{...baseline,...patch},freeSample('low')],drives.free)
  expect(check({})).toEqual([])
  expect(check({free:undefined})).not.toEqual([])
  expect(check({metres:29})).not.toEqual([])
  for(const change of [{active:false},{street:'Torikatu'},{traffic:'quiet'},
    {from:70},{from:44},{to:0},{from:66,to:42},{to:41},{to:40},{from:59.5}]) {
    const free={...baseline.free,...change}
    expect(check({free,metres:free.from-free.to})).not.toEqual([])
  }
})

function kamppiSample(quality:DriveSample['quality']) {
  return {...sample(quality),exercise:drives.kamppi,minimumKmh:15,metres:22,
    kamppi:{active:true,street:'Kaivokatu',minimumTiles:9,from:36,to:14}}
}

it('requires the loaded Kamppi district while approaching the first stop line',()=>{
  const baseline=kamppiSample('standard')
  const check=(patch:Partial<DriveSample>)=>checkDrive([{...baseline,...patch},kamppiSample('low')],drives.kamppi)
  expect(check({})).toEqual([])
  expect(check({kamppi:undefined})).not.toEqual([])
  expect(check({metres:21})).not.toEqual([])
  for(const change of [{active:false},{street:'Asema-aukio'},{minimumTiles:0},{minimumTiles:NaN},
    {from:41},{from:29,to:10},{to:0},{to:19},{from:36.5}]) {
    const kamppi={...baseline.kamppi,...change}
    expect(check({kamppi,metres:kamppi.from-kamppi.to})).not.toEqual([])
  }
})

function nightSample(quality:DriveSample['quality']) {
  const hz=quality==='standard'?20:10
  return {...sample(quality),exercise:drives.night,minimumKmh:43,metres:null,
    night:{active:true,street:'Metsätie',dipped:true,mainBeam:true,spotted:true,mirrorLinks:0},
    frames:780,milliseconds:13000,seconds:Array(13).fill(60),
    mirrorUpdates:Array(3).fill(13*hz),mirrorSeconds:Array.from({length:3},()=>Array(13).fill(hz))}
}

it('requires a night meeting, restored main beam and pedestrian sighting without late mirror programs',()=>{
  const baseline=nightSample('standard')
  const check=(patch:Partial<DriveSample>)=>checkDrive([{...baseline,...patch},nightSample('low')],drives.night)
  expect(check({})).toEqual([])
  for(const change of [{active:false},{street:'Koivukatu'},{dipped:false},{mainBeam:false},
    {spotted:false},{mirrorLinks:1},{mirrorLinks:NaN}])
    expect(check({night:{...baseline.night,...change}})).not.toEqual([])
  expect(check({night:undefined})).not.toEqual([])
  expect(check({minimumKmh:39})).not.toEqual([])
  expect(check({milliseconds:12999})).not.toEqual([])
  const seconds=[...baseline.seconds]
  seconds[8]=22
  expect(check({seconds})).not.toEqual([])
})

function examSample(quality:DriveSample['quality']) {
  const hz=quality==='standard'?20:10
  return {...sample(quality),exercise:drives.exam,minimumKmh:15,metres:88,
    exam:{active:true,stage:'Lyhyt koeajo · Tehtävä 2/2',street:'Koivukatu',from:8,to:96},
    frames:1200,milliseconds:20000,seconds:Array(20).fill(60),
    mirrorUpdates:Array(3).fill(20*hz),mirrorSeconds:Array.from({length:3},()=>Array(20).fill(hz))}
}

it('requires a moving short exam through the first crossing and oncoming traffic for all 20 seconds',()=>{
  const baseline=examSample('standard')
  const check=(patch:Partial<DriveSample>)=>checkDrive([{...baseline,...patch},examSample('low')],drives.exam)
  expect(check({})).toEqual([])
  for(const change of [{active:false},{stage:'Tehtävä 1/2'},{stage:'Tehtävä 2/6'},
    {street:'Koulukatu'},{from:35,to:123},{from:8,to:90},{metOncoming:false}])
    expect(check({exam:{...baseline.exam,...change}})).not.toEqual([])
  expect(check({exam:{...baseline.exam,to:79},metres:71})).not.toEqual([])
  expect(check({exam:undefined})).not.toEqual([])
  expect(check({milliseconds:19999})).not.toEqual([])
  expect(check({seconds:Array(5).fill(60)})).not.toEqual([])
  expect(check({seconds:[...Array(19).fill(60),29]})).not.toEqual([])
  const mirrors=examSample('standard').mirrorSeconds
  mirrors[2][19]=0
  expect(check({mirrorSeconds:mirrors})).not.toEqual([])
  expect(check({mirrorSeconds:mirrors.map(()=>Array(20).fill(9))})).not.toEqual([])
})

it('requires a moving 720p sample at each mirror quality on the integrated adapter',()=>{
  expect(validate({})).toEqual([])
  expect(checkDrive([sample('standard')],exercise)).toHaveLength(1)
  expect(checkDrive([sample('low'),sample('low')],exercise)).toHaveLength(2)
  expect(validate({exercise:'koivula-stop'})).toHaveLength(1)
  for(const change of [{pixels:[1279,720]},{visibleMirrors:2},{foreground:false},{contextLost:true},
    {metres:0},{metres:NaN},{metres:null},{minimumKmh:0},{minimumKmh:NaN},{milliseconds:4800},{mirrorUpdates:[100,100]}]) {
    expect(validate(change)).not.toEqual([])
  }
})

it('requires both qualities on each selected road and progress through its own landmarks',()=>{
  const samples:DriveSample[]=Object.values(drives).flatMap(exercise=>
    [sample('standard'),sample('low')].map(s=>{
      if(exercise===drives.exam) return examSample(s.quality)
      if(exercise===drives.night) return nightSample(s.quality)
      if(exercise===drives.free) return freeSample(s.quality)
      if(exercise===drives.kamppi) return kamppiSample(s.quality)
      if(exercise===drives.school) return {...s,exercise,metres:null,schoolLimits:[40,30]}
      if(exercise===drives.course) return {...s,exercise,metres:13,minimumKmh:5}
      return {...s,exercise}
    }))
  const check=(samples:DriveSample[])=>Object.values(drives).flatMap(id=>checkDrive(samples,id))
  expect(check(samples)).toEqual([])
  for(const s of samples) {
    expect(check(samples.filter(other=>other!==s))).toEqual([expect.stringContaining(s.exercise)])
    const changed=(change:Partial<DriveSample>)=>check(samples.map(other=>other===s?{...s,...change}:other))
    expect(changed({minimumKmh:0})).toHaveLength(1)
    if(s.exercise===drives.night) {
      expect(changed({night:{...s.night!,mirrorLinks:1}})).toHaveLength(1)
      continue
    }
    if(s.exercise===drives.school) {
      for(const schoolLimits of [undefined,[40,40],[30,40],[30,30],[40]])
        expect(changed({metres:20,schoolLimits})).toHaveLength(1)
    } else expect(changed({metres:-1,schoolLimits:[40,30]})).toHaveLength(1)
  }
})

it('rejects a slow second or stalled mirror even with high averages',()=>{
  expect(validate({seconds:[54,53,55,51,9],frames:222,fps:44.4})).not.toEqual([])
  expect(validate({seconds:[60,60,60,60]})).not.toEqual([])
  expect(validate({seconds:[30,30,30,30,30],frames:150,fps:30})).toEqual([])
  const {mirrorSeconds}=sample('standard')
  mirrorSeconds[1]=[20,20,20,20,0]
  expect(validate({mirrorSeconds})).not.toEqual([])
  mirrorSeconds[1]=[9,10,10,10,10]
  expect(validate({mirrorSeconds})).not.toEqual([])
})

it.each(['ANGLE (Google, Vulkan 1.3 SwiftShader Device (Subzero))','llvmpipe','Microsoft Basic Render Driver',
  'Intel software rasterizer','unknown','WebKit WebGL','NVIDIA GeForce RTX','Intel Arc A750','Intel Iris Xe MAX'])(
  'does not certify %s as the integrated target',renderer=>{
    expect(adapterType(renderer)).not.toBe('integrated')
    expect(validate({renderer})).not.toEqual([])
  })
