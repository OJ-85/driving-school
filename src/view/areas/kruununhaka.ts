import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kruununhaan ranta ja Tervasaari',
    sv: 'Kronohagens strand och Tjärholmen',
    en: 'Kruununhaka shore and Tervasaari',
  },
  scene: {
    fi: 'Kruununhaan ranta, Pohjoisranta, Siltavuorenranta ja Tervasaari kolmiulotteisena',
    sv: 'Kronohagens strand, Norra kajen, Brobergskajen och Tjärholmen i tre dimensioner',
    en: 'The Kruununhaka shore with Pohjoisranta, Siltavuorenranta and Tervasaari in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Pohjoisranta',
  load: () => Promise.all([
    import('../../../data/osm/kruununhaka-v1.json'),
    import('../../../data/osm/kruununhaka-landscape-v1.json'),
    import('../../../data/osm/kruununhaka-details-v1.json'),
    import('../../../data/osm/kruununhaka-parts-v1.json'),
  ]),
} satisfies AreaView
