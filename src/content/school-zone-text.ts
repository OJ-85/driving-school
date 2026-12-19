import type { LessonLanguage } from './lesson-translations'

export function schoolSpeedLabel(speed:number,language:LessonLanguage,thresholds:readonly number[]) {
  const kmh=speed*3.6
  // A small overshoot can round back to the exact limit or exercise target.
  const above=thresholds.some(n=>speed>n/3.6 && kmh<n+.05)
  return schoolZoneText[language].speed+(above ? ' > ' : ' ')+kmh.toLocaleString(language,{maximumFractionDigits:1})+' km/h'
}

export const schoolZoneText = {
  fi: {
    goal:'Tavoite',pedal:'Jarru',noBrake:'Jarrua ei vielä painettu',
    lastPress:'Viimeisin jarrupainallus',beforeSign:'ennen merkkiä',
    beforeZone:'ennen alueen alkua',afterZone:'alueen alun jälkeen',
    brake:'Oma jarrutus alkoi', toSign:'Matkaa merkille', toGate:'Matkaa lasten kohdalle', untilClear:'Matkaa alueen ohi',
    observe:'Seuraa oikealla liikkuvia lapsia ja hidasta ennen kuin saavut heidän kohdalleen.',
    compare:'Vertaa ajonopeuttasi rajoitukseen, kun etupuskuri saavuttaa merkin.',
    scene: 'Koulukatu ja koulun portti',
    approach: (limit:number) => `Edessä rajoitus ${limit} km/h. Sovita nopeus ennen merkkiä.`,
    children: (target:number) => `Lapsia portin kohdalla. Harjoituksen tavoite lasten lähellä on enintään ${target} km/h.`,
    continueRoad: 'Jatka Koulukatua ja seuraa nopeusrajoitusmerkkejä.',
    safe: 'Turvallinen koulun ohitus', heading: 'Koulukadun palaute',
    success: 'Noudatit nopeusrajoituksia ja ohitit lapset rauhallisella nopeudella.',
    timeout: 'Ajo koulun ohi jäi kesken.', review: 'Vertaa uusinnassa ajonopeuttasi tien merkkeihin ja lasten sijaintiin.',
    observations: 'Havainnot, rajoitusmerkit ja koulun portti', sign: 'Nopeusrajoitus',
    approachingChildren: 'Lasten kohdalla', clear: 'Lapset ohitettu', speed: 'Oma nopeus', target: 'Harjoituksen tavoite enintään',
  },
  sv: {
    goal:'Mål',pedal:'Broms',noBrake:'Du har ännu inte bromsat',
    lastPress:'Senaste bromstryck',beforeSign:'före märket',
    beforeZone:'före områdets början',afterZone:'efter områdets början',
    brake:'Du började bromsa', toSign:'Avstånd till märket', toGate:'Avstånd till området vid barnen', untilClear:'Kvar tills bilen passerat området',
    observe:'Håll uppsikt över barnen till höger och sakta in innan du når dem.',
    compare:'Jämför farten med hastighetsgränsen när den främre stötfångaren når märket.',
    scene: 'Koulukatu och skolgrinden',
    approach: (limit:number) => `Hastighetsgränsen sänks till ${limit} km/h. Anpassa farten före märket.`,
    children: (target:number) => `Det finns barn vid skolgrinden. I den här övningen är målet högst ${target} km/h vid barnen.`,
    continueRoad: 'Fortsätt längs Koulukatu och följ hastighetsmärkena.',
    safe: 'Du passerade skolan tryggt', heading: 'Respons på körningen längs Koulukatu',
    success: 'Du följde hastighetsgränserna och körde lugnt förbi barnen.',
    timeout: 'Körningen förbi skolan blev inte klar.', review: 'Jämför din fart i reprisen med hastighetsmärkena och barnens position.',
    observations: 'Observationer, hastighetsmärken och skolgrinden', sign: 'Hastighetsgräns',
    approachingChildren: 'I höjd med barnen', clear: 'Du har passerat barnen', speed: 'Din hastighet', target: 'Övningens mål är högst',
  },
  en: {
    goal:'Target',pedal:'Brake',noBrake:'Brake not yet pressed',
    lastPress:'Last brake press',beforeSign:'before the sign',
    beforeZone:'before the zone',afterZone:'past the start of the zone',
    brake:'You started braking', toSign:'Distance to sign', toGate:'Distance to exercise zone', untilClear:'Distance until clear',
    observe:'Watch the children on your right and slow down before you reach them.',
    compare:'Compare your speed with the posted limit when your front bumper reaches the sign.',
    scene: 'Koulukatu and the school gate',
    approach: (limit:number) => `The speed limit ahead is ${limit} km/h. Adjust your speed before the sign.`,
    children: (target:number) => `Children are by the school gate. The target for this exercise is at most ${target} km/h as you pass them.`,
    continueRoad: 'Continue along Koulukatu and watch the speed limit signs.',
    safe: 'You passed the school safely', heading: 'Koulukatu driving feedback',
    success: 'You followed the speed limits and drove slowly past the children.',
    timeout: 'The drive past the school was unfinished.', review: 'Use the replay to compare your speed with the posted limits and the position of the children.',
    observations: 'Observations, speed limit signs and school gate', sign: 'Speed limit',
    approachingChildren: 'Passing the children', clear: 'Children passed', speed: 'Your speed', target: 'Exercise target at most',
  },
}
