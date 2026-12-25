import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Katajanokka ja sen satama',
    sv: 'Skatudden och dess hamn',
    en: 'Katajanokka and its harbour',
  },
  scene: {
    fi: 'Katajanokka, Katajanokan terminaali, Pohjoisranta ja Kruununhaan ranta kolmiulotteisena',
    sv: 'Skatudden, Skatuddsterminalen, Norra kajen och Kronohagens strand i tre dimensioner',
    en: 'Katajanokka, the Katajanokka ferry terminal, Pohjoisranta and the Kruununhaka shore in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline.',
  },
  street: 'Katajanokanlaituri',
  load: () => Promise.all([
    import('../../../data/osm/katajanokka-v1.json'),
    import('../../../data/osm/katajanokka-landscape-v1.json'),
    import('../../../data/osm/katajanokka-details-v1.json'),
    import('../../../data/osm/katajanokka-parts-v1.json'),
  ]),
} satisfies AreaView
