import { describe, expect, it } from 'vitest'
import { playRecording } from '../src/sim/headless'
import { digest } from '../src/sim/golden'
import corpus from './golden/replays.json'

// A fixed corpus of recorded drives, two per scenario. Replaying each must reproduce the same
// final car pose, outcome, events and grades, so a sim change that alters an old replay version
// fails here. Regenerate only for a deliberate change: npm run golden:update
describe('golden replay corpus', () => {
  it('replays every recorded drive to the same result', async () => {
    expect(Object.keys(corpus).length).toBeGreaterThan(160)
    for (const [id, golden] of Object.entries(corpus as Record<string, { replay: unknown, digest: unknown }>)) {
      const report = await playRecording(golden.replay)
      expect(digest(report), id).toEqual(golden.digest)
    }
  }, 240_000)
})
