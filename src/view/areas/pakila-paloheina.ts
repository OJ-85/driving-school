import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Pakila ja Paloheinä',
    sv: 'Baggböle och Svedängen',
    en: 'Pakila and Paloheinä',
  },
  scene: {
    fi: 'Pakilan, Paloheinän ja Torpparinmäen kadut ja pientalot sekä Tuusulanväylä kolmiulotteisena',
    sv: 'Gatorna och småhusen i Baggböle, Svedängen och Torparbacken samt Tusbyleden i tre dimensioner',
    en: 'The streets and houses of Pakila, Paloheinä and Torpparinmäki and Tuusulanväylä in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta: vajat ja autotallit yksi kerros, pientalot ja muut pienehköt rakennukset kaksi ja muut kuusi. Sillat ja eritasoliittymät näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd och garage en våning, småhus och andra mindre byggnader två och övriga sex. Broar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the type and size of the building: sheds and garages one storey, houses and other smaller buildings two, others six. Bridges and interchanges are shown flat.',
  },
  street: 'Pakilantie',
  load: () => Promise.all([
    import('../../../data/osm/pakila-paloheina-v1.json'),
    import('../../../data/osm/pakila-paloheina-landscape-v1.json'),
    import('../../../data/osm/pakila-paloheina-details-v1.json'),
    import('../../../data/osm/pakila-paloheina-parts-v1.json'),
  ]),
} satisfies AreaView
