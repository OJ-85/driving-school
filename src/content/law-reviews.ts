import { reviews } from './finlex-reviews.json'
import type { LessonLanguage } from './lesson-translations'

export const trafficAct = {title:'Tieliikennelaki 729/2018', url:'https://www.finlex.fi/fi/lainsaadanto/2018/729'}

export const trafficActEditions = {
  fi: {...trafficAct, language:'fi'},
  sv: {title:'Vägtrafiklag 729/2018', url:'https://www.finlex.fi/sv/lagstiftning/2018/729', language:'sv'},
  en: {title:'Road Traffic Act 729/2018 (in Finnish)', url:trafficAct.url, language:'fi'},
}

const sections: Record<string, {sv:string, en:string}> = {
  '74 § ja liite 2, kohdat 1 ja 4': {sv:'74 § och bilaga 2, punkterna 1 och 4', en:'section 74 and Annex 2, points 1 and 4'},
  '74 §': {sv:'74 §', en:'section 74'},
  '28 ja 74 § sekä liite 2, kohta 2': {sv:'28 och 74 § och bilaga 2, punkt 2', en:'sections 28 and 74 and Annex 2, point 2'},
  '27 ja 74 § sekä liite 2, kohta 2': {sv:'27 och 74 § och bilaga 2, punkt 2', en:'sections 27 and 74 and Annex 2, point 2'},
  '24 ja 74 § sekä liite 2, kohta 2': {sv:'24 och 74 § och bilaga 2, punkt 2', en:'sections 24 and 74 and Annex 2, point 2'},
  '5 ja 74 § sekä liite 2, kohta 3': {sv:'5 och 74 § och bilaga 2, punkt 3', en:'sections 5 and 74 and Annex 2, point 3'},
  '74 § ja liite 2, kohta 4': {sv:'74 § och bilaga 2, punkt 4', en:'section 74 and Annex 2, point 4'},
  '48 ja 74 § sekä liite 2, kohta 4': {sv:'48 och 74 § och bilaga 2, punkt 4', en:'sections 48 and 74 and Annex 2, point 4'},
  '8 ja 74 § sekä liite 2, kohta 7 ja liite 3.2, B5': {sv:'8 och 74 § och bilaga 2, punkt 7 och bilaga 3.2, B5', en:'sections 8 and 74 and Annex 2, point 7 and Annex 3.2, B5'},
  '8 ja 65 §': {sv:'8 och 65 §', en:'sections 8 and 65'},
  '8 ja 74 § sekä liite 3.2, B5': {sv:'8 och 74 § och bilaga 3.2, B5', en:'sections 8 and 74 and Annex 3.2, B5'},
  '24 ja 52 §': {sv:'24 och 52 §', en:'sections 24 and 52'},
  '4 ja 24 §': {sv:'4 och 24 §', en:'sections 4 and 24'},
  '24, 48 ja 52 §': {sv:'24, 48 och 52 §', en:'sections 24, 48 and 52'},
  '5 ja 9 §': {sv:'5 och 9 §', en:'sections 5 and 9'},
  '5 §': {sv:'5 §', en:'section 5'},
  '5 ja 35 §': {sv:'5 och 35 §', en:'sections 5 and 35'},
  '24 §': {sv:'24 §', en:'section 24'},
  '49 §': {sv:'49 §', en:'section 49'},
  '5 ja 49 §': {sv:'5 och 49 §', en:'sections 5 and 49'},
  'liite 3.2, B5': {sv:'bilaga 3.2, B5', en:'Annex 3.2, B5'},
  'Harjoituksen havaintotehtävä': {sv:'Övningens observationsuppgift', en:'Observation task in this exercise'},
  '3, 5, 19 ja 48 § sekä merkki B5': {sv:'3, 5, 19 och 48 § samt märke B5', en:'sections 3, 5, 19 and 48 and sign B5'},
  'B5 ja harjoituksen havainnointitavoite': {sv:'B5 och övningens observationsmål', en:'B5 and the observation objective in this exercise'},
  '19 § ja harjoituksen reitti': {sv:'19 § och övningens rutt', en:'section 19 and the route in this exercise'},
  'Harjoituksen nopeusrajoitus': {sv:'Övningens hastighetsbegränsning', en:'Speed limit in this exercise'},
  '20, 30–33 ja 48 § sekä merkintä K3': {sv:'20, 30–33 och 48 § samt vägmarkering K3', en:'sections 20, 30–33 and 48 and road marking K3'},
  '32 § ja harjoituksen havainnointitavoite': {sv:'32 § och övningens observationsmål', en:'section 32 and the observation objective in this exercise'},
  '33 § ja harjoituksen havainnointitavoite': {sv:'33 § och övningens observationsmål', en:'section 33 and the observation objective in this exercise'},
  '32 §': {sv:'32 §', en:'section 32'},
  '30 ja 32 §': {sv:'30 och 32 §', en:'sections 30 and 32'},
  '33 § ja harjoituksen paluuvälitavoite': {sv:'33 § och övningens mål för avstånd efter omkörningen', en:'section 33 and the clearance objective when returning to the lane'},
  '20 ja 30–33 §': {sv:'20 och 30–33 §', en:'sections 20 and 30–33'},
  'Harjoituksen ajoreitti': {sv:'Övningens körsträcka', en:'Driving route in this exercise'},
  'liite 3.6 (opastusmerkit)': {sv:'bilaga 3.6 (informationsmärken)', en:'Annex 3.6 (guide signs)'},
  'Harjoituksen reittivalinta': {sv:'Övningens vägval', en:'Route choice in this exercise'},
  'Harjoituksen ajorata': {sv:'Övningens körbana', en:'Carriageway in this exercise'},
  'Tieliikennelaki 19 §': {sv:'Vägtrafiklagen 19 §', en:'Road Traffic Act, section 19'},
  'Tieliikennelaki 48 §': {sv:'Vägtrafiklagen 48 §', en:'Road Traffic Act, section 48'},
  '8, 20, 35, 48 ja 59–61 § sekä liite 3.3, C32': {sv:'8, 20, 35, 48 och 59–61 § samt bilaga 3.3, C32', en:'sections 8, 20, 35, 48 and 59–61 and Annex 3.3, C32'},
  '59 §': {sv:'59 §', en:'section 59'},
  '59 ja 60 §': {sv:'59 och 60 §', en:'sections 59 and 60'},
  '8 § ja liite 3.3, C32': {sv:'8 § och bilaga 3.3, C32', en:'section 8 and Annex 3.3, C32'},
  '60 §': {sv:'60 §', en:'section 60'},
  '74 § ja liite 2, kohta 1': {sv:'74 § och bilaga 2, punkt 1', en:'section 74 and Annex 2, point 1'},
  '74 § ja liite 2, kohta 3': {sv:'74 § och bilaga 2, punkt 3', en:'section 74 and Annex 2, point 3'},
  '74 § ja liite 2, kohdat 1–3': {sv:'74 § och bilaga 2, punkterna 1–3', en:'section 74 and Annex 2, points 1–3'},
  '74 § ja liite 2, kohdat 1–4': {sv:'74 § och bilaga 2, punkterna 1–4', en:'section 74 and Annex 2, points 1–4'},
  '21, 22, 24 ja 48 § sekä merkinnät K3 ja M1': {sv:'21, 22, 24 och 48 § samt vägmarkeringarna K3 och M1', en:'sections 21, 22, 24 and 48 and road markings K3 and M1'},
  '24 §, 2 mom., 3 kohta': {sv:'24 § 2 mom. 3 punkten', en:'section 24, subsection 2, point 3'},
  'Tieliikennelaki, liite 4.1, K3': {sv:'Vägtrafiklagen, bilaga 4.1, K3', en:'Road Traffic Act, Annex 4.1, K3'},
  'Tieliikennelaki, liite 4.3, M1': {sv:'Vägtrafiklagen, bilaga 4.3, M1', en:'Road Traffic Act, Annex 4.3, M1'},
  '20, 35 ja 48 §': {sv:'20, 35 och 48 §', en:'sections 20, 35 and 48'},
  '20 ja 35 §': {sv:'20 och 35 §', en:'sections 20 and 35'},
  '20 ja 26 §': {sv:'20 och 26 §', en:'sections 20 and 26'},
  '34, 36–38 ja 48 §': {sv:'34, 36–38 och 48 §', en:'sections 34, 36–38 and 48'},
  '34 ja 36 §': {sv:'34 och 36 §', en:'sections 34 and 36'},
  '35 § ja harjoituksen havainnointitavoite': {sv:'35 § och övningens observationsmål', en:'section 35 and the observation objective in this exercise'},
  '34 § ja harjoituksen havainnointitavoite': {sv:'34 § och övningens observationsmål', en:'section 34 and the observation objective in this exercise'},
  '20 § ja harjoituksen turvavälitavoite': {sv:'20 § och övningens mål för säkerhetsavstånd', en:'section 20 and the following-distance objective in this exercise'},
  '38 § ja harjoituksen tavoiteruutu': {sv:'38 § och övningens målruta', en:'section 38 and the target bay in this exercise'},
  'Harjoituksen tavoitekaista': {sv:'Övningens målkörfält', en:'Target lane in this exercise'},
  'Harjoituksen tavoiteruutu': {sv:'Övningens målruta', en:'Target bay in this exercise'},
  'Harjoituksen suuntaustavoite': {sv:'Övningens mål för bilens riktning', en:'Alignment objective in this exercise'},
  'Harjoituksen peruutustavoite': {sv:'Övningens mål för backning', en:'Reversing objective in this exercise'},
  '20 §': {sv:'20 §', en:'section 20'},
  '21 §': {sv:'21 §', en:'section 21'},
  '26 §': {sv:'26 §', en:'section 26'},
  '35 §': {sv:'35 §', en:'section 35'},
  '27 §': {sv:'27 §', en:'section 27'},
  '27 §, 1 mom.': {sv:'27 § 1 mom.', en:'section 27, subsection 1'},
  '27 §, 2 mom.': {sv:'27 § 2 mom.', en:'section 27, subsection 2'},
  '24 §, 2 mom., 1 kohta': {sv:'24 § 2 mom. 1 punkten', en:'section 24, subsection 2, point 1'},
  '48 §': {sv:'48 §', en:'section 48'},
  '3 §': {sv:'3 §', en:'section 3'},
  '21 ja 22 §': {sv:'21 och 22 §', en:'sections 21 and 22'},
  '21, 22, 24 ja 48 § sekä merkinnät K3, L4 ja M1': {sv:'21, 22, 24 och 48 § samt vägmarkeringarna K3, L4 och M1', en:'sections 21, 22, 24 and 48 and road markings K3, L4 and M1'},
  '48 § sekä merkit B5 ja D2': {sv:'48 § samt märkena B5 och D2', en:'section 48 and signs B5 and D2'},
  'Merkki B5': {sv:'Märke B5', en:'Sign B5'},
  'Merkki D2': {sv:'Märke D2', en:'Sign D2'},
  'Harjoituksen havainnointitavoite': {sv:'Övningens observationsmål', en:'Observation objective in this exercise'},
  'Harjoituksen ajolinja': {sv:'Övningens körlinje', en:'Driving line in this exercise'},
  'Harjoituksen reitti': {sv:'Övningens rutt', en:'Route in this exercise'},
  '24 §, 1 mom.': {sv:'24 § 1 mom.', en:'section 24, subsection 1'},
  '24 ja 25 §': {sv:'24 och 25 §', en:'sections 24 and 25'},
  '25 § ja liite 3.2, B5': {sv:'25 § och bilaga 3.2, B5', en:'section 25 and Annex 3.2, B5'},
  '25 § ja liite 3.2, B6': {sv:'25 § och bilaga 3.2, B6', en:'section 25 and Annex 3.2, B6'},
  '28 § 1 mom.': {sv:'28 § 1 mom.', en:'section 28, subsection 1'},
  'Liite 3.2, B6': {sv:'Bilaga 3.2, B6', en:'Annex 3.2, B6'},
  'liite 3.2, B5 ja liite 4.2, L2': {sv:'bilaga 3.2, B5 och bilaga 4.2, L2', en:'Annex 3.2, B5 and Annex 4.2, L2'},
  'liite 3.2, B6 ja liite 4.2, L1': {sv:'bilaga 3.2, B6 och bilaga 4.2, L1', en:'Annex 3.2, B6 and Annex 4.2, L1'},
  'Harjoituksen havainnointitehtävä': {sv:'Övningens observationsuppgift', en:'Observation task in this exercise'},
  'Harjoituksen turvaväli risteyksessä': {sv:'Övningens säkerhetsavstånd i korsningen', en:'Junction clearance in this exercise'},
}

export function sectionLabel(section:string, language:LessonLanguage) {
  return language === 'fi' ? section : sections[section]?.[language] ?? section
}

function reviewDates(kind:'rules'|'questions'|'signGroups') {
  return new Map<string,string>(reviews.flatMap(review =>
    Object.keys(review[kind] ?? {}).map(id=>[id,review.checked] as const)))
}
export const signGroupReviewDates = reviewDates('signGroups')
export const questionReviewDates = reviewDates('questions')
export const ruleReviewDates = reviewDates('rules')

export function lawReviewLabel(isoDate:string, language:LessonLanguage = 'fi') {
  const day = new Date(isoDate+'T00:00:00Z').toLocaleDateString({fi:'fi-FI',sv:'sv-FI',en:'en-GB'}[language],{timeZone:'UTC'})
  return {fi:'Lakiviite tarkistettu ',sv:'Laghänvisningen kontrollerad ',en:'Legal reference checked '}[language] + day
}
