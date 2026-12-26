import './style.css'
import { nextPitch } from './view/body-pitch'
import { driveHudText } from './content/drive-hud-text'
import { lazySignLibrary } from './view/lazy-sign-library'
import { lazyTheoryPractice } from './view/lazy-theory'
import { signImages } from './view/traffic-sign'
import { motorwayLimit } from './sim/motorway'
import { motorway, winterMotorway } from './content/motorway-road'
import { roundaboutStreet } from './sim/roundabout'
import { ruralRoad, ruralTour, ruralTourCue } from './sim/rural-tour'
import { ruralTourText } from './content/rural-tour-text'
import { currentSignedStreet, signedDriveCue } from './sim/signposted'
import { signedPreparation } from './view/signposted-practice'
import { cyclePractice } from './content/cycle-crossing-practice'
import { freeDestinations, freeDriveId, freeLanes, freeLesson, freeText, supportsFreeNavigation } from './content/free-driving'
import { renderFreeItinerary } from './view/free-itinerary'
import { changeFreeDestination, freeCue, type FreeDriveState } from './sim/free-driving'
import { freeGuideText } from './content/free-guide-text'
import { overtakingRoads, ruralEntryRoad, parkingRoads, busRoad, laneChangeRoad, crossingRoad, departureRoad, narrowRoad, roadScenarios, schoolRoad } from './content/road-scenarios'
import { HZ, junctionStreet, lightsAt, lineZ, type Input } from './sim/intersection'
import { curbDepartureText } from './content/curb-departure-text'
import { cityReview } from './content/city-feedback'
import { cityCueText } from './content/city-cue-text'
import { busDrivingCue } from './view/bus-stop-cue'
import { junctionWinter } from './content/winter-junction'
import { viewObscured } from './sim/condensation'
import { createStreet } from './view/street'
import { clipRecording, type HazardClip } from './learning/hazard-clips'
import { clipDriveText } from './content/clip-drive-text'
import { hazardPlayerText } from './content/hazard-clip-text'
import { createHazardClips } from './view/hazard-clips'
import type { AuthoredScenario } from './content/authored-scenario'
import { createScenarioEditor } from './view/scenario-editor'
import { editorWeather } from './content/scenario-editor-text'
import { junctionLabels, junctionPractice } from './content/junction-practice-text'
import { createKallioMap } from './view/kallio-map'
import { createKamppiMap } from './view/kamppi-map'
import { createAreaView } from './view/area-view'
import { stationFork, stationLesson, stationText } from './content/kamppi-station'
import { cityLesson, cityRoute, streetIn } from './content/city-drives'
import { laneAt } from './content/city-route'
import { cityDriveHint, stationHint } from './view/driving-speech'
import { kallioBlock, kallioId, kallioLesson, kallioText } from './content/kallio-approach'
import { kallioYieldId, kallioYieldLesson } from './content/kallio-crossings'
import { arrivalDescription, defaultKallioRoute, plannedKallioId, plannedLesson, recordedKallioRoute, routeLabel, routePosition, streetName, turnObservationBrief } from './content/kallio-route-drive'
import { crossingWeather } from './content/crossing-weather'
import { crossingEnvironment } from './sim/crossing'
import { nightRoad } from './sim/night-road'
import { nightGuidance } from './view/night-coaching'
import { crossingAction } from './view/crossing-coaching'
import { brakingGuidance } from './view/braking-coaching'
import { snowbankGuidance } from './view/snowbank-coaching'
import { shiftHint } from './view/launch-coaching'
import { nightDrivingText } from './content/night-driving-text'
import { nightLesson } from './view/exercises'
import { schoolCue } from './view/school-cue'
import { screenedCrossingText } from './content/screened-crossing-text'
import { schoolZoneText } from './content/school-zone-text'
import { advanceSession, authoredRecording, exampleConflict, finishPausedFreeDrive, hasAdjustableTraffic, needsCollisionEngine, newRecording, recordInput, retryBeforeEvent, takeControlAt, startRecording, startSession, type Recording, type Session } from './sim/replay'
import { densityNames, isTrafficDensity } from './sim/junction-flow'
import { riskReview } from './content/risk-feedback'
import { riskCueText } from './content/risk-cue-text'
import { manualDrivingText } from './content/manual-driving-text'
import { padGuideText } from './content/gamepad-guide-text'
import { wheelGuideText } from './content/wheel-guide-text'
import { milestoneText } from './content/learner-milestones'
import { pickerText, topicLabel } from './content/scenario-picker-text'
import { rainyRoad } from './content/scenario-conditions'
import {sharedStreetReplayText} from './content/shared-street-replay-text'
import { driveHistoryText } from './content/drive-history-text'
import { guidedTaskText } from './content/guided-task-translations'
import { progressCopy } from './view/lesson-progress-copy'
import { residentialCueText } from './content/residential-cue-text'
import { handlingCue, handlingGuidance, rejectedGearCue, riskTrackAction } from './view/handling-cues'
import { clearedBypass } from './sim/risk-track-guidance'
import { handlingText, isHandlingPractice } from './content/handling-text'
import { course, type PracticeState } from './sim/practice'
import { createDistractionPanel } from './view/distraction'
import { peltotieText } from './content/peltotie-text'
import { createParkingDisc } from './view/parking-disc'
import { parkingText } from './content/parking-text'
import { assistActivity, isRiskCourse, riskCourseText } from './content/risk-course-text'
import { assistLabels, brakeDistanceLabels, koivulaRampLabel, manualControlText, speedLimitLabel, visibilityText } from './content/cockpit-language'
import { brakingSurfaces, entrySpeeds, isEntrySpeed } from './content/braking-surfaces'
import { collisionsReady, prepareCollisions } from './sim/collisions'
import { drills } from './content/course-scenarios'
import { exitFrame, parkingBrakeApplied } from './sim/vehicle-exit'
import { createCabinCheck } from './view/cabin-check'
import { indicatorBeat, type Gear } from './sim/vehicle'
import { turnStreet } from './sim/turn-route'
import { sharedStreetCue,sharedStreetLimit,sharedStreetZone } from './sim/shared-street'
import { roadworks, roadworksCue, workLimit } from './sim/roadworks'
import { railway, railwayCue } from './sim/railway'
import { railwayText } from './content/railway-text'
import { roadworksText } from './content/roadworks-text'

import { hasTranslatedStreetPractice, schoolLesson, steeredLessons, exerciseChoices, motorwayCue, overtakingCue, ruralEntryCue, parkingCue, practiceLesson, junctionLesson, junctionCue, departureCue, laneChangeCue, crossingLesson, crossingCue, turnCue, roundaboutCue, narrowStreetCue } from './view/exercises'
import { createReview, feedback, type RetryControls, type RetryPrompt } from './view/review'
import { assessmentText, hasTranslatedAssessment } from './content/assessment-translations'
import { savedTranslatedTask } from './view/saved-lesson'
import { savedDriveTitle } from './learning/saved-drive-title'
import { lessonArea, type LessonLanguage } from './content/lesson-translations'
import { keyActions } from './content/key-settings-text'
import { createIssueReporter, labelIssueButton } from './view/issue-report'
import { issueReportText } from './content/issue-report-text'
import { createLessonPath, type Mode } from './view/lesson-path'
import { createScenarioPicker } from './view/scenario-picker'
import { passedDrive } from './learning/lessons'
import { driveReport, type DriveReport } from './learning/history'
import { createDriveHistory } from './view/drive-history'
import { createExamHistory } from './view/exam-history'
import { failurePacks, type FailurePackId } from './content/failure-packs'
import { dailyChallenge, dailyRecording, type DailyChallenge } from './learning/daily-challenge'
import { reviewDateLabel } from './learning/theory-review'
import { isCheck } from './sim/observation'
import type { Action } from './controls/bindings'
import { createGamepad } from './controls/gamepad'
import { gamepadReviewHelp, pressReplayButton } from './view/replay-gamepad'
import { examPadHelp, pressExamReport, pressRating } from './view/exam-gamepad'
import { pickerPadHelp, pressFeedback, pressPause, pressPicker } from './view/picker-gamepad'
import { createMouseLook } from './controls/mouse-look'
import { createWheelSettings } from './view/wheel-settings'
import { createSettings } from './view/settings'
import { localSettingsText } from './content/local-settings-text'
import { setupDataControls } from './view/data-controls'
import { setupPracticeStatistics } from './view/practice-statistics'
import { setupLessonSync } from './view/lesson-sync'
import { createInstructor } from './view/instructor'
import { showFogLightAdvice } from './view/fog-light-advice'
import { createMediaSettings } from './view/media-settings'
import { createComfortSettings } from './controls/comfort'
import { createSlipMeter } from './view/tyre-slip'
import { createRoadCaptions } from './view/road-captions'
import { ruralAutopilot, ruralSkipTarget } from './sim/rural-autopilot'
import { assistedRoute, recordAssistance } from './sim/rural-assistance'
import { createRuralSkip, ruralSkipText } from './view/rural-skip'
import { kallioDrivingHint, navigationSpeech, type DrivingSpeech } from './view/driving-speech'
import { comfort } from './controls/comfort'
import { createOfflineSettings } from './view/offline-settings'
import { createDriveAudio } from './view/drive-audio'
import { examResultText } from './content/exam-result-text'
import { examBriefingText } from './content/exam-briefing-text'
import { examStageInstruction, showExamBriefing } from './view/exam-briefing'
import { inspectionPart, inspectionText } from './content/inspection-language'
import { eventsFor, type RatedEvent } from './learning/assessment'
import { roadCue } from './sim/exam-route'
import { route, streetIndex } from './sim/exam-road'
import { residentialExamText } from './content/residential-exam-text'
import { examRoadLesson } from './view/exercises'
import type { PendingInput } from './controls/pending-input'
import { keyboardClutch, keyboardSteer, stickSteer } from './controls/steering'
import { clearExamProgress, examProgress, pausedExamProgress, saveExamProgress, type ExamProgress } from './learning/exam-resume'
import { setupExamResume } from './view/exam-resume'
import { replayTime } from './view/replay-time'
import { examAttempt, examStagesFor, nextExamSeed, examRoute, finishExamStage, type ExamKind, examStageTitle, examVerdict, type ExamAttempt, type ExamStageResult } from './learning/exam'
import { createSelfAssessment, displayExamStage, showExamReport } from './view/exam'

const el = (id: string) => document.getElementById(id)!
const primary = el('primary') as HTMLButtonElement
const touchExample = el('touch-example') as HTMLButtonElement
const exampleStatus = el('example-status')
const speed = el('speed')
const cockpit = el('cockpit')
const steeringWheel = cockpit.querySelector<HTMLElement>('.wheel')!
const instrument = document.querySelector<HTMLElement>('.instrument')!
const keys = new Set<Action>()
const mouseLook = createMouseLook(document.querySelector<HTMLElement>('.viewport')!)
const wheelSettings = createWheelSettings()
const pollGamepad = createGamepad(() => navigator.getGamepads(), message => { el('gamepad-status').textContent = message }, wheelSettings.poll)
/** Live input and frame-loop state, reset when the mode changes (B-54: one place instead of loose module variables). */
const live = {
  pitch: 0,
  padBrake: 0,
  standardPad: false,
  /** Tick until which the grip warning stays shown (-1 when off), and when the gamepad last rumbled (ms). */
  gripHeld: -1, rumbledAt: 0,
  hornPointer: undefined as number | undefined,
  liveHorn: false,
  /** One-shot inputs from buttons and keys, applied on the next simulation tick and then cleared. */
  pending: {} as PendingInput,
  rejectedGearUntil: 0,
  accumulator: 0,
  keySteer: 0,
  clutchHeld: 0,
  last: 0,
  dirty: true,
}
let mode: Mode = 'ready'
const media = createMediaSettings(() => { sound.volume(); live.dirty = true })
const sound = createDriveAudio(() => media.value)
const comfortSettings = createComfortSettings(() => { live.dirty = true })
const measureSlip = createSlipMeter()
const roadCaptions = createRoadCaptions(() => comfort.captions)
// The full exam's rural leg can fast-forward to the next situation. An autopilot keeps lane and
// speed while the sim runs eight times faster; its inputs are recorded, so replays stay exact.
let skipTarget: number | undefined
let skipPaused = false
const renderRuralSkip = createRuralSkip(() => {
  if (!exam || (mode !== 'drive' && mode !== 'paused') || state.world !== 'rural-tour') return
  const target = skipTarget === undefined ? ruralSkipTarget(state) : undefined
  if (mode === 'paused' && target !== undefined) show('drive')
  skipTarget = target
  live.dirty = true
  el('viewport').focus()
})
// Tyres at the grip limit shake a gamepad that supports it, at most ten times a second.
function rumble(slip: number) {
  const now = performance.now()
  if (now - live.rumbledAt < 100) return
  live.rumbledAt = now
  for (const pad of navigator.getGamepads?.() ?? []) {
    const actuator = (pad as (Gamepad & { vibrationActuator?: { playEffect?: (type: string, params: object) => Promise<unknown> } }) | null)?.vibrationActuator
    actuator?.playEffect?.('dual-rumble', { duration: 110, strongMagnitude: 0.35 * slip, weakMagnitude: 0.8 * slip })?.catch(() => undefined)
  }
}
const controls = createSettings(() => { if (mode === 'drive') show('paused') }, () => {
  el('voice-sample-caption').hidden = true
  // The dialog queues its close event. A drive started or resumed since then
  // already has the new preferences. Re-entering it would clear inputs and the disc form.
  // Restoring the menu during clip playback would also hide the instruments.
  if (mode === 'drive' || clips.active || theory.active) return
  // Language changes already refresh feedback. A delayed close must not
  // replace a selected finding or reset the replay it just opened.
  if (mode === 'replay' || (mode === 'result' && !exam && el('feedback').contains(document.activeElement))) {
    sound.stop()
    media.resetSample()
    return
  }
  // Closing settings must not start a new download or dismiss a failed one.
  show(mode,false)
})
const practiceInstructor = createInstructor(controls.label)
const audioPanel = el('audio-panel') as HTMLDetailsElement
audioPanel.addEventListener('toggle', () => {
  if (!audioPanel.open && controls.open) {
    sound.stop()
    el('voice-sample-caption').hidden = true
  }
})
el('sample-voice').addEventListener('click', () => {
  el('voice-sample-caption').hidden = false
  sound.preview()
})
const attentionPanel = createDistractionPanel()
const parkingDisc = createParkingDisc(minute=>{
  if (mode !== 'drive' || state.world !== 'parking' || state.disc?.arrival === undefined) return
  live.pending.parkingDisc = minute
})
const cabinCheck = createCabinCheck(controls.label)
const exercise = el('exercise') as HTMLSelectElement
const entryPicker = el('entry-speed') as HTMLSelectElement
for (const kmh of entrySpeeds) entryPicker.add(new Option(kmh + ' km/h', String(kmh)))
entryPicker.value = '30'
entryPicker.addEventListener('change', () => { resetDrive(); show('ready') })
const assistAbs = el('assist-abs') as HTMLInputElement
const assistEsc = el('assist-esc') as HTMLInputElement
for (const toggle of [assistAbs,assistEsc]) toggle.addEventListener('change', () => { resetDrive(); show('ready') })
const densityPicker = el('traffic-density') as HTMLSelectElement
for (const [value,name] of Object.entries(densityNames)) densityPicker.add(new Option(name,value))
let linkedPractice:{id:string,seed:number,returnToClip?:()=>void}|undefined
densityPicker.addEventListener('change', () => { linkedPractice = undefined; resetDrive(); show('ready') })
let planPractice: { id: string, lesson: number } | undefined
const picker = createScenarioPicker(exercise, () => {
  linkedPractice = undefined
  planPractice = undefined
  resetDrive()
  show('ready')
})
const freeDensity = el('free-traffic-density') as HTMLSelectElement
const freeDestination = el('free-destination') as HTMLSelectElement
const freeNextDestination = el('free-next-destination') as HTMLSelectElement
let freePreview:FreeDriveState|undefined
let previousFreeStep:FreeDriveState|undefined
let freeDriving = false
let finishFreeDrive = false
let daily: DailyChallenge | undefined
let editorPreview: AuthoredScenario | undefined
let state = startSession(exercise.value)
const examFormat=el('exam-format') as HTMLSelectElement
const examDirections=el('exam-directions') as HTMLSelectElement
let spokenExamDirections=true
let askingExaminer=false
examDirections.addEventListener('change',()=>{spokenExamDirections=examDirections.value!=='text'})
let examKind:ExamKind='short'
let examSeed:number|undefined
function chooseExamRoute() {examSeed=nextExamSeed(examKind==='full'?examSeed:undefined)}
let exam: (ExamStageResult & { end: Session })[] | undefined
let examSave:'saved'|'saving'|'failed'='saved'
let pendingExamSave:Promise<boolean>|undefined
let examBoundary:ExamProgress|undefined
function persistExam(progress:ExamProgress) {
  const boundary=examBoundary
  examSave='saving'
  const pending=pendingExamSave=saveExamProgress(progress)
  void pending.then(ok=>{
    if(pending!==pendingExamSave) return
    pendingExamSave=undefined
    if(boundary===examBoundary) {
      examSave=ok ? 'saved' : 'failed'
      renderExamSave()
    } else if(ok && !el('exam-itinerary').hidden) {
      void renderExamResume(path.preferredLanguage())
    }
  })
}
function renderExamSave() {
  const language=path.preferredLanguage()
  const visible=!!examBoundary && !externalReplay && (mode==='ready' || mode==='paused')
  const warning=el('exam-save-warning'), saving=el('exam-save-pending'), saved=el('exam-pause-saved')
  warning.lang=saving.lang=saved.lang=language
  warning.hidden=!visible || examSave!=='failed'
  saving.hidden=!visible || examSave!=='saving'
  saved.hidden=!visible || mode!=='paused' || !recording.inputs.length || examSave!=='saved'
  const copy=examBriefingText[language]
  if(!warning.hidden) warning.textContent=copy.saveFailed
  if(!saving.hidden) saving.textContent=copy.saving
  if(!saved.hidden) saved.textContent=copy.savedPause(replayTime(recording.inputs.length,language,true,2))
}
const renderExamResume = setupExamResume((saved,{stages,paused})=>{
  if (!exam || exam.length || mode !== 'ready') return
  examKind = saved.kind
  examFormat.value = saved.kind
  examSeed = saved.seed
  exam = stages
  examBoundary = {...saved,paused:undefined}
  examSave='saved'
  resetDrive()
  if(paused) {
    recording=paused.record
    state=paused.state
    developerView?.capture(state)
  }
  show(paused ? 'paused' : 'ready')
  primary.focus()
})
let currentAttempt: ExamAttempt | undefined
let replayOrigin: string | undefined
function openExamPractice(id: string, attemptId: string, returnFocus = 'history-exam-selection', pack?: FailurePackId) {
  if (pack) picker.openPack(pack, id)
  path.openStandalone(id)
  picker.linkExam(() => { void history.open(undefined, attemptId, returnFocus) }, pack)
}
function openFailurePack(pack: FailurePackId, attemptId: string) {
  openExamPractice(failurePacks[pack].exercises[0], attemptId, undefined, pack)
}
const examHistory = createExamHistory(openFailurePack, () => path.preferredLanguage(),openExamPractice,
  (id,origin,record,summary,language,finding) => openSavedReplay(record,summary.assessment,language,
    displayExamStage(summary.scenarioId,language),() => { void history.open(undefined,id,origin) },{finding}))
