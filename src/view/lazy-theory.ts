import type { createTheoryPractice } from './theory-practice'

type Practice = ReturnType<typeof createTheoryPractice>

// The theory question bank is about 1.4 MB of text. Parse it after the landing
// screen is up instead of before, and wait for it if a theory panel opens first.
export function lazyTheoryPractice(...args: Parameters<typeof createTheoryPractice>) {
  let real: Practice | undefined
  let loading: Promise<Practice> | undefined
  const load = () => loading ??= import('./theory-practice').then(module => real = module.createTheoryPractice(...args))

  for (const id of ['open-theory', 'open-theory-exam']) {
    const button = document.getElementById(id) as HTMLButtonElement | null
    button?.addEventListener('click', event => {
      if (real) return
      event.stopImmediatePropagation()
      button.setAttribute('aria-busy', 'true')
      void load().then(() => {
        button.removeAttribute('aria-busy')
        button.click()
      })
    }, { capture: true })
  }
  const idle = (run: () => void) => 'requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 3000 }) : setTimeout(run, 1500)
  idle(() => void load())

  return {
    load,
    setLanguage() { real?.setLanguage() },
    async exportExam() { return (await load()).exportExam() },
    async restoreExam(...attempt: Parameters<Practice['restoreExam']>) { (await load()).restoreExam(...attempt) },
    get active() { return real?.active ?? false },
    get frame() { return real?.frame },
    get version() { return real?.version },
    advance(elapsed: number) { real?.advance(elapsed) },
  }
}
