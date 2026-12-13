import type { LessonLanguage } from './lesson-translations'

export const pickerText = {
  fi: {
    winterDry:'Talvi · aurattu kuiva tie',motorwayTraffic:'Moottoritien liikenne',
    mainRoadTraffic:'Maantien liikenne',
    environment:'Ympäristö',conditions:'Olosuhteet',summerDry:'Kesä · kuiva tie',oncoming:'Vastaantuleva liikenne',cyclist:'Pyöräilijä',scooter:'Sähköpotkulautailija',
    pack: 'Harjoitusvalikoima', all: 'Kaikki harjoitukset', filters: 'Suodata harjoituksia',
    mode:'Harjoittelutapa', solo:'Skenaariot', guided:'Opetuspolku', tools:'Teoria ja työkalut', restart:'Aloita alusta',
    touch:'Ajaminen vaatii näppäimistön, peliohjaimen tai rattiohjaimen. Kosketusnäytöllä voit harjoitella teoriaa, liikennemerkkejä ja riskiklippejä Skenaariot-näkymän Teoria ja työkalut -valikosta.',
    next:'Seuraava harjoitus', paused:'Harjoitus tauolla',
    resumeHelp:'Jatka samasta kohdasta, kun olet valmis.',
    finnishOnly:'',
    topic: 'Aihe', area: 'Arvioitava osa-alue', choose: 'Valitse harjoitus',
    clear: 'Tyhjennä suodattimet', topics: 'Kaikki aiheet', areas: 'Kaikki osa-alueet',
    density: 'Liikennetiheys', traffic: { '':'Harjoituksen oletus', quiet:'Rauhallinen', busy:'Vilkas' },
    count: (n: number, total: number) => `Näytetään ${n}/${total} harjoitusta.`,
  },
  sv: {
    winterDry:'Vinter · plogad, torr väg',motorwayTraffic:'Motorvägstrafik',
    mainRoadTraffic:'Trafik på landsvägen',
    environment:'Miljö',conditions:'Förhållanden',summerDry:'Sommar · torr väg',oncoming:'Mötande trafik',cyclist:'Cyklist',scooter:'Elsparkcyklist',
    pack: 'Övningspaket', all: 'Alla övningar', filters: 'Filtrera övningar',
    mode:'Övningsform', solo:'Scenarier', guided:'Lektionsplan', tools:'Teori och verktyg', restart:'Börja om',
    touch:'Körning kräver tangentbord, handkontroll eller ratt. På pekskärm kan du öva teori, vägmärken och riskklipp via menyn Teori och verktyg under Scenarier.',
    next:'Nästa övning', paused:'Övningen är pausad',
    resumeHelp:'Fortsätt där du slutade när du är redo.',
    finnishOnly:'Körinstruktionerna och responsen i den här övningen finns bara på finska.',
    topic: 'Ämne', area: 'Delområde som bedöms', choose: 'Välj övning',
    clear: 'Rensa filtren', topics: 'Alla ämnen', areas: 'Alla delområden',
    density: 'Trafiktäthet', traffic: { '':'Övningens standardval', quiet:'Lugn', busy:'Livlig' },
    count: (n: number, total: number) => `Visar ${n} av ${total} övningar.`,
  },
  en: {
    winterDry:'Winter · ploughed, dry road',motorwayTraffic:'Motorway traffic',
    mainRoadTraffic:'Main road traffic',
    environment:'Environment',conditions:'Conditions',summerDry:'Summer · dry road',oncoming:'Oncoming traffic',cyclist:'Cyclist',scooter:'E-scooter rider',
    pack: 'Exercise collection', all: 'All exercises', filters: 'Filter exercises',
    mode:'Practice mode', solo:'Scenarios', guided:'Learning path', tools:'Theory and tools', restart:'Start over',
    touch:'Driving needs a keyboard, gamepad or steering wheel. On a touch screen you can practise theory, road signs and hazard clips from the Theory and tools menu under Scenarios.',
    next:'Next exercise', paused:'Practice drive paused',
    resumeHelp:'Resume from the same point when you are ready.',
    finnishOnly:'Driving cues and feedback in this exercise are in Finnish only.',
    topic: 'Topic', area: 'Assessment area', choose: 'Choose an exercise',
    clear: 'Clear filters', topics: 'All topics', areas: 'All areas',
    density: 'Traffic density', traffic: { '':'Exercise default', quiet:'Light', busy:'Heavy' },
    count: (n: number, total: number) => `Showing ${n} of ${total} exercises.`,
  },
}

const topics: Record<string, {sv:string, en:string}> = {
  Nopeusharjoitus: { sv:'Hastighet', en:'Speed control' }, Käsittelyharjoitus: { sv:'Fordonsmanövrering', en:'Vehicle handling' },
  Kiertoliittymäharjoitus: { sv:'Cirkulationsplatser', en:'Roundabouts' }, Kohtaamisharjoitus: { sv:'Mötande trafik', en:'Meeting oncoming traffic' },
  Liikkeellelähtö: { sv:'Start från vägkanten', en:'Moving off' }, Kelirikkoharjoitus: { sv:'Tjällossning', en:'Thaw damage' },
  'Ennakoiva ajo': { sv:'Förutseende körning', en:'Anticipatory driving' }, Maantieajo: { sv:'Körning på landsväg', en:'Driving on country roads' },
  Kiertotieharjoitus: { sv:'Omledning', en:'Diversions' }, 'Itsenäinen reittiajo': { sv:'Självständig ruttkörning', en:'Independent route driving' },
  Moottoritieharjoitus: { sv:'Motorvägskörning', en:'Motorways' }, Erityiskatu: { sv:'Särskilda gatutyper', en:'Special street types' },
  Tietyö: { sv:'Vägarbete', en:'Roadworks' }, Tasoristeys: { sv:'Plankorsningar', en:'Level crossings' },
  Vetoketju: { sv:'Sammanvävning', en:'Merging in turn' }, Poistumisharjoitus: { sv:'Stiga ur bilen', en:'Getting out of the car' },
  Risteysharjoitus: { sv:'Korsningar', en:'Junctions' }, Bussipysäkki: { sv:'Busshållplatser', en:'Bus stops' },
  Pyörätie: {sv:'Cykelbana', en:'Cycle path'},
  'Pyörätien jatke': {sv:'Cykelöverfart', en:'Cycle crossing'},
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
