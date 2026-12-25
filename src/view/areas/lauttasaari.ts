import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Lauttasaari ja Länsiväylä',
    sv: 'Drumsö och Västerleden',
    en: 'Lauttasaari and Länsiväylä',
  },
  scene: {
    fi: 'Lauttasaari, Länsiväylä liittymineen ja siltoineen sekä meri ja saaret kolmiulotteisena',
    sv: 'Drumsö, Västerleden med anslutningar och broar samt havet och öarna i tre dimensioner',
    en: 'Lauttasaari, Länsiväylä with its junctions and bridges, and the sea and islands in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri ja saaret tulevat OSM:n rantaviivasta. Sillat, tunnelit ja eritasoliittymät näkyvät samassa tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet och öarna kommer från OSM:s strandlinje. Broar, tunnlar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type and size: sheds, garages and other small buildings one storey, houses two, others six. The sea and islands come from the OSM coastline. Bridges, tunnels and interchanges are shown flat.',
  },
  street: 'Lauttasaarentie',
  load: () => Promise.all([
    import('../../../data/osm/lauttasaari-v1.json'),
    import('../../../data/osm/lauttasaari-landscape-v1.json'),
    import('../../../data/osm/lauttasaari-details-v1.json'),
    import('../../../data/osm/lauttasaari-parts-v1.json'),
  ]),
} satisfies AreaView
