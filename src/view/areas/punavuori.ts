import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Punavuori ja Hietalahti',
    sv: 'Rödbergen och Sandviken',
    en: 'Punavuori and Hietalahti',
  },
  scene: {
    fi: 'Punavuori, Hietalahti ja Bulevardi, kapeat kadut, raitiotiet ja rakennukset kolmiulotteisena',
    sv: 'Rödbergen, Sandviken och Bulevarden med smala gator, spårvägar och byggnader i tre dimensioner',
    en: 'Punavuori, Hietalahti and Bulevardi with their narrow streets, tram lines and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline.',
  },
  street: 'Bulevardi',
  load: () => Promise.all([
    import('../../../data/osm/punavuori-v1.json'),
    import('../../../data/osm/punavuori-landscape-v1.json'),
    import('../../../data/osm/punavuori-details-v1.json'),
    import('../../../data/osm/punavuori-parts-v1.json'),
  ]),
} satisfies AreaView