const selfAssessment = createSelfAssessment('self-assessment', answers => {
  if (mode !== 'self-assessment' || !currentAttempt) return
  currentAttempt = { ...currentAttempt, answers }
  examHistory.record(currentAttempt)
  show('result')
  el('title').focus()
})
const path = createLessonPath(exerciseChoices, (id, planLesson, practiceSeed) => {
  picker.clearExamReturn()
  linkedPractice = id && practiceSeed !== undefined ? {id,seed:practiceSeed} : undefined
  planPractice = id && planLesson ? { id, lesson: planLesson } : undefined
  daily = undefined
  editorPreview = undefined
  exam = undefined
  examBoundary=undefined
  freeDriving = id === freeDriveId
  if (id && !freeDriving) picker.reveal(id)
  resetDrive()
  show('ready')
})
const renderSignLanguage = lazySignLibrary(path.preferredLanguage)
const renderOfflineSettings = createOfflineSettings(path.preferredLanguage)
let routeSelection=defaultKallioRoute
const renderKallioMap = createKallioMap(path.preferredLanguage,selection=>{
  if (selection) routeSelection=selection
  path.openStandalone(selection ? plannedKallioId : kallioId)
  el('title').focus()
},
  ()=>media.value.navigation ? media.value.volume/100 : 0,()=>{
    path.openStandalone(kallioYieldId)
    el('title').focus()
  })
const renderKamppiMap = createKamppiMap(path.preferredLanguage,()=>media.value.navigation ? media.value.volume/100 : 0,id=>{
  path.openStandalone(id)
  el('title').focus()
})
const renderAreaView = createAreaView(path.preferredLanguage,()=>media.low,id=>{
  path.openStandalone(id)
  el('title').focus()
})
const setEditorLanguage=createScenarioEditor(draft=>{
  freeDriving = false
  planPractice = undefined
  editorPreview = draft
  resetDrive()
  show('ready')
  el('title').focus()
})
const renderDataControls = setupDataControls(path.preferredLanguage, () => theory.exportExam(), attempt => theory.restoreExam(attempt))
const practiceStatistics = import.meta.env.VITE_PRACTICE_STATS === '1' ? setupPracticeStatistics(path.preferredLanguage) : undefined
const lessonSync = import.meta.env.VITE_LESSON_SYNC === '1' && window.isSecureContext
  ? setupLessonSync(path.preferredLanguage, (lessons, completedClips) => {
    path.acceptSyncedTasks(lessons)
    clips.acceptSyncedClips(completedClips)
  }, attempts => {
    if (!exam || !currentAttempt || (mode !== 'self-assessment' && mode !== 'result')) return
    const saved = attempts.find(attempt => attempt.id === currentAttempt?.id)
    if (saved?.answers) {
      currentAttempt = {...saved,evidence:saved.evidence ?? currentAttempt.evidence,practiceId:saved.practiceId ?? currentAttempt.practiceId}
      show('result')
    }
  },updateDailyProgress) : undefined
if (lessonSync) examHistory.enableRecovery((id,focusId) =>
  lessonSync.openRecovery(id,() => { void history.open(undefined,id,focusId) },
    () => examHistory.refreshRecovery(id,focusId)))
const settingsLanguage = el('settings-language') as HTMLSelectElement
const lessonLanguage = el('lesson-language') as HTMLSelectElement
settingsLanguage.addEventListener('change', () => {
  lessonLanguage.value = settingsLanguage.value
  lessonLanguage.dispatchEvent(new Event('change'))
})
function updateMenuLanguage() {
  const language = path.preferredLanguage()
  document.documentElement.lang = language
  document.title = document.querySelector('title')!.dataset[language]!
  settingsLanguage.value = language
  const copy = localSettingsText[language]
  el('drive-panel').setAttribute('aria-label',copy.drivePanel)
  el('instruction-notice').textContent = copy.instructionNotice
  const retryPhysics = el('retry-physics')
  retryPhysics.textContent = copy.physicsRetry
  el('physics-loading').textContent = retryPhysics.hidden ? copy.physicsLoading : copy.physicsFailed
  const sceneError = el('scene-error')
  sceneError.lang = language
  sceneError.querySelector('p')!.textContent = copy.sceneError
  sceneError.querySelector('summary')!.textContent = copy.technicalDetails
  const settings = el('settings')
  const languageLabel = settings.querySelector<HTMLLabelElement>('label[for="settings-language"]')!
  const heading = el('settings-title')
  const open = el('open-settings')
  const close = settings.querySelector<HTMLButtonElement>('form[method="dialog"] button')!
  open.lang = heading.lang = close.lang = languageLabel.lang = language
  open.textContent = heading.textContent = copy.settings
  close.textContent = copy.close
  languageLabel.textContent = copy.language
  labelIssueButton(language, mode === 'result' || mode === 'replay')
  const visibility = visibilityText[language]
  for (const node of Array.from(document.querySelectorAll<HTMLElement>('[data-visibility]'))) {
    const label = visibility[node.dataset.visibility as keyof typeof visibility]
    if (typeof label === 'string') node.textContent = label
    node.lang = language
  }
  for (const [id,action] of [['front-fog','frontFog'],['rear-fog','rearFog'],['demister-switch','demister']] as const) {
    el(id).lang = language
    el(id).textContent = keyActions[language][action]
  }
  el('demister-switch').setAttribute('aria-label',keyActions[language].demister)
  el('auto-steer').lang = language
  el('auto-steer').textContent = driveHudText[language].autoSteer
  el('auto-steer').title = driveHudText[language].autoSteerHelp
  el('glass-state').lang = el('wiper-state').lang = language
  controls.setLanguage(language)
  wheelSettings.setLanguage(language)
  media.setLanguage(language)
  comfortSettings.setLanguage(language)
  renderSignLanguage()
  renderOfflineSettings()
  renderKallioMap()
  renderKamppiMap()
  renderAreaView()
  setEditorLanguage(language)
  renderDataControls()
  practiceStatistics?.render()
  lessonSync?.render()
  const free = freeText[language]
  el('free-mode').textContent = free.mode
  el('free-route').lang = el('free-finish').lang = language
  el('free-route').querySelector('label')!.textContent = free.destination
  freeDensity.labels![0].textContent = pickerText[language].density
  for (const option of Array.from(freeDensity.options)) if (isTrafficDensity(option.value)) option.textContent = pickerText[language].traffic[option.value]
  Array.from(freeDestination.options).forEach((option,i) => { option.textContent = free.places[i] })
  el('free-reroute').lang=language
  freeNextDestination.labels![0].textContent=freeGuideText[language].resumeDestination
  freeNextDestination.replaceChildren(...free.places.map((place,i)=>new Option(place,freeDestinations[i])))
  el('free-finish').textContent = free.finish
  el('exam-mode').lang = language
  el('exam-mode').textContent = issueReportText[language].exam
  el('exam-save-status').lang = language
  el('exam-save-status').textContent = examResultText[language].saving
  const catalogCopy = pickerText[language]
  el('details').lang=language
  el('environment-label').textContent=catalogCopy.environment
  el('conditions-label').textContent=catalogCopy.conditions
  el('learning-mode').lang = language
  el('learning-mode').setAttribute('aria-label', catalogCopy.mode)
  el('solo-mode').textContent = catalogCopy.solo
  el('guided-mode').textContent = catalogCopy.guided
  el('tools-summary').lang = language
  el('tools-summary').textContent = catalogCopy.tools
  el('touch-notice').lang = language
  el('touch-notice').textContent = catalogCopy.touch
  touchExample.lang = exampleStatus.lang = language
  touchExample.textContent = junctionPractice[language].preview
  picker.setLanguage(language)
  el('open-daily').lang = language
  el('open-daily').textContent = driveHistoryText[language].daily
}
updateMenuLanguage()
el('lesson-language').addEventListener('change', () => {
  updateMenuLanguage()
  if (mode === 'ready' || mode === 'paused' || (editorPreview && mode==='result') || (exam && (mode === 'self-assessment' || mode === 'result')) ||
    (mode === 'result' && hasTranslatedPractice(state))) show(mode,false)
  else if (mode === 'result' && !exam && !externalReplay) renderPracticeFeedback()
  live.dirty = true
  showBasicControls(state)
})
const gears: Partial<Record<Action, Gear>> = { park: 'P', reverse: 'R', neutral: 'N', drive: 'D' }
const manualPanel = el('manual-controls') as HTMLFieldSetElement
const restartButton = el('manual-restart') as HTMLButtonElement
const clutchPedal = el('clutch-pedal') as HTMLInputElement
const hornSwitch = el('horn-switch') as HTMLButtonElement
const hornButtonKeys = new Set<string>()
const parkingBrakeSwitch = el('parking-brake-switch') as HTMLButtonElement
const demisterSwitch = el('demister-switch') as HTMLButtonElement
const streetCanvas = document.querySelector('canvas')!
signImages.onStart = () => { streetCanvas.ariaBusy = 'true' }
signImages.onLoad = () => {
  streetCanvas.ariaBusy = 'false'
  live.dirty = true
}
let recording = newRecording()
let practiceCheckpoint = -1
let practiceClipId: string | undefined
let retryPrompt: RetryPrompt | undefined
let developerView: ReturnType<typeof import('./view/developer-view').createDeveloperView> | undefined
export async function enableDeveloperView() {
  const { createDeveloperView } = await import('./view/developer-view')
  developerView = createDeveloperView(() => { live.dirty = true })
}
const review = createReview(() => { live.dirty = true }, sound.activate, sound.horn, sound.siren)
// The replay can belong to a different exercise than the underlying screen.
let externalReplay: { source:'history' | 'example', previous:'ready' | 'result', language:LessonLanguage, onClose:()=>void } | undefined
function openSavedReplay(record:Recording, assessment:DriveReport['assessment'], language:LessonLanguage, titleText:string,
  onClose:()=>void, {finding,retry,dailyDay}:{finding?:RatedEvent, retry?:RetryControls, dailyDay?:number}) {
  if (mode !== 'ready' && mode !== 'result') return
  const copy = assessmentText[language]
  review.open(record,finding,assessment,retry,language)
  externalReplay = { source:'history',previous:mode,language,onClose }
  show('replay')
  const title = el('title'), stage = el('stage'), description = el('description')
  title.lang = stage.lang = primary.lang = language
  title.textContent = titleText
  description.lang = language
  stage.textContent = dailyDay === undefined ? copy.savedReplay
    : copy.savedReplay + ' · ' + driveHistoryText[language].daily + ' ' + reviewDateLabel(dailyDay,language)
  primary.textContent = copy.toProgress
  el('play').focus()
}
const history = createDriveHistory((record, report, onClose, finding, lessonNumber = report.lesson) => {
  const translated = record.scenarioId === report.scenarioId && savedTranslatedTask(report, lessonNumber)
  const language = translated ? path.preferredLanguage() : 'fi'
  openSavedReplay(record,report.assessment,language,savedDriveTitle(report,language,record.entryKmh),
    onClose,{finding,retry:retryControls(record,report.retryFromTick,report.clipId),dailyDay:report.dailyDay})
  return finding ? review.focusSavedEvent : undefined
}, (id, {entryKmh, lesson, traffic, assists} = {}) => {
  if (entryKmh !== undefined) entryPicker.value = String(entryKmh)
  if (traffic !== undefined) picker.setTraffic(traffic === 'scripted' ? '' : traffic)
  if (assists) {
    assistAbs.checked = assists.abs
    assistEsc.checked = assists.esc
  }
  path.openStandalone(id, lesson)
}, examHistory.open, (pack, id) => {
  picker.openPack(pack, id)
  path.openStandalone(id)
}, path.preferredLanguage, (clip,resume) => clips.open(clip,{from:'progress',resume}))
function exerciseTitle(id: string, language: LessonLanguage = 'fi') {
  if (id === freeDriveId) return freeText[language].title
  if (language !== 'fi') {
    if (id === drills.examInspection.id) return inspectionText[language].examTitle
    if (id === examRoute.id) return language === 'sv' ? 'Provkörningsrutten i Koivula' : 'Koivula driving test route'
  }
  const task = steeredLessons.get(id) ?? exerciseChoices.find(item => item.id === id)
  return task ? guidedTaskText(task, language).title : examStageTitle(id) ?? id
}
function reportTitles(record: Recording, language: LessonLanguage, examStage = false) {
  const id = record.scenarioId
  const title = record.authored?.title ?? (examStage ? examStageTitle(id) : undefined) ?? exerciseTitle(id)
  const displayTitle = language === 'fi' ? title : record.authored?.title ?? exerciseTitle(id, language)
  return { title, displayTitle }
}
const {dialog: issueDialog, reportQuestion, reportClip} = createIssueReporter(path.preferredLanguage, language => {
  const copy = issueReportText[language]
  if (mode === 'replay') {
    const run = review.reportContext(language)
    const saved = externalReplay?.source === 'history'
    const view = saved ? assessmentText.fi.savedReplay : el('stage').textContent || issueReportText.fi.replay
    const displayView = language === 'fi' ? view : saved ? assessmentText[language].savedReplay : copy.replay
    return { view, displayView, runs: [{ ...run, ...reportTitles(run.record, language) }] }
  }
  if (exam && mode === 'result') {
    return { view: issueReportText.fi.examResult, displayView: copy.examResult, runs: exam.map(({ record, assessment, end }) => ({
      ...reportTitles(record, language, true), record, tick: record.inputs.length, events: assessment.events,
      displayEvents: language === 'fi' ? undefined : eventsFor(end, language),
    })) }
  }
  const startupError = !el('scene-error').hidden
  const view = startupError ? issueReportText.fi.startup : el('stage').textContent || issueReportText.fi.ready
  const displayView = language === 'fi' ? view : startupError ? copy.startup : editorPreview ? copy.editor
    : exam ? copy.exam + ' · ' + copy[mode] : copy[mode]
  if (mode === 'drive') show('paused')
  const reason = startupError && el('scene-error-detail').textContent
  return { view, displayView: reason ? displayView + ' · ' + reason : displayView, runs: [{ ...reportTitles(recording, language), record: recording,
    tick: state.tick, events: exam ? [] : eventsFor(state),
    displayEvents: exam || language === 'fi' ? undefined : eventsFor(state, language) }] }
})
let render: ReturnType<typeof createStreet>
try {
  render = createStreet(document.querySelector('canvas')!, () => media.low, () => media.high)
} catch (error) {
  el('scene-error-detail').textContent = error instanceof Error ? error.message : String(error)
  el('scene-error').hidden = false
  primary.disabled = true
  el('open-clips').setAttribute('disabled','')
  console.error(error)
}

