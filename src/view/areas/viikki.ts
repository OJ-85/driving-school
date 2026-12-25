import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Viikki, Pihlajamäki ja Viikinranta',
    sv: 'Vik, Rönnbacka och Viksstranden',
    en: 'Viikki, Pihlajamäki and Viikinranta',
  },
  scene: {
    fi: 'Viikki, Latokartano, Pihlajamäki, Viikinranta ja Lahdenväylä, kadut, pikaraitiotie ja rakennukset kolmiulotteisena',
    sv: 'Vik, Ladugården, Rönnbacka, Viksstranden och Lahtisleden, med gator, snabbspårväg och byggnader i tre dimensioner',
    en: 'Viikki, Latokartano, Pihlajamäki, Viikinranta and Lahdenväylä, with streets, light rail and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta. Sillat ja alikulut näkyvät tasossa. Meri tulee OSM:n rantaviivasta.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek. Broar och underfarter visas i samma plan. Havet kommer från OSM:s strandlinje.',
    en: 'Building heights come from OSM storeys and heights, and missing heights are estimated from the type and size of the building. Bridges and underpasses are shown flat. The sea comes from the OSM coastline.',
  },
  street: 'Latokartanonkaari',
  load: () => Promise.all([
    import('../../../data/osm/viikki-v1.json'),
    import('../../../data/osm/viikki-landscape-v1.json'),
    import('../../../data/osm/viikki-details-v1.json'),
    import('../../../data/osm/viikki-parts-v1.json'),
  ]),
} satisfies AreaView
