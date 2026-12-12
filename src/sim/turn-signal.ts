import { HZ, type Signal } from './vehicle'

export type SignalFault = 'missing' | 'late' | 'wrong' | 'cancelled'
type Side=Exclude<Signal,'off'>

export function signalAtTurnStart(signal:Signal,side:Side,lead:number):SignalFault|undefined {
  if (signal==='off') return 'missing'
  if (signal!==side) return 'wrong'
  // Half a second of advance notice is a simulator scoring threshold.
  if (lead<HZ/2) return 'late'
}

export function signalDuringTurn(fault:SignalFault|undefined,signal:Signal,side:Side,aligned:boolean) {
  if (fault==='missing' && signal!=='off') return signal===side ? 'late' : 'wrong'
  if (!fault && signal!==side && !aligned) return signal==='off' ? 'cancelled' : 'wrong'
  return fault
}
