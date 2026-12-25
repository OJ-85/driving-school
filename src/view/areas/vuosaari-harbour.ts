import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Vuosaaren satama',
    sv: 'Nordsjö hamn',
    en: 'Vuosaari harbour',
  },
  scene: {
    fi: 'Vuosaaren satama, Satamakaari ja Vuosaaren satamatie, kadut, laiturit ja rakennukset kolmiulotteisena',
    sv: 'Nordsjö hamn, Hamnbågen och Nordsjö hamnväg, med gator, kajer och byggnader i tre dimensioner',
    en: 'Vuosaari harbour, Satamakaari and Vuosaaren satamatie, with streets, quays and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstyp och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from building type and size: sheds, garages and other small buildings one storey, houses two, others six. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Seilorinkatu',
  load: () => Promise.all([
    import('../../../data/osm/vuosaari-harbour-v1.json'),
    import('../../../data/osm/vuosaari-harbour-landscape-v1.json'),
    import('../../../data/osm/vuosaari-harbour-details-v1.json'),
    import('../../../data/osm/vuosaari-harbour-parts-v1.json'),
  ]),
} satisfies AreaView
