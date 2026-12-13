// @ts-check
// Records the golden replay corpus in tests/golden/replays.json. Run only after a deliberate sim change.
import { writeFile } from 'node:fs/promises'
import { driveScenario, scenarioIds } from '../src/sim/headless.ts'
import { boldDriver, carefulDriver, digest } from '../src/sim/golden.ts'

/** @type {Record<string, { replay: unknown, digest: unknown }>} */
const corpus = {}
for (const id of scenarioIds()) {
  for (const [name, decide, ticks] of /** @type {const} */ ([['bold', boldDriver, 900], ['careful', carefulDriver, 1800]])) {
    const { report, replay } = await driveScenario(id, 4242, ticks, decide, true)
    corpus[id + '#' + name] = { replay, digest: digest(report) }
  }
}
await writeFile(new URL('../tests/golden/replays.json', import.meta.url), JSON.stringify(corpus) + '\n')
console.log(`Recorded ${Object.keys(corpus).length} golden replays.`)
