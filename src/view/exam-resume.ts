import { examBriefingText } from '../content/exam-briefing-text'
import { examResultText } from '../content/exam-result-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { examResumeKey } from '../controls/storage-keys'
import { examStagesFor } from '../learning/exam'
import { loadExamProgress, readExamProgress, resumeExam, type ExamProgress } from '../learning/exam-resume'
import { prepareCollisions } from '../sim/collisions'
import { displayExamStage } from './exam'

export function setupExamResume(continueTest:(saved:ExamProgress,stages:Awaited<ReturnType<typeof resumeExam>>)=>void) {
  const button = document.getElementById('resume-exam') as HTMLButtonElement
  const status = document.getElementById('exam-resume-status')!
  let generation = 0
  let activeLanguage: LessonLanguage | undefined

  function notice(text:string, warning=false) {
    status.hidden = !text
    status.toggleAttribute('data-warning',warning)
    if (status.textContent !== text) status.textContent = text
  }

  function render(language?:LessonLanguage) {
    const request = ++generation
    activeLanguage = language
    button.onclick = null
    button.disabled = false
    button.hidden = true
    notice('')
    if (!language) return
    const raw = loadExamProgress()
    if (!raw) return
    const copy = examBriefingText[language]
    const saved = readExamProgress(raw)
    if (!saved) return notice(copy.unavailable,true)
    const plan = examStagesFor(saved.kind,saved.seed)
    const done = saved.stages.length
    const next = displayExamStage(plan[done].id,language)
    button.hidden = false
    button.textContent = copy.resume(done)
    notice([examResultText[language][saved.kind],copy.nextSaved+' '+(done+1)+'/'+plan.length,next].join(' · '))

    button.onclick = async () => {
      if (button.disabled || request !== generation) return
      if (loadExamProgress() !== raw || !readExamProgress(raw)) return render(language)
      button.disabled = true
      const current = () => request === generation && !document.hidden && !document.querySelector('dialog[open]')
      let ready = false
      let stages: Awaited<ReturnType<typeof resumeExam>>
      try {
        notice(copy.checking(1,done))
        // The briefing can be showing a stationary inspection while the saved
        // route includes prior driving stages which require the collision engine.
        await prepareCollisions()
        if (request !== generation) return
        ready = true
        stages = await resumeExam(saved, async index => {
          notice(copy.checking(index+1,done))
          await new Promise(resolve=>setTimeout(resolve,0))
          if (!current()) throw Error('Cancelled')
        })
      } catch {
        if (request !== generation) return
        if (!current() || loadExamProgress() !== raw) return render(language)
        button.disabled = false
        button.hidden = ready
        notice(ready ? copy.unavailable : copy.retry,true)
        if (ready) document.getElementById('primary')!.focus()
        else button.focus()
        return
      }
      if (request !== generation) return
      if (!current() || loadExamProgress() !== raw) return render(language)
      continueTest(saved,stages)
    }
  }

  window.addEventListener('storage',event=>{
    if (activeLanguage && (event.key === examResumeKey || event.key === null)) render(activeLanguage)
  })
  return render
}
