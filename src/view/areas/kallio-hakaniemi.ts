import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kallio ja Hakaniemi',
    sv: 'Berghäll och Hagnäs',
    en: 'Kallio and Hakaniemi',
  },
  scene: {
    fi: 'Kallion ja Hakaniemen kadut, raitiotiet, rakennukset, puistot ja Hakaniemen ranta kolmiulotteisena',
    sv: 'Gatorna, spårvägarna, byggnaderna, parkerna och stranden i Berghäll och Hagnäs i tre dimensioner',
    en: 'Streets, tram lines, buildings, parks and the Hakaniemi shore of Kallio and Hakaniemi in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet ovat kuusi kerrosta. Meri ja laiturit tulevat OSM:n rantaviivasta.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder är sex våningar. Havet och kajerna kommer från OSM:s strandlinje.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys. The sea and quays come from the OSM coastline.',
  },
  street: 'Hämeentie',
  load: () => Promise.all([
    import('../../../data/osm/kallio-hakaniemi-v1.json'),
    import('../../../data/osm/kallio-hakaniemi-landscape-v1.json'),
    import('../../../data/osm/kallio-hakaniemi-details-v1.json'),
    import('../../../data/osm/kallio-hakaniemi-parts-v1.json'),
  ]),
} satisfies AreaView
