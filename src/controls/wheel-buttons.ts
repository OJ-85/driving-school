import { isCheck, type Check } from '../sim/observation'
import { wheelActions, type WheelAction, type WheelButtons } from './wheel'
import type { Action } from './bindings'

// A button held when the wheel reconnects or a binding changes must be
// released before it can shift gears, toggle a switch or move the camera.
export function createWheelButtons() {
  let mapping: WheelButtons | undefined
  let previous = new Set<WheelAction>()
  const held = new Set<WheelAction>()

  return (bindings: WheelButtons | undefined, buttons: readonly GamepadButton[] | undefined,
    changed: boolean, driving: boolean, canPause: boolean, clip=false) => {
    if (!bindings || !buttons) {
      mapping = undefined
      held.clear()
      return
    }
    const reset = changed || bindings !== mapping
    mapping = bindings
    if (reset) held.clear()
    const actions: Action[] = []
    const down = new Set<WheelAction>()
    for (const action of wheelActions) {
      const index = bindings[action]
      if (index === undefined) continue
      if (!buttons[index]?.pressed) {
        held.delete(action)
        continue
      }
      down.add(action)
      if (!driving) held.delete(action)
      if (reset || previous.has(action)) continue
      if (action === 'pause') {
        if (canPause) actions.push(action)
      } else if (clip && action === 'spotHazard') actions.push(action)
      else if (driving) {
        const hold = isCheck(action) || action === 'lookLeft' || action === 'lookRight' ||
          action === 'horn' || action === 'clutchDown' || action === 'clutchLift'
        if (hold) held.add(action)
        else actions.push(action)
      }
    }
    previous = down
    // As with the keyboard, the latest held observation takes precedence.
    let look: -1 | 0 | 1 = 0, check: Check | undefined
    for (const action of held) {
      if (isCheck(action)) { check = action; look = 0 }
      else if (action === 'lookLeft' || action === 'lookRight') {
        check = undefined
        look = action === 'lookLeft' ? -1 : 1
      }
    }
    return { actions, look, check, horn: held.has('horn'), clutchDown: held.has('clutchDown'), clutchLift: held.has('clutchLift') }
  }
}
