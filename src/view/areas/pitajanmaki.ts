import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Pitäjänmäki ja Turunväylä',
    sv: 'Sockenbacka och Åboleden',
    en: 'Pitäjänmäki and Turunväylä',
  },
  scene: {
    fi: 'Pitäjänmäen yritysalue, Pitäjänmäentie, Turunväylän alku ja Munkkivuoren kerrostalot kolmiulotteisena',
    sv: 'Företagsområdet i Sockenbacka, Sockenbackavägen, början av Åboleden och höghusen i Munkshöjden i tre dimensioner',
    en: 'The Pitäjänmäki business area, Pitäjänmäentie, the start of Turunväylä and the blocks of flats of Munkkivuori in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Sillat, tunnelit ja eritasoliittymät näkyvät samassa tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Broar, tunnlar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type and size: sheds, garages and other small buildings one storey, houses two, others six. Bridges, tunnels and interchanges are shown flat.',
  },
  street: 'Pitäjänmäentie',
  load: () => Promise.all([
    import('../../../data/osm/pitajanmaki-v1.json'),
    import('../../../data/osm/pitajanmaki-landscape-v1.json'),
    import('../../../data/osm/pitajanmaki-details-v1.json'),
    import('../../../data/osm/pitajanmaki-parts-v1.json'),
  ]),
} satisfies AreaView
