import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Malminkartano ja Hakuninmaa',
    sv: 'Malmgård och Håkansåker',
    en: 'Malminkartano and Hakuninmaa',
  },
  scene: {
    fi: 'Malminkartanon, Hakuninmaan ja Kuninkaantammen kadut ja rakennukset sekä Hämeenlinnanväylä kaupungin rajalle kolmiulotteisena',
    sv: 'Gatorna och byggnaderna i Malmgård, Håkansåker och Kungseken samt Tavastehusleden till stadsgränsen i tre dimensioner',
    en: 'The streets and buildings of Malminkartano, Hakuninmaa and Kuninkaantammi and Hämeenlinnanväylä up to the city border in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Sillat, tunnelit ja eritasoliittymät näkyvät samassa tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Broar, tunnlar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type and size: sheds, garages and other small buildings one storey, houses two, others six. Bridges, tunnels and interchanges are shown flat.',
  },
  street: 'Vanha Kaarelantie',
  load: () => Promise.all([
    import('../../../data/osm/malminkartano-hakuninmaa-v1.json'),
    import('../../../data/osm/malminkartano-hakuninmaa-landscape-v1.json'),
    import('../../../data/osm/malminkartano-hakuninmaa-details-v1.json'),
    import('../../../data/osm/malminkartano-hakuninmaa-parts-v1.json'),
  ]),
} satisfies AreaView
