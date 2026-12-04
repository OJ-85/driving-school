import {HZ, type Vehicle} from './vehicle'

export interface EconomyDrive {
  minSpeed:number
  maxSpeed:number
  cycles:number
  pending:{startTick:number,entrySpeed:number,brakingLow:number} | null
  limitEntry:{tick:number,speed:number} | null
}

export function startEconomy(speed:number):EconomyDrive {
  return {minSpeed:speed,maxSpeed:speed,cycles:0,pending:null,limitEntry:null}
}

export function measureSteadyDriving(previous:EconomyDrive, before:Vehicle, car:Vehicle, tick:number, eligible:boolean):EconomyDrive {
  let {pending,cycles}=previous
  // Count a brake-and-reaccelerate pair only on the designated empty straight.
  // The thresholds distinguish a measurable cycle from small pedal corrections.
  if (!eligible || car.speed<2 || car.gear!=='D' || pending && tick-pending.startTick>10*HZ) pending=null
  else if (car.brake>=.1 && before.brake<.1) pending={startTick:tick,entrySpeed:before.speed,brakingLow:car.speed}
  else if (pending && car.brake>=.1) pending={...pending,brakingLow:Math.min(pending.brakingLow,car.speed)}
  else if (pending && car.pedal>.1 && car.speed>before.speed && pending.entrySpeed-pending.brakingLow>=8/3.6 && car.speed>=pending.entrySpeed-1/3.6) {
    cycles++
    pending=null
  }
  const speed=Math.abs(car.speed)
  return {...previous,pending,cycles,minSpeed:Math.min(previous.minSpeed,speed),maxSpeed:Math.max(previous.maxSpeed,speed)}
}
