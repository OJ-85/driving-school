import ruralTour from '../content/rural-tour.json'

// Inclusive replay ticks. Tick 0 is the spawn, input 0 produces tick 1.
// Absence means that this recording predates tracking, not zero assistance.
export type AssistedStretch = [first:number,last:number]
export const assistedRoute = ruralTour.scenarios.generated.id

export function recordAssistance(stretches:AssistedStretch[],tick:number) {
  const prior=stretches.at(-1)
  if(prior && prior[1]===tick-1) prior[1]=tick
  else stretches.push([tick,tick])
}

export function validAssistance(stretches:unknown,scenarioId:string,ticks:number) {
  if(stretches===undefined) return true
  if(scenarioId!==assistedRoute || !Array.isArray(stretches) || stretches.length>Math.ceil(ticks/2)) return false
  let previous=-1
  for(const entry of stretches) {
    if(!Array.isArray(entry) || entry.length!==2) return false
    const [first,last]=entry
    if(!Number.isInteger(first) || !Number.isInteger(last) || first<=previous+1 || first>last || last>ticks) return false
    previous=last
  }
  return true
}

export function assistedTicks(stretches?:readonly AssistedStretch[]) {
  return stretches?.reduce((sum,[first,last])=>sum+last-first+1,0)
}

export function assistedAt(stretches:readonly AssistedStretch[],tick:number) {
  let left=0,right=stretches.length
  while(left<right) {
    const mid=Math.floor((left+right)/2)
    if(stretches[mid][1]<tick) left=mid+1
    else right=mid
  }
  return left<stretches.length && stretches[left][0]<=tick
}
