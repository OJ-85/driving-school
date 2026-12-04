import type { LessonLanguage } from '../content/lesson-translations'
import { lessonSyncText } from '../content/lesson-sync-text'
import { lessonCompletionKeys } from '../learning/lessons'
import { clipCompletionKeys } from '../learning/hazard-catalog'
import { readProgress, savePassedTasks } from '../learning/progress'

type Notice = 'created' | 'done' | 'deleted' | 'invalid' | 'failed' | 'local'

function knownMarks(marks: unknown, allowed: ReadonlySet<string>): string[] {
  if (!Array.isArray(marks) || marks.some(key => typeof key !== 'string')) throw Error()
  return marks.filter(key => allowed.has(key))
}

export function setupLessonSync(language: () => LessonLanguage, accept: (lessons: string[], clips: string[]) => void) {
  const panel = document.getElementById('lesson-sync') as HTMLDetailsElement
  const code = document.getElementById('sync-code') as HTMLInputElement
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement
  const create = button('sync-create'), merge = button('sync-merge'), remove = button('sync-delete'), reveal = button('sync-reveal')
  const status = document.getElementById('sync-status')!
  let busy = false, lessonCount = 0, clipCount: number | undefined, notice: Notice | undefined
  panel.hidden = false

  function controls() {
    code.readOnly = busy
    const hasCode = code.value.trim().length > 0
    create.disabled = busy || hasCode
    merge.disabled = remove.disabled = busy || !hasCode
    reveal.disabled = !hasCode
    reveal.textContent = lessonSyncText[language()][code.type === 'password' ? 'show' : 'hide']
  }
  function render() {
    const copy = lessonSyncText[language()]
    panel.lang = language()
    for (const node of Array.from(panel.querySelectorAll<HTMLElement>('[data-sync]'))) {
      const label = copy[node.dataset.sync as keyof typeof copy]
      if (typeof label === 'string') node.textContent = label
    }
    status.textContent = notice === 'done'
      ? clipCount === undefined ? copy.lessonsOnly(lessonCount) : copy.done(lessonCount,clipCount)
      : notice ? copy[notice] : ''
    controls()
  }
  code.addEventListener('input', () => { notice = undefined; render() })
  reveal.addEventListener('click', () => {
    code.type = code.type === 'password' ? 'text' : 'password'
    controls()
    if (code.type === 'text') { code.focus(); code.select() }
  })
  panel.addEventListener('toggle', () => {
    if (!panel.open) { code.type = 'password'; controls() }
  })
  document.getElementById('settings')!.addEventListener('close', () => { code.type = 'password'; controls() })

  async function run(action: 'create' | 'merge' | 'delete') {
    if (busy) return
    const token = code.value.trim()
    if (action !== 'create' && !/^[A-Za-z0-9_-]{32}$/.test(token)) { notice = 'invalid'; render(); return }
    if (action === 'delete' && !window.confirm(lessonSyncText[language()].confirm)) return
    busy = true
    notice = undefined
    render()
    let received = false
    try {
      const headers = new Headers()
      if (action !== 'create') headers.set('Authorization','Bearer '+token)
      if (action !== 'delete') headers.set('Content-Type','application/json')
      const resource = {create:'accounts', merge:'merge', delete:'account'}[action]
      const progress = action === 'merge' ? [...await readProgress()] : []
      const payload = action === 'merge' ? {
        keys: progress.filter(key => lessonCompletionKeys.has(key)),
        clips: progress.filter(key => clipCompletionKeys.has(key)),
      } : {}
      const response = await fetch('/api/lesson-sync/'+resource, {
        method:action === 'delete' ? 'DELETE' : 'POST', headers,
        body:action === 'delete' ? undefined : JSON.stringify(payload),
        credentials:'omit', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(15000),
      })
      if (response.status === 401) { notice = 'invalid'; return }
      if (!response.ok) throw Error()
      if (action === 'delete') {
        code.value = ''
        code.type = 'password'
        notice = 'deleted'
      } else if (action === 'create') {
        const result = await response.json()
        if (typeof result.code !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(result.code)) throw Error()
        code.value = result.code
        notice = 'created'
        code.focus()
      } else {
        const result = await response.json()
        const lessons = knownMarks(result.keys,lessonCompletionKeys)
        const clips = result.clips === undefined ? [] : knownMarks(result.clips,clipCompletionKeys)
        received = true
        await savePassedTasks([...lessons,...clips])
        accept(lessons,clips)
        lessonCount = lessons.length
        clipCount = result.clips === undefined ? undefined : clips.length
        notice = 'done'
      }
    } catch { notice = received ? 'local' : 'failed' }
    finally { busy = false; render() }
  }
  create.addEventListener('click', () => void run('create'))
  merge.addEventListener('click', () => void run('merge'))
  remove.addEventListener('click', () => void run('delete'))
  return render
}
