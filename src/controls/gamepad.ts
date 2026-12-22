import { stickValue } from './comfort'
import { cabinCommand, type Checklist } from './cabin-pad'
import { controllerText } from '../content/controller-text'
import type { LessonLanguage } from '../content/lesson-translations'
import type { Action } from './bindings'
import type { Check } from '../sim/observation'
import type { Devices, WheelProfile, wheelInput } from './wheel'
import { createWheelButtons } from './wheel-buttons'

export type DrivingGamepad = Pick<Gamepad, 'index' | 'mapping' | 'id' | 'connected' | 'axes' | 'buttons'>

const buttons: ReadonlyArray<readonly [number, Action]> = [
  [0, 'drive'], [1, 'reverse'], [2, 'neutral'], [3, 'park'],
  [5, 'signalRight'], [8, 'hazardLights'], [9, 'pause'],
  [10, 'headlights'], [13, 'spotHazard'],
]
/** Left bumper held: the face buttons, the D-pad and Back reach the rarer switches. A short tap still signals left. */
const LAYER = 4
const layered: ReadonlyArray<readonly [number, Action]> = [
  [0, 'restart'], [1, 'parkingBrake'], [2, 'second'], [3, 'third'],
  [12, 'wipers'], [14, 'frontFog'], [15, 'demister'], [8, 'rearFog'],
]
/** Held on the layer, the D-pad down button sounds the horn. */
const HORN = 13
const CLUTCH_AXIS = 4
// Checklist shortcuts take over the gear buttons and right bumper.
const checklistOverrides = new Set<Action>(['drive','reverse','neutral','park','signalRight','second','third'])
/** Outside a drive, A takes the main step and B goes back. */
export type MenuPress = 'primary' | 'leave'
const replayButtons = [
  [2,'play'], [3,'camera'], [5,'compare-junction'], [12,'jump'], [13,'replay-lead'],
  [14,'previous-moment'], [15,'next-moment'],
] as const
export type ReplayPress = typeof replayButtons[number][1]
type Direction = 'up' | 'down' | 'left' | 'right'
export type ExamPress = Direction | 'accept' | 'back' | 'review'
export type PickerPress = Direction | 'previous-mode' | 'next-mode' | 'activate' | 'brief'
export type PausePress = Direction | 'activate' | 'map'
export type DiscPress = Direction | 'clear' | 'submit'
export type ClipPress = Direction | 'start' | 'leave' | 'review' | 'next' | 'cue' | 'deadline' | 'pause' | 'drive'
const clipButtons = new Map<number,ClipPress>([
  [0,'start'], [1,'leave'], [2,'review'], [3,'next'], [4,'cue'], [5,'deadline'], [8,'drive'], [9,'pause'],
])
type Panel = 'clip' | 'exam-menu' | 'ready' | 'result' | 'paused' | 'disc'
const directions = new Map<number,Direction>([[12,'up'],[13,'down'],[14,'left'],[15,'right']])
const examButtons = new Map<number,ExamPress>([[0,'accept'],[1,'back'],[2,'review']])
const panelKeys=[0,1,2,3,4,5,9,...directions.keys()]
const clipKeys=[...panelKeys,8]

function panelPress(context:Panel,key:number) {
  const arrow=directions.get(key)
  if(context==='clip') return {clip:arrow ?? clipButtons.get(key)}
  if(context==='disc') {
    const disc:DiscPress|undefined=key===0 ? 'submit' : key===2 ? 'clear' : arrow
    return {disc}
  }
  const exam=context==='exam-menu' ? arrow ?? examButtons.get(key) : undefined
  const menu:MenuPress|undefined=context==='exam-menu' ? undefined : key===0 ? 'primary' : key===1 ? 'leave' : undefined
  const pause:PausePress|undefined=context==='paused' ? (key===2 ? 'activate' : key===3 ? 'map' : arrow) : undefined
  const picker:PickerPress|undefined=context==='paused' ? undefined : key===4 ? 'previous-mode' : key===5 ? 'next-mode' :
    context==='ready' ? (key===2 ? 'activate' : key===3 ? 'brief' : arrow) :
    context==='result' ? arrow : undefined
  const replay:ReplayPress|undefined=context==='result' ? (key===2 ? 'play' : key===3 ? 'camera' : undefined) : undefined
  return {exam,menu,picker,replay,pause}
}

