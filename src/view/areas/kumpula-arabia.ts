import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kumpula, Toukola ja Arabianranta',
    sv: 'Gumtäkt, Majstad och Arabiastranden',
    en: 'Kumpula, Toukola and Arabianranta',
  },
  scene: {
    fi: 'Kumpulan, Toukolan ja Arabianrannan kadut, raitiotiet, rakennukset ja ranta kolmiulotteisena: Hämeentie, Kustaa Vaasan tie, Hermannin rantatie ja Arabiankatu',
    sv: 'Gatorna, spårvägarna, byggnaderna och stranden i Gumtäkt, Majstad och Arabiastranden i tre dimensioner: Tavastvägen, Gustav Vasas väg, Hermanstads strandväg och Arabiagatan',
    en: 'Streets, tram lines, buildings and the shore of Kumpula, Toukola and Arabianranta in three dimensions: Hämeentie, Kustaa Vaasan tie, Hermannin rantatie and Arabiankatu',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, kioskit ja muut pienet rakennukset yksi kerros, pientalot ja alle 300 m²:n rakennukset kaksi ja muut kuusi. Meri tulee OSM:n rantaviivasta. Sillat ja tunnelit näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, kiosker och andra små byggnader en våning, småhus och byggnader under 300 m² två och övriga sex. Havet kommer från OSM:s strandlinje. Broar och tunnlar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, kiosks and other small buildings one storey, houses and buildings under 300 m² two, others six. The sea comes from the OSM coastline. Bridges and tunnels are shown flat.',
  },
  street: 'Arabiankatu',
  load: () => Promise.all([
    import('../../../data/osm/kumpula-arabia-v1.json'),
    import('../../../data/osm/kumpula-arabia-landscape-v1.json'),
    import('../../../data/osm/kumpula-arabia-details-v1.json'),
    import('../../../data/osm/kumpula-arabia-parts-v1.json'),
  ]),
} satisfies AreaView
