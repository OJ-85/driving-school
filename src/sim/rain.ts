// A full outward and return stroke takes 1.5 seconds at 60 simulation ticks/s.
export const sweepTicks = 90

export interface RainState {
  wipers: boolean
  cycleStart: number | null
  previousCycle: number | null
}

export function startRain(): RainState {
  return { wipers: false, cycleStart: null, previousCycle: null }
}

export function advanceRain(state: RainState, tick: number, request?: boolean): RainState {
  const wipers = request ?? state.wipers
  if (wipers && (state.cycleStart === null || tick - state.cycleStart >= sweepTicks))
    return { wipers, cycleStart: tick, previousCycle: state.cycleStart }
  return wipers === state.wipers ? state : { ...state, wipers }
}
