import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Eira ja Kaivopuiston ranta',
    sv: 'Eira och Brunnsparkens strand',
    en: 'Eira and the Kaivopuisto shore',
  },
  scene: {
    fi: 'Eiran, Kaivopuiston ja Hernesaaren ranta, rantakadut ja lähisaaret kolmiulotteisena',
    sv: 'Stränderna i Eira, Brunnsparken och Ärtholmen med strandgatorna och de närmaste öarna i tre dimensioner',
    en: 'The Eira, Kaivopuisto and Hernesaari shore with its seaside streets and nearest islands in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline.',
  },
  street: 'Merisatamanranta',
  load: () => Promise.all([
    import('../../../data/osm/eira-kaivopuisto-v1.json'),
    import('../../../data/osm/eira-kaivopuisto-landscape-v1.json'),
    import('../../../data/osm/eira-kaivopuisto-details-v1.json'),
    import('../../../data/osm/eira-kaivopuisto-parts-v1.json'),
  ]),
} satisfies AreaView
