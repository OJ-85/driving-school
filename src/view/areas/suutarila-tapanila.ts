import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Suutarila, Siltamäki ja Tapanila',
    sv: 'Skomakarböle, Brobacka och Mosabacka',
    en: 'Suutarila, Siltamäki and Tapanila',
  },
  scene: {
    fi: 'Suutarilan, Siltamäen ja Tapanilan kadut ja pientalot sekä Tuusulanväylän liittymät kolmiulotteisena',
    sv: 'Gatorna och småhusen i Skomakarböle, Brobacka och Mosabacka samt Tusbyledens anslutningar i tre dimensioner',
    en: 'The streets and houses of Suutarila, Siltamäki and Tapanila and the Tuusulanväylä junctions in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta: vajat ja autotallit yksi kerros, pientalot ja muut pienehköt rakennukset kaksi ja muut kuusi. Sillat ja eritasoliittymät näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek: förråd och garage en våning, småhus och andra mindre byggnader två och övriga sex. Broar och planskilda korsningar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the type and size of the building: sheds and garages one storey, houses and other smaller buildings two, others six. Bridges and interchanges are shown flat.',
  },
  street: 'Suutarilantie',
  load: () => Promise.all([
    import('../../../data/osm/suutarila-tapanila-v1.json'),
    import('../../../data/osm/suutarila-tapanila-landscape-v1.json'),
    import('../../../data/osm/suutarila-tapanila-details-v1.json'),
    import('../../../data/osm/suutarila-tapanila-parts-v1.json'),
  ]),
} satisfies AreaView
