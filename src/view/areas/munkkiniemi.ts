import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Munkkiniemi, Kuusisaari ja Lehtisaari',
    sv: 'Munksnäs, Granö och Lövö',
    en: 'Munkkiniemi, Kuusisaari and Lehtisaari',
  },
  scene: {
    fi: 'Munkkiniemen puistotie raitioteineen, Paciuksenkatu, Kuusisaaren ja Lehtisaaren sillat sekä meri kolmiulotteisena',
    sv: 'Munksnäs allé med spårväg, Paciusgatan, broarna till Granö och Lövö samt havet i tre dimensioner',
    en: 'Munkkiniemen puistotie with its tram line, Paciuksenkatu, the bridges to Kuusisaari and Lehtisaari, and the sea in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri ja saaret tulevat OSM:n rantaviivasta. Sillat, tunnelit ja eritasoliittymät näkyvät samassa tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet och öarna kommer från OSM:s strandlinje. Broar, tunnlar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type and size: sheds, garages and other small buildings one storey, houses two, others six. The sea and islands come from the OSM coastline. Bridges, tunnels and interchanges are shown flat.',
  },
  street: 'Munkkiniemen puistotie',
  load: () => Promise.all([
    import('../../../data/osm/munkkiniemi-v1.json'),
    import('../../../data/osm/munkkiniemi-landscape-v1.json'),
    import('../../../data/osm/munkkiniemi-details-v1.json'),
    import('../../../data/osm/munkkiniemi-parts-v1.json'),
  ]),
} satisfies AreaView
