import type { DrivingSpeech } from './driving-speech'
import type { MediaPreferences } from '../controls/media-preferences'
import { indicatorBeat } from '../sim/vehicle'
import { dopplerFactor, roadNoise, sirenLevels, startDrivingSounds } from './driving-sounds'
import { eventSounds, type EventSound } from './event-sounds'
import type { Session } from '../sim/replay'

type DrivingCue = DrivingSpeech['recording']
const voiceFiles = import.meta.glob<string>('../audio/fi/**/*.mp3', { eager: true, import: 'default', query: '?url&no-inline' })

export type SirenPlayback = Pick<ReturnType<typeof createDriveAudio>, 'activateSiren' | 'siren'>

// Audio follows the simulation. It never advances its clock or changes a recording.
export function createDriveAudio(settings: () => MediaPreferences) {
  let context: AudioContext | undefined
  let master: GainNode | undefined
  let stopHorn: (() => void) | undefined
  let sirenNodes: {tone:OscillatorNode, level:GainNode, stereo:StereoPannerNode} | undefined
  let speech: AudioBufferSourceNode | undefined
  let noise: AudioBuffer | undefined
  let driving: ReturnType<typeof startDrivingSounds> | undefined
  let revision = 0, lastBeat = -1
  let lastCue: DrivingCue | undefined
  let lastFreeApproach:number | undefined
  const clips = new Map<DrivingCue, Promise<AudioBuffer>>()
  function volume() {
    if (master && context) master.gain.setTargetAtTime(settings().volume / 100, context.currentTime, 0.015)
  }
  function activate() {
    if (typeof AudioContext !== 'function') return
    try {
      if (!context) {
        context = new AudioContext()
        master = context.createGain()
        master.gain.value = settings().volume / 100
        // A limiter keeps overlapping horn, siren, road noise and voice from clipping.
        const limiter = context.createDynamicsCompressor()
        limiter.threshold.value = -6
        limiter.knee.value = 4
        limiter.ratio.value = 20
        limiter.attack.value = 0.003
        limiter.release.value = 0.12
        master.connect(limiter).connect(context.destination)
      }
      if (context.state !== 'running') void context.resume().catch(() => {})
    } catch { /* The same route instructions remain visible without audio output. */ }
  }
  function stopSpeech() {
    revision++
    speech?.stop()
    speech = undefined
  }
  function horn(pressed: boolean) {
    if (pressed && settings().driving && settings().volume && context?.state === 'running' && master) {
      if (stopHorn) return
      // A car horn is two close notes; a low-pass filter takes the buzz off the raw sawtooth.
      const tones = [415, 494].map(hz => {
        const tone = context!.createOscillator()
        tone.type = 'sawtooth'
        tone.frequency.value = hz
        return tone
      })
      const filter = context.createBiquadFilter(), envelope = context.createGain()
      filter.type = 'lowpass'
      filter.frequency.value = 1800
      filter.Q.value = 0.9
      const at = context.currentTime
      envelope.gain.setValueAtTime(0, at)
      envelope.gain.setTargetAtTime(0.07, at, 0.006)
      filter.connect(envelope).connect(master)
      for (const tone of tones) tone.connect(filter)
      tones[0].onended = () => { for (const tone of tones) tone.disconnect(); filter.disconnect(); envelope.disconnect() }
      for (const tone of tones) tone.start(at)
      const audio = context
      stopHorn = () => {
        const released = audio.currentTime
        envelope.gain.setTargetAtTime(0, released, 0.006)
        for (const tone of tones) tone.stop(released + 0.03)
      }
    } else if (stopHorn) {
      stopHorn()
      stopHorn = undefined
    }
  }
  let sirenSample: {distance: number, tick: number} | undefined
  function siren(state?: Session) {
    const sound = settings().driving && settings().volume && sirenLevels(state)
    // The pitch rises while the ambulance closes in and drops once it has passed.
    const pitch = sound && state ? dopplerFactor(sirenSample, sound.distance, state.tick) : 1
    sirenSample = sound && state ? {distance: sound.distance, tick: state.tick} : undefined
    if (!sound || !master || context?.state !== 'running') {
      if (sirenNodes && context) {
        const {tone,level,stereo} = sirenNodes
        level.gain.setTargetAtTime(0,context.currentTime,0.008)
        tone.onended = () => { tone.disconnect(); level.disconnect(); stereo.disconnect() }
        tone.stop(context.currentTime+0.04)
        sirenNodes = undefined
      }
      return
    }
    if (!sirenNodes) {
      const tone = context.createOscillator(), level = context.createGain(), stereo = context.createStereoPanner()
      tone.type = 'triangle'
      level.gain.value = 0
      tone.frequency.value = sound.hz * pitch
      tone.connect(level).connect(stereo).connect(master)
      tone.start()
      sirenNodes = {tone,level,stereo}
    }
    const now = context.currentTime
    sirenNodes.tone.frequency.setTargetAtTime(sound.hz * pitch,now,0.028)
    sirenNodes.level.gain.setTargetAtTime(sound.gain,now,0.04)
    sirenNodes.stereo.pan.setTargetAtTime(sound.pan,now,0.04)
  }
  function stop(resumeBeat = -1) {
    horn(false)
    siren()
    driving?.stop()
    driving = undefined
    stopSpeech()
    lastCue = undefined
    lastFreeApproach = undefined
    lastBeat = resumeBeat
  }
  async function speak(cue: DrivingCue) {
    stopSpeech()
    const audio = context, target = master, expected = revision
    if (!audio || !target || !settings().volume) return
    let clip = clips.get(cue)
    if (!clip) {
      clip = fetch(voiceFiles['../audio/fi/' + cue + '.mp3']).then(async response => {
        if (!response.ok) throw new Error('Reittiohjetta ei voitu ladata.')
        return audio.decodeAudioData(await response.arrayBuffer())
      })
      clips.set(cue, clip)
    }
    try {
      const buffer = await clip
      if (expected !== revision) return
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(target)
      source.onended = () => { source.disconnect(); if (speech === source) speech = undefined }
      speech = source
      source.start()
    } catch { if (clips.get(cue) === clip) clips.delete(cue) }
  }
  // Short procedural one-shots; each fades out by itself and disconnects when done.
  function tone(type: OscillatorType, from: number, to: number, gain: number, length: number, delay = 0) {
    if (!context || !master) return
    const at = context.currentTime + delay
    const oscillator = context.createOscillator(), envelope = context.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(from, at)
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + length)
    envelope.gain.setValueAtTime(0.0001, at)
    envelope.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.012, length / 4))
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + length)
    oscillator.connect(envelope).connect(master)
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
    oscillator.start(at)
    oscillator.stop(at + length + 0.02)
  }
  function burst(frequency: number, gain: number, length: number, type: BiquadFilterType = 'bandpass', delay = 0) {
    if (!context || !master) return
    const at = context.currentTime + delay
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), envelope = context.createGain()
    source.buffer = noise ??= roadNoise(context)
    filter.type = type
    filter.frequency.value = frequency
    envelope.gain.setValueAtTime(gain, at)
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + length)
    source.connect(filter).connect(envelope).connect(master)
    source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect() }
    source.start(at, Math.random())
    source.stop(at + length + 0.02)
  }
  function oneShot(sound: EventSound) {
    if (sound === 'collision') { burst(180, 0.9, 0.35, 'lowpass'); tone('sine', 90, 40, 0.5, 0.3); burst(2600, 0.25, 0.25) }
    else if (sound === 'parking-brake-on') for (let i = 0; i < 4; i++) tone('square', 1700, 1500, 0.025, 0.018, i * 0.045)
    else if (sound === 'parking-brake-off') { tone('square', 1400, 1200, 0.03, 0.02); burst(900, 0.12, 0.12, 'bandpass', 0.03) }
    else if (sound === 'gear') { tone('triangle', 240, 120, 0.12, 0.06); burst(1400, 0.06, 0.05) }
    else if (sound === 'wiper') { burst(1800, 0.05, 0.28); tone('sine', 130, 110, 0.03, 0.25) }
    else if (sound === 'train-horn') { tone('sawtooth', 311, 311, 0.06, 1.1); tone('sawtooth', 370, 370, 0.05, 1.1); tone('sawtooth', 311, 311, 0.06, 0.9, 1.3); tone('sawtooth', 370, 370, 0.05, 0.9, 1.3) }
    else { tone('sine', 1320, 1320, 0.09, 0.5); tone('sine', 1320, 1320, 0.09, 0.5, 0.28) }
  }
  function click(high: boolean) {
    if (!context || !master || context.state !== 'running') return
    const at = context.currentTime
    const oscillator = context.createOscillator(), envelope = context.createGain()
    oscillator.type = 'triangle'
    oscillator.frequency.setValueAtTime(high ? 1050 : 780, at)
    oscillator.frequency.exponentialRampToValueAtTime(190, at + 0.032)
    envelope.gain.setValueAtTime(0.13, at)
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.04)
    oscillator.connect(envelope).connect(master)
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
    oscillator.start(at)
    oscillator.stop(at + 0.045)
  }
  return {
    activate, stop, volume, horn, siren,
    activateSiren(state?: Session) {
      if (settings().driving && settings().volume && sirenLevels(state)) activate()
    },
    preview() { activate(); void speak('start') },
    events(previous: Session, state: Session) {
      const prefs = settings()
      if (!prefs.driving || !prefs.volume || !master || context?.state !== 'running') return
      for (const sound of eventSounds(previous, state)) oneShot(sound)
    },
    drive(state: Session, route: DrivingSpeech | undefined, instructor: DrivingSpeech | undefined, allowNavigation=true) {
      const prefs = settings()
      siren(state)
      if (prefs.driving && prefs.volume && master && context?.state === 'running') {
        driving ??= startDrivingSounds(context, master, noise ??= roadNoise(context))
        driving.update(state, !!speech)
      } else if (driving) {
        driving.stop()
        driving = undefined
      }
      const navigation = allowNavigation && prefs.navigation && prefs.volume ? route : undefined
      const teacher = prefs.instructor && prefs.volume ? instructor : undefined
      const spoken = state.world === 'signposted' ? navigation ?? teacher : teacher ?? navigation
      const cue = spoken?.recording, freeApproach = spoken?.approach
      if (cue && (cue !== lastCue || freeApproach !== lastFreeApproach)) void speak(cue)
      // Discard a delayed fetch when the car has already passed the instruction.
      if (!cue && lastCue && (!speech || lastCue.startsWith('instructor/') || lastCue.startsWith('free-driving/'))) stopSpeech()
      lastFreeApproach = freeApproach
      lastCue = cue
      const beat = prefs.indicators && prefs.volume ? indicatorBeat(state) : -1
      if (beat >= 0 && beat !== lastBeat) click(beat % 2 === 0)
      lastBeat = beat
      return spoken ?? (state.world === 'signposted' ? route ?? instructor : instructor ?? route)
    },
  }
}
