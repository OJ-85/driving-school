import { gazeLabels, type Gaze } from '../sim/observation'
import type { LessonLanguage } from './lesson-translations'

export const visibilityText = {
  fi:{
    wiperLog:'Katsehavainnot ja pyyhkimet', wipersStarted:'Pyyhkimet päälle',
    frontControl:'Etusumuvalot päälle / pois', rearControl:'Takasumuvalo päälle / pois',
    demisterControl:'Huurteenpoisto päälle / pois', demisterButton:'tai mittariston Huurteenpoisto-painike.',
    wiperControl:'Pyyhkimet päälle / pois', wipersOn:'Pyyhkimet päällä', wipersOff:'Pyyhkimet pois', grip:'Pito loppuu',
    misted:'Lasit huurussa', edges:'Tien reunat näkyvät', clear:'Lasit kirkkaat',
    fogHelp:(front:string,rear:string)=>`Etusumuvalot (${front}) valaisevat tien reunoja auton lähellä. Takasumuvalo (${rear}) näkyy taaksepäin.`,
  },
  sv:{
    wiperLog:'Observationer och vindrutetorkare', wipersStarted:'Torkare på',
    frontControl:'Slå på eller av dimstrålkastarna', rearControl:'Slå på eller av dimbakljuset',
    demisterControl:'Slå på eller av avimningen', demisterButton:'eller knappen Avimning på instrumentpanelen.',
    wiperControl:'Slå på eller av vindrutetorkarna', wipersOn:'Torkare på', wipersOff:'Torkare av', grip:'Greppet släpper',
    misted:'Rutorna är immiga', edges:'Vägkanterna syns', clear:'Rutorna är klara',
    fogHelp:(front:string,rear:string)=>`Dimstrålkastarna (${front}) lyser upp vägkanterna nära bilen. Dimbakljuset (${rear}) syns bakifrån.`,
  },
  en:{
    wiperLog:'Observations and wipers', wipersStarted:'Wipers on',
    frontControl:'Switch front fog lights on or off', rearControl:'Switch the rear fog light on or off',
    demisterControl:'Switch the demister on or off', demisterButton:'or the Demister button on the dashboard.',
    wiperControl:'Switch windscreen wipers on or off', wipersOn:'Wipers on', wipersOff:'Wipers off', grip:'Losing grip',
    misted:'Windows misted', edges:'Road edges visible', clear:'Windows clear',
    fogHelp:(front:string,rear:string)=>`The front fog lights (${front}) light up the road edges close to the car. The rear fog light (${rear}) is visible from behind.`,
  },
}

export const manualControlText = {
  fi:{
    title:'Kytkin ja vaihde', pedal:'Kytkinpoljin (% painettuna)', first:'Ykkönen', second:'Kakkonen', third:'Kolmonen',
    neutral:'Vapaa', restart:'Käynnistä moottori', running:'Moottori käy', changes:'Vaiheet', grade:'Nousu', rollback:'Suurin vierintä',
    shiftKeys:'Kakkonen / kolmonen', manualKeys:'Kytkin pohjaan / nosto · vapaa / ykkönen · käynnistys',
    help:'Kytkin jää valitsemaasi asentoon. Pidä nostonäppäintä painettuna tai säädä poljinta liukusäätimellä.',
  },
  sv:{
    title:'Koppling och växel', pedal:'Kopplingspedal (% nedtryckt)', first:'Ettan', second:'Tvåan', third:'Trean',
    neutral:'Friläge', restart:'Starta motorn', running:'Motorn är i gång', changes:'Steg', grade:'Lutning', rollback:'Längsta rullning bakåt',
    shiftKeys:'Tvåan / trean', manualKeys:'Koppling ned / upp · friläge / ettan · starta motorn',
    help:'Kopplingen stannar i det läge du väljer. Håll ned tangenten för att släppa upp den eller justera pedalen med skjutreglaget.',
  },
  en:{
    title:'Clutch and gear', pedal:'Clutch pedal (% pressed)', first:'First gear', second:'Second gear', third:'Third gear',
    neutral:'Neutral', restart:'Start engine', running:'Engine running', changes:'Steps', grade:'Gradient', rollback:'Maximum rollback',
    shiftKeys:'Second / third gear', manualKeys:'Press / raise clutch · neutral / first gear · start engine',
    help:'The clutch stays where you set it. Hold the clutch lift key to raise it or adjust the pedal with the slider.',
  },
}

export const koivulaRampLabel = {fi:'Koivulan ramppi',sv:'Ramp till Koivula',en:'Koivula exit ramp'}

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
    first:'Säädä istuin ennen kuin tarkistat peilit.',ready:'Ohjaamon tarkistukset tehty.',
    reset:'Istuinkorkeus muuttui. Tarkista peilit uudelleen uudesta ajoasennosta.',
    title: 'Lähtötarkastus', seat: 'Istuinkorkeus', 'seat-low': 'Matala', 'seat-middle': 'Keski', 'seat-high': 'Korkea',
    door: 'Sulje ovi', closed: 'Ovi suljettu', belt: 'Kiinnitä vyö', fastened: 'Vyö kiinnitetty', finish: 'Päätä tarkastus',
    mirrors: 'Ohjaamon peilit', pending: 'Tarkistettavat peilit', complete: 'Kaikki kolme peiliä tarkistettu.',
    'mirror-left': 'vasen', 'mirror-center': 'keskimmäinen', 'mirror-right': 'oikea',
  },
  sv: {
    first:'Ställ in sätet innan du kontrollerar speglarna.',ready:'Förarplatsen är kontrollerad.',
    reset:'Sitthöjden ändrades. Kontrollera speglarna igen från den nya körställningen.',
    title: 'Kontroll före start', seat: 'Sitthöjd', 'seat-low': 'Låg', 'seat-middle': 'Mellan', 'seat-high': 'Hög',
    door: 'Stäng dörren', closed: 'Dörren stängd', belt: 'Spänn fast bältet', fastened: 'Bältet fastspänt', finish: 'Avsluta kontrollen',
    mirrors: 'Bilens speglar', pending: 'Speglar kvar att kontrollera', complete: 'Alla tre speglar kontrollerade.',
    'mirror-left': 'vänster', 'mirror-center': 'innerbackspegel', 'mirror-right': 'höger',
  },
  en: {
    first:'Adjust the seat before checking the mirrors.',ready:'Cabin checks complete.',
    reset:'The seat height changed. Check the mirrors again from the new driving position.',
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
