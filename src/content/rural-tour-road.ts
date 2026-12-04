import type ruralTour from './rural-tour.json'
import { requireField } from './scenario-file'

export function validateRuralTour(file:typeof ruralTour) {
  const {map,spawn,triggers,scenarios:{standard:{traffic}}}=file
  requireField(map.width>5 && spawn.x===map.width/4 && spawn.z===0 && map.sections[0]?.at===0 &&
    map.sections.every((s,i)=>s.name.trim()!=='' && Number.isFinite(s.limit) && s.limit>0 && s.at<triggers.finishDistance && (!i||s.at>map.sections[i-1].at)) &&
    map.bends.every((b,i)=>b.at>=0 && b.length>0 && Number.isFinite(b.degrees) && b.at+b.length<triggers.finishDistance &&
      (!i || b.at>=map.bends[i-1].at+map.bends[i-1].length)),map.id+'.map')
  const thaw = file.scenarios.thaw.thaw
  requireField(thaw.sections.length===1 && thaw.sections[0].at===0 && thaw.sections[0].name.trim()!=='' &&
    thaw.targetKmh>0 && thaw.sections[0].limit>thaw.targetKmh && thaw.entrySpeed>0 && thaw.entrySpeed*3.6<=thaw.sections[0].limit &&
    thaw.firmGrip>thaw.softGrip && thaw.softGrip>0 && thaw.warningAt>=0 && Number.isFinite(thaw.finishDistance) &&
    thaw.patches.length===2 && thaw.patches.every((p,i) => p.name.trim()!=='' && p.halfLength>0 && p.halfWidth>0 &&
      p.side-p.halfWidth>0 && p.side+p.halfWidth<map.width/2 && p.at+p.halfLength<thaw.finishDistance &&
      p.at-p.halfLength>(i ? thaw.patches[i-1].at+thaw.patches[i-1].halfLength+5 : thaw.warningAt)),map.id+'.thaw')
  const economy = file.scenarios.economy
  const {sections,steadyEnd,finishDistance} = economy.economy
  requireField(economy.traffic.length===0 && sections.length===2 && sections[0].at===0 &&
    sections.every(s=>s.name.trim()!=='' && Number.isFinite(s.limit) && s.limit>0) && sections[0].limit>sections[1].limit &&
    steadyEnd>0 && steadyEnd<sections[1].at && sections[1].at<finishDistance && Number.isFinite(finishDistance),economy.id+'.economy')
  requireField(traffic.length===1 && traffic[0].kind==='oncoming' && Number.isFinite(traffic[0].speed) && traffic[0].speed>0 &&
    Number.isFinite(traffic[0].spacingSeconds) && traffic[0].spacingSeconds>8,map.id+'.traffic')
}