const clips = createHazardClips(() => { live.dirty = true },() => show(mode),
  () => controls.keyboardLabel('spotHazard',path.preferredLanguage()),sound,path.preferredLanguage,reportClip,
  () => live.standardPad ? {pad:true,mark:'↓',pause:'Start'} : {
    pad:false,mark:controls.guide.label('spotHazard',path.preferredLanguage()),
    pause:controls.guide.label('pause',path.preferredLanguage()),
  }, () => !!render && (!touchOnly || drivingDeviceSeen), openClipPractice)
lessonLanguage.addEventListener('change',clips.setLanguage)
const theory = lazyTheoryPractice(path.preferredLanguage, async () => {
  const { createTheoryPractice } = await import('./view/theory-practice')
  return createTheoryPractice(() => { live.dirty = true },() => show(mode),() => !!render,exerciseTitle,({id,assists,entryKmh,seed}) => {
    if (entryKmh !== undefined) entryPicker.value = String(entryKmh)
    if (assists) {
      assistAbs.checked = assists.abs
      assistEsc.checked = assists.esc
    }
    // Picture and clip links use their own traffic, even after a custom junction exercise.
    if (seed !== undefined && hasAdjustableTraffic(id)) picker.setTraffic('')
    path.openStandalone(id,undefined,seed)
  },sound,path.preferredLanguage,(clip,resume) => clips.open(clip,{from:'theory',resume}),reportQuestion)
})
lessonLanguage.addEventListener('change',theory.setLanguage)

async function preparePhysics() {
  const notice = el('physics-loading')
  const retry = el('retry-physics')
  const waiting = mode === 'ready' && needsCollisionEngine(recording.version) && !collisionsReady() && !!render
  primary.disabled = !render || waiting
  notice.hidden = !waiting
  retry.hidden = true
  if (!waiting) return true
  const requested = recording
  notice.textContent = localSettingsText[path.preferredLanguage()].physicsLoading
  try {
    await prepareCollisions()
    if (mode !== 'ready' || recording !== requested) return false
    notice.hidden = true
    primary.disabled = !render
    return true
  } catch {
    if (mode === 'ready' && recording === requested) {
      notice.textContent = localSettingsText[path.preferredLanguage()].physicsFailed
      retry.hidden = false
    }
    return false
  }
}
el('retry-physics').addEventListener('click',async () => {
  const ready = await preparePhysics()
  // Hiding Retry releases keyboard focus. Respect any subsequent menu navigation.
  if (mode === 'ready' && document.activeElement === document.body) {
    if (ready) primary.focus()
    else el('retry-physics').focus()
  }
})

