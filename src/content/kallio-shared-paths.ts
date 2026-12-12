import data from '../../data/osm/kallio-shared-paths-v1.json'
import { clipSegment } from './clip-segment'

// Illustrative asphalt width. The source supplies centrelines only.
export const sharedPathWidth=3
const half=[data.width/2,data.height/2]
export const kallioSharedPaths=data.paths.flatMap(({id,points})=>{
  const sections:{id:number; points:number[][]}[]=[]
  let current:number[][]|undefined
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i], interval=clipSegment(a,b,half)
    if (!interval) { current=undefined; continue }
    const [start,end]=interval
    const at=(t:number)=>t===0 ? a : t===1 ? b : a.map((v,axis)=>v+t*(b[axis]-v))
    if (!current || start>0) {
      current=[at(start)]
      sections.push({id,points:current})
    }
    current.push(at(end))
    if (end<1) current=undefined
  }
  return sections
})
