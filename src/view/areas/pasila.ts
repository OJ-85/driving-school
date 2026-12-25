import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Pasila ja Mall of Tripla',
    sv: 'Böle och Mall of Tripla',
    en: 'Pasila and Mall of Tripla',
  },
  scene: {
    fi: 'Pasilan kadut, raitiotiet, asemanseutu ja rakennukset kolmiulotteisena: Veturitie, Hakamäentie, Pasilansilta ja Ratapihantie',
    sv: 'Gatorna, spårvägarna, stationsområdet och byggnaderna i Böle i tre dimensioner: Lokvägen, Skogsbackavägen, Bölebron och Bangårdsvägen',
    en: 'Streets, tram lines, the station area and buildings of Pasila in three dimensions: Veturitie, Hakamäentie, Pasilansilta and Ratapihantie',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, kioskit ja muut pienet rakennukset yksi kerros, pientalot ja alle 300 m²:n rakennukset kaksi ja muut kuusi. Sillat ja tunnelit näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, kiosker och andra små byggnader en våning, småhus och byggnader under 300 m² två och övriga sex. Broar och tunnlar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, kiosks and other small buildings one storey, houses and buildings under 300 m² two, others six. Bridges and tunnels are shown flat.',
  },
  street: 'Ratamestarinkatu',
  load: () => Promise.all([
    import('../../../data/osm/pasila-v1.json'),
    import('../../../data/osm/pasila-landscape-v1.json'),
    import('../../../data/osm/pasila-details-v1.json'),
    import('../../../data/osm/pasila-parts-v1.json'),
  ]),
} satisfies AreaView
