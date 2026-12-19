export const cycleCrossingId = 'koivula-cycle-crossing'
export const cycleCrossingText = {
  fi: {priority:'B7-merkki velvoittaa sinut väistämään pyörätien jatkeella ajavaa pyöräilijää.',
    title:'Pyörätien jatke Keskuskadulla', brief:'Aja suoraan Keskuskatua. Vasemmalta lähestyy pyöräilijä. Väistä B7-merkin kohdalla ja jatka korotetun pyörätien jatkeen yli.', goal:'Anna pyöräilijän ylittää Keskuskatu ennen kuin ajat jatkeen yli.', finished:'Pyörätien jatke ylitetty', timeout:'Harjoitusaika päättyi', offRoute:'Poistuit harjoituksen reitiltä'},
  sv: {priority:'Vid märke B7 ska du väja för cyklister på cykelöverfarten.',
    title:'Cykelöverfarten på Keskuskatu', brief:'Kör rakt fram på Keskuskatu. En cyklist närmar sig från vänster. Väj vid märke B7 och fortsätt över den upphöjda cykelöverfarten.', goal:'Låt cyklisten korsa Keskuskatu innan du kör över cykelöverfarten.', finished:'Du har passerat cykelöverfarten', timeout:'Övningstiden är slut', offRoute:'Du lämnade övningsrutten'},
  en: {priority:'Sign B7 requires you to give way to cyclists using the crossing.',
    title:'Cycle crossing on Keskuskatu', brief:'Drive straight along Keskuskatu. A cyclist is approaching from the left. Give way at the B7 sign, then continue over the raised cycle crossing.', goal:'Let the cyclist cross Keskuskatu before you drive over the cycle crossing.', finished:'You passed the cycle crossing', timeout:'Practice time ended', offRoute:'You left the practice route'},
}
export const cycleCrossingLesson = {id:cycleCrossingId, kind:'Pyörätien jatke', area:'Asuntoalue', place:'Keskuskatu',
  scene:'Keskuskadun korotettu pyörätien jatke', other:'Pyöräilijä', collision:'Osuma pyöräilijään',
  review:'Vertaa auton ja pyöräilijän sijaintia jatketta lähestyttäessä.', ...cycleCrossingText.fi}

export const unsignedCycleId = 'koivula-unsigned-cycle-path'
export const unsignedCycleText = {
  fi: {...cycleCrossingText.fi, title:'Pyörätieltä ajoradalle', brief:'Aja suoraan Keskuskatua. Vasemmalta tuleva pyöräilijä lähestyy ajoradan reunaa. Väistämistä ei ohjata merkeillä eikä valoilla. Seuraa, mitä pyöräilijä tekee, ja pidä tilaa reagoida.',
    goal:'Tarkista vasemmalta lähestyvän pyöräilijän liike ennen pyörätien kohtaa.', finished:'Pyörätien kohta ohitettu', strength:'Tarkistit pyöräilijän tulosuunnan ennen ylityspaikkaa.', priority:'Pyörätieltä ajoradalle tuleva pyöräilijä väistää tässä muuta liikennettä.', tip:'Jos pyöräilijä on jo lähtenyt ylittämään katua, anna hänen päästä turvallisesti yli.'},
  sv: {...cycleCrossingText.sv, title:'Från cykelbanan ut på körbanan', brief:'Kör rakt fram på Keskuskatu. En cyklist närmar sig körbanans kant från vänster. Inga märken eller trafikljus reglerar väjningsplikten. Följ cyklistens rörelser och lämna utrymme för att reagera.',
    goal:'Se efter hur cyklisten från vänster rör sig innan du passerar cykelbanan.', finished:'Du har passerat cykelbanan', strength:'Du tittade åt det håll cyklisten kom från innan du passerade.', priority:'Här ska cyklisten som kommer från cykelbanan väja för trafiken på körbanan.', tip:'Om cyklisten redan har börjat korsa gatan, låt cyklisten komma över säkert.'},
  en: {...cycleCrossingText.en, title:'From a cycle path onto the road', brief:'Drive straight along Keskuskatu. A cyclist is approaching the road from the left. No signs or traffic lights control priority here. Watch what the cyclist does and leave room to react.',
    goal:'Check how the cyclist approaching from the left is moving before you reach the cycle path.', finished:'You passed the cycle path', strength:'You checked the direction the cyclist was approaching from before passing the path.', priority:'Here the cyclist entering from the cycle path must give way to traffic on the road.', tip:'If the cyclist has already started crossing, give them room to finish safely.'},
}
export const unsignedCycleLesson = {...cycleCrossingLesson, ...unsignedCycleText.fi, id:unsignedCycleId, kind:'Pyörätie', scene:'Pyörätie Keskuskadun molemmin puolin'}
const cyclePractices = new Map([
  [cycleCrossingId,{lesson:cycleCrossingLesson,text:cycleCrossingText,originalVersion:31 as const,section:'liite 3.2, B7'}],
  [unsignedCycleId,{lesson:unsignedCycleLesson,text:unsignedCycleText,originalVersion:32 as const,section:'24 §, 4 mom.'}],
])
export function cyclePractice(id:string) { return cyclePractices.get(id) }
