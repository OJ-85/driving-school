import {HZ} from '../sim/vehicle'

export type Position={x:number,z:number}
export const traceSeconds=4

// Long exam legs keep sparse replay keyframes. Copy only coordinates so
// drawing the path does not retain the full simulation for every tick.
export function positionTrace(frames:readonly (Position & {tick:number})[]) {
  const last=frames.at(-1)!.tick
  const positions=new Float64Array(2*(last+1))
  for(const {tick,x,z} of frames) {
    positions[2*tick]=x
    positions[2*tick+1]=z
  }
  const position=(tick:number)=>({x:positions[2*tick],z:positions[2*tick+1]})
  return (tick:number)=>sampleTrace(position,tick,last)
}

// Sample a short window on either side of the cursor. The line stops at the last
// recorded point even on contact, a wrong exit or an incomplete lap.
export function recordedTrace(points:readonly Position[],tick:number,clearance=2.7) {
  return sampleTrace(i=>points[i],tick,points.length-1,clearance)
}

export function sampleTrace(at:(tick:number)=>Position,tick:number,lastTick:number,clearance=2.7) {
  function segment(direction:1|-1) {
    const start=at(tick), result:Position[]=[]
    const limit=Math.min(traceSeconds*HZ,direction===1 ? lastTick-tick : tick)
    for(let i=0;i<limit;) {
      i=Math.min(i+4,limit)
      const point=at(tick+i*direction)
      if(Math.hypot(point.x-start.x,point.z-start.z)<clearance) continue
      const last=result.at(-1)
      if(!last || Math.hypot(point.x-last.x,point.z-last.z)>.05) result.push(point)
    }
    return result
  }
  return {past:segment(-1).reverse(),future:segment(1)}
}

const el=(id:string)=>document.getElementById(id)!

export function drawTrace(id:string,{past,future}:ReturnType<typeof recordedTrace>,futureId=id+'-future') {
  for(const [part,points] of [['past',past],['future',future]] as const) {
    const line=points.length<2 ? '' : 'M'+points.map(p=>p.x.toFixed(2)+' '+p.z.toFixed(2)).join(' L')
    el(part==='future'?futureId:id+'-past').setAttribute('d',line)
  }
  const last=future.at(-1), before=future.at(-2)
  const arrow=el(id+'-arrow')
  if(last && before && future.length>=4) {
    const angle=Math.atan2(last.z-before.z,last.x-before.x)*180/Math.PI
    arrow.setAttribute('transform',`translate(${last.x} ${last.z}) rotate(${angle})`)
    arrow.setAttribute('d','M-1.25 -1 L0 0 L-1.25 1')
  } else arrow.setAttribute('d','')
}
