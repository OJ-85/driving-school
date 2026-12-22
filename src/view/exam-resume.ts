import { examBriefingText } from '../content/exam-briefing-text'
import { examResultText } from '../content/exam-result-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { examResumeKey } from '../controls/storage-keys'
import { examStagesFor } from '../learning/exam'
import { currentExamSave, examProgressKey, loadExamProgress, resumeExam, type ExamProgress } from '../learning/exam-resume'
import { prepareCollisions } from '../sim/collisions'
import { displayExamStage } from './exam'
import { replayTime } from './replay-time'

export function setupExamResume(continueTest:(saved:ExamProgress,restored:Awaited<ReturnType<typeof resumeExam>>)=>void) {
  const button = document.getElementById('resume-exam') as HTMLButtonElement
  const status = document.getElementById('exam-resume-status')!
  let generation = 0
  let activeLanguage: LessonLanguage | undefined

  function notice(text:string, warning=false) {
    status.hidden = !text
    status.toggleAttribute('data-warning',warning)
    if (status.textContent !== text) status.textContent = text
  }

  async function render(language?:LessonLanguage):Promise<void> {
    const request = ++generation
    activeLanguage = language
    button.onclick = null
    button.disabled = false
    button.hidden = true
    notice('')
    if (!language) return
    const key = examProgressKey()
    if (!key) return
    const copy = examBriefingText[language]
    let saved:ExamProgress|undefined
    try {
      saved=await loadExamProgress(key)
    } catch {
      if(request!==generation) return
      button.hidden=false
      button.textContent=copy.resumePaused
      button.onclick=()=>render(language)
      return notice(copy.retry,true)
    }
    if(request!==generation) return
    if(examProgressKey()!==key) return render(language)
    if (!saved) return notice(copy.unavailable,true)
    const plan = examStagesFor(saved.kind,saved.seed)
    const done = saved.stages.length
    const total = done + (saved.paused ? 1 : 0)
    const next = displayExamStage(plan[done].id,language)
    button.hidden = false
    button.textContent = saved.paused ? copy.resumePaused : copy.resume(done)
    const label = saved.paused ? copy.pausedStage : copy.nextSaved
    const details = [examResultText[language][saved.kind],label+' '+(done+1)+'/'+plan.length,next]
    if(saved.paused) details.push(replayTime(saved.paused.runs.reduce((ticks,run)=>ticks+run.ticks,0),language,true,2))
    notice(details.join(' · '))

    button.onclick = async () => {
      if (button.disabled || request !== generation) return
      if (examProgressKey() !== key || !currentExamSave(saved.savedAt)) return render(language)
      button.disabled = true
      const current = () => request === generation && !document.hidden && !document.querySelector('dialog[open]')
      let ready = false
      let restored: Awaited<ReturnType<typeof resumeExam>>
      try {
        notice(copy.checking(1,total))
        // The briefing can be showing a stationary inspection while the saved
        // route includes prior driving stages which require the collision engine.
        await prepareCollisions()
        if (request !== generation) return
        ready = true
        restored = await resumeExam(saved, async index => {
          notice(copy.checking(index+1,total))
          await new Promise(resolve=>setTimeout(resolve,0))
          if (!current()) throw Error('Cancelled')
        })
      } catch {
        if (request !== generation) return
        if (!current() || examProgressKey() !== key) return render(language)
        button.disabled = false
        button.hidden = ready
        notice(ready ? copy.unavailable : copy.retry,true)
        if (ready) document.getElementById('primary')!.focus()
        else button.focus()
        return
      }
      if (request !== generation) return
      if (!current() || examProgressKey() !== key) return render(language)
      continueTest(saved,restored)
    }
  }

  window.addEventListener('storage',event=>{
    if (activeLanguage && (event.key === examResumeKey || event.key === null)) render(activeLanguage)
  })
  return render
}
