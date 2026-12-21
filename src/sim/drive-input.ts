import { isCheck, validHeadPose } from './observation'
import { freeDestinations, supportsFreeNavigation } from '../content/free-driving'
import { neutral, type Input } from './vehicle'

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype
}

const allowed: Record<Exclude<keyof Input, 'check' | 'head'>, readonly unknown[]> = {
  navigate:freeDestinations,
  manualGear:[2,3], clutch:['lift'], restart:[true,false], parkingDisc:['none'],
  gas: [true, false], brake: [true, false], look: [-1,0,1], steer: [-1,0,1], analog: [true],
  selectGear: ['P','R','N','D'], signal: ['off','left','right'],
  cabin: ['door','belt','seat-low','seat-middle','seat-high','inspect-component','approve-component','hold-component','parking-brake','stop-engine','open-driver-door','leave-vehicle','finish'],
  parkingBrake: [true,false], horn: [true,false], hazardLights: [true,false], frontFog: [true,false], rearFog: [true,false], demister: [true,false], wipers: [true,false], highBeam: [true,false], spotHazard: [true,false], attention:['engage','defer','return'],
}

function validateInput(input: unknown, where: string): asserts input is Input {
  if (!isPlainObject(input)) throw new Error(where + ' tarvitsee syöteobjektin.')
  for (const [key, val] of Object.entries(input)) {
    if (key === 'parkingDisc' && typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < 1440) continue
    if (typeof val === 'number' && (key === 'steer' || key === 'gas' || key === 'brake' || key === 'clutch') &&
        val >= (key === 'steer' ? -1 : 0) && val <= 1) continue
    if (key === 'head' && (val === undefined || (validHeadPose(val) && input.look === 0 && input.check === undefined))) continue
    if (key === 'check') {
      if (val === undefined || (typeof val === 'string' && isCheck(val))) continue
    } else if (Object.hasOwn(allowed, key)) {
      if (val === undefined && !Object.hasOwn(neutral, key)) continue
      if (allowed[key as keyof typeof allowed].includes(val)) continue
    }
    throw new Error(where + ' sisältää virheellisen ajosyötteen: ' + key)
  }
  if (!('gas' in input && 'brake' in input && 'look' in input)) throw new Error(where + ' tarvitsee gas-, brake- ja look-arvot.')
}

export function checkedInput(value: unknown, where: string, partial: boolean, version?:number) {
  const input = partial && isPlainObject(value) ? { ...neutral, ...value } : value
  validateInput(input, where)
  if(input.navigate!==undefined && !supportsFreeNavigation(version)) throw Error(where+' ei tue määränpään vaihtoa.')
  return input
}
