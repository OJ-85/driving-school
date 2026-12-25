import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Alppila ja Vallila',
    sv: 'Alphyddan och Vallgård',
    en: 'Alppila and Vallila',
  },
  scene: {
    fi: 'Alppilan ja Vallilan kadut, raitiotiet, rakennukset ja puistot kolmiulotteisena: Mäkelänkatu, Sturenkatu, Teollisuuskatu ja Aleksis Kiven katu',
    sv: 'Gatorna, spårvägarna, byggnaderna och parkerna i Alphyddan och Vallgård i tre dimensioner: Backasgatan, Sturegatan, Industrigatan och Aleksis Kivis gata',
    en: 'Streets, tram lines, buildings and parks of Alppila and Vallila in three dimensions: Mäkelänkatu, Sturenkatu, Teollisuuskatu and Aleksis Kiven katu',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, kioskit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Sillat ja tunnelit näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, kiosker och andra små byggnader en våning, småhus två och övriga sex. Broar och tunnlar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, kiosks and other small buildings one storey, houses two, others six. Bridges and tunnels are shown flat.',
  },
  street: 'Sturenkatu',
  load: () => Promise.all([
    import('../../../data/osm/alppila-vallila-v1.json'),
    import('../../../data/osm/alppila-vallila-landscape-v1.json'),
    import('../../../data/osm/alppila-vallila-details-v1.json'),
    import('../../../data/osm/alppila-vallila-parts-v1.json'),
  ]),
} satisfies AreaView
