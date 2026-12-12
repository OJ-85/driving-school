import { describe, expect, it } from 'vitest'
import { areas } from '../src/learning/areas'
import { exportVersion, migrateExport, NewerExportError, withAllAreas } from '../src/learning/save-format'
import { validSavedAssessment } from '../src/learning/drive-sync'

describe('save formats', () => {
  it('imports the current export version and rejects unknown or newer files', () => {
    const file = { format: 'ajovuoro', version: exportVersion, progress: {} }
    expect(migrateExport(file)).toEqual(file)
    expect(() => migrateExport({ format: 'other', version: 1 })).toThrow()
    expect(() => migrateExport({ format: 'ajovuoro', version: 0 })).toThrow()
    expect(() => migrateExport({ format: 'ajovuoro', version: exportVersion + 1 })).toThrow(NewerExportError)
  })

  it('fills in assessment areas that an older drive did not have', () => {
    const old = { events: [], scores: [{ area: areas[2], grade: 4 as const }, { area: areas[0], grade: null }] }
    expect(validSavedAssessment(old as any, 100)).toBe(true)
    const filled = withAllAreas(old as any)
    expect(filled.scores.map(score => score.area)).toEqual([...areas])
    expect(filled.scores[2].grade).toBe(4)
    expect(filled.scores[1].grade).toBeNull()
    const complete = withAllAreas(filled)
    expect(complete).toBe(filled)
  })

  it('still rejects duplicate or unknown areas', () => {
    expect(validSavedAssessment({ events: [], scores: [{ area: areas[0], grade: 3 }, { area: areas[0], grade: 3 }] } as any, 10)).toBe(false)
    expect(validSavedAssessment({ events: [], scores: [{ area: 'Muu', grade: 3 }] } as any, 10)).toBe(false)
    expect(validSavedAssessment({ events: [], scores: [] } as any, 10)).toBe(false)
  })
})

import { recordInput } from '../src/sim/replay'
describe('recording', () => {
  it('reuses the previous input object when a tick repeats it', () => {
    const inputs: any[] = []
    recordInput(inputs, { gas: true, brake: false, look: 0, head: { yaw: 0.1 } } as any)
    recordInput(inputs, { gas: true, brake: false, look: 0, head: { yaw: 0.1 } } as any)
    recordInput(inputs, { gas: true, brake: false, look: 0, head: { yaw: 0.2 } } as any)
    recordInput(inputs, { gas: true, brake: false, look: 0 } as any)
    expect(inputs).toHaveLength(4)
    expect(inputs[1]).toBe(inputs[0])
    expect(inputs[2]).not.toBe(inputs[1])
    expect(inputs[3]).not.toBe(inputs[2])
    expect(inputs[2].head.yaw).toBe(0.2)
  })
})
