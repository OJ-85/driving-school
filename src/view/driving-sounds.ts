import { cityTraffic } from '../content/city-drives'
import { vehiclePoses } from '../content/city-traffic'
import type { Session } from '../sim/replay'
import { createSlipMeter } from './tyre-slip'
import { emergencySignalPhase } from '../sim/emergency-vehicle'
import { junctionWinter } from '../content/winter-junction'
import { nightRoad } from '../sim/night-road'
import { leftTurn } from '../sim/left-turn'
import { overtaking } from '../sim/overtaking'
import { circulatingPose } from '../sim/roundabout-road'
import { roadworks } from '../sim/roadworks'
import { ruralTraffic } from '../sim/rural-tour'
import { visibleOncoming } from '../sim/exam-route'
import { HZ } from '../sim/vehicle'

export function sirenLevels(state?: Session) {
  if (state?.world !== 'street' && state?.world !== 'lane-change') return
  const actor = state.world === 'street' ? state.traffic.find(a => a.ambulance) : state.rearAmbulance
  if (!actor) return
  const dx = actor.x-state.x, dz = actor.z-state.z, distance = Math.hypot(dx,dz)
  if (distance >= 100) return
  return {hz:emergencySignalPhase(state.tick) ? 720 : 540, distance, gain:0.14*(1-distance/100)**2,
    pan:Math.max(-1,Math.min(1,(dx*Math.cos(state.heading)+dz*Math.sin(state.heading))/Math.max(3,distance)))}
}

/** Pitch factor for a source closing in (higher) or moving away (lower), from two distance samples. */
export function dopplerFactor(before: {distance: number, tick: number} | undefined, distance: number, tick: number, hz = 60) {
  if (!before || tick <= before.tick || tick - before.tick > hz) return 1
  const closing = (before.distance - distance) * hz / (tick - before.tick)
  return Math.max(0.85, Math.min(1.15, 343 / (343 - Math.max(-60, Math.min(60, closing)))))
}

function passingTraffic(state: Session) {
  let level = 0, pan = 0
  function vehicle(x: number, z: number, speed: number) {
    const dx = x - state.x, dz = z - state.z
    const distance = Math.hypot(dx, dz)
    const strength = Math.max(0, 1 - distance / 55) ** 2 * Math.min(1, Math.abs(speed) / 12)
    if (strength <= level) return
    level = strength
    pan = Math.max(-1, Math.min(1, (dx * Math.cos(state.heading) + dz * Math.sin(state.heading)) / Math.max(3, distance)))
  }
  switch (state.world) {
    case 'kallio':
      if (state.oncoming) vehicle(state.oncoming.x,state.oncoming.z,state.oncoming.speed)
      break
    case 'street':
    case 'motorway':
    case 'rural-entry':
      state.traffic.forEach(a => vehicle(a.x, a.z, a.speed))
      if (state.world === 'street' && state.tram) vehicle(state.tram.x, state.tram.z, state.tram.speed)
      if (state.world === 'street' && state.turner) vehicle(state.turner.x, state.turner.z, state.turner.speed)
      break
    case 'left-turn': state.traffic.forEach(a => vehicle(leftTurn.map.laneX, a.z, a.speed)); break
    case 'lane-change':
      if (state.zipper) vehicle(state.trafficX,state.zipper.followerZ,state.zipper.followerSpeed)
      vehicle(state.trafficX,state.trafficZ,state.trafficSpeed)
      break
    case 'city-drive': {
      const {actors} = cityTraffic(state.scenarioId)
      state.traffic?.forEach((a, i) => {
        if (a.phase !== 'moving') return
        for (const pose of vehiclePoses(actors[i], a.at)) vehicle(pose.x, pose.z, a.speed)
      })
      break
    }
    case 'departure': vehicle(state.trafficX, state.trafficZ, state.trafficSpeed); break
    case 'narrow-street': vehicle(state.oncomingX, state.oncomingZ, state.oncomingSpeed); break
    case 'night-road': {
      const {oncoming} = state.meetingTraffic ?? nightRoad.traffic
      if (!state.animal) vehicle(oncoming.x,state.oncomingZ,oncoming.speed)
      break
    }
    case 'roadworks': vehicle(-roadworks.map.halfWidth/2,state.oncomingZ,state.oncomingSpeed); break
    case 'railway': if (state.train) vehicle(state.train.x,0,state.train.speed); break
    case 'bus-stop': vehicle(state.busX, state.busZ, state.busSpeed); break
    case 'roundabout': {
      const car = circulatingPose(state.trafficDistance,state.scenarioId)
      vehicle(car.x, car.z, state.trafficSpeed)
      break
    }
    case 'free-drive':
      if (state.neighbour) vehicle(state.neighbour.x,state.neighbour.z,state.neighbour.speed)
      state.districtTraffic?.cars.forEach(a=>vehicle(a.x,a.z,a.speed))
      break
    case 'rural-tour': ruralTraffic(state, 60).forEach(a => vehicle(a.x, a.z, a.speed)); break
    case 'exam-road': visibleOncoming(state).forEach(a => vehicle(a.x, a.z, a.speed)); break
    case 'overtaking':
      vehicle(overtaking.spawn.x, state.lead.z, state.lead.speed)
      state.oncoming.forEach(a => vehicle(-overtaking.spawn.x, a.z, a.speed))
      break
  }
  return { level, pan }
}

const tireTone = {
  dry: {hz: 620, gain: 0.21}, wet: {hz: 1900, gain: 0.32},
  snow: {hz: 440, gain: 0.29}, ice: {hz: 1060, gain: 0.12},
  gravel: {hz: 1150, gain: 0.31}, mud: {hz: 520, gain: 0.34},
}

