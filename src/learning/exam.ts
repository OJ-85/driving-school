import { areas, assess, examFailure, type Grade } from './assessment'
import { drills } from '../sim/practice'
import { crossings } from '../sim/crossing'
import { schoolZone } from '../sim/school-zone'
import type { Recording, Session } from '../sim/replay'

export const examStages = [
  { id: drills.inspection.id, title: 'Lähtötarkastus', instruction: 'Valmistele auto ajoon ja päätä lähtötarkastus.' },
  { id: crossings.walking.id, title: 'Koivukadun suojatie', instruction: 'Aja Koivukatua suoraan suojatien yli.' },
  { id: schoolZone.id, title: 'Koulukatu', instruction: 'Jatka Koulukatua koulun portin ohi.' },
  { id: drills.reverse.id, title: 'Pysäköinti', instruction: 'Peruuta siniseen pysäköintiruutuun ja jätä auto pysäköintivaihteelle.' },
]

export interface ExamStageResult {
  assessment: ReturnType<typeof assess>
  outcome: Session['outcome']
  record: Recording
}

export function examVerdict(stages: readonly ExamStageResult[]) {
  const scores = areas.map(area => {
    let grade: Grade | null = null
    for (const stage of stages) {
      const current = stage.assessment.scores.find(row => row.area === area)?.grade
      if (current != null && (grade === null || current < grade)) grade = current
    }
    return { area, grade }
  })
  const danger = stages.some(stage => stage.assessment.events.some(event => event.severity === 'vaaratilanne'))
  const reason = examFailure(scores.map(row => row.grade), danger, stages.some(stage => stage.outcome === 'collision'))
    ?? (stages.some(stage => stage.outcome !== 'finished') ? 'Annettu tehtävä jäi kesken.' : null)
  const interrupted = danger || stages.some(stage => stage.outcome !== 'finished')
  return { scores, reason, complete: interrupted || stages.length === examStages.length }
}
