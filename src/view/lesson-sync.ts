import type { LessonLanguage } from '../content/lesson-translations'
import { lessonSyncText } from '../content/lesson-sync-text'
import { lessonCompletionKeys } from '../learning/lessons'
import { clipCompletionKeys } from '../learning/hazard-catalog'
import { applySyncedProgress, readSyncPayload } from '../learning/synced-progress'
import { examPageSize, examUploads, unpackExam, validSharedExam, type SharedExam } from '../learning/exam-sync'
import { mergeExamHistory, readExamHistory, savedExamReplayStages } from '../learning/progress'
import type { ExamAttempt } from '../learning/exam'
import { syncExamReplay } from './sync-exam-replays'
import { syncDrives } from './sync-drives'

type Notice = 'created' | 'done' | 'deleted' | 'invalid' | 'failed' | 'local' | 'examFailed' | 'driveFailed' |
  'linkReady' | 'revoked' | 'linkUnsupported' | 'copied' | 'manualCopy'

async function syncExams(send: (resource:string,body:unknown) => Promise<Response>, accept: (attempts: ExamAttempt[]) => void, evidence:boolean, withPractice:boolean, withReplays:boolean, verifyId?:string) {
  async function request(body: {attempts:SharedExam[]} | {after:string | null}) {
    const response = await send(evidence ? 'exam-history-evidence' : 'exam-history',{...body,...(withPractice && {withPractice:true}),...(withReplays && 'after' in body && {withReplays:true})})
    if (!response.ok) throw Error()
    return response.json()
  }
  let local = await readExamHistory()
  const replayStages = withReplays ? await savedExamReplayStages() : undefined
  let shared = 0, skipped = 0
  // Pages arrive in ID order, not finish order. Validate the entire sequence
  // before making any of it count toward consecutive passes on this device.
  async function download() {
    const history: ExamAttempt[] = []
    const recordings = new Map<string,Parameters<typeof syncExamReplay>[3]>()
    let after: string | null = null
    do {
      const page = await request({after})
      const listed: unknown = page.attempts
      if (!Array.isArray(listed) || listed.length > examPageSize || !listed.every(validSharedExam)) throw Error()
      if (replayStages && (!page.replays || typeof page.replays !== 'object' || Array.isArray(page.replays))) throw Error('Missing replay list')
      for (const attempt of listed) {
        if (after !== null && attempt.id <= after) throw Error()
        after = attempt.id
        history.push(unpackExam(attempt))
        if (replayStages && Object.hasOwn(page.replays,attempt.id)) recordings.set(attempt.id,page.replays[attempt.id])
      }
      if (page.next !== null && (listed.length !== examPageSize || page.next !== after)) throw Error()
      after = page.next
    } while (after !== null)
    if (history.length) {
      await mergeExamHistory(history)
      accept(history)
    }
    return {history,recordings}
  }
  // Try the account's intact copies first. Uploading only the readable rows
  // would turn a gap in the sequence into an apparent streak elsewhere.
  if (local.latestDamage !== undefined) {
    await download()
    local = await readExamHistory()
    if (local.latestDamage !== undefined) return {partial:true as const}
  }
  for (const attempts of examUploads(local.attempts,evidence,withPractice)) await request({attempts})
  const {history,recordings} = await download()
  if (replayStages) {
    for (const attempt of history) {
      const result = await syncExamReplay(send,attempt,replayStages.get(attempt.id),recordings.get(attempt.id),attempt.id === verifyId)
      if (result === 'shared') shared++
      if (result === 'skipped') skipped++
    }
  }
  return {partial:false as const,count:history.length,shared:withReplays ? shared : undefined,skipped}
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
  const share = button('sync-share'), revoke = button('sync-revoke'), copyLink = button('sync-copy-share')
  const shareResult = document.getElementById('sync-share-result')!
  const shareField = document.getElementById('sync-share-url') as HTMLInputElement
  const preview = document.getElementById('sync-preview') as HTMLAnchorElement
  const manageLink = button('manage-instructor-link')
  const actions = { create, merge, delete:remove, share, revoke }
  type Action = keyof typeof actions
  let pending: Action | undefined
  manageLink.hidden = false
  function openFromHistory(target:HTMLButtonElement) {
    (document.getElementById('history') as HTMLDialogElement).close()
    button('open-settings').click()
    panel.open = true
    if (target.disabled) code.focus()
    else target.focus()
  }
  manageLink.addEventListener('click',() => openFromHistory(share))
  let readerCode = ''
  let lessonCount = 0, clipCount: number | undefined, notice: Notice | undefined
  let theoryCount: number | undefined, exams: Awaited<ReturnType<typeof syncExams>> | undefined
  let drives: Awaited<ReturnType<typeof syncDrives>> | undefined
  panel.hidden = false

  function controls() {
    code.readOnly = !!pending
    const hasCode = code.value.trim().length > 0
    for (const control of Object.values(actions)) {
      // Disabling the triggering button natively drops keyboard focus.
      const current = pending && control === actions[pending]
      control.disabled = pending ? !current : control === create ? hasCode : !hasCode
      if (current) {
        control.setAttribute('aria-disabled','true')
        control.setAttribute('aria-busy','true')
      } else {
        control.removeAttribute('aria-disabled')
        control.removeAttribute('aria-busy')
      }
    }
    copyLink.disabled = !!pending || !readerCode
    reveal.disabled = !hasCode
    reveal.textContent = lessonSyncText[language()][code.type === 'password' ? 'show' : 'hide']
  }
  function render() {
    const copy = lessonSyncText[language()]
    panel.lang = language()
    manageLink.textContent = copy.manageLink
    for (const node of Array.from(panel.querySelectorAll<HTMLElement>('[data-sync]'))) {
      const label = copy[node.dataset.sync as keyof typeof copy]
      if (typeof label === 'string') node.textContent = label
    }
    shareResult.hidden = !readerCode
    if (readerCode) {
      const url = new URL('opettaja.html',location.href)
      url.searchParams.set('lang',language())
      url.hash = 'live='+readerCode
      shareField.value = preview.href = url.href
    } else {
      shareField.value = ''
      preview.removeAttribute('href')
    }
    code.setAttribute('aria-invalid',String(notice === 'invalid'))
    code.setAttribute('aria-describedby',notice === 'invalid' ? 'sync-status sync-secret' : 'sync-secret')
    status.textContent = pending ? copy.pending[pending] : notice === 'done'
      ? clipCount === undefined ? copy.lessonsOnly(lessonCount) : copy.done(lessonCount,clipCount)
      : notice ? copy[notice] : ''
    if (notice === 'done' && clipCount !== undefined) {
      status.textContent += ' ' + (theoryCount === undefined ? copy.noTheory : copy.theoryDone(theoryCount))
      status.textContent += ' ' + (exams === undefined ? copy.noExams : exams.partial ? copy.examPartial : copy.examsDone(exams.count))
      if (exams && !exams.partial) status.textContent += ' ' + (exams.shared === undefined ? copy.noExamReplays : copy.examReplaysDone(exams.shared))
      if (exams?.skipped) status.textContent += ' ' + copy.examReplaysSkipped(exams.skipped)
      status.textContent += ' ' + (drives ? copy.drivesDone(drives.shared) : copy.noDrives)
      if (drives?.skipped) status.textContent += ' ' + copy.drivesSkipped(drives.skipped)
    }
    controls()
  }
  function showStatusAfter(control: HTMLElement) {
    if (status.previousElementSibling !== control) control.after(status)
  }
  function finish(trigger: HTMLButtonElement) {
    pending = undefined
    // Keep the learner's new focus unless this reply removes its control.
    const active = document.activeElement
    const disappearing = (!readerCode && shareResult.contains(active)) || (!code.value && active === reveal)
    const restore = panel.open && (active === trigger || disappearing)
    const field = notice === 'linkReady' ? shareField
      : notice === 'created' || notice === 'invalid' ? code : undefined
    if (field) showStatusAfter(field)
    render()
    if (restore) {
      const target = field ?? status
      target.focus()
      if (target === shareField) shareField.select()
      // Firefox may leave the lower lines of a multi-line result offscreen
      // when the first line was already visible before focus moved.
      target.scrollIntoView({block:field ? 'center' : 'start'})
    }
  }
  code.addEventListener('input', () => { readerCode = ''; notice = undefined; render() })
  copyLink.addEventListener('click',async () => {
    const link = shareField.value
    if (!link || pending) return
    const active = document.activeElement
    try {
      await navigator.clipboard.writeText(link)
      if (shareField.value !== link || pending) return
      notice = 'copied'
    } catch {
      if (shareField.value !== link || pending) return
      if (document.activeElement === active && panel.open) { shareField.focus(); shareField.select() }
      notice = 'manualCopy'
    }
    showStatusAfter(copyLink)
    render()
  })
  reveal.addEventListener('click', () => {
    code.type = code.type === 'password' ? 'text' : 'password'
    controls()
    if (code.type === 'text') { code.focus(); code.select() }
  })
  panel.addEventListener('toggle', () => {
    if (!panel.open) { code.type = 'password'; controls() }
  })
  document.getElementById('settings')!.addEventListener('close', () => { code.type = 'password'; controls() })

  let recoveryId: string | undefined
  async function run(action: Action) {
    if (pending) return
    const verifyId = recoveryId
    const token = code.value.trim()
    const trigger = actions[action]
    if (action !== 'create' && !/^[A-Za-z0-9_-]{32}$/.test(token)) {
      notice = 'invalid'
      readerCode = ''
      finish(trigger)
      return
    }
    if (action === 'delete' && !window.confirm(lessonSyncText[language()].confirm)) return
    if (action === 'revoke' && !window.confirm(lessonSyncText[language()].confirmRevoke)) return
    const deleting = action === 'delete' || action === 'revoke'
    pending = action
    showStatusAfter(trigger)
    notice = undefined
    render()
    let received = false
    try {
      const headers = new Headers()
      if (action !== 'create') headers.set('Authorization','Bearer '+token)
      if (!deleting) headers.set('Content-Type','application/json')
      const payload = action === 'merge' ? await readSyncPayload() : undefined
      const send = (resource: string, body?: unknown) => fetch('/api/lesson-sync/'+resource, {
        method:deleting ? 'DELETE' : 'POST', headers,
        body:JSON.stringify(body),
        credentials:'omit', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(resource === 'drive-history' || resource === 'exam-replay' ? 120000 : 15000),
      })
      const body = payload ? {...payload,examHistory:true,examEvidence:true,examPractice:true,examReplays:true,driveHistory:true} : deleting ? undefined : {}
      const resource = {create:'accounts',merge:'merge-theory',delete:'account',share:'instructor-link',revoke:'instructor-link'}[action]
      let response = await send(resource,body)
      if (response.status === 404 && payload) response = await send('merge',{keys:payload.keys,clips:payload.clips})
      if (response.status === 401) { readerCode = ''; notice = 'invalid'; return }
      if (response.status === 404 && (action === 'share' || action === 'revoke')) { readerCode = ''; notice = 'linkUnsupported'; return }
      if (!response.ok) throw Error()
      if (action === 'share') {
        const result = await response.json()
        if (typeof result.code !== 'string' || !/^view_[A-Za-z0-9_-]{43}$/.test(result.code)) throw Error()
        readerCode = result.code
        notice = 'linkReady'
      } else if (action === 'revoke') {
        readerCode = ''
        notice = 'revoked'
      } else if (action === 'delete') {
        readerCode = ''
        code.value = ''
        code.type = 'password'
        notice = 'deleted'
      } else if (action === 'create') {
        const result = await response.json()
        if (typeof result.code !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(result.code)) throw Error()
        code.value = result.code
        notice = 'created'
      } else {
        const result = await response.json()
        const lessons = knownMarks(result.keys,lessonCompletionKeys)
        const clips = result.clips === undefined ? [] : knownMarks(result.clips,clipCompletionKeys)
        const theory = result.theory === undefined ? undefined
          : (await import('../learning/theory-sync')).knownTheoryCards(result.theory)
        if (result.theory !== undefined && !theory) throw Error()
        received = true
        await applySyncedProgress([...lessons,...clips],theory ?? [])
        theoryCount = theory?.filter(card => card.step !== null).length
        accept(lessons,clips)
        lessonCount = lessons.length
        clipCount = result.clips === undefined ? undefined : clips.length
        exams = undefined
        if (result.examHistory === true) {
          try { exams = await syncExams(send,acceptExams,result.examEvidence === true,result.examEvidence === true && result.examPractice === true,result.examEvidence === true && result.examReplays === true,verifyId) }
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
    finally { finish(trigger) }
  }
  share.addEventListener('click', () => void run('share'))
  revoke.addEventListener('click', () => void run('revoke'))
  create.addEventListener('click', () => void run('create'))
  let merging: Promise<void> | undefined
  merge.addEventListener('click', () => {
    if (pending) return
    merging = run('merge').finally(() => { merging = undefined })
  })
  remove.addEventListener('click', () => void run('delete'))
  return {
    render,
    openRecovery(id:string, back:()=>void, refreshed:()=>void) {
      recoveryId = id
      document.getElementById('settings')!.addEventListener('close',() => {
        recoveryId = undefined
        back()
        void merging?.then(refreshed)
      },{once:true})
      openFromHistory(merge)
    },
  }
}
