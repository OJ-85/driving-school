import data from '../../data/osm/kallio-tram-tracks-v1.json'
import { clipPolyline } from './clip-segment'
import { tramHalfWidth } from './tram-road'

export const kallioTracks=data.tracks.flatMap(({id,gauge,points})=>
  clipPolyline(points,[data.width/2,data.height/2]).map(line=>({id,gauge,line})))

export const kallioRails=kallioTracks.flatMap(({line,gauge})=>{
  const normals=line.slice(1).map(([x,z],i)=>{
    const dx=x-line[i][0],dz=z-line[i][1],length=Math.hypot(dx,dz)
    return [-dz/length,dx/length]
  })
  return [-gauge/2,gauge/2].map(offset=>line.map(([x,z],i)=>{
    const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)]
    const scale=offset/(1+a[0]*b[0]+a[1]*b[1])
    return [x+(a[0]+b[0])*scale,z+(a[1]+b[1])*scale]
  }))
})

// Project the track into the road's forward/right axes. A bay occupies the full
// right lane. Reserve the tram body's width and a half-metre modelling allowance.
export const tramClearance=tramHalfWidth+0.5
export function tramExclusions(s:{x:number;z:number;dx:number;dz:number},laneWidth:number) {
  const ranges:{start:number;end:number}[]=[]
  for (const {line} of kallioTracks) {
    const local=line.map(([x,z])=>[(x-s.x)*s.dx+(z-s.z)*s.dz,(z-s.z)*s.dx-(x-s.x)*s.dz])
    for (let i=1;i<local.length;i++) {
      const [u,v]=local[i-1],[nextU,nextV]=local[i]
      if (Math.max(v,nextV)<-tramClearance || Math.min(v,nextV)>laneWidth+tramClearance) continue
      let a=u,b=nextU
      if (nextV!==v) {
        const project=(right:number)=>u+(nextU-u)*Math.max(0,Math.min(1,(right-v)/(nextV-v)))
        a=project(-tramClearance)
        b=project(laneWidth+tramClearance)
      }
      ranges.push({start:Math.min(a,b)-tramClearance,end:Math.max(a,b)+tramClearance})
    }
  }
  return ranges
}