function show(next: Mode, preloadPhysics = true) {
  if (next!=='paused') retryPrompt=undefined
  if(next!=='paused' && next!=='drive') freePreview=undefined
  // A paused drive can change language, instructor level or route. Let the
  // resumed frame select a fresh caption alongside the restarted audio.
  if (next !== 'drive') {
    roadCaptions.reset()
    el('sign-preparation').hidden=true
  }
  skipTarget = undefined
  if (next !== 'paused') skipPaused = false
  const previous = mode
  if(previous==='drive' && next==='paused' && examBoundary && recording.inputs.length && state.outcome==='driving') {
    persistExam(pausedExamProgress(examBoundary,recording))
  }
  sound.stop(next === 'drive' && mode === 'paused' ? indicatorBeat(state) : -1)
  media.resetSample()
  if (next === 'drive' && media.value.volume && (media.value.driving || media.value.navigation || media.value.indicators || (!exam && media.value.instructor))) sound.activate()
  mode = next
  if (next!=='replay') review.replayGuide.hide()
  if (next !== 'paused') askingExaminer = false
  el('drive-panel').dataset.mode = next
  el('restart-drive').hidden = next !== 'paused' || !!exam
  el('restart-drive').lang = path.preferredLanguage()
  el('restart-drive').textContent = pickerText[path.preferredLanguage()].restart
  // Starting a drive moves focus into the 3D view; pausing or finishing moves it to the new heading so it is announced.
  // Callers that focus something more specific afterwards still win.
  queueMicrotask(() => {
    if (mode !== next) return
    if (next === 'drive') el('viewport').focus({ preventScroll: true })
    else if (previous === 'drive' && (next === 'paused' || next === 'result' || next === 'self-assessment') && (document.activeElement === document.body || document.activeElement === el('viewport')))
      el('title').focus({ preventScroll: true })
    // A result opens at its heading, above the pickers, with its actions held at the bottom of the panel.
    if (next==='paused' && previous==='drive' && skipPaused) {
      el('title').focus({preventScroll:true})
      el('title').scrollIntoView({block:'start',behavior:'instant'})
    } else if(next==='paused' && previous==='drive' && live.standardPad && !document.querySelector('dialog[open]')) {
      el('gamepad-pause').scrollIntoView({block:'start'})
    } else if (next === 'result' && document.activeElement?.closest('#exam-report, #rule-events')) {
      document.activeElement?.scrollIntoView({block:'center'})
    } else if (next === 'result' || (next==='self-assessment' && live.standardPad)) {
      const panel = el('drive-panel'), label = el('title').previousElementSibling ?? el('title')
      if (getComputedStyle(panel).overflowY === 'auto') panel.scrollTop += label.getBoundingClientRect().top - panel.getBoundingClientRect().top - 16
      else label.scrollIntoView({ block: 'start' })
    }
  })
  practiceInstructor.render(next === 'drive' && !exam && !freeDriving ? state : undefined, path.lessonNumber ?? planPractice?.lesson, cockpitLanguage(), practiceCheckpoint)
  keys.clear()
  live.pending = {}
  live.hornPointer = undefined
  hornButtonKeys.clear()
  live.liveHorn = false
  mouseLook.setDriving(next === 'drive')
  finishFreeDrive = false
  cabinCheck.clear()
  attentionPanel.clear()
  // Only a pause at the same parked car may retain an unfinished answer.
  parkingDisc.hide((next !== 'paused' && next !== 'drive') || state.world !== 'parking' || state.disc?.arrival === undefined)
  attentionPanel.render(undefined,0,false)
  live.rejectedGearUntil = 0
  live.accumulator = 0
  live.keySteer = 0
  live.last = 0
  live.dirty = true
  const driving = next === 'drive' || next === 'paused'
  const visible = next === 'replay' ? review.state : freePreview ?? state
  const turn = visible.world==='left-turn' || visible.world==='cycle-turn' ? visible : undefined
  const ring = visible.world==='roundabout' ? visible : undefined
  const laneChange = visible.world==='lane-change' ? visible : undefined
  const bus = visible.world==='bus-stop' ? visible : undefined
  const departure = visible.world==='departure' ? visible : undefined
  const narrow = visible.world==='narrow-street' ? visible : undefined
  const kallio = visible.world==='kallio' ? visible : undefined
  const kamppi=visible.world==='kamppi' ? visible : undefined
  const city=visible.world==='city-drive' ? visible : undefined
  const crossingPractice=visible.world==='free-drive' ? cyclePractice(visible.scenarioId) : undefined
  const practiceCourse=visible.world==='course' && visible.variant!=='examInspection' && hasTranslatedPractice(visible)
  // Cabin instructions change only on a check. Moving exercises can update
  // distance readings every frame and should not announce them continuously.
  if (next==='drive' && !exam && practiceInstructor.allRemarks && visible.world==='course' &&
    (visible.variant==='inspection' || visible.variant==='exit'))
    el('description').setAttribute('role','status')
  else el('description').removeAttribute('role')
  const riskCourse=visible.world==='course' && isRiskCourse(visible.drill)
  const translatedSceneId = hasTranslatedStreetPractice(visible.world) || kallio || kamppi || city || practiceCourse || crossingPractice
    ? (next === 'replay' ? review.recording : recording).scenarioId : undefined
  const school = visible.world === 'school'
  const screened = visible.world === 'crossing' && visible.crossing === 'screened'
  const sceneLanguage = editorPreview || school || visible.world === 'night-road' || visible.world==='exam-road' || translatedSceneId ? instrumentLanguage() : 'fi'
  const lesson = city ? cityLesson(sceneLanguage,city.scenarioId) : kamppi ? stationLesson(sceneLanguage,kamppi.scenarioId) : kallio ? (kallio.route ? plannedLesson(sceneLanguage) : kallio.walker ? kallioYieldLesson(sceneLanguage) : kallioLesson(sceneLanguage)) : visible.world === 'free-drive' ? crossingPractice?.lesson ?? freeLesson : visible.world === 'night-road' ? nightLesson(visible.variant,sceneLanguage) : visible.world === 'street' ? junctionLesson(visible) : visible.world === 'crossing' ? crossingLesson(visible.crossing)
    : visible.world === 'course' ? practiceLesson(visible.variant) : visible.world === 'exam-road' ? examRoadLesson(visible.variant) : visible.world === 'school' ? schoolLesson(visible.variant) : steeredLessons.get(visible.scenarioId)!
  el('open-history').hidden = next !== 'ready' && next !== 'result'
  el('open-settings').hidden = next === 'replay'
  const manualSteering = 'gear' in state
  el('leave').hidden = next !== 'paused'
  el('place').textContent = lesson.place
  el('district-city').textContent = kallio || kamppi || city ? (sceneLanguage==='sv' ? 'Helsingfors' : 'Helsinki') : 'Koivula'
  el('kallio-drive-credit').hidden = !kallio && !kamppi && !city
  const canvas = document.querySelector('canvas')!
  const nightCopy = nightDrivingText[sceneLanguage]
  canvas.lang = el('environment').lang = el('conditions').lang = el('other-label').lang = sceneLanguage
  canvas.setAttribute('aria-label', screened ? screenedCrossingText[sceneLanguage].scene : school ? schoolZoneText[sceneLanguage].scene :
    visible.world==='exam-road' ? residentialExamText[sceneLanguage].title :
    translatedSceneId && sceneLanguage!=='fi' ? exerciseTitle(translatedSceneId,sceneLanguage) : lesson.scene)
  el('environment').textContent = lessonArea(lesson,sceneLanguage)
  const surface = visible.world === 'course' ? visible.surface : visible.world === 'street' && junctionWinter(visible.junction) ? 'snow' : 'dry'
  el('conditions').textContent = 'rain' in visible && visible.rain ? rainyRoad(sceneLanguage) :
    visible.world === 'night-road' ? (visible.animal ? nightCopy.dusk : nightCopy.night) :
    visible.world === 'crossing' ? crossingWeather[sceneLanguage][crossingEnvironment(visible)] :
    school || kallio || kamppi || city || visible.world==='exam-road' || visible.world === 'shared-street' || visible.world === 'signposted' || visible.world === 'rural-entry' || visible.world === 'overtaking' ? pickerText[sceneLanguage].summerDry :
    visible.world === 'motorway' ? (visible.scenarioId === winterMotorway.id ? pickerText[sceneLanguage].winterDry : pickerText[sceneLanguage].summerDry) :
    visible.world === 'parking' || crossingPractice || (practiceCourse && !riskCourse) ? pickerText[sceneLanguage].summerDry :
    visible.world === 'rural-tour' ? (visible.thaw ? ruralTourText[sceneLanguage].conditions : pickerText[sceneLanguage].summerDry) :
    visible.world === 'course' && visible.cornerRun?.ruts ? riskReview[sceneLanguage].rutConditions :
    riskCourse && surface ? riskCourseText[sceneLanguage].conditions[surface] : brakingSurfaces[surface ?? 'dry'].conditions
  const manualLaunch = visible.world === 'course' && !!visible.manual
  el('steer-keys').hidden = !manualSteering
  el('gear-keys').hidden = !manualSteering || manualLaunch
  el('manual-keys').hidden = !manualLaunch
  el('shift-keys').hidden = visible.world !== 'course' || !visible.manual?.shift
  el('other-car').hidden = !lesson.other
  el('other-label').textContent = lesson.other
  if(visible.world==='exam-road') el('other-label').textContent=residentialExamText[sceneLanguage].others
  if (visible.world==='shared-street') {
    const users=sharedStreetReplayText[sceneLanguage]
    el('other-car').hidden=false
    el('other-label').textContent=visible.sign==='E28' ? users.rider : users.walker
  }
  if (crossingPractice) el('other-label').textContent=pickerText[sceneLanguage].cyclist
  if (visible.world==='course' && visible.exit) el('other-label').textContent=handlingText[sceneLanguage].cyclist
  if (visible.world==='rural-tour' && lesson.other) el('other-label').textContent=pickerText[sceneLanguage].oncoming
  if (visible.world==='motorway') el('other-label').textContent=pickerText[sceneLanguage].motorwayTraffic
  if (visible.world==='rural-entry') el('other-label').textContent=pickerText[sceneLanguage].mainRoadTraffic
  if (visible.world==='parking' && lesson.other) el('other-label').textContent=parkingText[sceneLanguage].other
  if (visible.world==='overtaking') el('other-label').textContent=peltotieText[sceneLanguage].traffic
  if (visible.world==='roadworks' || visible.world==='railway') {
    el('conditions').textContent=pickerText[sceneLanguage].summerDry
    el('other-label').textContent=visible.world==='roadworks' ? roadworksText[sceneLanguage].other :
      visible.train ? railwayText[sceneLanguage].other : ''
  }
  if (visible.world==='street' && sceneLanguage!=='fi') {
    const road=junctionLabels[sceneLanguage], copy=pickerText[sceneLanguage]
    el('conditions').textContent=visible.rain ? road.rain : junctionWinter(visible.junction) ? road.snow : copy.summerDry
    el('other-label').textContent=!lesson.other ? '' : visible.tram ? road.tram : visible.turner ? copy.oncoming :
      visible.junction==='emergency' ? road.ambulance : visible.junction==='right' && !visible.flow ? road.right : road.cross
  }
  if (screened) el('other-label').textContent = screenedCrossingText[sceneLanguage].van
  if (turn) {
    const copy=pickerText[sceneLanguage]
    el('conditions').textContent=copy.summerDry
    el('other-label').textContent=turn.world==='left-turn' ? copy.oncoming : turn.riderKind==='scooter' ? copy.scooter : copy.cyclist
  }
  if (ring) {
    const copy=residentialCueText[sceneLanguage]
    el('conditions').textContent=pickerText[sceneLanguage].summerDry
    el('other-label').textContent=ring.dual ? copy.outerCar : copy.circulatingCar
  }
  if (laneChange || bus || departure || narrow) {
    el('conditions').textContent=pickerText[sceneLanguage].summerDry
    el('other-label').textContent=narrow ? pickerText[sceneLanguage].oncoming : departure ? curbDepartureText[sceneLanguage].other : bus ? cityReview[sceneLanguage].bus.line : cityCueText[sceneLanguage].adjacentCar
  }
  showBasicControls(visible)
  el('details').hidden = next !== 'ready'
  const report = next === 'result' || next === 'replay'
  labelIssueButton(path.preferredLanguage(), report)
  const reflecting = next === 'self-assessment'
  el('self-assessment').hidden = !reflecting
  primary.hidden = reflecting || touchBlocked()
  el('touch-notice').hidden = !touchBlocked()
  touchExample.hidden = next !== 'ready' || !render || !(touchOnly || navigator.maxTouchPoints > 0) ||
    !!exam || !!editorPreview || !!daily || freeDriving
  exampleStatus.hidden = true
  el('controls').hidden = report || reflecting
  el('feedback').hidden = !report
  el('replay-tools').hidden = next !== 'replay'
  el('review').hidden = next !== 'result'
  el('sample').hidden = !!editorPreview || next !== 'result' || state.world !== 'street' || state.junction !== 'right' ||
    state.events.some(event => event.rule === 'yield' || event.rule === 'collision')
  el('sample').lang = sceneLanguage
  el('sample').textContent = junctionPractice[sceneLanguage].sample
  // While driving, Pause is a quiet secondary action; the 3D view holds focus so Space and Enter can't press it.
  primary.classList.toggle('secondary', next === 'result' || next === 'drive')
  if (next === 'result' && !exam) renderPracticeFeedback()
  cockpit.hidden = instrument.hidden = !driving
  const content = {
    'self-assessment': ['Lyhyt koeajo', 'Arvioi oma ajosi', 'Miten selviydyit ajosta? Arvioi jokainen osa-alue asteikolla 1–5. Voit myös valita ”En osaa arvioida”.', ''],
    ready: [lesson.kind, lesson.title, lesson.brief, 'Aloita harjoitus'],
    drive: ['Harjoitus käynnissä', lesson.place, drivingCue(state), 'Pidä tauko'],
    paused: ['Harjoitus tauolla', 'Tauko', 'Jatka samasta kohdasta, kun olet valmis.', 'Jatka ajoa'],
    result: ['Ajopalaute', state.outcome === 'timeout' ? 'Aika päättyi'
      : state.outcome === 'off-route' ? (state.world === 'course' ? (state.turn ? 'Kääntyminen jäi kesken' : state.cornerRun ? 'Kaarreajo keskeytyi' : 'Portti jäi väliin') : state.world === 'roundabout' ? 'Reitti keskeytyi'
        : state.world === 'signposted' ? 'Reitti jäi kesken'
        : state.world === 'overtaking' ? 'Peltotien tehtävä jäi kesken'
        : state.world === 'motorway' ? 'Moottoritieosuus jäi kesken'
        : state.world === 'rural-entry' ? 'Liittyminen jäi kesken'
        : state.world === 'shared-street' ? 'Poistuit tehtävän reitiltä'
        : state.world === 'roadworks' ? 'Työmaan ajoreitti jäi kesken'
        : state.world === 'parking' ? 'Pysäköintitehtävä jäi kesken'
        : state.world === 'lane-change' ? (state.busLane ? 'Asemakadun ajopalaute' : 'Kaistanvaihto jäi kesken')
        : (state.world === 'cycle-turn' || state.world === 'left-turn') && state.events.some(e => e.rule === 'laneArrow') ? 'Väärä poistumissuunta' : 'Oma kaista ylittyi')
      : state.outcome === 'danger' ? (state.world==='motorway' ? 'Peruutus moottoritiellä' : state.world==='course' && state.cabin.technical ? 'Viallinen auto hyväksyttiin ajoon' : state.world==='course' && state.exit ? 'Pyöräilijän kulku vaarantui' : state.world==='overtaking' && state.distraction?.kind==='fatigue' ? 'Ajo jatkui väsyneenä' : 'Vaaratilanne suojatiellä') : state.outcome === 'collision' ? lesson.collision : lesson.finished,
      `Ajo kesti ${(state.tick / HZ).toLocaleString('fi', { maximumFractionDigits: 1 })} sekuntia. Voit tarkastella tilannetta kahdesta kuvakulmasta.`, 'Yritä uudelleen'],
    replay: ['Uusinta', 'Oma ajo', lesson.review, 'Palaa palautteeseen'],
  }[next]
  for (const [i, id] of ['stage', 'title', 'description', 'primary'].entries()) el(id).textContent = content[i]
  if (kallio && next==='result') el('title').textContent=kallioDrivingHint(kallio,sceneLanguage)
  if (kamppi && next==='result') el('title').textContent=stationHint(kamppi,sceneLanguage)
  if (city && next==='result') el('title').textContent=cityDriveHint(city,sceneLanguage)
  path.render(next, state, daily || editorPreview || exam ? undefined : recording.scenarioId)
  const language = path.preferredLanguage(), milestones = milestoneText[language]
  const editing = !!editorPreview && (next === 'ready' || next === 'result' || next === 'paused')
  el('edit-preview').hidden = !editing
  if (editorPreview && !externalReplay) {
    el('exercise-picker').hidden = true
    if (editing) el('leave').hidden = false
    for (const id of ['stage','title','description','primary','review']) el(id).lang=language
    el('stage').textContent = editing ? issueReportText[language].editor : issueReportText[language][next]
    if (next === 'ready') {
      el('title').textContent = editorPreview.title
      el('description').textContent = editorPreview.brief
    }
    if (language!=='fi') {
      const progress=progressCopy[language]
      canvas.setAttribute('aria-label',editorPreview.title)
      if (editorPreview.kind==='crosswalk') el('conditions').textContent=editorWeather[language][editorPreview.conditions]
      if (next==='result' || next==='replay') {
        el('title').textContent=editorPreview.title
        el('description').textContent=next==='replay' ? assessmentText[language].replayHelp :
          examResultText[language].duration+' · '+(state.tick/HZ).toLocaleString(language,{maximumFractionDigits:1})+' s'
      } else if (next==='paused') {
        el('title').textContent=issueReportText[language].paused
        el('description').textContent=pickerText[language].resumeHelp
      }
      el('review').textContent=progress.review
      primary.textContent=next==='drive' ? progress.pause : next==='paused' ? progress.resume :
        next==='result' ? progress.retry : next==='replay' ? progress.toResults : milestones.start
    }
  }
  const dailyBrief = !!daily && (next === 'ready' || next === 'result')
  el('daily-brief').hidden = !dailyBrief
  const technicalPractice = !exam && !externalReplay && recording.scenarioId === drills.technical.id
  const translatedPractice = !exam && !externalReplay && hasTranslatedPractice(visible)
  const practice = !editorPreview && !exam && !externalReplay
  const practiceReady = practice && !freeDriving && !path.taskId && next === 'ready'
  if ((planPractice || translatedPractice) && !externalReplay && language !== 'fi') {
    const copy = progressCopy[language]
    primary.lang = el('review').lang = language
    el('review').textContent = copy.review
    if (next === 'drive') el('description').lang = language
    if (next === 'result') {
      primary.textContent = copy.retry
      if (technicalPractice) {
        el('title').lang = language
        el('title').textContent = state.outcome === 'danger' ? inspectionText[language].danger : inspectionText[language].result
      }
    } else if (next === 'replay') primary.textContent = copy.toResults
  }
  if (practice && (visible.world === 'night-road' || school || translatedSceneId) && !path.taskId && language !== 'fi' && (next === 'result' || next === 'replay')) {
    el('stage').lang = el('title').lang = el('description').lang = language
    el('stage').textContent = issueReportText[language][next]
    if (!technicalPractice || next==='replay') el('title').textContent = exerciseTitle(recording.scenarioId, language)
    const duration = (state.tick / HZ).toLocaleString(language, {maximumFractionDigits: 1})
    el('description').textContent = next === 'result' ? examResultText[language].duration + ' · ' + duration + ' s' : assessmentText[language].replayHelp
  }
  if (practice && next === 'drive' && !path.taskId && language !== 'fi') {
    if (practiceCourse) {
      el('title').lang=language
      el('title').textContent=lessonArea({area:course.street},language)
    }
    el('stage').lang = primary.lang = language
    el('stage').textContent = planPractice ? progressCopy[language].lesson + ' ' + planPractice.lesson : issueReportText[language].drive
    primary.textContent = progressCopy[language].pause
  }
  if (practice && next === 'paused' && language !== 'fi') {
    for (const id of ['stage','title','description','primary']) el(id).lang = language
    el('stage').textContent = pickerText[language].paused
    el('title').textContent = issueReportText[language].paused
    el('description').textContent = translatedPractice ? drivingCue(state) : pickerText[language].resumeHelp
    primary.textContent = progressCopy[language].resume
  }
  if (practiceReady && language !== 'fi') {
    const task = exerciseChoices.find(choice => choice.id === recording.scenarioId)!
    const text = guidedTaskText(task, language)
    for (const id of ['stage','title','description','primary']) el(id).lang = language
    el('title').textContent = text.title
    // Say so up front when the drive itself will run in Finnish.
    const finnishDrive = !translatedPractice && !planPractice
    el('description').textContent = text.brief + (finnishDrive ? ' ' + pickerText[language].finnishOnly : '')
    el('stage').textContent = topicLabel(task.kind, language)
    primary.textContent = milestones.start
  }
  el('leave').lang = practice || editorPreview ? language : 'fi'
  el('leave').textContent = practice || editorPreview ? milestones.back : milestoneText.fi.back
  if (dailyBrief) {
    el('daily-brief').lang = language
    el('daily-brief').querySelector('p')!.textContent = milestones.dailyGoal
    el('daily-title').textContent = driveHistoryText[language].daily + ' · ' + reviewDateLabel(daily!.day, language)
    el('exercise-picker').hidden = true
    el('leave').hidden = false
    primary.lang = language
    primary.textContent = next === 'ready' ? milestones.startDaily : progressCopy[language].retry
  }
  picker.showNext(next === 'result' && !freeDriving && !editorPreview && !exam && !path.taskId && !daily,
    next === 'result' && practiceCheckpoint < 0 && passedDrive(state))
  el('traffic-options').hidden = !!editorPreview || !!exam || !!path.taskId || !hasAdjustableTraffic(exercise.value)
  const assistOptions = el('assist-options')
  assistOptions.hidden = next !== 'ready' || visible.world !== 'course' || !visible.assists
  if (!assistOptions.hidden && assistOptions.lang !== language) {
    const copy = riskCourseText[language]
    assistOptions.lang = language
    assistOptions.querySelector('legend')!.textContent = copy.settings
    // Keep the original inputs, checked values and change listeners.
    assistAbs.nextSibling!.textContent = ' '+copy.abs
    assistEsc.nextSibling!.textContent = ' '+copy.esc
  }
  el('braking-options').hidden = !!exam || !!path.taskId || visible.world !== 'course' || !visible.braking
  if (visible.world === 'course' && visible.braking && (next === 'replay' || !path.taskId && (next === 'ready' || report))) {
    const speedLabel = progressCopy[sceneLanguage].speed
    el('description').textContent = speedLabel + ' ' + visible.braking.entryKmh + ' km/h. ' + el('description').textContent
  }
  if (externalReplay && externalReplay.language !== 'fi') el('description').textContent = assessmentText[externalReplay.language].replayHelp
  if (report && visible.world === 'street' && visible.flow) {
    el('description').textContent += sceneLanguage!=='fi'
      ? ' · '+pickerText[sceneLanguage].density+' · '+pickerText[sceneLanguage].traffic[visible.flow.density]
      : ' Liikennetiheys: ' + densityNames[visible.flow.density].toLocaleLowerCase('fi') + '.'
  }
  el('exam-itinerary').hidden = !(exam && !externalReplay && next === 'ready' && !exam.length)
  el('exam-format-picker').hidden=el('exam-briefing').hidden=el('exam-itinerary').hidden
  el('ask-examiner').hidden=!(exam && !externalReplay && next==='drive')
  el('change-exam-route').hidden=el('exam-itinerary').hidden || examKind!=='full'
  void renderExamResume(el('exam-itinerary').hidden ? undefined : language)
  renderExamSave()
  el('free-mode').setAttribute('aria-pressed',String(freeDriving))
  el('free-route').hidden = !freeDriving || next !== 'ready'
  el('free-reroute').hidden = !freeDriving || next!=='paused' || !supportsFreeNavigation(recording.version)
  if(!el('free-reroute').hidden && visible.world==='free-drive') freeNextDestination.selectedIndex=visible.destination
  renderFreeItinerary(el('free-itinerary'),freeDriving && !externalReplay && visible.world==='free-drive' &&
    (next==='ready' || next==='paused') ? visible : undefined,language)
  el('free-finish').hidden = !freeDriving || !(next==='drive' || (next==='paused' && previousFreeStep))
  if (freeDriving) {
    el('solo-mode').setAttribute('aria-pressed','false')
    for (const id of ['exercise-picker','traffic-options','details']) el(id).hidden = true
    if (!externalReplay && visible.world === 'free-drive') {
      const copy = freeText[language]
      for (const id of ['title','stage','description','primary','review']) el(id).lang = language
      el('review').textContent = progressCopy[language].review
      el('stage').textContent = copy.mode
      el('title').textContent = next === 'result' ? copy.ended : copy.title
      el('description').textContent = next === 'ready' ? copy.brief : next === 'replay' ? copy.review : freeCue(visible,language)
      primary.textContent = next === 'paused' ? progressCopy[language].resume : next === 'drive' ? progressCopy[language].pause :
        next === 'ready' ? milestones.start : next === 'replay' ? progressCopy[language].toResults : progressCopy[language].retry
    }
  }
  el('exam-mode').setAttribute('aria-pressed', String(!!exam))
  el('exam-report').hidden = !exam || next !== 'result'
  if (exam && !externalReplay) renderExam(next, exam)
  if (kallio?.route && next==='ready') {
    const route=recordedKallioRoute(kallio)
    const brief=[routeLabel(kallio.route,sceneLanguage),arrivalDescription(route,sceneLanguage)]
    if (kallio.turnObservation && route.hasTurns) brief.push(turnObservationBrief[sceneLanguage])
    el('description').textContent=brief.join(' · ')
  }
  if (retryPrompt) {
    const copy=assessmentText[language]
    const seconds=(ticks:number)=>(ticks/HZ).toLocaleString(language,{maximumFractionDigits:1})
    el('title').lang = el('description').lang = language
    el('title').textContent = copy.retry
    const {tick,turnStart,titles}=retryPrompt
    el('description').textContent = turnStart===undefined
      ? copy.retryCue(seconds(state.tick),titles[language],seconds(tick-state.tick))
      : copy.retryTurnCue(seconds(state.tick),titles[language],seconds(turnStart-state.tick),seconds(tick))
  }
  const back = el('return-clip')
  back.hidden = !linkedPractice?.returnToClip || linkedPractice.id !== recording.scenarioId ||
    !!(daily || editorPreview || exam || path.taskId) || (next !== 'result' && next !== 'ready')
  if (!back.hidden) {
    back.lang = path.preferredLanguage()
    back.textContent = clipDriveText[path.preferredLanguage()].back
  }
  gamepadReviewHelp(next,live.standardPad,instrumentLanguage())
  examPadHelp(live.standardPad,path.preferredLanguage())
  pickerPadHelp(next,live.standardPad,path.preferredLanguage())
  if (preloadPhysics) void preparePhysics()
}

