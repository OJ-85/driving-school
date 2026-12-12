import type { Session } from './replay'

const round = (value: number) => Math.round(value * 1e5) / 1e5

/** The behaviour a golden replay must reproduce: final pose, outcome, rule events and grades. */
export function digest(report: { tick: number, outcome: string, state: Session, assessment: { scores: ReadonlyArray<{ grade: number | null }> } }) {
  const car = report.state.world === 'exam-road' && report.state.parking ? report.state.parking : report.state
  const events = 'events' in report.state && Array.isArray(report.state.events)
    ? report.state.events.map((event: { tick?: number, rule?: string, kind?: string, type?: string }) => `${event.tick ?? ''}:${event.rule ?? event.kind ?? event.type ?? ''}`)
    : []
  return { tick: report.tick, outcome: report.outcome, x: round(car.x), z: round(car.z), heading: round(car.heading), speed: round(car.speed),
    events, grades: report.assessment.scores.map(score => score.grade) }
}

// Drive, brake, scan both ways and steer a little, so most rules and traffic get exercised.
export function boldDriver(frame: Session) {
  const t = frame.tick % 600
  const input: Record<string, unknown> = {
    gas: t < 240 || (t >= 330 && t < 520), brake: t >= 240 && t < 330,
    steer: t >= 400 && t < 420 ? -1 : t >= 440 && t < 460 ? 1 : 0,
    look: t >= 270 && t < 300 ? -1 : t >= 300 && t < 330 ? 1 : 0,
  }
  if (frame.tick === 0 && 'gear' in frame && frame.gear !== 'D') input.selectGear = 'D'
  return input
}

// Creep at walking pace with frequent stops and scans, so drives run longer before ending.
export function carefulDriver(frame: Session) {
  const t = frame.tick % 240
  const input: Record<string, unknown> = {
    gas: t < 50, brake: t >= 120 && t < 200, steer: 0,
    look: t >= 140 && t < 165 ? -1 : t >= 165 && t < 190 ? 1 : 0,
  }
  if (frame.tick === 0 && 'gear' in frame && frame.gear !== 'D') input.selectGear = 'D'
  return input
}
