import type { CrossCar } from './junction-flow'
import { HZ } from './vehicle'

export const ambulanceBody = {x:1.04, y:2.85}

export function ambulanceCleared(actor: CrossCar, playerX: number) {
  return (actor.x - playerX) * actor.direction > ambulanceBody.y + 0.9
}

export function emergencySignalPhase(tick: number) {
  return Math.floor(tick / (HZ / 2)) % 2
}
