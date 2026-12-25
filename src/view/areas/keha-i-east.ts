import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Kehä I Lahdenväylältä Myllypuroon',
    sv: 'Ring I från Lahtisleden till Kvarnbäcken',
    en: 'Kehä I from Lahdenväylä to Myllypuro',
  },
  scene: {
    fi: 'Kehä I Lahdenväylältä Myllypuroon sekä Kivikon, Kurkimäen ja Myllypuron kadut ja rakennukset kolmiulotteisena',
    sv: 'Ring I från Lahtisleden till Kvarnbäcken samt gatorna och byggnaderna i Stensböle, Tranbacka och Kvarnbäcken i tre dimensioner',
    en: 'Kehä I from Lahdenväylä to Myllypuro and the streets and buildings of Kivikko, Kurkimäki and Myllypuro in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta. Sillat ja alikulut näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek. Broar och underfarter visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights, and missing heights are estimated from the type and size of the building. Bridges and underpasses are shown flat.',
  },
  street: 'Myllypurontie',
  load: () => Promise.all([
    import('../../../data/osm/keha-i-east-v1.json'),
    import('../../../data/osm/keha-i-east-landscape-v1.json'),
    import('../../../data/osm/keha-i-east-details-v1.json'),
    import('../../../data/osm/keha-i-east-parts-v1.json'),
  ]),
} satisfies AreaView
