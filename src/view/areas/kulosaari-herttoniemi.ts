import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kulosaari, Herttoniemi ja Itäväylä',
    sv: 'Brändö, Hertonäs och Österleden',
    en: 'Kulosaari, Herttoniemi and Itäväylä',
  },
  scene: {
    fi: 'Itäväylä liittymineen Kulosaaresta Herttoniemeen sekä Kulosaaren, Herttoniemenrannan ja Herttoniemen kadut, rakennukset ja rannat kolmiulotteisena',
    sv: 'Österleden med anslutningar från Brändö till Hertonäs samt gatorna, byggnaderna och stränderna i Brändö, Hertonäs strand och Hertonäs i tre dimensioner',
    en: 'Itäväylä with its slip roads from Kulosaari to Herttoniemi and the streets, buildings and shores of Kulosaari, Herttoniemenranta and Herttoniemi in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri tulee OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, garages and other small buildings one storey, houses two, others six. The sea comes from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Hiihtomäentie',
  load: () => Promise.all([
    import('../../../data/osm/kulosaari-herttoniemi-v1.json'),
    import('../../../data/osm/kulosaari-herttoniemi-landscape-v1.json'),
    import('../../../data/osm/kulosaari-herttoniemi-details-v1.json'),
    import('../../../data/osm/kulosaari-herttoniemi-parts-v1.json'),
  ]),
} satisfies AreaView
