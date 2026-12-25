import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Keskusta, Kauppatori ja Eteläsatama',
    sv: 'Centrum, Salutorget och Södra hamnen',
    en: 'City centre, Market Square and South Harbour',
  },
  scene: {
    fi: 'Helsingin keskusta Rautatientorilta Esplanadille, Kauppatorille ja Eteläsatamaan, sen kadut, raitiotiet ja rakennukset kolmiulotteisena',
    sv: 'Helsingfors centrum från Järnvägstorget till Esplanaden, Salutorget och Södra hamnen, med gator, spårvägar och byggnader i tre dimensioner',
    en: 'Central Helsinki from the Railway Square to the Esplanadi, the Market Square and the South Harbour, with its streets, tram lines and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline.',
  },
  street: 'Pohjoisesplanadi',
  load: () => Promise.all([
    import('../../../data/osm/keskusta-v1.json'),
    import('../../../data/osm/keskusta-landscape-v1.json'),
    import('../../../data/osm/keskusta-details-v1.json'),
    import('../../../data/osm/keskusta-parts-v1.json'),
  ]),
} satisfies AreaView
