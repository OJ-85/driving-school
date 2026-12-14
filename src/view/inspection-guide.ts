import {assessmentText} from '../content/assessment-translations'
import {cabinLabels,cockpitGaze} from '../content/cockpit-language'
import {handlingText} from '../content/handling-text'
import {inspectionPart,inspectionText} from '../content/inspection-language'
import type {LessonLanguage} from '../content/lesson-translations'
import {missingInspectionItems} from '../learning/assessment'
import {inspectionMirrors,type PracticeState} from '../sim/practice'
import type {Session} from '../sim/replay'
import {inspectionReading,lastInspected} from '../sim/technical-inspection'

const captions={
  fi:{missing:'Puuttuu',early:'Ennen istuinsäätöä',first:'Säädä istuin ennen kuin tarkistat peilit.',
    reset:'Istuinkorkeus muuttui. Tarkista peilit uudelleen uudesta ajoasennosta.',ready:'Ohjaamon tarkistukset tehty.'},
  sv:{missing:'Saknas',early:'Före sätesjusteringen',first:'Ställ in sätet innan du kontrollerar speglarna.',
    reset:'Sitthöjden ändrades. Kontrollera speglarna igen från den nya körställningen.',ready:'Förarplatsen är kontrollerad.'},
  en:{missing:'Missing',early:'Before seat adjustment',first:'Adjust the seat before checking the mirrors.',
    reset:'The seat height changed. Check the mirrors again from the new driving position.',ready:'Cabin checks complete.'},
}

export function inspectionGuide(frames:readonly Session[],language:LessonLanguage) {
  const end=frames.at(-1)
  if(end?.world!=='course' || end.drill!=='inspection') return
  const text=captions[language],cabin=cabinLabels[language],copy=assessmentText[language]
  const looks=new Map<string,number>(),resets=new Set<number>()
  const technical=inspectionText[language]
  const observations:{key:string,tick:number,label:string}[]=[]
  let seat:number|undefined,door:number|undefined,belt:number|undefined
  for(let i=1;i<frames.length;i++){
    const frame=frames[i],prior=frames[i-1]
    if(frame.world!=='course'||prior.world!=='course') continue
    const {tick,gaze}=frame
    if(frame.cabin.door && !prior.cabin.door) door=tick
    if(frame.cabin.belt && !prior.cabin.belt) belt=tick
    const changed=frame.cabin.seat!==prior.cabin.seat
    if(changed){
      seat=tick
      if(prior.cabin.mirrors.length) resets.add(tick)
    }
    // Holding a gaze through a seat change counts at the new height on
    // that very frame, even when the observation log has no new key press.
    if((changed || gaze!==prior.gaze) && inspectionMirrors.some(id=>id===gaze)) looks.set(gaze,tick)
    if(frame.cabin.technical && frame.cabin.technical!==prior.cabin.technical){
      for(const [index,check] of frame.cabin.technical.entries()){
        if(!check.observed) continue
        const name=inspectionPart(check.topic,language).name
        if(!prior.cabin.technical?.[index].observed)
          observations.push({key:'reading-'+check.topic,tick,label:name+' · '+technical.readingLabel})
        if(check.answer?.tick===tick)
          observations.push({key:'decision-'+check.topic,tick,label:name+' · '+(check.answer.hold?technical.heldLabel:technical.approvedLabel)})
      }
    }
  }
  const marker=(key:string,label:string,tick?:number)=>tick===undefined
    ? {key,label,missing:text.missing} : {key,label,tick}
  const checks=[
    marker('door',door ? cabin.closed : cabin.door,door),
    marker('belt',belt ? cabin.fastened : cabin.belt,belt),
    marker('seat',end.cabin.seat ? cabin.seat+' · '+cabin[end.cabin.seat] : cabin.seat,seat),
    ...inspectionMirrors.map(id=>{
      const tick=looks.get(id)
      const early=tick!==undefined && !end.cabin.mirrors.includes(id)
      return marker(id,cockpitGaze[language][id]+(early?' · '+text.early:''),tick)
    }),
  ]
  const timeline=[...observations,{key:'finish',tick:end.tick,label:end.outcome==='timeout'?copy.timeout:handlingText[language].finished}]
  const cabinTicks=new Set(checks.map(item=>item.tick))
  function describe(frame:PracticeState) {
    const check=frame.cabin.technical && lastInspected(frame.cabin.technical)
    if(check && frame.outcome==='driving' && (!cabinTicks.has(frame.tick) || check.answer?.tick===frame.tick)){
      const part=inspectionPart(check.topic,language)
      const reading=part.name+' · '+inspectionReading(check,language)
      const message=check.answer ? (check.answer.hold?technical.held:technical.approved)+' '+
        (check.fault?part.remedy:technical.sound) : part.instruction
      return {message,reading,label:part.name,component:check}
    }
    const pending=missingInspectionItems(frame.cabin,language)
    const message=!frame.cabin.seat ? text.first : resets.has(frame.tick) ? text.reset :
      pending ? copy.inspectionTip(pending) : text.ready
    const reading=cabin.mirrors+' · '+frame.cabin.mirrors.length+'/'+inspectionMirrors.length
    return {message,reading,label:cabin.title}
  }
  return {world:'course' as const,title:handlingText[language].inspection,checks,timeline,observations,describe,project:undefined}
}
