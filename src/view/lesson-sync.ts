import type { LessonLanguage } from '../content/lesson-translations'
import { lessonSyncText } from '../content/lesson-sync-text'
import { lessonCompletionKeys } from '../learning/lessons'
import { clipCompletionKeys } from '../learning/hazard-catalog'
import { applySyncedProgress, readSyncPayload } from '../learning/synced-progress'
import { validTheoryCards } from '../learning/theory-sync'
import { examPageSize, packExam, unpackExam, validSharedExam, type SharedExam } from '../learning/exam-sync'
import { mergeExamHistory, readExamAttempts } from '../learning/progress'
import type { ExamAttempt } from '../learning/exam'
import { syncDrives } from './sync-drives'

type Notice = 'created' | 'done' | 'deleted' | 'invalid' | 'failed' | 'local' | 'examFailed' | 'driveFailed'

async function syncExams(send: (resource:string,body:unknown) => Promise<Response>, accept: (attempts: ExamAttempt[]) => void) {
  async function request(body: unknown) {
    const response = await send('exam-history',body)
    if (!response.ok) throw Error()
    return response.json()
  }
  const local = await readExamAttempts()
  for (let i=0; i<local.length; i+=examPageSize) {
    await request({attempts:local.slice(i,i+examPageSize).map(packExam)})
  }
  let after: string | null = null, count = 0
  do {
    const page = await request({after})
    const attempts: SharedExam[] = page.attempts
    if (!Array.isArray(attempts) || attempts.length > examPageSize || !attempts.every(validSharedExam)) throw Error()
    for (const attempt of attempts) {
      if (after !== null && attempt.id <= after) throw Error()
      after = attempt.id
    }
    if (page.next !== null && (attempts.length !== examPageSize || page.next !== after)) throw Error()
    const history = attempts.map(unpackExam)
    await mergeExamHistory(history)
    accept(history)
    count += attempts.length
    after = page.next
  } while (after !== null)
  return count
}

function knownMarks(marks: unknown, allowed: ReadonlySet<string>): string[] {
  if (!Array.isArray(marks) || marks.some(key => typeof key !== 'string')) throw Error()
  return marks.filter(key => allowed.has(key))
}

export function setupLessonSync(language: () => LessonLanguage, accept: (lessons: string[], clips: string[]) => void,
  acceptExams: (attempts: ExamAttempt[]) => void, refreshDrives: () => void) {
  const panel = document.getElementById('lesson-sync') as HTMLDetailsElement
  const code = document.getElementById('sync-code') as HTMLInputElement
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement
  const create = button('sync-create'), merge = button('sync-merge'), remove = button('sync-delete'), reveal = button('sync-reveal')
  const status = document.getElementById('sync-status')!
  let busy = false, lessonCount = 0, clipCount: number | undefined, notice: Notice | undefined
  let theoryCount: number | undefined, examCount: number | undefined
  let drives: Awaited<ReturnType<typeof syncDrives>> | undefined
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
    if (notice === 'done' && clipCount !== undefined) {
      status.textContent += ' ' + (theoryCount === undefined ? copy.noTheory : copy.theoryDone(theoryCount))
      status.textContent += ' ' + (examCount === undefined ? copy.noExams : copy.examsDone(examCount))
      status.textContent += ' ' + (drives ? copy.drivesDone(drives.shared) : copy.noDrives)
      if (drives?.skipped) status.textContent += ' ' + copy.drivesSkipped(drives.skipped)
    }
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
      const payload = action === 'merge' ? await readSyncPayload() : undefined
      const send = (resource: string, body?: unknown) => fetch('/api/lesson-sync/'+resource, {
        method:action === 'delete' ? 'DELETE' : 'POST', headers,
        body:JSON.stringify(body),
        credentials:'omit', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(resource === 'drive-history' ? 120000 : 15000),
      })
      const body = payload ? {...payload,examHistory:true,driveHistory:true} : action === 'create' ? {} : undefined
      let response = await send({create:'accounts',merge:'merge-theory',delete:'account'}[action],body)
      if (response.status === 404 && payload) response = await send('merge',{keys:payload.keys,clips:payload.clips})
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
        if (result.theory !== undefined && !validTheoryCards(result.theory)) throw Error()
        received = true
        await applySyncedProgress([...lessons,...clips],result.theory ?? [])
        theoryCount = result.theory?.filter((card: {step: number | null}) => card.step !== null).length
        accept(lessons,clips)
        lessonCount = lessons.length
        clipCount = result.clips === undefined ? undefined : clips.length
        examCount = undefined
        if (result.examHistory === true) {
          try { examCount = await syncExams(send,acceptExams) }
          catch { notice = 'examFailed'; return }
        }
        drives = undefined
        if (result.driveHistory === true) {
          try { drives = await syncDrives(send); refreshDrives() }
          catch { notice = 'driveFailed'; return }
        }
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
