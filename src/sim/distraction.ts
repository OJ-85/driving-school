import type { Gaze } from './observation'
import { HZ, type Input } from './vehicle'

export type DistractionKind = 'phone' | 'passenger' | 'fatigue'
export const offerTicks=5*HZ
export const readingTicks=4*HZ
export interface Distraction {
  kind: DistractionKind
  cueTick: number
  engagedAt: number | null
  deferredAt: number | null
  returnedAt: number | null
  enteredAt: number | null
  awayTicks: number
  awayMetres: number
}
export function isDistractionKind(value: string): value is DistractionKind {
  return value === 'phone' || value === 'passenger' || value === 'fatigue'
}
export function startDistraction(kind:string,seconds:number): Distraction {
  if (!isDistractionKind(kind)) throw Error('Tuntematon häiriötekijä.')
  return {kind,cueTick:Math.round(seconds*HZ),engagedAt:null,deferredAt:null,returnedAt:null,enteredAt:null,awayTicks:0,awayMetres:0}
}
export function attentionPhase(d: Distraction,tick:number) {
  if (tick < d.cueTick) return 'waiting'
  if (d.kind === 'fatigue') return 'tired'
  if (d.engagedAt !== null && d.returnedAt === null) return 'reading'
  return d.deferredAt === null && d.engagedAt === null && tick < d.cueTick+offerTicks ? 'offered' : 'over'
}
export function advanceAttention(previous: Distraction,tick:number,action: Input['attention'],distance:number) {
  const phase = attentionPhase(previous,tick)
  let d = previous
  if (phase === 'offered' && action === 'engage') d = {...d,engagedAt:tick}
  if (phase === 'offered' && action === 'defer') d = {...d,deferredAt:tick}
  if (phase === 'reading' && previous.engagedAt !== null && (action === 'return' || tick-previous.engagedAt >= readingTicks)) d = {...d,returnedAt:tick}
  if (d.engagedAt !== null && d.returnedAt === null)
    return {...d,awayTicks:d.awayTicks+1,awayMetres:d.awayMetres+distance}
  return d
}
export function attentionGaze(d: Distraction | undefined,gaze:Gaze): Gaze {
  return d && d.engagedAt !== null && d.returnedAt === null ? d.kind === 'phone' ? 'down' : 'right' : gaze
}
export const distractionCue = {
  phone:'Puhelimeen saapui viesti',passenger:'Matkustaja tarjosi kutsukorttia',fatigue:'Silmäluomet painuvat ja haukottelet toistuvasti',
} satisfies Record<DistractionKind,string>
