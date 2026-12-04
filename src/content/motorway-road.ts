import motorway from './motorway.json'
import { requireField } from './scenario-file'
export { motorway }
const {map} = motorway
export const rampShift = (z:number) => Math.max(0,map.splitZ-z)*map.rampSlope
export const motorwayLaneX = (lane:string) => lane==='right' ? map.laneWidth/2 :
  lane==='left' ? -map.laneWidth/2 : -map.medianWidth-2.5*map.laneWidth

// Each quad gives both edges at its north and south ends, in world metres.
export interface RoadBand {south:number,north:number,leftS:number,rightS:number,leftN:number,rightN:number}
export function motorwayBands(file= motorway) {
  const m=file.map, w=m.laneWidth
  const band=(south:number,north:number,leftS:number,rightS:number,leftN=leftS,rightN=rightS):RoadBand=>({south,north,leftS,rightS,leftN,rightN})
  const shift=(m.splitZ-m.northZ)*m.rampSlope
  return [
    band(m.southZ,m.northZ,-w,w),
    band(m.southZ,m.entryTaperZ,w,2*w),band(m.entryTaperZ,m.entryEndZ,w,2*w,w,w),
    band(m.exitStartZ,m.exitFullZ,w,w,w,2*w),band(m.exitFullZ,m.splitZ,w,2*w),
    band(m.splitZ,m.northZ,w,2*w,w+shift,2*w+shift),
  ]
}
export const carriageway = motorwayBands()
export const opposingRoad: RoadBand = {south:map.southZ,north:map.northZ,leftS:-map.medianWidth-3*map.laneWidth,
  leftN:-map.medianWidth-3*map.laneWidth,rightS:-map.medianWidth-map.laneWidth,rightN:-map.medianWidth-map.laneWidth}
export function onMotorway(x:number,z:number) {
  return carriageway.some(b=>{
    if(z>b.south || z<b.north) return false
    const t=(b.south-z)/(b.south-b.north)
    return x>=b.leftS+(b.leftN-b.leftS)*t && x<=b.rightS+(b.rightN-b.rightS)*t
  })
}
export const motorwayRampSign = {x:2*map.laneWidth+rampShift(map.rampSignZ)+1.2,z:map.rampSignZ,limit:map.rampLimit}
export function motorwayEntrySign(limit:number) {
  return {x:2*map.laneWidth+1.3,z:motorway.spawn.z-28,limit}
}
export const winterMotorway = motorway.scenarios.winter
export function motorwayBoardLimit(s:{scenarioId:string,z:number}) {
  if (s.scenarioId !== winterMotorway.id) return null
  return s.z <= winterMotorway.variableSign.changesAtZ ? winterMotorway.variableSign.limit : winterMotorway.limit
}
export function validateMotorway(file:typeof motorway) {
  const {map:m,spawn:s,triggers:t}=file
  const stations=[m.southZ,s.z,m.entryTaperZ,m.entryEndZ,m.exitBoardZ,m.exitStartZ,m.exitFullZ,m.splitZ,m.rampSignZ,t.finishZ,m.northZ]
  requireField(stations.every((z,i)=>Number.isFinite(z) && (!i || z<stations[i-1])) &&
    m.laneWidth>2.8 && m.medianWidth>1 && m.rampSlope>0 && m.rampSlope<0.4 && Math.abs(s.x-1.5*m.laneWidth)<0.01 &&
    m.rampLimit>0 && t.checkSeconds>0 && t.followingSeconds>0,'moottoritien kartta')
  for (const v of Object.values(file.scenarios)) {
    requireField(Number.isFinite(v.limit) && v.limit>m.rampLimit,v.id+'.limit')
    if ('variableSign' in v) {
      const sign = v.variableSign
      requireField(sign.changesAtZ < s.z && sign.changesAtZ > sign.z && sign.z < m.entryEndZ && sign.z > m.exitBoardZ &&
        Number.isFinite(sign.x) && sign.x > m.laneWidth && sign.x < 2*m.laneWidth &&
        sign.limit > m.rampLimit && sign.limit < v.limit, v.id+'.variableSign')
    }
    requireField(v.traffic.every(a=>['left','right','opposing'].includes(a.lane) && Number.isFinite(a.z) &&
      Number.isFinite(a.spread) && a.spread>=0 && a.speed>0 && a.speed<=v.limit/3.6),v.id+'.traffic')
  }
}