function renderExam(next: Mode, stages: NonNullable<typeof exam>) {
  const language = path.preferredLanguage(), copy = examResultText[language], briefing = examBriefingText[language]
  const examStages=examStagesFor(examKind,examSeed)
  const stage = examStages[Math.min(stages.length, examStages.length - 1)]
  const stageBrief = examStageInstruction(stage,language)
  const actions = progressCopy[language]
  el('stage').lang = el('title').lang = el('description').lang = primary.lang = language
  el('ask-examiner').lang = el('leave').lang = language
  el('ask-examiner').textContent = briefing.ask
  el('leave').textContent = milestoneText[language].back
  el('solo-mode').setAttribute('aria-pressed', 'false')
  el('open-history').hidden = !(next === 'result' || next === 'ready' && !stages.length)
  el('exercise-picker').hidden = true
  el('sample').hidden = el('review').hidden = true
  el('learning-mode').hidden = !(next === 'result' || next === 'ready' && !stages.length)
  el('leave').hidden = !(next === 'paused' || next === 'ready' && stages.length > 0)
  if (next === 'self-assessment') {
    el('title').textContent = copy.reflect
    el('stage').textContent = copy[examKind]
    el('description').textContent = copy.help
    selfAssessment.render(language)
    return
  }
  if (next === 'replay') {
    el('stage').textContent = issueReportText[language].replay
    if (language !== 'fi') el('description').textContent = assessmentText[language].replayHelp
    primary.textContent = copy.back
    return
  }
  el('stage').textContent = copy[examKind]+' · '+actions.task+' '+Math.min(stages.length+1,examStages.length)+'/'+examStages.length
  if(next==='paused'){
    el('title').textContent = skipPaused ? ruralSkipText[language].paused : askingExaminer ? briefing.answer : briefing.pause
    primary.textContent = skipPaused ? ruralSkipText[language].resume : actions.resume
    const onRoute=state.world==='exam-road' || state.world==='rural-tour' || state.world==='signposted'
    const pending=state.world==='course' ? state.cabin.technical?.find(c=>!c.answer) : undefined
    el('description').textContent=onRoute ? drivingCue(state) : pending
      ? (pending.observed?inspectionText[language].decide:inspectionPart(pending.topic,language).instruction)
      : stageBrief
  } else if (next === 'result') {
    el('feedback').hidden = true
    el('stage').textContent = issueReportText[language].examResult
    primary.textContent = copy.again
    const attempt = currentAttempt!
    showExamReport(stages, attempt, (index,origin,finding) => {
      const { record, assessment } = stages[index]
      replayOrigin = origin
      review.open(record,finding,assessment,undefined,language)
      show('replay')
      el('title').lang = language
      el('title').textContent = displayExamStage(record.scenarioId,language)
      el('play').focus()
    }, pack => openFailurePack(pack, attempt.id), language, (id,focus) => openExamPractice(id, attempt.id, focus))
  } else if (next === 'ready' && !stages.length) {
    el('details').hidden = true
    showExamBriefing(examStages,examKind,examSeed,language)
  } else if (next === 'ready' || next === 'drive') {
    el('title').textContent = displayExamStage(stage.id,language)
    const previous = next === 'ready' ? stages.at(-1) : undefined
    el('description').textContent = (previous?.replacementCar ? briefing.replacement+' ' : '') +
      (previous?.missedDirection ? briefing.redirect+' ' : '') + stageBrief
    if (next==='drive' && state.world==='course' && state.cabin.technical && language !== 'fi') {
      el('description').textContent=inspectionText[language].cue
    }
    primary.textContent = next === 'ready' ? briefing.startStage : actions.pause
  }
}

// The sticky actions can gain rows after an exercise or language change.
new ResizeObserver(([entry]) => {
  el('drive-panel').style.setProperty('--actions-height', Math.ceil(entry.target.getBoundingClientRect().height) + 'px')
}).observe(el('actions'))

// Some browsers stop scrolling when only the top of a focused button
// is visible. Reveal the whole control after the menu layout settles.
function revealKeyboardFocus(target:HTMLElement) {
  requestAnimationFrame(() => {
    // WebKit can move between radio buttons with arrow keys without
    // matching :focus-visible. Reveal the entire answer in either case.
    const answer = target.closest('#theory-answers label, #te-answers label, #te-retry-answers label, #sign-answers label, #te-mark-controls label')
    if (target !== document.activeElement || (!answer && !target.matches(':focus-visible'))) return
    const control = answer ?? target
    control.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  })
}
for (const id of ['drive-panel', 'theory-panel', 'theory-exam-panel', 'sign-library', 'settings']) {
  const panel = el(id)
  panel.addEventListener('focusin', event => {
    const target = event.target
    if (!(target instanceof HTMLElement) || !target.matches('a,button,input,select,summary')) return
    if (id === 'drive-panel' && panel.dataset.mode !== 'ready' && panel.dataset.mode !== 'result') return
    revealKeyboardFocus(target)
  })
}
// Expanding a section collapses its sibling and moves the focused heading.
el('settings').querySelectorAll<HTMLElement>('details > summary').forEach(summary => {
  summary.addEventListener('click', () => revealKeyboardFocus(summary))
})

// Automated browser scripts expect the tool buttons to be visible without opening the menu.
if (navigator.webdriver) (el('tools-menu') as HTMLDetailsElement).open = true
// The game can't be driven by touch. On a touch-only device the drive button gives way to a
// notice until a key press or a controller shows that the device can drive after all.
const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
let drivingDeviceSeen = false
const touchBlocked = () => touchOnly && !drivingDeviceSeen && mode === 'ready'
function drivingDeviceFound() {
  if (drivingDeviceSeen) return
  drivingDeviceSeen = true
  if (clips.active) clips.controllerHelp()
  primary.hidden = el('self-assessment').hidden === false
  el('touch-notice').hidden = true
}
window.addEventListener('keydown', drivingDeviceFound, { capture: true, once: true })
const fixedSeeds = navigator.webdriver || new URLSearchParams(location.search).get('seed') === 'fixed'
function selectedRecording() {
  if (freeDriving) return {...newRecording(undefined,freeDriveId,freeDensity.value==='busy' ? 'busy' : undefined),freeDestination:freeDestinations[freeDestination.selectedIndex]}
  if (editorPreview) return authoredRecording(editorPreview)
  if (daily) return dailyRecording(daily)
  const id = exam ? examStagesFor(examKind,examSeed)[exam.length].id : path.taskId ?? exercise.value
  if (id===plannedKallioId) return {...newRecording(undefined,id),kallioRoute:routeSelection}
  const choice = densityPicker.value
  const density = !exam && !path.taskId && hasAdjustableTraffic(id) && isTrafficDensity(choice) ? choice : undefined
  const speed = path.taskId ? path.entryKmh : Number(entryPicker.value)
  const entryKmh = !exam && roadScenarios.courseById.get(id)?.task === 'braking' && isEntrySpeed(speed) ? speed : undefined
  const seededExamStage=id===drills.examInspection.id || id===ruralTour.scenarios.generated.id
  const randomized = id===drills.technical.id || id===drills.exit.id || id===railway.scenarios.train.id
  let seed:number|undefined
  if (exam && seededExamStage) seed=examSeed
  else if (!exam && !path.taskId && linkedPractice?.id === id) seed=linkedPractice.seed
  // Outside a linked question or clip, vary traffic timing on each attempt.
  // The seed is recorded, so replays stay exact. ?seed=fixed and automated browsers keep the authored seeds.
  else if (randomized || !fixedSeeds) seed=crypto.getRandomValues(new Uint32Array(1))[0]
  const assists = id === drills.assistComparison.id ? {abs:assistAbs.checked,esc:assistEsc.checked} : undefined
  return newRecording(seed, id, density, entryKmh, assists)
}
function resetDrive() {
  freePreview=undefined
  previousFreeStep=undefined
  practiceCheckpoint = -1
  practiceClipId = undefined
  recording = selectedRecording()
  if (exam && recording.scenarioId===assistedRoute) recording.assisted=[]
  state = startRecording(recording)
  live.pitch = 0
  developerView?.reset()
}
async function updateDailyProgress() {
  const requested = daily
  if (!requested) return
  const progress = await history.daily(requested.day)
  if (daily !== requested) return
  const copy = milestoneText[path.preferredLanguage()]
  el('daily-progress').textContent = [progress.completed ? copy.complete : copy.incomplete,
    progress.firstTry ? copy.firstTry : '', copy.attempts + ' ' + progress.attempts + '.',
    progress.streak ? copy.streak(progress.streak) : '', progress.partial ? copy.local : ''].filter(Boolean).join(' ')
  const days = el('daily-days')
  days.setAttribute('aria-label', copy.recent)
  days.replaceChildren(...progress.recent.map((mark, i) => {
    const item = document.createElement('li')
    item.className = mark
    const date = new Date((requested.day - 13 + i) * 86_400_000)
    item.title = date.toLocaleDateString(path.preferredLanguage() === 'fi' ? 'fi-FI' : path.preferredLanguage() === 'sv' ? 'sv-FI' : 'en-GB', { day: 'numeric', month: 'numeric', timeZone: 'UTC' })
      + ': ' + (mark === 'clean' ? copy.dayClean : mark === 'tried' ? copy.dayTried : copy.dayNone)
    const label = document.createElement('span')
    label.className = 'sr-only'
    label.textContent = item.title
    item.append(label)
    return item
  }))
}
function openDaily(challenge: DailyChallenge) {
  freeDriving = false
  planPractice = undefined
  daily = challenge
  resetDrive()
  el('daily-progress').textContent = milestoneText[path.preferredLanguage()].loading
  show('ready')
  void updateDailyProgress()
  el('title').focus()
}
el('open-daily').addEventListener('click', () => openDaily(dailyChallenge()))
examFormat.addEventListener('change',()=>{
  if(!exam || exam.length || mode!=='ready') return
  examSeed=undefined
  examKind=examFormat.value==='full'?'full':'short'
  chooseExamRoute()
  resetDrive();show('ready')
})
el('change-exam-route').addEventListener('click',()=>{
  if(!exam || exam.length || mode!=='ready' || examKind!=='full') return
  chooseExamRoute();resetDrive();show('ready')
})
function beginExam() {
  examSave='saved'
  examBoundary=undefined
  examDirections.value='settings'
  spokenExamDirections=true
  el('exam-briefing').querySelectorAll('details').forEach(question=>{question.open=false})
  exam = []
  chooseExamRoute()
  resetDrive()
  show('ready')
  el('title').focus()
}
el('lesson-exam').addEventListener('click', () => {
  path.openStandalone()
  examKind = examFormat.value = 'short'
  beginExam()
})
el('free-mode').addEventListener('click',() => {
  path.openStandalone(freeDriveId)
  freeDestination.focus()
})
freeDensity.addEventListener('change',() => { resetDrive(); show('ready') })
freeDestination.addEventListener('change',() => { resetDrive(); show('ready') })
freeNextDestination.addEventListener('change',()=>{
  if(mode!=='paused' || !freeDriving || state.world!=='free-drive' || !supportsFreeNavigation(recording.version)) return
  // Keep the original frame untouched while comparing routes. Only the final
  // selection is recorded, on the first simulation step after resuming.
  const preview=changeFreeDestination(state,freeDestinations[freeNextDestination.selectedIndex])
  freePreview=preview===state ? undefined : preview
  roadCaptions.reset()
  const language=path.preferredLanguage()
  renderFreeItinerary(el('free-itinerary'),preview,language)
  el('description').textContent=freeCue(preview,language)
})
el('free-finish').addEventListener('click',() => {
  if(!freeDriving) return
  if(mode==='drive') finishFreeDrive=true
  if(mode==='paused' && previousFreeStep) {
    state=finishPausedFreeDrive(recording,previousFreeStep)
    developerView?.capture(state)
    finishPractice()
  }
})
el('exam-mode').addEventListener('click', () => {path.openStandalone();beginExam()})
el('ask-examiner').addEventListener('click',()=>{
  if(!exam || mode!=='drive') return
  askingExaminer = true
  show('paused')
  el('title').focus()
})
el('solo-mode').addEventListener('click', () => { if (freeDriving || exam || daily || editorPreview) path.openStandalone() })
el('suggested-practice').addEventListener('click', () => {
  const suggested = el('suggested-practice').dataset.exercise
  if (mode === 'result' && suggested) path.openStandalone(suggested)
})
el('leave').addEventListener('click', () => {
  if (freeDriving || exam || daily || editorPreview) { path.openStandalone(); return }
  if (!linkedPractice?.returnToClip) linkedPractice = undefined
  resetDrive()
  show('ready')
  if (el('exercise-picker').hidden) el('lesson').focus()
  else exercise.focus()
})
primary.addEventListener('click', async () => {
  if (mode === 'replay' && externalReplay) {
    const { previous, onClose } = externalReplay
    externalReplay = undefined
    show(previous)
    onClose()
  } else if (mode === 'replay') {
    show('result')
    if (replayOrigin) document.getElementById(replayOrigin)?.focus({preventScroll:true})
    replayOrigin = undefined
  } else if (mode === 'drive') show('paused')
  else {
    if (daily && mode !== 'paused') {
      const today = dailyChallenge()
      if (today.day !== daily.day) { openDaily(today); return }
    }
    if (mode === 'result' && exam) {
      beginExam()
      return
    }
    if (mode === 'ready' && needsCollisionEngine(recording.version) && !collisionsReady()) {
      if (!await preparePhysics() || document.hidden || document.querySelector('dialog[open]')) return
    }
    if (mode !== 'paused') resetDrive()
    show('drive')
  }
})
function openClipPractice(clip:HazardClip,startTick:number,resume:()=>void) {
  if (hasAdjustableTraffic(clip.scenarioId)) picker.setTraffic('')
  path.openStandalone(clip.scenarioId,undefined,clip.seed)
  linkedPractice = {id:clip.scenarioId,seed:clip.seed,returnToClip:resume}
  developerView?.reset()
  live.pitch = 0
  const attempt = takeControlAt(clipRecording(clip),startTick,captureLeadIn)
  recording = attempt.record
  state = attempt.state
  practiceCheckpoint = startTick || -1
  practiceClipId = clip.id
  show('drive')
}
el('return-clip').addEventListener('click',()=>{
  const resume = linkedPractice?.returnToClip
  if (!resume || el('return-clip').hidden) return
  linkedPractice = undefined
  el('return-clip').hidden = true
  resume()
})
function captureLeadIn(frame:Session,previousSpeed:number) {
  live.pitch = nextPitch(live.pitch, previousSpeed, frame.speed)
  developerView?.capture(frame)
}
function retryPractice(source:Recording, prompt:RetryPrompt) {
  if ((exam && !externalReplay) || !render || (mode !== 'result' && mode !== 'replay')) return
  if (externalReplay || daily) {
    externalReplay = undefined
    if (source.entryKmh !== undefined) entryPicker.value = String(source.entryKmh)
    if (hasAdjustableTraffic(source.scenarioId)) picker.setTraffic(source.trafficDensity ?? '')
    if (source.assists) {
      assistAbs.checked = source.assists.abs
      assistEsc.checked = source.assists.esc
    }
    if (source.freeDestination) {
      freeDestination.selectedIndex = freeDestinations.indexOf(source.freeDestination)
      freeDensity.value = source.trafficDensity ?? 'quiet'
    }
    if (source.kallioRoute) routeSelection=source.kallioRoute
    path.openStandalone(source.scenarioId)
  }
  developerView?.reset()
  live.pitch = 0
  const retry = retryBeforeEvent(source,prompt.turnStart ?? prompt.tick,captureLeadIn)
  recording = retry.record
  state = retry.state
  previousFreeStep=undefined
  practiceCheckpoint = state.tick
  practiceClipId = undefined
  retryPrompt = prompt
  show('paused')
  primary.focus()
}

