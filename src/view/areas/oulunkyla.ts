import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Oulunkylä, Maunula ja Patola',
    sv: 'Åggelby, Månsas och Dammen',
    en: 'Oulunkylä, Maunula and Patola',
  },
  scene: {
    fi: 'Oulunkylä, Maunula, Patola ja Veräjämäki, kadut, pikaraitiotie ja rakennukset kolmiulotteisena',
    sv: 'Åggelby, Månsas, Dammen och Grindbacka, med gator, snabbspårväg och byggnader i tre dimensioner',
    en: 'Oulunkylä, Maunula, Patola and Veräjämäki, with streets, light rail and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta. Sillat ja alikulut näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek. Broar och underfarter visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights, and missing heights are estimated from the type and size of the building. Bridges and underpasses are shown flat.',
  },
  street: 'Käskynhaltijantie',
  load: () => Promise.all([
    import('../../../data/osm/oulunkyla-v1.json'),
    import('../../../data/osm/oulunkyla-landscape-v1.json'),
    import('../../../data/osm/oulunkyla-details-v1.json'),
    import('../../../data/osm/oulunkyla-parts-v1.json'),
  ]),
} satisfies AreaView
