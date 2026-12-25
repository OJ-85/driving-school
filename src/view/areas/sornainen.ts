import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Sörnäinen, Kalasatama ja Itäväylä',
    sv: 'Sörnäs, Fiskehamnen och Österleden',
    en: 'Sörnäinen, Kalasatama and Itäväylä',
  },
  scene: {
    fi: 'Sörnäinen, Kalasatama ja Itäväylän alku Kulosaaren sillalle, kadut, raitiotiet ja rakennukset kolmiulotteisena',
    sv: 'Sörnäs, Fiskehamnen och början av Österleden till Brändö bro, med gator, spårvägar och byggnader i tre dimensioner',
    en: 'Sörnäinen, Kalasatama and the start of Itäväylä to the Kulosaari bridge, with streets, tram lines and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Kalasatamankatu',
  load: () => Promise.all([
    import('../../../data/osm/sornainen-v1.json'),
    import('../../../data/osm/sornainen-landscape-v1.json'),
    import('../../../data/osm/sornainen-details-v1.json'),
    import('../../../data/osm/sornainen-parts-v1.json'),
  ]),
} satisfies AreaView
