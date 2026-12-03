import { headLimits, isCheck, type Check, type HeadPose } from '../sim/observation'

export function createMouseLook(view: HTMLElement) {
  let enabled = false
  let pointer: number | undefined
  let x = 0, y = 0
  let head: HeadPose | undefined
  let mirror: Check | undefined, tap: Check | undefined

  function release() {
    const id = pointer
    pointer = undefined
    head = mirror = undefined
    if (id !== undefined && view.hasPointerCapture(id)) view.releasePointerCapture(id)
  }
  view.addEventListener('pointerdown', event => {
    if (!enabled || pointer !== undefined || event.pointerType !== 'mouse' || event.button !== 0 || !(event.target instanceof Element)) return
    const id = event.target.closest('.mirror')?.id
    if (id && isCheck(id)) mirror = tap = id
    else if (event.target === view.querySelector(':scope > canvas')) {
      x = event.clientX
      y = event.clientY
      head = {yaw:0, pitch:0}
      tap = undefined
    } else return
    pointer = event.pointerId
    view.setPointerCapture(pointer)
    event.preventDefault()
  })
  view.addEventListener('pointermove', event => {
    if (!head || event.pointerId !== pointer) return
    const angle = (degrees: number, limit: number) => Math.round(Math.max(-limit, Math.min(limit, degrees)) * 4) / 4
    head = {
      yaw: angle((event.clientX - x) * 360 / view.clientWidth, headLimits.yaw),
      pitch: angle((y - event.clientY) * 120 / view.clientHeight, headLimits.pitch),
    }
  })
  view.addEventListener('pointerup', event => { if (event.pointerId === pointer) release() })
  function cancel(event: PointerEvent) {
    if (event.pointerId !== pointer) return
    tap = undefined
    release()
  }
  view.addEventListener('pointercancel', cancel)
  view.addEventListener('lostpointercapture', cancel)

  return {
    setDriving(driving: boolean) {
      enabled = driving
      tap = undefined
      release()
      view.classList.toggle('mouse-look', driving)
    },
    next() {
      const check = mirror ?? tap
      tap = undefined
      if (check) return {check}
      if (head) return {head}
    },
  }
}
