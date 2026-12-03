import { HZ, moveVehicle, pedals, type Input, type Vehicle } from './vehicle'

export interface AssistSettings { abs:boolean, esc:boolean }
export const standardAssists: AssistSettings = {abs:true,esc:true}

export function validAssists(value: unknown): value is AssistSettings {
  return typeof value === 'object' && value !== null && 'abs' in value && typeof value.abs === 'boolean' &&
    'esc' in value && typeof value.esc === 'boolean'
}

export function startAssists(settings: AssistSettings) {
  return {...settings, travelHeading:0, yawRate:0, absActive:false, escActive:false, locked:false,
    lockTicks:0, maxSlip:0}
}
export type AssistRun = ReturnType<typeof startAssists>

export function assistActivity(run: AssistRun) {
  return [run.absActive && 'ABS säätää jarrutusta',run.locked && 'Pyörät lukossa',run.escActive && 'Ajonvakautus korjaa luistoa'].filter(Boolean).join(' · ')
}

const limit = (value:number, bound:number) => Math.max(-bound,Math.min(bound,value))
const angleDifference = (a:number,b:number) => Math.atan2(Math.sin(a-b),Math.cos(a-b))

// A fixed-step teaching model. Body yaw can outrun the direction of travel when
// the rear tyres slide. The ground track stays within the surface friction budget.
export function moveWithAssists(previous: Vehicle, input: Input, run: AssistRun, grip: number) {
  const {brake} = pedals(previous,input)
  const moving = Math.abs(previous.speed) > 0.6
  const lockDemand = moving && 0.45+brake*8.55 > grip
  const absActive = lockDemand && run.abs
  const locked = lockDemand && !run.abs
  // With ABS the modulated brake pressure leaves some grip to steer.
  const fraction = locked ? 0.78 : 1-0.18*Math.min(1,Math.abs(previous.steering)/0.15)
  const brakeGain = lockDemand ? (grip*fraction-0.45)/brake : 8.55
  const motion = moveVehicle(previous,input,brakeGain,9,grip)
  const speed = motion.speed
  const longitudinal = (speed-previous.speed)*HZ
  const lateral = Math.sqrt(Math.max(0,grip**2-longitudinal**2))
  const maxRate = lateral/Math.max(0.6,Math.abs(speed))
  const requested = speed*Math.tan(motion.steering)/2.65
  const supported = locked ? 0 : limit(requested,maxRate)
  const excess = locked ? 0 : limit(requested-supported,1.3)
  const slip = angleDifference(previous.heading,run.travelHeading)
  const escActive = run.esc && moving && !locked && (Math.abs(excess)>0.08 || Math.abs(slip)>0.06)
  const targetYaw = escActive ? supported-limit(slip*2,0.65) : supported+excess*0.42
  const yawRate = speed === 0 ? 0 : run.yawRate+(targetYaw-run.yawRate)*(escActive ? 0.24 : 0.12)
  const heading = previous.heading+yawRate/HZ
  const trackRate = locked ? 0 : limit(supported+slip*2,maxRate)
  const travelHeading = speed === 0 ? heading : run.travelHeading+trackRate/HZ
  const bearing = (run.travelHeading+travelHeading)/2
  return {...motion,x:previous.x+speed*Math.sin(bearing)/HZ,z:previous.z-speed*Math.cos(bearing)/HZ,heading,
    assists:{...run,travelHeading,yawRate,absActive,escActive,locked,lockTicks:run.lockTicks+Number(locked),
      maxSlip:Math.max(run.maxSlip,Math.abs(angleDifference(heading,travelHeading)))}}
}
