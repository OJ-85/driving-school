import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Malmi ja Tapaninvainio',
    sv: 'Malm och Staffansslätten',
    en: 'Malmi and Tapaninvainio',
  },
  scene: {
    fi: 'Malmin keskusta, Tapaninvainio ja pääradan alikulku, kadut ja rakennukset kolmiulotteisena',
    sv: 'Malms centrum, Staffansslätten och underfarten under stambanan, med gator och byggnader i tre dimensioner',
    en: 'Malmi centre, Tapaninvainio and the underpass below the main railway, with streets and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta. Sillat ja alikulut näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek. Broar och underfarter visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights, and missing heights are estimated from the type and size of the building. Bridges and underpasses are shown flat.',
  },
  street: 'Malmin kauppatie',
  load: () => Promise.all([
    import('../../../data/osm/malmi-v1.json'),
    import('../../../data/osm/malmi-landscape-v1.json'),
    import('../../../data/osm/malmi-details-v1.json'),
    import('../../../data/osm/malmi-parts-v1.json'),
  ]),
} satisfies AreaView
