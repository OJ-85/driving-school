import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Puistola sekä Kehä III:n ja Lahdenväylän liittymä',
    sv: 'Parkstad samt korsningen mellan Ring III och Lahtisleden',
    en: 'Puistola and the Kehä III–Lahdenväylä interchange',
  },
  scene: {
    fi: 'Puistolan ja Tapulikaupungin kadut ja rakennukset sekä Kehä III:n ja Lahdenväylän eritasoliittymä kolmiulotteisena',
    sv: 'Gatorna och byggnaderna i Parkstad och Stapelstaden samt den planskilda korsningen mellan Ring III och Lahtisleden i tre dimensioner',
    en: 'The streets and buildings of Puistola and Tapulikaupunki and the interchange of Kehä III and Lahdenväylä in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta: vajat ja autotallit yksi kerros, pientalot ja muut pienehköt rakennukset kaksi ja muut kuusi. Sillat ja eritasoliittymät näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd och garage en våning, småhus och andra mindre byggnader två och övriga sex. Broar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the type and size of the building: sheds and garages one storey, houses and other smaller buildings two, others six. Bridges and interchanges are shown flat.',
  },
  street: 'Puistolantie',
  load: () => Promise.all([
    import('../../../data/osm/puistola-keha-iii-v1.json'),
    import('../../../data/osm/puistola-keha-iii-landscape-v1.json'),
    import('../../../data/osm/puistola-keha-iii-details-v1.json'),
    import('../../../data/osm/puistola-keha-iii-parts-v1.json'),
  ]),
} satisfies AreaView