function hasTranslatedPractice(frame:Session) {
  if (frame.world === 'kallio' || frame.world==='kamppi' || frame.world==='city-drive') return true
  return frame.world === 'school' || frame.world === 'free-drive' || hasTranslatedStreetPractice(frame.world)
    || frame.world === 'course' && !!(isHandlingPractice(frame.variant) || isRiskCourse(frame.drill) || frame.manual || frame.cabin.technical)
    || frame.world === 'night-road'
}

function feedbackLanguage() {
  if (editorPreview || hasTranslatedPractice(state)) return path.preferredLanguage()
  return hasTranslatedAssessment(path.lessonNumber ?? planPractice?.lesson) ? cockpitLanguage() : 'fi'
}

function retryControls(record:Recording,fromTick = -1,clipId?:string):RetryControls {
  return {clipId,fromTick:fromTick>=0 ? fromTick : undefined,run:prompt=>retryPractice(record,prompt)}
}

function renderPracticeFeedback() {
  const language=feedbackLanguage()
  feedback(state, {openFinding:index => openReview(false,index)}, recording, language, retryControls(recording,practiceCheckpoint,practiceClipId))
  showFogLightAdvice(state,language,practiceCheckpoint,tick => {
    openReview(false)
    review.inspectLights(tick)
  })
}

function openReview(sample: boolean, eventIndex?:number) {
  replayOrigin = eventIndex === undefined ? undefined : 'rule-event-' + eventIndex
  const preview = sample && mode==='ready'
  const language = preview ? path.preferredLanguage() : feedbackLanguage()
  const copy = junctionPractice[language]
  if (sample) review.open(exampleConflict(),preview ? 0 : undefined,undefined,undefined,language,copy.exampleCar)
  else review.open(recording,undefined,undefined,retryControls(recording,practiceCheckpoint,practiceClipId),language)
  if (preview) externalReplay={source:'example',previous:'ready',language,onClose:()=>touchExample.focus()}
  show('replay')
  if (sample) {
    el('title').textContent = copy.example
    el('description').textContent = copy.exampleHelp
  }
  if (preview) {
    for (const id of ['stage','title','description','primary']) el(id).lang=language
    el('stage').textContent=issueReportText[language].replay
    primary.textContent=copy.close
  }
  el('play').focus()
  if (eventIndex !== undefined) review.inspectFinding(eventIndex)
}
el('review').addEventListener('click', () => openReview(false))
el('sample').addEventListener('click', () => openReview(true))
touchExample.addEventListener('click',async () => {
  if (mode!=='ready' || touchExample.hidden) return
  const selected=recording
  const language=path.preferredLanguage(),copy=junctionPractice[language]
  // The landing screen and some scenarios do not preload the collision engine.
  touchExample.disabled=true
  exampleStatus.textContent=copy.loading
  exampleStatus.hidden=false
  try {
    await prepareCollisions()
  } catch {
    exampleStatus.textContent=copy.failed
    return
  } finally {
    touchExample.disabled=false
  }
  exampleStatus.hidden=true
  if (mode!=='ready' || recording!==selected || touchExample.hidden || language!==path.preferredLanguage() ||
    document.hidden || document.querySelector('dialog[open]') || el('drive-panel').hidden) return
  openReview(true)
})
// A held Ctrl blocks driving keys (browser shortcuts) unless the player bound Ctrl to an action.
function modifierBlocks(event: KeyboardEvent) {
  if (event.metaKey || event.altKey) return true
  return event.ctrlKey && !controls.action('ControlLeft') && !controls.action('ControlRight')
}
window.addEventListener('keydown', event => {
  if (controls.open || issueDialog.open || (el('scenario-editor') as HTMLDialogElement).open || modifierBlocks(event)) return
  const action = controls.action(event.code)
  // Keep unbound Space from scrolling the driving view. Focused controls retain native keyboard activation.
  if (!action && mode === 'drive' && event.code === 'Space' && event.target === el('viewport')) event.preventDefault()
  if (!action) return
  if (clips.active) {
    if (clips.running && (action === 'spotHazard' || action === 'pause')) {
      // Space on a focused pause or exit button must still activate that
      // button, even when the learner uses Space to report a hazard.
      if (event.code === 'Space' && event.target instanceof HTMLButtonElement && event.target.id !== 'clip-react') return
      event.preventDefault()
      if (!event.repeat) {
        if (action === 'pause') clips.toggle()
        else clips.mark()
      }
    }
    return
  }
  if (action === 'retry' && canRestartDrive()) {
    event.preventDefault()
    if (!event.repeat) restartDrive()
    return
  }
  if (action === 'pause' && (mode === 'drive' || mode === 'paused')) {
    event.preventDefault()
    if (!event.repeat) show(mode === 'drive' ? 'paused' : 'drive')
    return
  }
  if (mode !== 'drive') return
  if (event.target instanceof Node && parkingDisc.panel.contains(event.target)) return
  if (event.target === clutchPedal && ['ArrowLeft','ArrowRight','Home','End'].includes(event.code)) return
  const gear = gears[action]
  if (!('gear' in state) && (gear || action === 'steerLeft' || action === 'steerRight')) return
  event.preventDefault()
  if (!event.repeat) {
    if (controls.guide.keyboard()) {
      showBasicControls(state)
      live.dirty = true
    }
    pressDriveAction(action)
  }
  // A key held through a pause has no fresh keydown, so its repeats restore held controls.
  else if (holdActions.has(action)) keys.add(action)
})
hornSwitch.addEventListener('pointerdown', event => {
  if (mode !== 'drive' || !event.isPrimary || event.button !== 0) return
  live.hornPointer = event.pointerId
  hornSwitch.setPointerCapture(event.pointerId)
  live.pending.horn = true
})
function releaseHornPointer(event: PointerEvent) {
  if (live.hornPointer === event.pointerId) live.hornPointer = undefined
}
hornSwitch.addEventListener('pointerup', releaseHornPointer)
hornSwitch.addEventListener('pointercancel', releaseHornPointer)
hornSwitch.addEventListener('lostpointercapture', releaseHornPointer)
hornSwitch.addEventListener('keydown', event => {
  if (mode !== 'drive' || (event.code !== 'Enter' && event.code !== 'Space')) return
  event.preventDefault()
  event.stopPropagation()
  if (!event.repeat) { hornButtonKeys.add(event.code); live.pending.horn = true }
})
hornSwitch.addEventListener('keyup', event => {
  if (hornButtonKeys.delete(event.code)) event.preventDefault()
})
hornSwitch.addEventListener('blur', () => hornButtonKeys.clear())
// Assistive technology may activate a button without a pointer or keyboard event.
hornSwitch.addEventListener('click', event => { if (!event.detail && mode === 'drive') live.pending.horn = true })
demisterSwitch.addEventListener('click', () => { if (mode === 'drive') pressDriveAction('demister') })
parkingBrakeSwitch.addEventListener('click', () => { if (mode === 'drive') pressDriveAction('parkingBrake') })
el('hazard-switch').addEventListener('click', () => { if (mode === 'drive') pressDriveAction('hazardLights') })
clutchPedal.addEventListener('input', () => { if (mode === 'drive') live.pending.clutch = Number(clutchPedal.value) / 100 })
el('manual-first').addEventListener('click', () => pressDriveAction('drive'))
el('manual-second').addEventListener('click', () => pressDriveAction('second'))
el('manual-third').addEventListener('click', () => pressDriveAction('third'))
el('manual-neutral').addEventListener('click', () => pressDriveAction('neutral'))
restartButton.addEventListener('click', () => pressDriveAction('restart'))
const holdActions = new Set<Action>(['gas','brake','steerLeft','steerRight','lookLeft','lookRight','mirror-left','mirror-center','mirror-right','shoulder-left','shoulder-right','horn'])
function canRestartDrive() {
  return !exam && (mode === 'drive' || mode === 'paused' || mode === 'result') && !!render
}
// Restarts the current exercise from the beginning. The unfinished attempt is not recorded.
function restartDrive() {
  if (!canRestartDrive()) return
  resetDrive()
  show('drive')
}
el('restart-drive').addEventListener('click', restartDrive)
function pressDriveAction(action: Action) {
  if (mode !== 'drive') return
  if (action === 'second' || action === 'third') {
    if (state.world === 'course' && state.manual?.shift) {
      live.pending.manualGear = action === 'second' ? 2 : 3
      delete live.pending.gear
    }
    return
  }
  if (action === 'clutchDown' || action === 'clutchLift' || action === 'restart') {
    if (state.world !== 'course' || !state.manual) return
    if (action === 'restart') live.pending.restart = true
    else if (action === 'clutchDown') live.pending.clutch = 1
    else keys.add(action)
    return
  }
  const gear = gears[action]
  if (action === 'horn') { keys.add(action); live.pending.horn = true }
  else if (action === 'parkingBrake') {
    live.pending.parkingBrake = !(live.pending.parkingBrake ?? parkingBrakeApplied(state))
  } else if (action === 'hazardLights') {
    live.pending.hazardLights = !(live.pending.hazardLights ?? (state.hazardsSince != null))
  } else if (action === 'frontFog' || action === 'rearFog') {
    live.pending[action] = !(live.pending[action] ?? state[action])
  } else if (action === 'demister') {
    if (state.world === 'crossing' && state.glass) live.pending.demister = !(live.pending.demister ?? state.glass.blower)
  } else if (action === 'wipers') {
    if ('rain' in state && state.rain) live.pending.wipers = !(live.pending.wipers ?? state.rain.wipers)
  } else if (action === 'headlights' || action === 'spotHazard') {
    if (action==='spotHazard' && state.world==='overtaking') return attentionPanel.refocus()
    if (state.world !== 'night-road') return
    if (action === 'headlights') live.pending.highBeam = !(live.pending.highBeam ?? state.highBeam)
    else live.pending.spotHazard = true
  } else if (action === 'signalLeft' || action === 'signalRight') {
    if (live.pending.hazardLights ?? (state.hazardsSince != null)) return
    const request = action === 'signalLeft' ? 'left' : 'right'
    live.pending.signal = (live.pending.signal ?? state.signal) === request ? 'off' : request
  } else if (gear) {
    delete live.pending.manualGear
    if ('gear' in state) live.pending.gear = { gear, brake: keys.has('brake') || live.padBrake || false }
  } else if (comfort.latchPedals && (action === 'gas' || action === 'brake')) {
    // Latched pedals: a press switches the pedal on or off, and either pedal releases the other.
    const on = !keys.has(action)
    keys.delete('gas'); keys.delete('brake')
    if (on) keys.add(action)
  } else keys.add(action)
}
window.addEventListener('keyup', event => {
  const action = controls.action(event.code)
  if (action && !(comfort.latchPedals && (action === 'gas' || action === 'brake'))) keys.delete(action)
})
window.addEventListener('blur', () => {
  if (mode === 'drive') show('paused')
  else if (mode === 'replay') review.pause()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  if (mode === 'drive') show('paused')
  else if (mode === 'replay') review.pause()
  else sound.stop()
})
new ResizeObserver(() => { live.dirty = true }).observe(document.querySelector('canvas')!)
// Translated gauges can wrap to a second row after a clip starts. Reserve
// the measured video and instrument height when scrolling to answers.
new ResizeObserver(([entry]) => {
  const root = document.documentElement
  if (!document.body.matches('.clips-open:not(.theory-text)') || !entry.contentRect.height) {
    root.style.removeProperty('--playback-height')
    return
  }
  root.style.setProperty('--playback-height', Math.ceil(entry.contentRect.height) + 'px')
  clips.keepControlsVisible()
  const active = document.activeElement
  if (active?.matches('#theory-question, #te-title, #theory-verdict, #te-answers input, #te-retry-answers input, #te-mark') &&
      matchMedia('(max-width:760px) and (min-height:480px)').matches) {
    const target = active.closest('label') ?? active
    const box = target.getBoundingClientRect()
    // The pinned exam warning sits below the video even when only the gauges resize.
    const top = parseFloat(getComputedStyle(root).scrollPaddingTop) || entry.contentRect.height
    if (box.bottom > 0 && box.top < top)
      target.scrollIntoView({block:'start',behavior:'instant'})
  }
}).observe(el('viewport'))

function cockpitLanguage() {
  if (externalReplay) return externalReplay.language
  const frame = mode === 'replay' ? review.state : state
  if (editorPreview || exam || hasTranslatedPractice(frame)) return path.preferredLanguage()
  if (theory.active || clips.active) return path.preferredLanguage()
  if (path.lessonNumber === undefined && !planPractice) return 'fi'
  const active = mode === 'replay' ? review.recording : recording
  return active.scenarioId === (path.taskId ?? planPractice?.id) ? path.preferredLanguage() : 'fi'
}

