import {viewObscured} from '../sim/condensation'
import {axlesOnPatch} from '../content/seasonal-crossing'
import {crossings, crossingPosition, vanScreensWalker, walkerOnFarPavement, type CrossingState} from '../sim/crossing'
import type {Session} from '../sim/replay'

type Incident=CrossingState['events'][number]['rule']
type Observation='approachStop'|'stopped'|'blocked'|'visible'|'passed'|'pavement'|'brake'|'run'|'frontOn'|'allOn'|'rearOn'|'allOff'
export type CrossingMoment=Observation|Incident|'lookRight'|'lookClear'|'lookStopped'|'kerb'|'entry'|'demisted'
type Marker<K extends CrossingMoment=CrossingMoment>={key:K,tick:number}

/** Use the reconstructed recording, including old event rules, for both replay controls. */
export function crossingReplay(frames:readonly Session[]) {
  const end=frames.at(-1)
  if (end?.world!=='crossing') return
  const van=crossings.scenarios[end.crossing].stoppedVan
  const child=end.runStartedAt!==undefined
  const season=end.season
  let priorAxles=0, patchSpeed:number|undefined
  const observations:Marker<Observation>[]=[]
  const timeline:Marker[]=[]
  const pass=end.events.some(e=>e.rule==='pass')
  let previous:CrossingState|undefined
  let screened=false,wasScreened=false,looked=false,braked=false,clearedAtEntry=false
  let blockedLook:number|undefined,clearLook:number|undefined,checkedAtRest=false
  let prior:ReturnType<typeof crossingPosition>|undefined
  for(const frame of frames) {
    if(frame.world!=='crossing' || previous?.tick===frame.tick) continue
    const tick=frame.tick
    const here=crossingPosition(frame)
    const mark=(key:CrossingMoment)=>timeline.push({key,tick})
    const observe=(key:Observation)=>observations.push({key,tick})
    const now=!!van && vanScreensWalker(frame)
    if(!here.entered && frame.gaze==='right') {
      // The visibility marker already leads to this exact frame if the
      // driver is looking right as the sight line opens.
      if(!looked && !(screened && !now)) mark('lookRight')
      if(now) blockedLook ??= tick
      else if(wasScreened && clearLook===undefined) {
        clearLook=tick
        if(looked && !screened) mark('lookClear')
      } else if(clearLook!==undefined && !checkedAtRest && !here.passed && previous?.stoppedBeside &&
        previous.gaze!=='right' && frame.speed===0) {
        checkedAtRest=true
        mark('lookStopped')
      }
      looked=true
    }
    if(!braked && frame.brake>0) {
      braked=true
      mark('brake')
      if(child || season || end.approachStop!==undefined) observe('brake')
    }
    if(frame.approachStop===tick) {
      mark('approachStop')
      observe('approachStop')
    }
    if(season) {
      const axles=axlesOnPatch(season,frame.z)
      // These drives only travel forward. One axle means the front on
      // arrival and the rear when the front has returned to wet asphalt.
      if(axles!==priorAxles) {
        const key=axles===0?'allOff':axles===2?'allOn':priorAxles===0?'frontOn':'rearOn'
        if(key==='frontOn') patchSpeed=frame.speed
        mark(key)
        observe(key)
        priorAxles=axles
      }
    }
    if(frame.runStartedAt===tick) {
      mark('run')
      observe('run')
    }
    if(!prior?.onRoad && here.onRoad) mark('kerb')
    if(!prior?.entered && here.entered) {
      clearedAtEntry=here.cleared
      mark('entry')
    }
    if(previous && !walkerOnFarPavement(previous) && walkerOnFarPavement(frame)) {
      mark('pavement')
      if(van) observe('pavement')
    }
    if(previous?.glass && frame.glass && viewObscured(previous.glass) && !viewObscured(frame.glass)) mark('demisted')
    if(van) {
      if(now!==screened) {
        const key=now ? 'blocked' : 'visible'
        mark(key)
        if(previous) observe(key)
        screened=now
        wasScreened ||= now
      }
      if(!previous?.stoppedBeside && frame.stoppedBeside) {
        mark('stopped')
        observe('stopped')
      }
      if(prior && !prior.passed && here.passed) {
        observe('passed')
        if(!pass) mark('passed')
      }
    }
    previous=frame
    prior=here
  }
  const excess=end.events.find(event=>event.rule==='speed')
  for(const event of end.events) timeline.push({key:event.rule,tick:event.tick})
  timeline.sort((a,b)=>a.tick-b.tick)
  return {timeline,observations,van,child,season,patchSpeed,clearedAtEntry,blockedLook,clearLook,excess}
}
export type CrossingReplay=NonNullable<ReturnType<typeof crossingReplay>>

export function crossingPhase(guide:CrossingReplay,frame:CrossingState) {
  const {timeline,van,child}=guide
  if(frame.outcome==='timeout') return 'timeout'
  if(frame.outcome==='finished' && !frame.events.length) return 'clear'
  let latest:Marker|undefined
  for(const marker of timeline) {
    if(marker.tick>frame.tick) break
    // A speed finding has its own marker but must not replace the pedestrian's phase.
    if(marker.key!=='speed') latest=marker
  }
  const exact=latest?.tick===frame.tick ? latest.key : undefined
  const incident=frame.events.filter(e=>e.rule!=='speed').at(-1)
  if(incident && (incident.tick===frame.tick || frame.outcome==='finished')) return incident.rule
  if(guide.excess && (frame.tick===guide.excess.tick || frame.outcome==='finished')) return 'speed'
  if(frame.glass && viewObscured(frame.glass)) return 'mist'
  if(frame.waitingForCar) return 'yield'
  if(latest?.key==='entry') return guide.clearedAtEntry ? 'entryClear' : 'entry'
  if(exact==='lookRight' && vanScreensWalker(frame)) return 'blocked'
  if(exact) return exact
  if(walkerOnFarPavement(frame)) return 'pavement'
  if(vanScreensWalker(frame)) return 'blocked'
  if(van && frame.stoppedBeside && !crossingPosition(frame).passed) return 'stopped'
  if(latest?.key==='visible' || latest?.key==='passed' || latest?.key==='run') return latest.key
  if(incident && incident.rule!=='mist') return incident.rule
  if(child && frame.runStartedAt===null) return 'child'
  if(crossingPosition(frame).onRoad) return 'kerb'
  return van ? 'van' : 'approach'
}
