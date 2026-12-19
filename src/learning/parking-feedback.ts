import type { LessonLanguage } from '../content/lesson-translations'
import { reviewedCityRule } from '../content/city-feedback'
import { parkingText } from '../content/parking-text'
import { discClockTime, roundedDiscMinute, parking, parkingCrosswalkPosition, parkingJunctionPosition, type ParkingState } from '../sim/parking'

// A gap just under five metres must still read as under five in every language.
function gap(distance:number,language:LessonLanguage) {
  return (Math.floor((distance+1e-9)*100)/100).toLocaleString(language)+' m '
}

export function parkingClearance(frame:ParkingState,language:LessonLanguage) {
  const copy=parkingText[language]
  const junction=parkingJunctionPosition(frame)
  if (junction) {
    const {side,distance}=junction
    const caption=side==='in' ? copy.inJunction : gap(distance,language)+copy.junctionSide[side]
    return {caption,body:side==='in' ? copy.junctionOverlap : copy.nearest+caption+'.',
      tip:copy.junctionTip,section:parking.rules.junctionGap.section}
  }
  const crossing=parkingCrosswalkPosition(frame)
  if (crossing) {
    const {side,distance}=crossing
    const caption=side==='on' ? copy.onCrossing : gap(distance,language)+copy.crossingSide[side]
    return {caption,body:side==='on' ? copy.crossingOverlap : copy.nearestParked+caption+'.',
      tip:copy.crossingTip,section:parking.rules.crosswalkGap.section}
  }
}

export function parkingDiscFeedback(end:ParkingState,language:LessonLanguage) {
  if(end.disc?.arrival===undefined) return
  const {arrival,shown}=end.disc
  const rounded=roundedDiscMinute(arrival)
  const copy=parkingText[language]
  return {
    body:copy.display(discClockTime(arrival,language),typeof shown==='number' ? discClockTime(shown,language) : undefined),
    tip:copy.allowed(discClockTime(rounded,language),discClockTime(rounded+30,language)),
  }
}

function parkingContext(end:ParkingState,key:keyof typeof parking.rules,language:LessonLanguage) {
  const {rearCheckSeconds,maxAlignmentDegrees}=parking.triggers
  switch(key) {
    // These decisions are final. Their measurements still describe the graded frame.
    case 'junctionGap':
    case 'crosswalkGap': return parkingClearance(end,language)?.body
    case 'discMissing':
    case 'discTime': {
      const disc=parkingDiscFeedback(end,language)
      if(disc) return disc.body+' '+disc.tip
      return
    }
    case 'rear': return {
      fi:`Harjoitus hyväksyy tarkistuksen peruutusta edeltävien ${rearCheckSeconds} sekunnin aikana.`,
      sv:`I övningen räknas kontrollen under de sista ${rearCheckSeconds} sekunderna innan du backar.`,
      en:`This exercise counts a check in the last ${rearCheckSeconds} seconds before you reverse.`,
    }[language]
    case 'alignment':
    case 'curbAlignment': return {
      fi:`Tässä harjoituksessa auto saa poiketa tavoitesuunnasta enintään ${maxAlignmentDegrees}°.`,
      sv:`I övningen får bilens riktning avvika högst ${maxAlignmentDegrees}° från den angivna riktningen.`,
      en:`This exercise allows a deviation of up to ${maxAlignmentDegrees}° from the requested direction.`,
    }[language]
    case 'signal': return {
      fi:'Aloita hyvissä ajoin ja pidä vilkku päällä siirtymisen ajan.',
      sv:'Börja i god tid och blinka under hela förflyttningen.',
      en:'Signal in good time and keep signalling throughout the manoeuvre.',
    }[language]
  }
}

export function parkingRule(end:ParkingState,key:keyof typeof parking.rules,language:LessonLanguage) {
  const rule=reviewedCityRule('parking',key,parking.rules[key],language)
  const context=parkingContext(end,key,language)
  return context ? {...rule,tip:rule.tip+' '+context} : rule
}

// Reports saved before the review contain the original Finnish advice without measurements.
const {rules}=parking
export const previousParkingFeedback: Partial<typeof rules> = {
  discMissing:{...rules.discMissing,section:'40 § ja liite 3.8, H19'},
  discTime:{...rules.discTime,section:'40 §'},
  noStopping:{...rules.noStopping,section:'Tieliikennelaki, liite 3.3, C37'},
  noParking:{...rules.noParking,section:'38 § ja liite 3.3, C38'},
  contact:{...rules.contact,section:'34 ja 36 §'},
  position:{...rules.position,section:'38 § ja harjoituksen tavoiteruutu'},
  curbAlignment:{...rules.curbAlignment,title:'Auto jäi vinoon kadun reunaan'},
  curbPosition:{...rules.curbPosition,tip:'Valitse tehtävän mukainen paikka kaupan kohdalla oikean reunakiven vierestä.'},
  junctionGap:rules.junctionGap,
  crosswalkGap:rules.crosswalkGap,
  signal:rules.signal,
  rear:rules.rear,
  alignment:rules.alignment,
}