function brakingCue(run: NonNullable<PracticeState['braking']>, language: LessonLanguage) {
  return brakingGuidance(run, recording.inputs.at(-1)?.brake ?? false, language, controls.label('brake',language))
}
function practiceCue(s: PracticeState) {
  const language = cockpitLanguage()
  const copy = riskCueText[language]
  if (s.manual) {
    const manual = s.manual
    const cue = manualDrivingText[language]
    if (!manual.running) return cue.restart(controls.label('clutchDown', language), controls.label('restart', language))
    if (manual.shift) return shiftHint(s,manual.shift,language,controls.label)
    if (manual.hill && s.speed < -0.02) return cue.rolling
    if (manual.launched) {
      const distance = Math.round(Math.hypot(s.x - course.stopBay.x, s.z - course.stopBay.z))
      return (manual.hill ? cue.hillStop : cue.stop) + ' ' + cue.distance(distance)
    }
    if (manual.hill && s.gear === 'D' && s.parkingBrake) return cue.hillBite(controls.label('parkingBrake', language))
    if (s.gear === 'N') return cue.selectFirst(controls.label('clutchDown', language), controls.label('drive', language))
    if (controls.guide.clutchControl === 'stick') return padGuideText[language].lift + '.'
    if (controls.guide.clutchControl === 'pedal') return wheelGuideText[language].lift + '.'
    return cue.bite(controls.label('clutchLift', language))
  }
  if (s.cornerRun) {
    const contact = s.cornerRun.ruts ? ' ' + copy.ruts(s.cornerRun.ruts.onFloor) : ''
    if (!s.cornerRun.entry) return copy.bend(Math.max(0, Math.round(s.z))) + contact
    return (s.x < 0 ? copy.curve : copy.straighten) + contact
  }
  if (s.drill === 'avoidance') {
    const gate = course.avoidance.gates[s.gatesPassed]
    const indicator = s.assists ? assistActivity(s.assists,language) : ''
    const action = !gate ? copy.lastGate : s.gatesPassed && !clearedBypass(s) ? copy.clear :
      (s.gatesPassed ? copy.returnLane : copy.avoid) + ' ' + copy.gate(Math.max(0, Math.round(s.z - gate.z)))
    return (indicator ? indicator+'. ' : '') + action
  }
  if (s.braking) {
    const {action,hint} = brakingCue(s.braking,language)
    return s.braking.startTick === null ? action + ' ' + hint : hint
  }
  if(s.exit) return guidedTaskText(drills.exit,language).brief
  if (s.cabin.technical) return inspectionText[language].cue
  return handlingCue(s, language, controls.label)
}
function drivingCue(s: Session, steering: 'keyboard' | 'direct' = 'keyboard') {
  if (s.world==='kallio') return kallioDrivingHint(s,cockpitLanguage())
  if (s.world==='kamppi') return stationHint(s,cockpitLanguage())
  if (s.world==='city-drive') return cityDriveHint(s,cockpitLanguage())
  if (s.tick < live.rejectedGearUntil && s.world === 'course' && s.manual) return manualDrivingText[cockpitLanguage()].rejected
  if (s.tick < live.rejectedGearUntil) return rejectedGearCue(cockpitLanguage())
  if (s.world === 'night-road' && s.animal) {
    if (s.spottedTick === null) return nightControls(true)
    const wildlife = nightDrivingText[cockpitLanguage()]
    const name = wildlife.names[s.animal.species]
    return s.animal.clearedAt === null ? wildlife.slow(name) : wildlife.continue(name)
  }
  if (s.world === 'night-road') return s.spottedTick === null ? nightControls() : riskCueText[cockpitLanguage()].spotted
  if (s.world === 'free-drive') return freeCue(s,cockpitLanguage())
  if (s.world === 'exam-road') return roadCue(s,cockpitLanguage())
  if (s.world === 'cycle-turn' || s.world === 'left-turn') return turnCue(s, controls.label, cockpitLanguage(), !exam && practiceInstructor.allRemarks, steering)
  if (s.world === 'school') return schoolCue(s, controls.label, cockpitLanguage(), practiceInstructor.allRemarks)
  if (s.world === 'narrow-street') return narrowStreetCue(s, controls.label, cockpitLanguage(), practiceInstructor.allRemarks)
  if (s.world === 'roundabout') return roundaboutCue(s, controls.label, cockpitLanguage(), !exam && !freeDriving && practiceInstructor.allRemarks)
  if (s.world === 'course') return practiceCue(s)
  if (s.world === 'departure') return departureCue(s, controls.label, cockpitLanguage(), practiceInstructor.allRemarks)
  if (s.world === 'rural-tour') return ruralTourCue(s,cockpitLanguage())
  if (s.world === 'signposted') return signedDriveCue(s, cockpitLanguage())
  if (s.world === 'overtaking') return overtakingCue(s, controls.label, cockpitLanguage(), !exam && practiceInstructor.allRemarks, steering)
  if (s.world === 'motorway') return motorwayCue(s, controls.label, cockpitLanguage(), !exam && practiceInstructor.allRemarks, steering)
  if (s.world === 'rural-entry') return ruralEntryCue(s, controls.label, cockpitLanguage(), !exam && practiceInstructor.allRemarks, steering)
  if (s.world === 'parking') return parkingCue(s, controls.label, cockpitLanguage(), practiceInstructor.allRemarks, steering)
  if (s.world === 'shared-street') return sharedStreetCue(s,cockpitLanguage())
  if (s.world === 'roadworks') return roadworksCue(s,cockpitLanguage())
  if (s.world === 'railway') return railwayCue(s,cockpitLanguage())
  if (s.world === 'bus-stop') return busDrivingCue(s,controls.label,cockpitLanguage(),practiceInstructor.allRemarks)
  if (s.world === 'lane-change') return laneChangeCue(s, controls.label, cockpitLanguage(), practiceInstructor.allRemarks)
  if (s.world === 'crossing') return crossingCue(s, cockpitLanguage(), !exam && practiceInstructor.allRemarks)
  const language = cockpitLanguage()
  const lights = lightsAt(s.junction, s.tick)
  if (lights) {
    const metres = Math.ceil(s.z - 2.2 - lineZ)
    const copy = cityCueText[language]
    return [copy.signal, copy.lights[lights.player], s.z - 2.2 >= lineZ ? copy.line(metres) : copy.pastLine].join(' · ')
  }
  return junctionCue(s, controls.label, language, !exam && !freeDriving && practiceInstructor.allRemarks)
}
function showBasicControls(frame: Session) {
  const note = el('control-note')
  const language = path.preferredLanguage()
  note.lang = language
  if (frame.world === 'night-road') {
    note.textContent = nightControls(!!frame.animal, language)
    return
  }
  if (frame.world === 'course' && frame.manual) {
    const lift = controls.guide.label('clutchLift', language)
    note.textContent = controls.guide.clutchControl === 'stick' ? padGuideText[language].manual
      : controls.guide.clutchControl === 'pedal' ? wheelGuideText[language].manual
      : lift ? wheelGuideText[language].buttonLift(lift) : manualControlText[language].help
    return
  }
  const weather = frame.world === 'crossing' ? crossingEnvironment(frame) : undefined
  const fogLights = weather === 'fog' || weather === 'snowfall'
  const copy = residentialCueText[language]
  note.textContent = 'gear' in frame ? copy.controls : controls.guide.connected ? wheelGuideText[language].lane : copy.automaticLane
  if (fogLights) note.textContent += ' ' + visibilityText[language].fogHelp(controls.label('frontFog',language),controls.label('rearFog',language))
}
function nightControls(animal = false, language = cockpitLanguage()) {
  const lights = controls.label('headlights', language), spot = controls.label('spotHazard', language)
  return animal ? nightDrivingText[language].watch(spot, lights) : riskCueText[language].beam(lights, spot)
}
function streetAtCar(frame: Session, language: LessonLanguage) {
  switch (frame.world) {
    case 'kamppi': return {name:stationText[language][frame.along<stationFork ? 'street' : 'station'],limit:30}
    case 'city-drive': {
      const lane=laneAt(cityRoute(frame.scenarioId),frame.along)
      return {name:streetIn(lane,language),limit:lane.limit}
    }
    case 'kallio': return {name:frame.route ? streetName(routePosition(recordedKallioRoute(frame),frame).segment.road,language) : kallioText[language].street,limit:frame.speedLimit ?? kallioBlock.limit}
    case 'roundabout': return roundaboutStreet(frame)
    case 'narrow-street': return narrowRoad.lane.street
    case 'school': return schoolRoad.lanes[schoolRoad.sectionAt(frame.z - 2.2)].street
    case 'departure': return departureRoad.lane.street
    case 'rural-tour': return ruralRoad(frame).sections[ruralRoad(frame).sectionAt(frame.distance+2.2)]
    case 'free-drive': {
      const street=freeLanes[frame.lane].street
      return {name:street.name,limit:frame.speedLimit ?? street.limit}
    }
    case 'signposted': return currentSignedStreet(frame)
    case 'overtaking': return overtakingRoads.get(frame.scenarioId)!.lane.street
    case 'motorway': return {name:frame.phase === 'exit' ? koivulaRampLabel[language] : motorway.map.street,limit:motorwayLimit(frame)}
    case 'rural-entry': return frame.entered ? ruralEntryRoad.east.street : ruralEntryRoad.approach.street
    case 'parking': return parkingRoads.get(frame.scenarioId)!.lane.street
    case 'shared-street': return frame.sign==='E26' && sharedStreetZone(frame)==='beyond' ? undefined : {name:frame.name,limit:sharedStreetLimit(frame)}
    case 'roadworks': return {name:roadworks.map.street,limit:workLimit(frame)}
    case 'railway': return {name:railway.map.street,limit:railway.map.limit}
    case 'bus-stop': return busRoad.lane.street
    case 'lane-change': return laneChangeRoad.street
    case 'night-road': return {name:nightRoad.map.street,limit:nightRoad.map.limit}
    case 'crossing': return crossingRoad.lane.street
    case 'exam-road': return route.streets[streetIndex(frame.distance + 2.2)]
    case 'street': return junctionStreet(frame.junction,frame.z)
    case 'cycle-turn':
    case 'left-turn': return turnStreet(frame.world,frame)
  }
}

function instrumentLanguage() {
  return externalReplay?.language ?? path.preferredLanguage()
}

