import {examVariants} from '../content/exam-scenarios'
import {activeExam} from '../content/road-scenarios'
import {drills} from '../sim/practice'

// The standalone device test needs the same road stage without loading
// assessment, saved attempts or the full exam task pool.
export const examRoute = examVariants[activeExam]
export const examStages = [
  { id: drills.examInspection.id, title: drills.examInspection.title, instruction: drills.examInspection.brief },
  { id: examRoute.id, title: examRoute.title, instruction: examRoute.brief },
]
