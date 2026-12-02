import { neutral, start, step } from './sim/intersection'

let state = start()
while (state.outcome === 'driving') state = step(state, { ...neutral, gas: true })
document.querySelector('output')!.textContent = `Esimerkkiajo kesti ${(state.tick / 60).toFixed(1)} sekuntia.`
