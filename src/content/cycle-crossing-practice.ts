export const cycleCrossingId = 'koivula-cycle-crossing'
export const cycleCrossingText = {
  fi: {title:'Pyörätien jatke Keskuskadulla', brief:'Aja suoraan Keskuskatua. Vasemmalta lähestyy pyöräilijä. Väistä B7-merkin kohdalla ja jatka korotetun pyörätien jatkeen yli.', goal:'Anna pyöräilijän ylittää Keskuskatu ennen kuin ajat jatkeen yli.', finished:'Pyörätien jatke ylitetty', timeout:'Harjoitusaika päättyi', offRoute:'Poistuit harjoituksen reitiltä'},
  sv: {title:'Cykelöverfarten på Keskuskatu', brief:'Kör rakt fram på Keskuskatu. En cyklist närmar sig från vänster. Väj vid märke B7 och fortsätt över den upphöjda cykelöverfarten.', goal:'Låt cyklisten korsa Keskuskatu innan du kör över cykelöverfarten.', finished:'Du har passerat cykelöverfarten', timeout:'Övningstiden är slut', offRoute:'Du lämnade övningsrutten'},
  en: {title:'Cycle crossing on Keskuskatu', brief:'Drive straight along Keskuskatu. A cyclist is approaching from the left. Give way at the B7 sign, then continue over the raised cycle crossing.', goal:'Let the cyclist cross Keskuskatu before you drive over the cycle crossing.', finished:'You passed the cycle crossing', timeout:'Practice time ended', offRoute:'You left the practice route'},
}
export const cycleCrossingLesson = {id:cycleCrossingId, kind:'Pyörätien jatke', area:'Asuntoalue', place:'Keskuskatu',
  scene:'Keskuskadun korotettu pyörätien jatke', other:'Pyöräilijä', collision:'Osuma pyöräilijään',
  review:'Vertaa auton ja pyöräilijän sijaintia jatketta lähestyttäessä.', ...cycleCrossingText.fi}
