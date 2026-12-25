import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Rastila, Puotila ja Vartiokylä',
    sv: 'Rastböle, Botby gård och Botby',
    en: 'Rastila, Puotila and Vartiokylä',
  },
  scene: {
    fi: 'Rastila, Puotila ja Vartiokylä sekä Vuosaaren silta, kadut, ranta ja rakennukset kolmiulotteisena',
    sv: 'Rastböle, Botby gård och Botby samt Nordsjö bro, med gator, strand och byggnader i tre dimensioner',
    en: 'Rastila, Puotila and Vartiokylä with the Vuosaari bridge, streets, shore and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstyp och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from building type and size: sheds, garages and other small buildings one storey, houses two, others six. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Meri-Rastilan tie',
  load: () => Promise.all([
    import('../../../data/osm/rastila-puotila-v1.json'),
    import('../../../data/osm/rastila-puotila-landscape-v1.json'),
    import('../../../data/osm/rastila-puotila-details-v1.json'),
    import('../../../data/osm/rastila-puotila-parts-v1.json'),
  ]),
} satisfies AreaView
