import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Ruskeasuo ja Haaga',
    sv: 'Brunakärr och Haga',
    en: 'Ruskeasuo and Haaga',
  },
  scene: {
    fi: 'Haagan liikenneympyrä, Mannerheimintie, Vihdintie, Hakamäentie ja Hämeenlinnanväylän alku sekä Ruskeasuon ja Haagan rakennukset kolmiulotteisena',
    sv: 'Haga rondell, Mannerheimvägen, Vichtisvägen, Skogsbackavägen och början av Tavastehusleden samt byggnaderna i Brunakärr och Haga i tre dimensioner',
    en: 'The Haaga roundabout, Mannerheimintie, Vihdintie, Hakamäentie and the start of Hämeenlinnanväylä with the buildings of Ruskeasuo and Haaga in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä ja koosta: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Sillat, tunnelit ja eritasoliittymät näkyvät samassa tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Broar, tunnlar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type and size: sheds, garages and other small buildings one storey, houses two, others six. Bridges, tunnels and interchanges are shown flat.',
  },
  street: 'Haagan liikenneympyrä',
  load: () => Promise.all([
    import('../../../data/osm/ruskeasuo-haaga-v1.json'),
    import('../../../data/osm/ruskeasuo-haaga-landscape-v1.json'),
    import('../../../data/osm/ruskeasuo-haaga-details-v1.json'),
    import('../../../data/osm/ruskeasuo-haaga-parts-v1.json'),
  ]),
} satisfies AreaView
