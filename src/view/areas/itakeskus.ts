import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Itäkeskus ja Puotinharju',
    sv: 'Östra centrum och Botbyhöjden',
    en: 'Itäkeskus and Puotinharju',
  },
  scene: {
    fi: 'Itäväylän ja Kehä I:n risteys, Itäkeskuksen kauppakeskus sekä Puotinharjun ja Roihupellon kadut ja rakennukset kolmiulotteisena',
    sv: 'Korsningen mellan Österleden och Ring I, köpcentret i Östra centrum samt gatorna och byggnaderna i Botbyhöjden och Kasåkern i tre dimensioner',
    en: 'The junction of Itäväylä and Kehä I, the Itäkeskus shopping centre and the streets and buildings of Puotinharju and Roihupelto in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, autotallit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, garage och andra små byggnader en våning, småhus två och övriga sex. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, garages and other small buildings one storey, houses two, others six. Bridges are shown flat.',
  },
  street: 'Turunlinnantie',
  load: () => Promise.all([
    import('../../../data/osm/itakeskus-v1.json'),
    import('../../../data/osm/itakeskus-landscape-v1.json'),
    import('../../../data/osm/itakeskus-details-v1.json'),
    import('../../../data/osm/itakeskus-parts-v1.json'),
  ]),
} satisfies AreaView