function instruments(frame: Session) {
  const language = instrumentLanguage()
  parkingDisc.render(mode==='drive' && frame.world==='parking' ? frame.disc?.arrival : undefined,language,live.standardPad)
  const showAttention = clips.active || theory.active || mode==='drive' || (mode==='replay' && review.camera==='driver')
  const distraction=showAttention && frame.world==='overtaking' ? frame.distraction : undefined
  attentionPanel.render(distraction,frame.tick,mode==='drive',language,
    distraction ? (live.standardPad ? controls.keyboardLabel : controls.label)('spotHazard',language) : '',live.standardPad)
  const inspecting = frame.world === 'course' && frame.drill === 'inspection'
  cabinCheck.renderExit(mode==='drive' || mode==='replay'?frame:undefined,mode!=='drive',language,live.standardPad)
  cabinCheck.render(inspecting && (mode === 'drive' || mode === 'replay') ? frame.cabin : undefined, mode !== 'drive', language,live.standardPad)
  const trip = el('trip')
  trip.hidden = el('trip-label').hidden = frame.world !== 'exam-road' && frame.world !== 'rural-tour'
  if (frame.world === 'exam-road' || frame.world==='rural-tour') trip.textContent = Math.round(frame.distance).toLocaleString(language) + ' m'
  const visibility = visibilityText[language]
  const rain = 'rain' in frame ? frame.rain : undefined
  // Gear-less worlds steer themselves: say so, since the steering keys do nothing there.
  el('auto-steer').hidden = 'gear' in frame
  el('front-fog').hidden = !frame.frontFog
  el('rear-fog').hidden = !frame.rearFog
  const glass = frame.world === 'crossing' ? frame.glass : undefined
  demisterSwitch.hidden = el('demister-keys').hidden = el('glass-state').hidden = !glass
  if (glass) {
    demisterSwitch.disabled = mode !== 'drive'
    demisterSwitch.setAttribute('aria-pressed',String(glass.blower))
    el('glass-state').textContent = viewObscured(glass) ? visibility.misted : glass.moisture ? visibility.edges : visibility.clear
  }
  el('wiper-keys').hidden = !rain
  el('wiper-state').hidden = !rain
  if (rain) el('wiper-state').textContent = rain.wipers ? visibility.wipersOn : visibility.wipersOff
  roadCaptions.render(mode === 'drive' ? frame : undefined, cockpitLanguage())
  const ruralExam = (mode==='drive' || mode==='paused') && exam && frame.world==='rural-tour' ? frame : undefined
  renderRuralSkip(ruralExam,language,skipTarget,skipPaused)
  const slip = mode === 'drive' || mode === 'replay' ? measureSlip(frame) : 0
  live.gripHeld = slip > 0.25 ? frame.tick + HZ / 2 : mode === 'drive' || mode === 'replay' ? live.gripHeld : -1
  el('grip-warning').hidden = frame.tick > live.gripHeld
  el('grip-warning').textContent = visibility.grip
  if (mode === 'drive' && slip > 0.15) rumble(slip)
  el('beam').hidden = frame.world !== 'night-road'
  if (frame.world === 'night-road') {
    el('beam').lang = language
    el('beam').textContent = frame.highBeam ? riskCueText[language].high : riskCueText[language].low
  }
  const limit = el('speed-limit')
  const street = streetAtCar(frame,language)
  const over = (frame.world==='street' || frame.world==='crossing' || frame.world==='roundabout' ||
    frame.world==='cycle-turn' || frame.world==='left-turn' || frame.world==='narrow-street') && street && Math.abs(frame.speed)>street.limit/3.6
  const rounded = Math.round(Math.abs(frame.speed)*3.6)
  speed.textContent = over && rounded===street?.limit ? '>'+rounded : String(rounded)
  speed.classList.toggle('over-limit',over)
  limit.hidden = !street
  if (street) {
    el('place').textContent = street.name
    limit.textContent = String(street.limit)
    limit.classList.toggle('three-digits', street.limit >= 100)
    limit.lang = language
    limit.setAttribute('aria-label', speedLimitLabel[language] + ' ' + limit.textContent + ' km/h')
  } else if (frame.world === 'course') el('place').textContent = lessonArea({area:course.street},language)
  el('gear').hidden = el('gear-label').hidden = !('gear' in frame)
  const indicator = el('indicator')
  const hazards = frame.hazardsSince != null
  const hazardSwitch = el('hazard-switch') as HTMLButtonElement
  if (hornSwitch.lang !== language) {
    const labels = keyActions[language]
    hornSwitch.lang = parkingBrakeSwitch.lang = hazardSwitch.lang = language
    hornSwitch.textContent = language === 'fi' ? 'Torvi' : labels.horn
    hornSwitch.title = labels.horn
    parkingBrakeSwitch.textContent = labels.parkingBrake
    parkingBrakeSwitch.setAttribute('aria-label',labels.parkingBrake)
    hazardSwitch.title = labels.hazardLights
    hazardSwitch.setAttribute('aria-label',labels.hazardLights)
  }
  hornSwitch.disabled = mode !== 'drive'
  hornSwitch.setAttribute('aria-pressed', String(mode === 'drive' ? live.liveHorn : mode === 'replay' && !!frame.horn))
  parkingBrakeSwitch.disabled = mode !== 'drive'
  parkingBrakeSwitch.setAttribute('aria-pressed',String(parkingBrakeApplied(frame)))
  hazardSwitch.disabled = mode !== 'drive'
  hazardSwitch.setAttribute('aria-pressed',String(hazards))
  indicator.hidden = !hazards && frame.signal === 'off'
  const manual = frame.world === 'course' ? frame.manual : undefined
  manualPanel.hidden = !manual || (mode !== 'drive' && mode !== 'replay')
  manualPanel.disabled = mode !== 'drive'
  el('manual-second').hidden = el('manual-third').hidden = !manual?.shift
  const braking = frame.world === 'course' ? frame.braking : null
  const distances = el('brake-distances')
  distances.hidden = !braking
  if (braking) {
    const labels = brakeDistanceLabels[language]
    distances.lang = language
    const metres = (distance:number) => distance.toFixed(1).replace('.',language==='en'?'.':',')+' m'
    el('before-brake').textContent = labels.before+' '+metres(braking.beforeBrake)
    el('after-brake').textContent = labels.after+' '+metres(braking.afterBrake)
  }
  const assistInstruments = el('assist-instruments')
  const assists = frame.world === 'course' ? frame.assists : undefined
  assistInstruments.hidden = !assists
  if (assists) {
    const labels = assistLabels[language]
    const braking = assists.locked ? labels.locked : assists.absActive ? labels.braking : 'ABS '+(assists.abs ? labels.ready : labels.off)
    const stability = assists.escActive ? labels.stabilizing : 'ESC '+(assists.esc ? labels.ready : labels.off)
    assistInstruments.lang = language
    assistInstruments.textContent = braking+' · '+stability
  }
  const manualInstruments = el('manual-instruments')
  manualInstruments.hidden = !manual
  if (manual) {
    clutchPedal.value = String(Math.round(manual.clutch * 100))
    const labels = cityCueText[language].manual, panelCopy = manualControlText[language]
    if (manualPanel.lang !== language) {
      manualPanel.lang = language
      for (const node of Array.from(document.querySelectorAll<HTMLElement>('[data-manual]'))) {
        node.lang = language
        node.textContent = panelCopy[node.dataset.manual as keyof typeof panelCopy]
      }
    }
    manualInstruments.lang = language
    const engine = !manual.running ? labels.stalled : manual.shift ? manual.shift.rpm + ' ' + labels.rpm : ''
    manualInstruments.textContent = labels.clutch + ' ' + clutchPedal.value + ' %' + (engine ? ' · ' + engine : '')
    el('manual-status').textContent = (manual.running ? panelCopy.running : labels.stalled) + ' · ' + labels.clutch + ' ' + clutchPedal.value + ' %'
      + (manual.shift ? ' · ' + manual.shift.rpm + ' ' + labels.rpm + ' · ' + panelCopy.changes + ' ' + manual.shift.engagedAt.length + '/4' : '')
      + (manual.hill ? ' · ' + panelCopy.grade + ' ' + Math.round(manual.hill.grade * 100) + ' % · ' + panelCopy.rollback + ' ' + manual.hill.maxRollback.toLocaleString(language, {maximumFractionDigits:2}) + ' m' : '')
    restartButton.disabled = manual.running
  }
  // About 15:1 steering ratio, so full lock is one and a quarter turns of the wheel.
  steeringWheel.style.transform = 'rotate(' + ('steering' in frame ? frame.steering * 15 : 0).toFixed(3) + 'rad)'
  if ('gear' in frame) el('gear').textContent = manual && frame.gear === 'D' ? String(manual.shift?.selected ?? 1) : frame.gear
  const indicators = cityCueText[language].indicators
  indicator.lang = language
  indicator.textContent = hazards ? indicators.hazards : frame.signal === 'left' ? indicators.left : indicators.right
  indicator.classList.toggle('hazards', hazards)
  indicator.classList.toggle('lit', indicatorBeat(frame) % 2 === 0)
}
// One failing frame must not freeze the game silently: pause, explain and offer a reload.
function frame(time: number) {
  try {
    drawFrame(time)
  } catch (error) {
    console.error(error)
    try { if (mode === 'drive') show('paused') } catch { /* The notice below still appears. */ }
    const notice = el('frame-error')
    notice.lang = path.preferredLanguage()
    notice.querySelector('p')!.textContent = frameErrorText[path.preferredLanguage()].message
    const reload = notice.querySelector('button')!
    reload.textContent = frameErrorText[path.preferredLanguage()].reload
    notice.hidden = false
    reload.focus({ preventScroll: true })
    return
  }
  requestAnimationFrame(frame)
}
el('frame-error').querySelector('button')!.addEventListener('click', () => location.reload())
const frameErrorText = {
  fi: { message: 'Pelissä tapahtui odottamaton virhe, ja ajo pysäytettiin. Lataa sivu uudelleen jatkaaksesi. Tallennetut suoritukset säilyvät.', reload: 'Lataa sivu uudelleen' },
  sv: { message: 'Ett oväntat fel inträffade och körningen stoppades. Ladda om sidan för att fortsätta. Sparade resultat finns kvar.', reload: 'Ladda om sidan' },
  en: { message: 'An unexpected error stopped the drive. Reload the page to continue. Saved progress is kept.', reload: 'Reload the page' },
}
/** Gamepad A takes the main step on the drive panel and B goes back, using whichever buttons are showing. */
function pressMenuButton(press: 'primary' | 'leave') {
  if (mode === 'result' && !exam && pressFeedback(press)) return
  const order = press === 'primary' ? ['continue-lesson', 'primary'] : ['return-clip', 'leave', 'return-lesson']
  const target = order.map(id => el(id) as HTMLButtonElement).find(button => !button.hidden && !button.disabled && button.offsetParent !== null)
  target?.click()
}
function finishPractice() {
  const task = recording.scenarioId === freeDriveId ? freeLesson : exerciseChoices.find(item => item.id === recording.scenarioId)!
  const title = state.world === 'course' && state.braking ? `${task.title} · ${state.braking.entryKmh} km/h` : task.title
  const report = driveReport(state, task.id, title, path.lessonNumber, practiceCheckpoint)
  if (practiceClipId) report.clipId = practiceClipId
  if (daily) report.dailyDay = daily.day
  history.record(report, recording, path.finish(state, practiceCheckpoint >= 0))
  path.noteDrive(report)
  practiceStatistics?.record(report)
  if (daily) void updateDailyProgress()
  show('result')
  if (freeDriving) el('title').focus()
}
function drawFrame(time: number) {
  const checklist=mode!=='drive' ? undefined : state.world==='course' && state.drill==='inspection' ? 'inspection'
    : exitFrame(state) ? 'exit' : undefined
  const examMenu=mode==='self-assessment' || (mode==='result' && !!exam)
  const disc=mode==='drive' && state.world==='parking' && state.disc?.arrival!==undefined
  const context=clips.active ? 'clip' : disc ? 'disc' : examMenu ? 'exam-menu' : mode==='ready' || mode==='result' || mode==='paused' ? mode : checklist
  const browsing=(clips.active ? clips.reviewing : (disc || mode==='ready' && document.activeElement===exercise) &&
    !el('drive-panel').hidden) && !document.hidden && !document.querySelector('dialog[open]')
  const pad = pollGamepad(path.preferredLanguage(),context,browsing ? time : undefined,
    live.pending.clutch !== undefined || keys.has('clutchLift'))
  const standardPad = pad.connected && !pad.wheel
  const guideChanged = controls.guide.update(wheelSettings.buttons, wheelSettings.active, standardPad, pad.inputStarted)
  if (guideChanged) {
    showBasicControls(freePreview ?? state)
    live.dirty = true
  }
  if (pad.connected && !drivingDeviceSeen) drivingDeviceFound()
  live.padBrake = pad.brake

  if(live.standardPad!==standardPad) {
    live.standardPad=standardPad
    gamepadReviewHelp(mode,standardPad,instrumentLanguage())
    examPadHelp(standardPad,path.preferredLanguage())
    pickerPadHelp(mode,standardPad,path.preferredLanguage())
  }
  let clipScroll = 0
  const playingClip = clips.playing
  if (clips.active) {
    if (guideChanged) clips.controllerHelp()
    if (pad.disconnected) clips.pausePlayback()
    else if ((pad.clip || pad.clipScroll) && !document.hidden && !document.querySelector('dialog[open]')) {
      if (pad.clip) clips.press(pad.clip)
      else if (!clips.running) clipScroll = pad.clipScroll
    }
  }
  else if (pad.disconnected && mode === 'drive') show('paused')
  else if (pad.disconnected && mode === 'replay') review.pause()
  else if ((pad.actions.length || pad.menu || pad.replay || pad.cabin || pad.exam || pad.picker || pad.pause || pad.disc) &&
      !document.hidden && !el('drive-panel').hidden && !document.querySelector('dialog[open]')) {
    if (pad.actions.includes('pause') && (mode === 'drive' || mode === 'paused')) show(mode === 'drive' ? 'paused' : 'drive')
    else if (mode === 'drive') {
      if(pad.disc) parkingDisc.press(pad.disc)
      if(pad.cabin) cabinCheck.press(pad.cabin)
      pad.actions.forEach(pressDriveAction)
    }
    else if (pad.pause) pressPause(pad.pause)
    else if (pad.picker) pressPicker(mode,pad.picker)
    else if (pad.exam) {
      if(mode==='self-assessment') pressRating(pad.exam)
      else pressExamReport(pad.exam)
    }
    else if (pad.menu) pressMenuButton(mode==='replay' ? 'primary' : pad.menu)
    else if (pad.replay) pressReplayButton(mode,pad.replay)
  }
  // Starting or resuming a drive resets live.last during input dispatch.
  const elapsed = live.last ? Math.min((time - live.last) / 1000, 0.15) : 0
  if (clipScroll) window.scrollBy({top:clipScroll * elapsed * 600,behavior:'instant'})
  if (mode === 'drive') {
    media.sample(live.last ? (time - live.last) / 1000 : 0)
    const input: Input = {
      gas: keys.has('gas') || pad.gas || false, brake: keys.has('brake') || pad.brake || false,
      look: pad.look, check: pad.check,
    }
    const steerKey = (Number(keys.has('steerRight')) - Number(keys.has('steerLeft'))) as -1 | 0 | 1
    const keyboardSteering = keys.has('steerRight') || keys.has('steerLeft') || live.keySteer !== 0
    // Check takeover before adding time so the first manual input cannot
    // use an accelerated frame's entire time budget.
    if (skipTarget !== undefined && (input.gas || input.brake || keyboardSteering || pad.steer ||
        live.pending.gear || live.pending.parkingBrake)) skipTarget = undefined
    live.accumulator += elapsed * comfort.gameSpeed * (skipTarget === undefined ? 1 : 8)
    // The most recently pressed observation key wins while it is held.
    for (const key of keys) {
      if (isCheck(key) || key === 'lookLeft' || key === 'lookRight') {
        input.check = isCheck(key) ? key : undefined
        input.look = key === 'lookLeft' ? -1 : key === 'lookRight' ? 1 : 0
      }
    }
    let sampledHorn: boolean | undefined
    const previousFrame = state
    while (live.accumulator >= 1 / HZ && state.outcome === 'driving') {
      const once = live.pending
      live.pending = {}
      let consumed = once.gear ? { ...input, selectGear: once.gear.gear, brake: once.gear.brake } : input
      if ('gear' in state) {
        // Keys and sticks steer less at road speed; a calibrated wheel maps one to one.
        live.keySteer = keyboardSteering ? keyboardSteer(live.keySteer, steerKey, state.speed) : 0
        consumed = { ...consumed, steer: keyboardSteering ? live.keySteer : pad.wheel ? pad.steer : stickSteer(pad.steer, state.speed) }
      }
      // A connected pad or wheel with no driving keys held drives the car directly, without keyboard smoothing.
      if (pad.connected && !keyboardSteering && !keys.has('gas') && !keys.has('brake')) consumed = { ...consumed, analog: true }
      // A calibrated clutch pedal drives the clutch directly unless a clutch key is in use.
      const lifting = keys.has('clutchLift') || pad.clutchLift
      const pedalClutch = 'manual' in state && state.manual && !lifting ? pad.clutch : undefined
      // The lift key speeds up the longer it is held, so a careless launch can stall.
      live.clutchHeld = lifting ? live.clutchHeld + 1 : 0
      const liftedClutch = live.clutchHeld && 'manual' in state && state.manual ? keyboardClutch(state.manual.clutch, live.clutchHeld) : undefined
      const clutch = once.clutch ?? liftedClutch ?? pedalClutch
      if (clutch !== undefined) consumed = { ...consumed, clutch }
      const mouse = mouseLook.next()
      if (mouse && !input.look && !input.check) consumed = { ...consumed, ...mouse }
      const attention = attentionPanel.next()
      if (attention) consumed = {...consumed,attention}
      const cabin = finishFreeDrive ? 'finish' : cabinCheck.next()
      finishFreeDrive = false
      if (cabin) consumed = { ...consumed, cabin }
      const { gear: _gear, clutch: _clutch, horn: pendingHorn, ...oneShot } = once
      consumed = { ...consumed, ...oneShot }
      if (pendingHorn || keys.has('horn') || pad.horn || live.hornPointer !== undefined || hornButtonKeys.size) {
        consumed = { ...consumed, horn:true }
      }
      sampledHorn = !!consumed.horn || !!sampledHorn
      if (skipTarget !== undefined && state.world === 'rural-tour') {
        const { analog: _analog, ...manual } = consumed
        consumed = { ...manual, ...ruralAutopilot(state) }
        recordAssistance(recording.assisted ??= [],recording.inputs.length+1)
      }
      if(freePreview) {
        consumed={...consumed,navigate:freeDestinations[freePreview.destination]}
        freePreview=undefined
      }
      recordInput(recording.inputs, consumed)
      const wasManual = 'gear' in state
      const previousSpeed = state.speed
      if(freeDriving && state.world==='free-drive') previousFreeStep=state
      state = advanceSession(state, consumed, recording.version)
      live.pitch = nextPitch(live.pitch, previousSpeed, state.speed)
      developerView?.capture(state)
      // Stop exactly at the handoff. The pause clears unspent fast-forward time.
      if (skipTarget !== undefined && state.world==='rural-tour' && state.distance >= skipTarget && state.outcome==='driving') {
        skipPaused = true
        break
      }
      if (!wasManual && 'gear' in state) {
        show('drive')
        break
      }
      if ('gear' in state && consumed.selectGear) {
        live.rejectedGearUntil = (state.world === 'course' && state.manual?.shift) || state.gear === consumed.selectGear ? 0 : state.tick + HZ * 2
      }
      live.accumulator -= 1 / HZ
    }
    let drivingHint: string | undefined, driveAction: string | undefined
    if (!exam || state.world === 'exam-road' || state.world==='rural-tour' || state.world==='signposted') {
      const direct=pad.connected && !keyboardSteering
      if (practiceInstructor.allRemarks) {
        const language=cockpitLanguage()
        const guidance=state.world==='night-road' ? nightGuidance(state,language,controls.label) :
          state.world==='street' ? snowbankGuidance(state,language,controls.label) : undefined
        drivingHint=guidance?.hint
        driveAction=guidance?.action
        if (state.world==='crossing') driveAction=crossingAction(state,language,controls.label)
        if (state.world==='course' && state.tick>=live.rejectedGearUntil) {
          const cue=state.braking ? brakingCue(state.braking,language) : handlingGuidance(state,language,controls.label,live.standardPad,controls.guide.clutchControl)
          drivingHint=cue?.hint
          driveAction=cue?.action ?? riskTrackAction(state,language,controls.label,direct)
        }
      }
      drivingHint ??= drivingCue(freePreview ?? state, direct ? 'direct' : 'keyboard')
      const description = el('description')
      const detail=driveAction ? driveAction+' '+drivingHint : drivingHint
      if (description.textContent !== detail) description.textContent = detail
      if (state.world==='signposted' && !exam && !freeDriving) {
        const panel=el('sign-preparation')
        const language=cockpitLanguage()
        const hint=practiceInstructor.allRemarks ? signedPreparation(state,controls.label,language) : undefined
        if (panel.lang!==language) panel.lang=language
        if (panel.textContent!==(hint ?? '')) panel.textContent=hint ?? ''
        if (panel.hidden===!!hint) panel.hidden=!hint
        // Keep all sign arrows in the road caption until the driver chooses a side.
        if (hint && state.signal!=='off') drivingHint=hint
      }
    }
    // Draw only when the simulation moved; on fast displays most frames have no new tick.
    if (state.tick !== previousFrame.tick || state.outcome !== 'driving') live.dirty = true
    // Include the final simulation step before the result screen stops the driving loops.
    if (state.tick !== previousFrame.tick) sound.events(previousFrame,state)
    if (skipPaused) show('paused')
    else if (state.outcome === 'driving') {
      const language = cockpitLanguage()
      const instructor = exam || freeDriving ? undefined : practiceInstructor.render(state, path.lessonNumber ?? planPractice?.lesson, language, practiceCheckpoint)
      const remark: DrivingSpeech | undefined = instructor && {
        recording:`instructor/${instructor}`, text:el('instructor-remark').lastChild?.textContent ?? '',
      }
      live.liveHorn = sampledHorn ?? live.liveHorn
      sound.horn(live.liveHorn)
      const caption = sound.drive(state, navigationSpeech(freePreview ?? state, language), remark, !exam || spokenExamDirections)
      roadCaptions.say(caption, state.tick, language, state.world === 'free-drive' && state.scenarioId === freeDriveId ? undefined : drivingHint,driveAction)
    } else {
      if (exam) {
        exam.push(finishExamStage(state, recording))
        if (examVerdict(exam,examKind,examSeed).complete) {
          clearExamProgress()
          examBoundary=undefined
          currentAttempt = examAttempt(exam,examKind,examSeed)
          examHistory.record(currentAttempt,exam)
          selfAssessment.reset()
          show('self-assessment')
          el('title').focus()
        } else {
          examBoundary=examProgress(examKind,examSeed,exam.map(stage=>stage.record))
          persistExam(examBoundary)
          resetDrive()
          show('ready')
          primary.focus()
        }
      } else if (editorPreview) {
        show('result')
      } else finishPractice()
    }
  } else if (theory.active) theory.advance(elapsed)
  // A controller press applies to the displayed frame. Starting or resuming
  // must not consume the time spent waiting on the preceding screen.
  else if (clips.active) clips.advance(playingClip ? elapsed : 0)
  else if (mode === 'replay') review.advance(elapsed)
  live.last = time
  if (live.dirty && render) {
    const playback = theory.active ? theory : clips
    if (playback.active) {
      if (playback.frame) {
        cockpit.hidden = instrument.hidden = false
        instruments(playback.frame)
        const language = path.preferredLanguage(), canvas = document.querySelector('canvas')!
        canvas.lang = language
        canvas.setAttribute('aria-label',theory.active ? hazardPlayerText[language].theoryCanvas : hazardPlayerText[language].canvas)
        render(playback.frame,'driver',playback.playing ? 'playing' : 'paused',playback.version,undefined,language,playback.pitch)
      }
    } else if (mode === 'replay') {
      cockpit.hidden = instrument.hidden = review.camera !== 'driver'
      const current=review.state
      instruments(current)
      const above=developerView?.visible ? undefined : render(current, review.camera, review.playing ? 'playing' : 'paused', review.recording.version, review.head, instrumentLanguage(), review.pitch)
      review.replayGuide.project(current,above)
      developerView?.draw(current, review.recording, review.frameAt)
    } else {
      instruments(state)
      if (!developerView?.visible) render(state, mode === 'ready' ? 'overview' : mode === 'result' || mode === 'self-assessment' ? 'above' : 'driver',
        'live', recording.version, recording.inputs.at(-1)?.head, instrumentLanguage(), live.pitch)
      developerView?.draw(state, recording)
    }
    live.dirty = false
  }
}
// The landing screen and legacy archives can be used without the physics download.
show('ready', false)
requestAnimationFrame(frame)
