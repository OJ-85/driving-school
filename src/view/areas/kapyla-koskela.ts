import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Käpylä, Koskela ja Metsälä',
    sv: 'Kottby, Forsby och Krämertsskog',
    en: 'Käpylä, Koskela and Metsälä',
  },
  scene: {
    fi: 'Käpylän, Koskelan ja Metsälän kadut ja rakennukset sekä Tuusulanväylän ja Lahdenväylän alku kolmiulotteisena',
    sv: 'Gatorna och byggnaderna i Kottby, Forsby och Krämertsskog samt början av Tusbyleden och Lahtisleden i tre dimensioner',
    en: 'Streets and buildings of Käpylä, Koskela and Metsälä and the start of Tuusulanväylä and Lahdenväylä in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, kioskit ja muut pienet rakennukset yksi kerros, pientalot ja alle 300 m²:n rakennukset kaksi ja muut kuusi. Meri tulee OSM:n rantaviivasta. Sillat ja tunnelit näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, kiosker och andra små byggnader en våning, småhus och byggnader under 300 m² två och övriga sex. Havet kommer från OSM:s strandlinje. Broar och tunnlar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, kiosks and other small buildings one storey, houses and buildings under 300 m² two, others six. The sea comes from the OSM coastline. Bridges and tunnels are shown flat.',
  },
  street: 'Pohjolankatu',
  load: () => Promise.all([
    import('../../../data/osm/kapyla-koskela-v1.json'),
    import('../../../data/osm/kapyla-koskela-landscape-v1.json'),
    import('../../../data/osm/kapyla-koskela-details-v1.json'),
    import('../../../data/osm/kapyla-koskela-parts-v1.json'),
  ]),
} satisfies AreaView
