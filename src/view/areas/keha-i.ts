import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kehä I Tuusulanväylältä Lahdenväylälle',
    sv: 'Ring I från Tusbyleden till Lahtisleden',
    en: 'Kehä I from Tuusulanväylä to Lahdenväylä',
  },
  scene: {
    fi: 'Kehä I liittymineen Tuusulanväylältä Lahdenväylälle sekä Maunulan, Pakilan, Malmin ja Pukinmäen kadut ja rakennukset kolmiulotteisena',
    sv: 'Ring I med anslutningar från Tusbyleden till Lahtisleden samt gatorna och byggnaderna i Månsas, Baggböle, Malm och Bocksbacka i tre dimensioner',
    en: 'Kehä I with its junctions from Tuusulanväylä to Lahdenväylä and the streets and buildings of Maunula, Pakila, Malmi and Pukinmäki in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat ja autotallit yksi kerros, pientalot kaksi ja muut kuusi. Eritasoliittymien sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd och garage en våning, småhus två och övriga sex. Broarna i planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds and garages one storey, houses two, others six. Interchange bridges are shown flat.',
  },
  street: 'Kehä I',
  load: () => Promise.all([
    import('../../../data/osm/keha-i-v1.json'),
    import('../../../data/osm/keha-i-landscape-v1.json'),
    import('../../../data/osm/keha-i-details-v1.json'),
    import('../../../data/osm/keha-i-parts-v1.json'),
  ]),
} satisfies AreaView
