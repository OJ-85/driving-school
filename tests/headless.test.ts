import { expect, it } from 'vitest'
import { assess } from '../src/learning/assessment'
import { playRecording } from '../src/sim/headless'
import { newRecording, reconstruct } from '../src/sim/replay'
import { neutral } from '../src/sim/vehicle'

it.each([1, 2, 3] as const)('replays browser recordings and packed issue reports using version %d', async version => {
  const braketime = 24
  const contact = version === 3 ? 290 : 289
  const brake = { ...neutral, brake: true }, gas = { ...neutral, gas: true }
  const header = { ...newRecording(85, 'koivula-pedestrian'), version }
  const record = { ...header, inputs: Array.from({length:contact}, (_, i) => i < braketime ? brake : gas) }
  const { inputs, ...metadata } = record
  const issue = { version: 1, tick: contact, replay: { ...metadata,
    runs: [{ input: brake, ticks: braketime }, { input: gas, ticks: inputs.length-braketime }] } }
  const final = await playRecording(issue)
  const frames = reconstruct(record)
  expect(final.state).toEqual(frames[contact])
  expect(final.assessment).toEqual(assess(frames[contact]))
  expect(final).toMatchObject({ tick: contact, outcome: 'collision' })
  expect((await playRecording(record, contact-1)).state).toEqual(frames[contact-1])
  expect((await playRecording(issue, 0)).state).toEqual(frames[0])
})

it('rejects corrupt controls, repeat counts, versions and out-of-range replay seeks', async () => {
  const header = newRecording()
  const run = { input: neutral, ticks: 2 }
  for (const corrupt of [{ ...run, ticks: -1 }, { ...run, ticks: 0.5 }, { ...run, input: { ...neutral, look: 3 } }])
    await expect(playRecording({ ...header, runs: [corrupt] })).rejects.toThrow()
  await expect(playRecording({ ...header, version: 4 })).rejects.toThrow()
  await expect(playRecording({ ...header, runs: [run] }, 3)).rejects.toThrow()
})
