import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kontula, Mellunmäki ja Vartioharju',
    sv: 'Gårdsbacka, Mellungsbacka och Botbyåsen',
    en: 'Kontula, Mellunmäki and Vartioharju',
  },
  scene: {
    fi: 'Kontula, Mellunmäki ja Vartioharju sekä Itäväylän loppu ja Kehä III:n alku, kadut ja rakennukset kolmiulotteisena',
    sv: 'Gårdsbacka, Mellungsbacka och Botbyåsen samt slutet av Österleden och början av Ring III, med gator och byggnader i tre dimensioner',
    en: 'Kontula, Mellunmäki and Vartioharju with the end of Itäväylä and the start of Kehä III, streets and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstyp och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from building type and size: sheds, garages and other small buildings one storey, houses two, others six. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Kontulantie',
  load: () => Promise.all([
    import('../../../data/osm/kontula-mellunmaki-v1.json'),
    import('../../../data/osm/kontula-mellunmaki-landscape-v1.json'),
    import('../../../data/osm/kontula-mellunmaki-details-v1.json'),
    import('../../../data/osm/kontula-mellunmaki-parts-v1.json'),
  ]),
} satisfies AreaView
