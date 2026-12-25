import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Vuosaaren keskusta ja Aurinkolahti',
    sv: 'Nordsjö centrum och Solvik',
    en: 'Vuosaari centre and Aurinkolahti',
  },
  scene: {
    fi: 'Vuosaaren keskusta, Vuotie ja Aurinkolahti, kadut, puistot, ranta ja rakennukset kolmiulotteisena',
    sv: 'Nordsjö centrum, Norvägen och Solvik, med gator, parker, strand och byggnader i tre dimensioner',
    en: 'Vuosaari centre, Vuotie and Aurinkolahti, with streets, parks, shore and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstyp och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from building type and size: sheds, garages and other small buildings one storey, houses two, others six. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Leikosaarentie',
  load: () => Promise.all([
    import('../../../data/osm/vuosaari-v1.json'),
    import('../../../data/osm/vuosaari-landscape-v1.json'),
    import('../../../data/osm/vuosaari-details-v1.json'),
    import('../../../data/osm/vuosaari-parts-v1.json'),
  ]),
} satisfies AreaView
