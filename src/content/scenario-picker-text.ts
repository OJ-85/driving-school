import type { LessonLanguage } from './lesson-translations'

export const pickerText = {
  fi: {
    pack: 'Harjoitusvalikoima', all: 'Kaikki harjoitukset', filters: 'Suodata harjoituksia',
    topic: 'Aihe', area: 'Arvioitava osa-alue', choose: 'Valitse harjoitus',
    clear: 'Tyhjennä suodattimet', topics: 'Kaikki aiheet', areas: 'Kaikki osa-alueet',
    density: 'Liikennetiheys', traffic: { '':'Harjoituksen oletus', quiet:'Rauhallinen', busy:'Vilkas' },
    count: (n: number, total: number) => `Näytetään ${n}/${total} harjoitusta.`,
  },
  sv: {
    pack: 'Övningspaket', all: 'Alla övningar', filters: 'Filtrera övningar',
    topic: 'Ämne', area: 'Delområde som bedöms', choose: 'Välj övning',
    clear: 'Rensa filtren', topics: 'Alla ämnen', areas: 'Alla delområden',
    density: 'Trafiktäthet', traffic: { '':'Övningens standardval', quiet:'Lugn', busy:'Livlig' },
    count: (n: number, total: number) => `Visar ${n} av ${total} övningar.`,
  },
  en: {
    pack: 'Exercise collection', all: 'All exercises', filters: 'Filter exercises',
    topic: 'Topic', area: 'Assessment area', choose: 'Choose an exercise',
    clear: 'Clear filters', topics: 'All topics', areas: 'All areas',
    density: 'Traffic density', traffic: { '':'Exercise default', quiet:'Light', busy:'Heavy' },
    count: (n: number, total: number) => `Showing ${n} of ${total} exercises.`,
  },
}

const topics: Record<string, {sv:string, en:string}> = {
  Risteysharjoitus: { sv:'Korsningar', en:'Junctions' }, Bussipysäkki: { sv:'Busshållplatser', en:'Bus stops' },
  Kääntymisharjoitus: { sv:'Svängar', en:'Turning' }, Liikennevaloharjoitus: { sv:'Trafikljus', en:'Traffic lights' },
  Kaistanvaihto: { sv:'Körfältsbyte', en:'Lane changes' }, Pysäköinti: { sv:'Parkering', en:'Parking' },
  'Maantielle liittyminen': { sv:'Infart på landsväg', en:'Joining a rural road' }, Maantieharjoitus: { sv:'Landsvägskörning', en:'Rural driving' },
  'Pimeän ajon harjoitus': { sv:'Mörkerkörning', en:'Night driving' }, Eläinvaaraharjoitus: { sv:'Djur på vägen', en:'Animals on the road' },
  Suojatieharjoitus: { sv:'Övergångsställen', en:'Pedestrian crossings' }, Jarrutusharjoitus: { sv:'Bromsning', en:'Braking' },
  Väistöharjoitus: { sv:'Väjning för hinder', en:'Obstacle avoidance' }, Kaarreharjoitus: { sv:'Kurvkörning', en:'Cornering' },
}

export function topicLabel(topic: string, language: LessonLanguage) {
  return language === 'fi' ? topic : topics[topic]?.[language] ?? topic
}
