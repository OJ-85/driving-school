export type SpeedEvent = {tick:number,rule:'speed',speedKmh:number,limit:number}

// Compare in simulation units so 30 / 3.6 * 3.6 does not round above the limit.
export function firstSpeedEvent(events:readonly {rule:string}[],tick:number,speed:number,limit:number):SpeedEvent|undefined {
  if (speed>limit/3.6 && !events.some(event=>event.rule==='speed')) {
    return {tick,rule:'speed',speedKmh:speed*3.6,limit}
  }
}