export function drivingSoundLevels(state: Session) {
  const car = state.world === 'exam-road' && state.parking ? state.parking : state
  const speed = Math.abs(car.speed), rolling = Math.min(1, speed / 22)
  const surface = car.world === 'course' || car.world === 'crossing' ? car.surface : car.world === 'street' && car.rain ? 'wet' : car.world === 'street' && junctionWinter(car.junction) ? 'snow' : 'dry'
  const tire = car.world === 'rural-tour' && car.thaw
    ? tireTone[car.thaw.wheels ? 'mud' : 'gravel'] : tireTone[surface ?? 'dry']
  const engineOff = car.world === 'course' && (car.drill === 'inspection' || car.exit?.engineOff || car.manual?.running === false)
  const traffic = passingTraffic(state)
  const engineHz = car.world === 'course' && car.manual?.shift ? car.manual.shift.rpm / 30 : 29 + Math.min(speed, 27) * 1.65 + 27 * car.pedal
  return {
    engineHz,
    engineGain: engineOff ? 0 : 0.055 + 0.075 * car.pedal + 0.014 * rolling,
    // Small speakers drop the 29–76 Hz fundamental, so a load-dependent harmonic body carries the engine.
    bodyHz: Math.min(400, Math.max(100, engineHz * 3.5)),
    bodyGain: engineOff ? 0 : 0.018 + 0.05 * car.pedal + 0.012 * rolling,
    tireHz: tire.hz + 430 * rolling, tireGain: tire.gain * Math.sqrt(rolling),
    // Wind sits below the tyre band and fades to a faint outdoor ambience when the car stands still.
    windHz: 160 + 520 * rolling,
    windGain: 0.01 + 0.004 * Math.sin(state.tick / HZ * 0.7) + 0.15 * rolling * rolling,
    // Rain patter on the roof; the wipers add their own sweep sound.
    rainGain: 'rain' in car && car.rain ? 0.045 + 0.02 * rolling : 0,
    trafficGain: 0.55 * traffic.level, trafficHz: 440 + 1700 * traffic.level, trafficPan: traffic.pan,
  }
}

export function roadNoise(context: AudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
  const samples = buffer.getChannelData(0)
  let seed = 937
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samples[i] = seed / 0x80000000 - 1
  }
  return buffer
}

export function startDrivingSounds(context: AudioContext, target: GainNode, noise: AudioBuffer) {
  const mix = context.createGain()
  mix.connect(target)
  const engine = context.createOscillator(), engineLevel = context.createGain()
  engine.setPeriodicWave(context.createPeriodicWave(new Float32Array(9),
    new Float32Array([0, 0.85, 0.48, 0.27, 0.34, 0.09, 0.15, 0.05, 0.08])))
  engine.frequency.value = 29
  engineLevel.gain.value = 0
  engine.connect(engineLevel).connect(mix)
  const body = context.createOscillator(), bodyFilter = context.createBiquadFilter(), bodyLevel = context.createGain()
  body.type = 'sawtooth'
  body.frequency.value = 100
  bodyFilter.type = 'lowpass'
  bodyFilter.frequency.value = 650
  bodyLevel.gain.value = 0
  body.connect(bodyFilter).connect(bodyLevel).connect(mix)
  const source = context.createBufferSource()
  source.buffer = noise
  source.loop = true
  const stereo = context.createStereoPanner()
  stereo.connect(mix)
  function noiseBand(type: BiquadFilterType, destination: AudioNode) {
    const filter = context.createBiquadFilter(), level = context.createGain()
    filter.type = type
    filter.Q.value = 0.7
    level.gain.value = 0
    source.connect(filter).connect(level).connect(destination)
    return { frequency: filter.frequency, gain: level.gain }
  }
  const tires = noiseBand('bandpass', mix), wind = noiseBand('lowpass', mix), passing = noiseBand('bandpass', stereo)
  // A narrow high band over the rolling noise reads as tyre scrub at the grip limit.
  const scrub = noiseBand('bandpass', mix), measureSlip = createSlipMeter()
  const patter = noiseBand('highpass', mix)
  patter.frequency.value = 3800
  scrub.frequency.value = 2400
  engine.start()
  body.start()
  source.start()
  let previousTick = -Infinity, previousSpeech = false
  return {
    update(state: Session, speaking: boolean) {
      if (state.tick >= previousTick && state.tick - previousTick < 4 && speaking === previousSpeech) return
      previousTick = state.tick
      previousSpeech = speaking
      const sound = drivingSoundLevels(state), now = context.currentTime
      function set(param: AudioParam, value: number) { param.setTargetAtTime(value, now, 0.045) }
      set(engine.frequency, sound.engineHz)
      set(engineLevel.gain, sound.engineGain)
      set(body.frequency, sound.bodyHz)
      set(bodyLevel.gain, sound.bodyGain)
      set(tires.frequency, sound.tireHz)
      set(tires.gain, sound.tireGain)
      set(wind.frequency, sound.windHz)
      set(wind.gain, sound.windGain)
      const slip = measureSlip(state)
      set(scrub.frequency, 2100 + 900 * slip)
      set(scrub.gain, 0.28 * slip)
      set(patter.gain, sound.rainGain)
      set(passing.frequency, sound.trafficHz)
      set(passing.gain, sound.trafficGain)
      set(stereo.pan, sound.trafficPan)
      set(mix.gain, speaking ? 0.4 : 1)
    },
    stop() {
      const now = context.currentTime
      mix.gain.cancelScheduledValues(now)
      mix.gain.setTargetAtTime(0, now, 0.008)
      engine.stop(now + 0.04)
      body.stop(now + 0.04)
      source.stop(now + 0.04)
      source.onended = () => { engine.disconnect(); body.disconnect(); source.disconnect(); mix.disconnect(); stereo.disconnect() }
    },
  }
}
