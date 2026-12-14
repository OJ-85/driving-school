import {expect,it} from 'vitest'
import {adapterType,checkDrive,type DriveSample} from './gpu-budget'

const exercise='koivula-rural-tour'
function sample(quality:DriveSample['quality']):DriveSample {
  const hz=quality==='standard'?20:10
  return {exercise,quality,renderer:'ANGLE (Intel, Intel(R) UHD Graphics, D3D11)',pixels:[1280,720],
    foreground:true,contextLost:false,metres:61,frames:300,milliseconds:5000,seconds:[60,60,60,60,60],
    fps:60,p95Milliseconds:17,visibleMirrors:3,mirrorUpdates:[5*hz,5*hz,5*hz],
    mirrorSeconds:Array.from({length:3},()=>Array(5).fill(hz))}
}
const validate=(change:Partial<DriveSample>)=>checkDrive([{...sample('standard'),...change},sample('low')],exercise)

it('requires a moving 720p sample at each mirror quality on the integrated adapter',()=>{
  expect(validate({})).toEqual([])
  expect(checkDrive([sample('standard')],exercise)).toHaveLength(1)
  expect(checkDrive([sample('low'),sample('low')],exercise)).toHaveLength(2)
  expect(validate({exercise:'koivula-stop'})).toHaveLength(1)
  for(const change of [{pixels:[1279,720]},{visibleMirrors:2},{foreground:false},{contextLost:true},
    {metres:0},{metres:NaN},{milliseconds:4800},{mirrorUpdates:[100,100]}]) {
    expect(validate(change)).not.toEqual([])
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
