import crossings from '../../data/osm/kallio-crossings-v1.json'
import { approachWidth, kallioBlock } from './kallio-approach'

export { crossings as kallioCrossings }

// Modelled paint dimensions on the seven-metre carriageway. The path supplies
// the direction across the street, perpendicular to the long side of each bar.
export const approachCrossingStripes = crossings.filter(crossing=>
  crossing.marked && !crossing.construction && crossing.roads.some(id=>kallioBlock.wayIds.includes(id))
).flatMap(({point:[x,z],axis:[dx,dz]})=>{
  const pitch=approachWidth/8
  return Array.from({length:8},(_,i)=>{
    const offset=(i-3.5)*pitch
    return {x:x+dx*offset,z:z+dz*offset,heading:Math.atan2(dz,dx),width:0.44,length:3}
  })
})
