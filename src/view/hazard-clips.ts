import { clipFrames, clipPassKey, clipReviewRange, clipTiming, hazardClips } from '../learning/hazard-clips'
import { clipCompletionKeys, nextUnfinishedClip, type HazardClip } from '../learning/hazard-catalog'
import { hazardClipTranslations, hazardPlayerText } from '../content/hazard-clip-text'
import { clipPadText } from '../content/clip-pad-text'
import { clipDriveText } from '../content/clip-drive-text'
import type { ClipPress } from '../controls/gamepad'
import { issueReportText } from '../content/issue-report-text'
import type { LessonLanguage } from '../content/lesson-translations'
import { clipReviewDates, lawReviewLabel, sectionLabel, trafficActEditions } from '../content/law-reviews'
import { readProgress, savePassedTask } from '../learning/progress'
import { prepareCollisions } from '../sim/collisions'
import { pitchTrack } from './body-pitch'
import { needsCollisionEngine, supportedReplayVersion, type Session } from '../sim/replay'
import type { SirenPlayback } from './drive-audio'
import { HZ } from '../sim/vehicle'

const el = (id: string) => document.getElementById(id)!

export function createHazardClips(redraw: () => void, restore: () => void, reactionKey: () => string, audio: SirenPlayback, language: () => LessonLanguage,
  reportClip: (clip: HazardClip, frame: number, citation: {title:string, url:string}) => void,
  controller: () => {pad:boolean, mark?:string, pause?:string},
  canDrive: () => boolean, practise: (clip:HazardClip,startTick:number,resume:()=>void)=>void) {
  const copy = () => hazardPlayerText[language()]
  const seconds = (frame:number) => (frame/HZ).toLocaleString(language(),{minimumFractionDigits:2,maximumFractionDigits:2}) + ' s'
  const translation = (id:string) => {
    const locale = language()
    return locale === 'fi' ? undefined : hazardClipTranslations[id]?.[locale]
  }
  const panel = el('clip-panel')
  // Starting or resuming moves focus to the response button. A held
  // Enter key must not activate that new target on its first repeat.
  panel.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.repeat && event.target instanceof HTMLButtonElement) event.preventDefault()
  })
  const select = el('clip-select') as HTMLSelectElement
  const seek = el('clip-seek') as HTMLInputElement
  const reviewButton = el('clip-review')
  const issue = el('clip-issue')
  const drive = el('clip-drive'), driveHelp = el('clip-drive-help')
  const brief = el('clip-brief'), begin = el('clip-begin'), full = el('clip-full'), cancel = el('clip-cancel')
  let previewFrame:number|undefined
  const source = el('clip-source') as HTMLAnchorElement
  const start = el('clip-start') as HTMLButtonElement
  const shortcuts = el('clip-keys')
  const next = el('clip-next') as HTMLButtonElement
  const react = el('clip-react') as HTMLButtonElement
  const pause = el('clip-pause'), status = el('clip-status')
  const instructions = el('clip-instructions')
  const passed = new Set<string>()
  let selected = hazardClips[0]
  let frames: Session[] = []
  let pitches = new Float32Array()
  let phase: 'loading'|'unavailable'|'ready'|'playing'|'paused'|'result' = 'ready'
  let position = 0, generation = 0
  let response: number | null = null
  let review: {end:number,paused:boolean} | undefined
  let destination: {from:'progress'|'theory', resume:()=>void} | undefined
  const leaveLabel = () => destination?.from === 'theory' ? copy().backToTheory : destination ? copy().back : copy().leave

  function controllerHelp() {
    if (panel.hidden) return
    const device = controller(), labels = clipPadText[language()]
    const result = phase === 'result'
    drive.hidden = !result || !canDrive()
    driveHelp.hidden = !result
    const practice = clipDriveText[language()]
    drive.textContent = practice.drive + (device.pad ? ' (Select)' : '')
    driveHelp.textContent = drive.hidden ? practice.blocked : practice.help
    begin.textContent = practice.start + (device.pad ? ' (A)' : '')
    full.textContent = practice.full + (device.pad ? ' (X)' : '')
    cancel.textContent = practice.back + (device.pad ? ' (B)' : '')
    const ready = phase === 'ready' || phase === 'unavailable'
    const help = el('clip-pad'), feedback = el('clip-pad-feedback')
    help.hidden = !device.pad || result
    feedback.hidden = !device.pad || !result
    if (device.pad) {
      const actions = result ? [labels.review, response !== null && labels.response, labels.result, !drive.hidden && 'Select ' + practice.drive]
        : [ready && labels.choose, labels.mark]
      const target = result ? feedback : help
      target.textContent = [...actions, !next.hidden && labels.next, (ready || result) && labels.scroll, labels.leave].filter(Boolean).join(' · ')
    }
    const markCap = el('clip-pad-mark'), pauseCap = el('clip-pad-pause')
    markCap.hidden = !device.mark
    pauseCap.hidden = !device.pause
    markCap.textContent = device.mark ?? ''
    pauseCap.textContent = device.pause ?? ''
    react.textContent = copy().mark + ' (' + [device.mark,reactionKey()].filter(Boolean).join(' / ') + ')'
    pause.textContent = (phase === 'paused' ? copy().resume : copy().pause) + (device.pause ? ' (' + device.pause + ')' : '')
  }

  function showNext() {
    const clip = nextUnfinishedClip(passed,selected)
    next.hidden = !clip || phase === 'playing' || phase === 'paused' || phase === 'loading'
    if (clip) next.textContent = copy().next + ' · ' + (translation(clip.id)?.title ?? clip.title)
    controllerHelp()
  }

  function progress() {
    let count = 0
    for (const [i,clip] of hazardClips.entries()) {
      const completed = passed.has(clipPassKey(clip))
      if (completed) count++
      const text = translation(clip.id), option = select.options[i]
      option.lang = text ? language() : 'fi'
      option.text = (text?.title ?? clip.title) + (completed ? ' · ' + (text ? copy() : hazardPlayerText.fi).complete : '')
    }
    el('clip-progress').textContent = copy().progress + ' · ' + count + '/' + hazardClips.length
    showNext()
  }
  function acceptSyncedClips(keys: Iterable<string>) {
    for (const key of keys) if (clipCompletionKeys.has(key)) passed.add(key)
    progress()
  }
  select.replaceChildren(...hazardClips.map(clip => new Option(clip.title,clip.id)))
  function buttons() {
    const running = phase === 'playing' || phase === 'paused'
    select.disabled = running
    start.hidden = running
    start.disabled = phase === 'loading'
    start.textContent = phase === 'result' ? copy().retry : phase === 'unavailable' ? copy().reload : copy().start
    react.hidden = pause.hidden = !running
    react.disabled = phase !== 'playing' || response !== null
    el('clip-feedback').hidden = phase !== 'result'
    shortcuts.hidden = phase === 'result'
    el('clip-instructions').hidden = phase === 'result'
    showNext()
  }
  type ClipResult = {response:number|null, frame:number}
  async function load(saved?:ClipResult) {
    stopReview()
    const request = ++generation
    selected = hazardClips[select.selectedIndex]
    const translated = translation(selected.id), cue = document.createElement('span')
    cue.lang = translated || !selected.cue ? language() : 'fi'
    cue.textContent = translated?.cue ?? selected.cue ?? copy().instructions
    instructions.replaceChildren(cue,' ' + copy().first)
    el('clip-cue').textContent = selected.cue ? copy().showCue : copy().showOnset
    position = 0
    response = null
    frames = []
    phase = 'loading'
    document.body.classList.add('clip-loading')
    status.textContent = copy().loading
    buttons()
    try {
      if (supportedReplayVersion(selected.version) && needsCollisionEngine(selected.version)) await prepareCollisions()
      if (request !== generation) return
      frames = clipFrames(selected)
      pitches = pitchTrack(frames)
      phase = 'ready'
      seek.max = String(frames.length-1)
      status.textContent = copy().duration + ' ' + seconds(frames.length-1)
      document.body.classList.remove('clip-loading')
      redraw()
    } catch {
      if (request !== generation) return
      phase = 'unavailable'
      status.textContent = copy().unavailable
    }
    if (phase === 'ready' && saved) {
      response = saved.response
      showResult(saved.frame)
    } else buttons()
  }
  select.addEventListener('change',()=>void load())
  function focusClip(target:HTMLElement) {
    target.focus()
    if (controller().pad) {
      target.scrollIntoView({block:'start',behavior:'instant'})
      requestAnimationFrame(keepControlsVisible)
    }
  }
  next.addEventListener('click',() => {
    const clip = nextUnfinishedClip(passed,selected)
    if (!clip || next.hidden) return
    select.value = clip.id
    void load()
    focusClip(select)
  })
  function open(clip?:HazardClip, onReturn?:typeof destination, saved?:ClipResult) {
    if (clip) select.value = clip.id
    destination = onReturn
    el('clip-leave').textContent = leaveLabel()
    panel.hidden = false
    el('drive-panel').hidden = true
    document.body.classList.add('clips-open')
    progress()
    void readProgress().then(acceptSyncedClips).catch(() => { el('clip-storage').hidden = false })
    void load(saved)
    if (phase !== 'result') focusClip(select)
  }
  el('open-clips').addEventListener('click',() => open())
  function closePanel() {
    previewFrame = undefined
    brief.hidden = true
    stopReview()
    generation++
    audio.siren()
    panel.hidden = true
    frames = []
    pitches = new Float32Array()
    el('drive-panel').hidden = false
    document.body.classList.remove('clips-open','clip-loading')
    const onReturn = destination
    destination = undefined
    return onReturn
  }
  drive.addEventListener('click',()=>{
    if (phase !== 'result' || panel.hidden || drive.hidden || !canDrive()) return
    previewFrame = Math.floor(position)
    move(0)
    full.hidden = selected.start === 0
    const text = clipDriveText[language()]
    el('clip-brief-title').textContent = translation(selected.id)?.title ?? selected.title
    el('clip-brief-note').textContent = text.speed(Math.round(Math.abs(frames[0].speed)*3.6))
      + (selected.start ? ' ' + text.partial : '')
    brief.hidden = false
    begin.focus({preventScroll:true})
    brief.scrollIntoView({block:'start',behavior:'instant'})
  })
  cancel.addEventListener('click',()=>{
    if (previewFrame === undefined) return
    brief.hidden = true
    move(previewFrame)
    previewFrame = undefined
    focusClip(drive)
  })
  panel.addEventListener('keydown',event=>{
    if (event.key === 'Escape' && !brief.hidden) {
      event.preventDefault()
      cancel.click()
    }
  })
  function startDrive(startTick:number) {
    if (previewFrame === undefined || panel.hidden || !canDrive()) return
    const saved = {response,frame:previewFrame}
    const clip = selected, origin = closePanel()
    practise(clip,startTick,()=>open(clip,origin,saved))
  }
  begin.addEventListener('click',()=>startDrive(selected.start))
  full.addEventListener('click',()=>startDrive(0))
  el('clip-leave').addEventListener('click',() => {
    const onReturn = closePanel()
    if (onReturn?.from !== 'theory') restore()
    if (onReturn) onReturn.resume()
    else el('open-clips').focus()
  })
  function showPosition() {
    const frame = Math.floor(position)
    seek.value = String(frame)
    seek.setAttribute('aria-valuetext',seconds(frame))
    el('clip-time').textContent = seconds(frame) + ' / ' + seconds(frames.length-1)
    redraw()
  }
  function stopReview() {
    review = undefined
    reviewButton.textContent = copy().review
  }
  function move(frame: number) {
    stopReview()
    position = frame
    showPosition()
  }
  function pauseReview() {
    if (!review) return
    review.paused = true
    redraw()
    reviewButton.textContent = copy().resumeReview
  }
  issue.addEventListener('click', () => {
    if (phase !== 'result' || panel.hidden) return
    pauseReview()
    reportClip(selected, Math.floor(position), {title:source.textContent!, url:source.href})
  })
  reviewButton.addEventListener('click', () => {
    if (phase !== 'result' || panel.hidden) return
    if (review && !review.paused) return pauseReview()
    if (review) review.paused = false
    else {
      const {start,end} = clipReviewRange(selected,response,frames.length-1)
      position = start
      review = {end,paused:false}
      showPosition()
    }
    reviewButton.textContent = copy().pauseReview
    keepControlsVisible()
  })
  // Keep related controls together below the sticky video. Firefox may
  // leave a partially visible button clipped when focus moves to it.
  function keepControlsVisible() {
    if (panel.hidden || !matchMedia('(max-width:760px) and (min-height:480px)').matches) return
    const active = document.activeElement
    let first: HTMLElement, last: HTMLElement
    if (active === begin || active === full || active === cancel) {
      first = el('clip-brief-note')
      last = cancel
    } else if (active === select || active === el('clip-result') || active === seek || active === issue || active === drive) {
      first = last = active as HTMLElement
    } else if (review) {
      first = el('clip-track')
      last = reviewButton
    } else if (active === react || active === pause) {
      first = react
      last = pause
    } else if (!shortcuts.hidden && start.matches(':focus-visible')) {
      first = shortcuts
      last = start
    } else return
    const min = el('viewport').getBoundingClientRect().bottom + 12
    const max = innerHeight - 8
    let {top} = first.getBoundingClientRect()
    let {bottom} = last.getBoundingClientRect()
    if (bottom - top > max - min) {
      if (active !== first && active !== last && active !== begin && active !== full) return
      const box = active.getBoundingClientRect()
      top = box.top
      bottom = box.bottom
    }
    if (top < min) window.scrollBy({top:top - min,behavior:'instant'})
    else if (bottom > max) window.scrollBy({top:bottom - max,behavior:'instant'})
  }
  for (const button of [start,react,pause,issue,drive,begin,full,cancel]) {
    button.addEventListener('focus', () => requestAnimationFrame(keepControlsVisible))
  }
  function showResult(frame:number) {
    phase = 'result'
    audio.siren()
    move(frame)
    const {onset,deadline,result,offset} = clipTiming(selected,response)
    el('clip-result').textContent = selected.cue && result === 'early' ? copy().earlyCue : copy()[result]
    const translated = translation(selected.id)
    el('clip-explanation').lang = translated ? language() : 'fi'
    el('clip-explanation').textContent = translated?.explanation ?? selected.explanation
    const locale = language()
    const law = trafficActEditions[locale]
    const checked = clipReviewDates.get(selected.id)
    source.lang = locale
    source.hreflang = law.language
    source.href = law.url
    source.textContent = law.title + ', ' + sectionLabel(selected.section,locale)
      + (checked ? ' · ' + lawReviewLabel(checked,locale) : '')
    status.textContent = (selected.cue ? copy().cue : copy().onset) + ' ' + seconds(onset)
    el('clip-window').textContent = copy().interval + ' · ' + seconds(onset) + ' – ' + seconds(deadline)
    const percent = (frame:number) => 100*frame/(frames.length-1) + '%'
    el('clip-interval').style.left = percent(onset)
    el('clip-interval').style.width = percent(deadline-onset)
    const marker = el('clip-marker'), detail = el('clip-offset')
    marker.hidden = detail.hidden = response === null
    if (response !== null && offset !== null) {
      marker.style.left = percent(response)
      detail.textContent = copy().response + ' · ' + seconds(response) + ' (' + seconds(offset) + ' ' + copy().offset[result] + ')'
    }
    el('clip-cue').onclick = () => move(onset)
    el('clip-deadline').onclick = () => move(deadline)
    el('clip-response').hidden = response === null
    buttons()
    focusClip(el('clip-result'))
    return result
  }
  function finish() {
    if (showResult(frames.length-1) === 'timely') {
      const key = clipPassKey(selected)
      passed.add(key)
      progress()
      void savePassedTask(key).catch(() => { el('clip-storage').hidden = false })
    }
  }
  start.addEventListener('click',() => {
    if (phase === 'unavailable') { void load(); return }
    if (!frames.length) return
    response = null
    move(0)
    audio.activateSiren(frames[0])
    phase = 'playing'
    status.textContent = copy().playing
    buttons()
    react.focus()
  })
  function mark() {
    if (phase !== 'playing' || response !== null) return
    response = Math.floor(position)
    status.textContent = copy().marked + ' · ' + seconds(response)
    buttons()
    pause.focus()
  }
  react.addEventListener('click',mark)
  function pausePlayback() {
    if (review) return pauseReview()
    if (panel.hidden || phase !== 'playing') return
    phase = 'paused'
    redraw()
    audio.siren()
    status.textContent = copy().paused
    buttons()
    pause.focus()
  }
  function toggle() {
    if (phase === 'playing') pausePlayback()
    else if (phase === 'paused') {
      audio.activateSiren(frames[Math.floor(position)])
      phase = 'playing'
      status.textContent = response === null ? copy().playing : copy().marked + ' · ' + seconds(response)
      buttons()
      if (response === null) react.focus()
    }
  }
  pause.addEventListener('click',toggle)
  function press(command:ClipPress) {
    if (panel.hidden) return
    if (!brief.hidden) {
      if (command === 'start') begin.click()
      if (command === 'review' && !full.hidden) full.click()
      if (command === 'leave') cancel.click()
      return
    }
    if (command === 'leave') return el('clip-leave').click()
    if (phase === 'playing' || phase === 'paused') {
      if (command === 'pause') toggle()
      if (command === 'down') mark()
      return
    }
    if (command === 'start') return start.click()
    if (command === 'next' && !next.hidden) return next.click()
    if (phase !== 'result') {
      if (command === 'left' || command === 'right') {
        const step = command === 'left' ? -1 : 1
        select.selectedIndex = (select.selectedIndex + step + select.length) % select.length
        select.dispatchEvent(new Event('change',{bubbles:true}))
        focusClip(select)
      }
      return
    }
    if (command === 'drive' && !drive.hidden) return drive.click()
    if (command === 'review' || (command === 'pause' && review)) {
      reviewButton.focus()
      return reviewButton.click()
    }
    if (command === 'up') {
      pauseReview()
      return focusClip(el('clip-result'))
    }
    if (command === 'left' || command === 'right') {
      move(Math.max(0, Math.min(frames.length-1, Math.floor(position) + (command === 'left' ? -1 : 1))))
    } else if (command === 'cue' || command === 'deadline') el('clip-' + command).click()
    else if (command === 'down' && response !== null) el('clip-response').click()
    else return
    seek.focus()
    seek.scrollIntoView({block:'center',behavior:'instant'})
  }
  window.addEventListener('blur',pausePlayback)
  document.addEventListener('visibilitychange',() => { if (document.hidden) pausePlayback() })
  seek.addEventListener('input',() => move(seek.valueAsNumber))
  el('clip-response').addEventListener('click',() => { if (response !== null) move(response) })
  function setLanguage() {
    const open = el('open-clips')
    panel.lang = open.lang = language()
    el('clip-title').textContent = open.textContent = copy().title
    select.labels![0].textContent = copy().select
    el('clip-mark-label').textContent = copy().mark
    el('clip-pause-label').textContent = copy().pause
    seek.labels![0].textContent = copy().seek
    reviewButton.textContent = copy().review
    issue.textContent = issueReportText[language()].clip
    el('clip-response').textContent = copy().showResponse
    el('clip-deadline').textContent = copy().showDeadline
    el('clip-storage').textContent = copy().storage
    el('clip-leave').textContent = leaveLabel()
    progress()
  }
  setLanguage()
  return {
    setLanguage, acceptSyncedClips, open, keepControlsVisible, press, controllerHelp, pausePlayback,
    get reviewing() { return phase === 'result' && brief.hidden },
    get active() { return !panel.hidden },
    get running() { return phase === 'playing' || phase === 'paused' },
    get playing() { return phase === 'playing' || review?.paused === false },
    get frame() { return frames[Math.floor(position)] },
    get pitch() { return pitches[Math.floor(position)] },
    get version() { return selected.version },
    mark, toggle,
    advance(elapsed: number) {
      if (phase === 'result' && review && !review.paused) {
        const previous = Math.floor(position)
        position = Math.min(review.end, position + elapsed*HZ/2)
        if (previous !== Math.floor(position)) showPosition()
        if (position === review.end) stopReview()
        return
      }
      if (phase !== 'playing') return
      const next = position + elapsed*HZ
      if (next >= frames.length-1) finish()
      else {
        const changed = Math.floor(next) !== Math.floor(position)
        position = next
        audio.siren(frames[Math.floor(position)])
        if (changed) redraw()
      }
    },
  }
}
