import { theoryEntryText } from '../content/theory-entry-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { theoryExamKey } from '../learning/theory-exam-key'
import type { createTheoryPractice } from './theory-practice'

type Practice = ReturnType<typeof createTheoryPractice>

export function lazyTheoryPractice(language: () => LessonLanguage, initialize: () => Promise<Practice>) {
  const practice = document.getElementById('open-theory')!, exam = document.getElementById('open-theory-exam')!
  const review = document.getElementById('open-theory-review')!
  const dialog = document.getElementById('theory-loading') as HTMLDialogElement
  const status = document.getElementById('theory-loading-status')!
  const reload = document.getElementById('theory-loading-reload')!
  let real: Practice | undefined, loading: Promise<Practice> | undefined
  let latest = 0
  function load() {
    return loading ??= initialize().then(controller => real = controller)
  }
  function hasSavedExam() {
    try { return sessionStorage.getItem(theoryExamKey) !== null } catch { return false }
  }
  function setLanguage() {
    if (real) { real.setLanguage(); return }
    const locale = language(), copy = theoryEntryText[locale]
    practice.lang = review.lang = exam.lang = locale
    practice.textContent = copy.practice
    review.textContent = copy.review
    exam.textContent = copy.exam
  }
  async function open(mode: 'practice' | 'review' | 'exam') {
    const request = ++latest
    let controller = real
    if (!controller) {
      const locale = language(), copy = theoryEntryText[locale]
      dialog.lang = locale
      document.getElementById('theory-loading-title')!.textContent = copy[mode]
      document.getElementById('theory-loading-back')!.textContent = copy.back
      reload.textContent = copy.reload
      reload.hidden = true
      status.textContent = copy.loading
      dialog.showModal()
      try { controller = await load() } catch {
        if (dialog.open && request === latest) { status.textContent = copy.failed; reload.hidden = false }
        return
      }
      if (!dialog.open || request !== latest) return
      dialog.close()
    }
    if (mode === 'exam') controller.openExam()
    else controller.openPractice(mode==='review')
  }
  practice.addEventListener('click', () => void open('practice'))
  review.addEventListener('click', () => void open('review'))
  exam.addEventListener('click', () => void open('exam'))
  reload.addEventListener('click', () => location.reload())
  setLanguage()
  // A restored timed exam must keep its deadline even when its panel stays closed.
  if (hasSavedExam()) void load().catch(() => { /* Opening the panel offers recovery. */ })

  return {
    setLanguage,
    async exportExam() { return real || hasSavedExam() ? (await load()).exportExam() : undefined },
    async restoreExam(attempt?: Parameters<Practice['restoreExam']>[0]) {
      if (attempt || real || hasSavedExam()) (await load()).restoreExam(attempt)
    },
    get active() { return real?.active ?? false },
    get frame() { return real?.frame },
    get playing() { return real?.playing ?? false },
    get pitch() { return real?.pitch },
    get version() { return real?.version },
    advance(elapsed: number) { real?.advance(elapsed) },
  }
}
