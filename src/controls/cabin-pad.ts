import type { Cabin } from '../sim/practice'
import type { CabinAction } from '../sim/vehicle'

export type Checklist = 'inspection' | 'exit'
export type CabinCommand = CabinAction | 'seat'

// Keep the controller labels on the checklist and the commands in the same table.
const shortcuts = [
  {index:0, label:'A', inspection:'finish', exit:'leave-vehicle'},
  {index:1, label:'B', inspection:'seat', exit:undefined},
  {index:2, label:'X', inspection:'door', exit:'parking-brake'},
  {index:3, label:'Y', inspection:'belt', exit:'stop-engine'},
  {index:5, label:'RB', inspection:'inspect-component', exit:'open-driver-door'},
  {index:2, label:'LB + X', inspection:'approve-component', exit:undefined, layer:true},
  {index:3, label:'LB + Y', inspection:'hold-component', exit:undefined, layer:true},
] satisfies {index:number,label:string,inspection:CabinCommand,exit?:CabinCommand,layer?:boolean}[]

export function cabinShortcut(action:CabinCommand) {
  return shortcuts.find(s=>s.inspection===action || s.exit===action)?.label
}

export function cabinCommand(task:Checklist,layer:boolean,pressed:(index:number)=>boolean) {
  const commands=shortcuts.filter(s=>!!s.layer===layer && pressed(s.index))
  // Simultaneous buttons must never decide a technical check or finish a task.
  if(commands.length===1) return commands[0][task]
}

export function nextSeat(current:Cabin['seat']) {
  if(current==='seat-low') return 'seat-middle'
  if(current==='seat-middle') return 'seat-high'
  return 'seat-low'
}

export const padCheck = {
  'mirror-left':'←', 'mirror-center':'↑', 'mirror-right':'→', 'shoulder-left':'R3 + ←',
} as const
