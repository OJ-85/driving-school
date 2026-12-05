import { gazeLabels, type Gaze } from '../sim/observation'
import type { LessonLanguage } from './lesson-translations'

export const visibilityText = {
  fi:{
    frontControl:'Etusumuvalot päälle / pois', rearControl:'Takasumuvalo päälle / pois',
    demisterControl:'Huurteenpoisto päälle / pois', demisterButton:'tai mittariston Huurteenpoisto-painike.',
    wiperControl:'Pyyhkimet päälle / pois', wipersOn:'Pyyhkimet päällä', wipersOff:'Pyyhkimet pois',
    misted:'Lasit huurussa', edges:'Tien reunat näkyvät', clear:'Lasit kirkkaat',
    fogHelp:(front:string,rear:string)=>`Etusumuvalot (${front}) valaisevat tien reunoja auton lähellä. Takasumuvalo (${rear}) näkyy taaksepäin.`,
  },
  sv:{
    frontControl:'Slå på eller av dimstrålkastarna', rearControl:'Slå på eller av dimbakljuset',
    demisterControl:'Slå på eller av avimningen', demisterButton:'eller knappen Avimning på instrumentpanelen.',
    wiperControl:'Slå på eller av vindrutetorkarna', wipersOn:'Torkare på', wipersOff:'Torkare av',
    misted:'Rutorna är immiga', edges:'Vägkanterna syns', clear:'Rutorna är klara',
    fogHelp:(front:string,rear:string)=>`Dimstrålkastarna (${front}) lyser upp vägkanterna nära bilen. Dimbakljuset (${rear}) syns bakifrån.`,
  },
  en:{
    frontControl:'Switch front fog lights on or off', rearControl:'Switch the rear fog light on or off',
    demisterControl:'Switch the demister on or off', demisterButton:'or the Demister button on the dashboard.',
    wiperControl:'Switch windscreen wipers on or off', wipersOn:'Wipers on', wipersOff:'Wipers off',
    misted:'Windows misted', edges:'Road edges visible', clear:'Windows clear',
    fogHelp:(front:string,rear:string)=>`The front fog lights (${front}) light up the road edges close to the car. The rear fog light (${rear}) is visible from behind.`,
  },
}

export const speedLimitLabel = {fi:'Nopeusrajoitus',sv:'Hastighetsbegränsning',en:'Speed limit'}

export const brakeDistanceLabels = {
  fi:{before:'Ennen jarrua',after:'Jarrun alusta'},
  sv:{before:'Före bromsning',after:'Sedan bromsstart'},
  en:{before:'Before braking',after:'Since brake onset'},
}

export const assistLabels = {
  fi: {ready:'valmiina',off:'pois',braking:'ABS säätää',locked:'Pyörät lukossa',stabilizing:'ESC korjaa'},
  sv: {ready:'redo',off:'av',braking:'ABS reglerar',locked:'Hjulen låsta',stabilizing:'ESC ingriper'},
  en: {ready:'ready',off:'off',braking:'ABS active',locked:'Wheels locked',stabilizing:'ESC active'},
}

export const cabinLabels = {
  fi: {
    title: 'Lähtötarkastus', seat: 'Istuinkorkeus', 'seat-low': 'Matala', 'seat-middle': 'Keski', 'seat-high': 'Korkea',
    door: 'Sulje ovi', closed: 'Ovi suljettu', belt: 'Kiinnitä vyö', fastened: 'Vyö kiinnitetty', finish: 'Päätä tarkastus',
    mirrors: 'Ohjaamon peilit', pending: 'Tarkistettavat peilit', complete: 'Kaikki kolme peiliä tarkistettu.',
    'mirror-left': 'vasen', 'mirror-center': 'keskimmäinen', 'mirror-right': 'oikea',
  },
  sv: {
    title: 'Kontroll före start', seat: 'Sitthöjd', 'seat-low': 'Låg', 'seat-middle': 'Mellan', 'seat-high': 'Hög',
    door: 'Stäng dörren', closed: 'Dörren stängd', belt: 'Spänn fast bältet', fastened: 'Bältet fastspänt', finish: 'Avsluta kontrollen',
    mirrors: 'Bilens speglar', pending: 'Speglar kvar att kontrollera', complete: 'Alla tre speglar kontrollerade.',
    'mirror-left': 'vänster', 'mirror-center': 'innerbackspegel', 'mirror-right': 'höger',
  },
  en: {
    title: 'Pre-drive inspection', seat: 'Seat height', 'seat-low': 'Low', 'seat-middle': 'Medium', 'seat-high': 'High',
    door: 'Close the door', closed: 'Door closed', belt: 'Fasten seat belt', fastened: 'Seat belt fastened', finish: 'Finish inspection',
    mirrors: 'Cockpit mirrors', pending: 'Mirrors to check', complete: 'All three mirrors checked.',
    'mirror-left': 'left', 'mirror-center': 'interior', 'mirror-right': 'right',
  },
}

export const cockpitGaze: Record<LessonLanguage, Record<Gaze, string>> = {
  fi: gazeLabels,
  sv: {
    forward: 'Framåt', left: 'Åt vänster', right: 'Åt höger', up: 'Uppåt', down: 'Nedåt',
    'mirror-left': 'Vänster sidospegel', 'mirror-center': 'Innerbackspegel', 'mirror-right': 'Höger sidospegel',
    'shoulder-left': 'Över vänster axel', 'shoulder-right': 'Över höger axel',
  },
  en: {
    forward: 'Ahead', left: 'Looking left', right: 'Looking right', up: 'Looking up', down: 'Looking down',
    'mirror-left': 'Left side mirror', 'mirror-center': 'Interior mirror', 'mirror-right': 'Right side mirror',
    'shoulder-left': 'Over the left shoulder', 'shoulder-right': 'Over the right shoulder',
  },
}
