import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Roihuvuori, Tammisalo ja Marjaniemi',
    sv: 'Kasberget, Tammelund och Marudd',
    en: 'Roihuvuori, Tammisalo and Marjaniemi',
  },
  scene: {
    fi: 'Roihuvuoren, Tammisalon ja Marjaniemen asuinkadut, talot ja rannat kolmiulotteisena',
    sv: 'Bostadsgatorna, husen och stränderna i Kasberget, Tammelund och Marudd i tre dimensioner',
    en: 'The residential streets, houses and shores of Roihuvuori, Tammisalo and Marjaniemi in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri tulee OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, garages and other small buildings one storey, houses two, others six. The sea comes from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Roihuvuorentie',
  load: () => Promise.all([
    import('../../../data/osm/roihuvuori-marjaniemi-v1.json'),
    import('../../../data/osm/roihuvuori-marjaniemi-landscape-v1.json'),
    import('../../../data/osm/roihuvuori-marjaniemi-details-v1.json'),
    import('../../../data/osm/roihuvuori-marjaniemi-parts-v1.json'),
  ]),
} satisfies AreaView
