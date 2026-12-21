import {freeDriveId} from '../src/content/free-driving'
import {driveReport,packReplay} from '../src/learning/history'
import {prepareCollisions} from '../src/sim/collisions'
import {reconstruct,retryBeforeEvent} from '../src/sim/replay'
import {freeRoute} from './free-route'

// Miss the STOP line on Torikatu, then turn onto Puistokatu without checking.
export async function retryGrades(checks: 'none'|'mirror'|'both' = 'mirror') {
  await prepareCollisions()
  const drive = freeRoute('right',2250,(tick,s) => tick < 1000 ? {} : {
    steer:tick>=2120 && s.heading<3.12 ? 1 : 0,
    brake:tick>=1709 && tick<1970, gas:(tick<1709 || tick>=1970) && s.speed<5,
    signal:tick===2010 ? 'right' : undefined,
  })
  const original = driveReport(drive.state,freeDriveId,'Koivula')
  const {record,state} = retryBeforeEvent(drive.record,original.assessment.events[1].tick)
  record.inputs.push(...drive.record.inputs.slice(state.tick))
  if (checks !== 'none') record.inputs[2030-1] = {...record.inputs[2030-1],check:'mirror-right'}
  if (checks === 'both') record.inputs[2040-1] = {...record.inputs[2040-1],check:'shoulder-right'}
  const end = reconstruct(record).at(-1)!
  const report = driveReport(end,freeDriveId,'Koivula',undefined,state.tick)
  report.endedAt = original.endedAt+1
  return {original, report, replay:packReplay(record)}
}
