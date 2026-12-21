import type {Session} from '../sim/replay'
import {drawTrace,positionTrace} from './recorded-trace'

export function riskTrace(frames:readonly Session[]) {
  const trace=positionTrace(frames)
  return (tick:number,point?:{x:number,z:number},gate?:{x:number,z:number,width:number})=>{
    drawTrace('risk-trace',trace(tick))
    const marker=document.getElementById('risk-contact')!
    marker.setAttribute('display',point?'inline':'none')
    if(point) marker.setAttribute('transform','translate('+point.x+' '+point.z+')')
    const opening=document.getElementById('risk-gate')!
    opening.setAttribute('display',gate?'inline':'none')
    if(gate) {
      const left=gate.x-gate.width/2,right=gate.x+gate.width/2
      const ring=(x:number)=>'M'+x+' '+(gate.z-.55)+' a.55 .55 0 1 1 0 1.1 a.55 .55 0 1 1 0 -1.1'
      opening.setAttribute('d',ring(left)+ring(right)+' M'+(left+.55)+' '+gate.z+' H'+(right-.55))
    }
  }
}
