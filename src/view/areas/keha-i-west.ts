import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kehä I Konalasta Hämeenlinnanväylälle',
    sv: 'Ring I från Kånala till Tavastehusleden',
    en: 'Kehä I from Konala to Hämeenlinnanväylä',
  },
  scene: {
    fi: 'Kehä I liittymineen Konalasta Hämeenlinnanväylän itäpuolelle sekä Kannelmäen, Lassilan ja Pirkkolan kadut ja rakennukset kolmiulotteisena',
    sv: 'Ring I med anslutningar från Kånala till östra sidan av Tavastehusleden samt gatorna och byggnaderna i Gamlas, Lassas och Britas i tre dimensioner',
    en: 'Kehä I with its junctions from Konala to east of Hämeenlinnanväylä and the streets and buildings of Kannelmäki, Lassila and Pirkkola in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Sillat, tunnelit ja eritasoliittymät näkyvät samassa tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Broar, tunnlar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type and size: sheds, garages and other small buildings one storey, houses two, others six. Bridges, tunnels and interchanges are shown flat.',
  },
  street: 'Kantelettarentie',
  load: () => Promise.all([
    import('../../../data/osm/keha-i-west-v1.json'),
    import('../../../data/osm/keha-i-west-landscape-v1.json'),
    import('../../../data/osm/keha-i-west-details-v1.json'),
    import('../../../data/osm/keha-i-west-parts-v1.json'),
  ]),
} satisfies AreaView
