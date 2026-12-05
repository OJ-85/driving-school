import { animalNames } from '../sim/night-road'

export const nightDrivingText = {
  fi: {
    names:animalNames, dusk:'Kesä · hämärä', night:'Kesä · pimeä',
    duskScene:'Metsätie hämärässä', nightScene:'Valaisematon Metsätie', other:'Vastaantuleva auto',
    watch:(spot:string, beam:string) => `Tarkkaile tietä ja pientareita. Ilmoita eläinhavainto (${spot}). Vaihda ajovaloja (${beam}).`,
    slow:(name:string) => name+' havaittu. Hidasta ja jätä eläimelle tilaa.',
    continue:(name:string) => name+' ohitti ajolinjasi. Jatka, kun tie on vapaa.',
    success:'Turvallinen eläinkohtaaminen',
    noSighting:'Ajosta puuttuu eläinhavainto.', sighting:(name:string,time:string) => name+' havaittu ajassa '+time+'.',
    review:'Vertaa uusinnassa havaintoasi, jarrutustasi ja eläimen liikettä.',
    brake:'Ensimmäinen jarrutus', spotted:(name:string) => name+' havaittu',
    moved:(name:string) => name+' lähti liikkeelle', cleared:(name:string) => name+' ohitti ajolinjan',
  },
  sv: {
    names:{moose:'Älgen',deer:'Hjorten',reindeer:'Renen'}, dusk:'Sommar · skymning', night:'Sommar · mörker',
    duskScene:'Metsätie i skymningen', nightScene:'Obelysta Metsätie', other:'Mötande bil',
    watch:(spot:string, beam:string) => `Håll uppsikt över vägen och båda vägrenarna. Markera när du ser djuret (${spot}). Växla mellan hel- och halvljus (${beam}).`,
    slow:(name:string) => name+' har upptäckts. Sänk farten och ge djuret utrymme.',
    continue:(name:string) => name+' har passerat din körlinje. Fortsätt när vägen är fri.',
    success:'Säkert möte med djuret',
    noSighting:'Ingen djurobservation registrerades.', sighting:(name:string,time:string) => name+' upptäcktes vid '+time+'.',
    review:'Jämför i reprisen när du upptäckte djuret och när du bromsade med när djuret började röra sig.',
    brake:'Första inbromsningen', spotted:(name:string) => name+' upptäcktes',
    moved:(name:string) => name+' började röra sig', cleared:(name:string) => name+' passerade körlinjen',
  },
  en: {
    names:{moose:'Moose',deer:'Deer',reindeer:'Reindeer'}, dusk:'Summer · dusk', night:'Summer · dark',
    duskScene:'Metsätie at dusk', nightScene:'Unlit Metsätie', other:'Oncoming car',
    watch:(spot:string, beam:string) => `Watch the road and both verges. Mark the animal when you see it (${spot}). Switch between main beam and dipped headlights (${beam}).`,
    slow:(name:string) => name+' spotted. Slow down and give the animal room.',
    continue:(name:string) => name+' has cleared your path. Continue when the road is clear.',
    success:'Animal passed safely',
    noSighting:'No animal sighting was recorded.', sighting:(name:string,time:string) => name+' spotted at '+time+'.',
    review:'Use the replay to compare when you spotted the animal, when you braked and when the animal moved.',
    brake:'First braking input', spotted:(name:string) => name+' spotted',
    moved:(name:string) => name+' started moving', cleared:(name:string) => name+' cleared the driving line',
  },
}

export const wildlifeStrengths = {
  sv: {
    moose:'Du upptäckte älgen och passerade platsen där den korsade vägen på ett säkert sätt.',
    deer:'Du upptäckte hjorten och lät den korsa din körlinje.',
    reindeer:'Du upptäckte renen och gav den utrymme att lämna vägen.',
  },
  en: {
    moose:'You spotted the moose and safely passed the place where it crossed.',
    deer:'You spotted the deer and gave it room to cross your path.',
    reindeer:'You spotted the reindeer and gave it room to leave the road.',
  },
}
