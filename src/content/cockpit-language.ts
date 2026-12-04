import { gazeLabels, type Gaze } from '../sim/observation'
import type { LessonLanguage } from './lesson-translations'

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
