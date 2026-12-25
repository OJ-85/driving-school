import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Etu-Töölö ja Hietaniemi',
    sv: 'Främre Tölö och Sandudd',
    en: 'Etu-Töölö and Hietaniemi',
  },
  scene: {
    fi: 'Etu-Töölö ja Hietaniemi, Runeberginkatu, Mechelininkatu, raitiotiet ja rakennukset kolmiulotteisena',
    sv: 'Främre Tölö och Sandudd med Runebergsgatan, Mechelingatan, spårvägar och byggnader i tre dimensioner',
    en: 'Etu-Töölö and Hietaniemi with Runeberginkatu, Mechelininkatu, tram lines and buildings in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Runeberginkatu',
  load: () => Promise.all([
    import('../../../data/osm/etu-toolo-v1.json'),
    import('../../../data/osm/etu-toolo-landscape-v1.json'),
    import('../../../data/osm/etu-toolo-details-v1.json'),
    import('../../../data/osm/etu-toolo-parts-v1.json'),
  ]),
} satisfies AreaView
