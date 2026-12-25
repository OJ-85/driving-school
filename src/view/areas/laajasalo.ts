import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Laajasalo ja Kruunuvuorenranta',
    sv: 'Degerö och Kronbergsstranden',
    en: 'Laajasalo and Kruunuvuorenranta',
  },
  scene: {
    fi: 'Laajasalon ja Kruunuvuorenrannan kadut, raitiotie, rakennukset ja rannat kolmiulotteisena',
    sv: 'Gatorna, spårvägen, byggnaderna och stränderna på Degerö och Kronbergsstranden i tre dimensioner',
    en: 'The streets, tram line, buildings and shores of Laajasalo and Kruunuvuorenranta in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri tulee OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, garages and other small buildings one storey, houses two, others six. The sea comes from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Koirasaarentie',
  load: () => Promise.all([
    import('../../../data/osm/laajasalo-v1.json'),
    import('../../../data/osm/laajasalo-landscape-v1.json'),
    import('../../../data/osm/laajasalo-details-v1.json'),
    import('../../../data/osm/laajasalo-parts-v1.json'),
  ]),
} satisfies AreaView
