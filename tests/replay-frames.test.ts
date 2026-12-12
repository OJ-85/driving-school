import { beforeAll, expect, it } from 'vitest'
import { prepareCollisions } from '../src/sim/collisions'
import { boldDriver, carefulDriver } from '../src/sim/golden'
import { advanceSession, newRecording, reconstruct, startRecording } from '../src/sim/replay'
import { checkedInput } from '../src/sim/drive-input'
import { ReplayFrames } from '../src/sim/replay-frames'

beforeAll(() => prepareCollisions())

function drive(scenarioId: string, driver: typeof boldDriver, ticks: number) {
  const record = newRecording(7, scenarioId)
  let state = startRecording(record)
  while (record.inputs.length < ticks && state.outcome === 'driving') {
    const input = checkedInput(driver(state), 'test', false)
    record.inputs.push(input)
    state = advanceSession(state, input, record.version)
  }
  return record
}

it('re-simulates any frame of a replay from keyframes', () => {
  for (const [id, driver] of [['koivula-cycle-crossing', carefulDriver], ['rantavayla-talvi', boldDriver], ['koivula-free-drive-v1', boldDriver]] as const) {
    const record = drive(id, driver, 700)
    const all = reconstruct(record)
    expect(all.length, id).toBeGreaterThan(340)
    const frames = ReplayFrames.fromFrames(record, all, 60)
    const order = [all.length - 1, 0, 61, 60, 59, 300, 301, 299, 650, 1, all.length - 2, 120, 333, 332]
    for (const index of order.filter(i => i < all.length)) expect(frames.at(index), id + ' ' + index).toEqual(all[index])
    for (let i = 0; i < all.length; i += 7) expect(frames.at(i)!.tick).toBe(all[i].tick)
    expect(frames.last).toBe(all[all.length - 1])
    expect(frames.at(all.length)).toBeUndefined()
    expect(ReplayFrames.fromRecording(record, 60).at(333)).toEqual(all[333])
  }
})
