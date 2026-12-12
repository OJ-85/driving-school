import { libraryText } from '../content/sign-library-labels'
import type { LessonLanguage } from '../content/lesson-translations'

/**
 * The sign library (about 380 study cards) loads after start-up instead of with the game.
 * A click on the button before it has loaded waits for it and then opens the library.
 */
export function lazySignLibrary(language: () => LessonLanguage) {
  const open = document.getElementById('open-signs')!
  let setLanguage: (() => void) | undefined, loading: Promise<() => void> | undefined
  function load() {
    return loading ??= import('./sign-library').then(module => {
      setLanguage = module.createSignLibrary(language)
      setLanguage()
      return setLanguage
    })
  }
  function render() {
    if (setLanguage) { setLanguage(); return }
    const locale = language()
    open.lang = locale
    open.textContent = libraryText[locale].title
  }
  open.addEventListener('click', event => {
    if (setLanguage) return
    event.stopImmediatePropagation()
    void load().then(() => open.click(), () => { loading = undefined })
  }, { capture: true })
  const idle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1500))
  idle(() => void load().catch(() => { loading = undefined }))
  render()
  return render
}