const stick = (value?: number) => stickValue(value)

export function createGamepad(read: () => Devices, status: (message: string) => void,
  calibratedWheel?: (devices: Devices) => { profile: WheelProfile, input: ReturnType<typeof wheelInput> } | undefined) {
  let device: number | string | undefined
  let previous = new Set<number>()
  let lastMessage = ''
  let unavailable = false
  let layerUsed = false
  let clutchStick = false
  let axesInUse = 0
  let repeatAt:number|undefined
  const wheelButtons = createWheelButtons()

  return (language: LessonLanguage = 'fi', context?:Checklist|Panel, repeatTime?:number, clutchOverride=false) => {
    let devices: readonly (DrivingGamepad | null)[] = []
    if (!unavailable) {
      try { devices = read() } catch { unavailable = true }
    }
    const calibration = calibratedWheel?.(devices)
    const wheel = calibration?.input
    const profile = calibration?.profile
    const supported = (pad: DrivingGamepad | null): pad is DrivingGamepad =>
      !!pad?.connected && pad.mapping === 'standard' &&
      (!profile || ![profile.left, profile.gas, profile.brake, profile.clutch].some(t => t?.device === pad.id))
    const pad = wheel ? undefined : devices.find(p => supported(p) && p.index === device) ?? devices.find(supported)
    const next = wheel?.id ?? pad?.index
    const changed = device !== next
    const disconnected = changed && device !== undefined
    device = next
    const copy = controllerText[language]
    const message = wheel ? copy.usingWheel + wheel.name : pad ? copy.usingPad + pad.id
      : unavailable ? copy.unavailable : profile ? copy.connectBoth
      : devices.some(p => p?.connected) ? copy.nonstandard : copy.connect
    if (message !== lastMessage) { status(message); lastMessage = message }
    const down = new Set<number>()
    pad?.buttons.forEach((b, n) => { if (b.pressed) down.add(n) })
    const layer = down.has(LAYER)
    const pressed = (n: number) => !changed && down.has(n) && !previous.has(n)
    const map = layer ? [...layered, ...buttons.filter(([n]) => !layered.some(([m]) => m === n) && n !== HORN)] : buttons
    // Only lists, the clip timeline and the disc clock allow repeats. A held button
    // cannot start editing on arrival, on reconnect or after a pause.
    const screen=context==='clip' || context==='exam-menu' || context==='ready' || context==='result' || context==='paused' || context==='disc'
    const held=screen && down.size ? (context==='clip' ? clipKeys : panelKeys).filter(n=>down.has(n)) : undefined
    const key=held?.length===1 ? held[0] : -1
    let fire=pressed(key)
    const repeatable=context==='disc' ? directions.has(key) : (context==='ready' || context==='clip') && (key===14 || key===15)
    if(!repeatable || repeatTime===undefined || changed) repeatAt=undefined
    else if(fire) repeatAt=repeatTime+500
    else if(repeatAt!==undefined && repeatTime>=repeatAt) {
      repeatAt=repeatTime+(context==='clip' ? 50 : 150)
      fire=true
    }
    const panel=screen ? panelPress(context,fire ? key : -1) : undefined
    const cabin = context==='inspection' || context==='exit' ? cabinCommand(context,layer,pressed) : undefined
    const actions = panel ? [] : map.filter(([n,action]) => pressed(n) && !(context && checklistOverrides.has(action)))
      .map(([, action]) => action)
    const clip = context === 'clip'
    const rim = wheelButtons(profile?.buttons, wheel?.buttons, changed, !screen,
      !screen || context === 'paused' || context === 'disc' || clip, clip)
    if (rim && !clip) actions.push(...rim.actions)
    const clipPress = clip && rim ? (rim.actions.includes('pause') ? 'pause' : rim.actions.includes('spotHazard') ? 'down' : undefined) : panel?.clip
    // A mirror or other driving control may still be held from before the
    // pause. A fresh Start press resumes unless another key was just pressed.
    if((context==='paused' || context==='disc') && pressed(9) && !held?.some(n=>n!==9 && pressed(n))) actions.push('pause')
    if (layer && (context || actions.length || down.has(HORN))) layerUsed = true
    // Releasing the bumper without using the layer signals left, as the bumper alone always did.
    if (!context && !changed && !layer && previous.has(LAYER) && !layerUsed) actions.push('signalLeft')
    if (!layer) layerUsed = false
    const menu: MenuPress | undefined = context ? panel?.menu : layer ? undefined : pressed(0) ? 'primary' : pressed(1) ? 'leave' : undefined
    // Sample the edges in every mode so a held gear or mirror button cannot
    // activate a replay control as the drive ends.
    const replay = context ? panel?.replay : layer || menu ? undefined : replayButtons.find(([n]) => pressed(n))?.[1]
    const horn = context!=='disc' && layer && down.has(HORN)
    let newPress = false
    for (const n of down) if (pressed(n)) { newPress = true; break }
    previous = down
    // A keyboard or slider adjustment owns the clutch until the next fresh pull.
    const pull = Math.max(0, pad?.axes[3] ?? 0)
    const pulled = pull > .3
    if (changed) clutchStick = false
    if (clutchOverride) clutchStick = false
    else if (pulled && (changed || !(axesInUse & CLUTCH_AXIS))) clutchStick = true
    const stickClutch = clutchStick ? Math.min(1, Math.max(0, (pull - 0.2) / 0.75)) : undefined
    const horizontal = pad?.axes[2] ?? 0
    const look = context==='disc' ? 0 : horizontal < -0.5 ? -1 : horizontal > 0.5 ? 1 : 0
    let check: Check | undefined
    if (layer || context==='disc') check = undefined
    else if (down.has(11) && look) check = look < 0 ? 'shoulder-left' : 'shoulder-right'
    else if (down.has(14)) check = 'mirror-left'
    else if (down.has(15)) check = 'mirror-right'
    else if (down.has(12)) check = 'mirror-center'
    const trigger = (n: number) => {
      const value = pad?.buttons[n]?.value ?? 0
      return value > 0.02 ? Math.min(value, 1) : 0
    }
    // Only a new movement can reclaim the prompts from a driving key.
    // Ignore stick drift and a trigger still held from the previous frame.
    const steer = stick(pad?.axes[0])
    const gas = trigger(7), brake = trigger(6)
    const axes = (Math.abs(steer) > .08 ? 1 : 0) | (look ? 2 : 0) | (pulled ? CLUTCH_AXIS : 0) |
      (brake > .08 ? 8 : 0) | (gas > .08 ? 16 : 0)
    const inputStarted = !!pad && (newPress || !!(axes & ~axesInUse))
    axesInUse = axes
    return { inputStarted, actions, cabin, clip:clipPress, clipScroll:clip ? stick(pad?.axes[1]) : 0,
      disc:panel?.disc, exam:panel?.exam, picker:panel?.picker, pause:panel?.pause, disconnected, gas: wheel?.gas ?? gas, brake: wheel?.brake ?? brake,
      steer: wheel?.steer ?? steer, wheel: !!wheel,
      clutch: rim?.clutchDown ? 1 : wheel ? wheel.clutch : stickClutch,
      menu, replay, horn: rim?.horn ?? horn, connected: !!(wheel || pad), look: rim?.look ?? look,
      check: rim?.check ?? check, clutchLift: !!rim?.clutchLift && !rim.clutchDown } as const
  }
}
