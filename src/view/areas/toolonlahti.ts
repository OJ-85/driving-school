import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Töölönlahti ja Mannerheimintie',
    sv: 'Tölöviken och Mannerheimvägen',
    en: 'Töölönlahti and Mannerheimintie',
  },
  scene: {
    fi: 'Töölönlahti, Mannerheimintie Kiasmalta Oopperalle ja Eduskuntatalon seutu kolmiulotteisena',
    sv: 'Tölöviken, Mannerheimvägen från Kiasma till Operan och kvarteren kring Riksdagshuset i tre dimensioner',
    en: 'Töölönlahti, Mannerheimintie from Kiasma to the Opera and the streets around Parliament House in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista; puuttuvat korkeudet ovat kuusi kerrosta, mutta kioskit, katokset ja muut pienet rakennukset yksi. Meri ja laiturit tulevat OSM:n rantaviivasta. Sillat näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd; saknade höjder är sex våningar, men kiosker, skärmtak och andra små byggnader en våning. Havet och kajerna kommer från OSM:s strandlinje. Broarna visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are six storeys, but kiosks, canopies and other small buildings one. The sea and quays come from the OSM coastline. Bridges are shown flat.',
  },
  street: 'Mannerheimintie',
  load: () => Promise.all([
    import('../../../data/osm/toolonlahti-v1.json'),
    import('../../../data/osm/toolonlahti-landscape-v1.json'),
    import('../../../data/osm/toolonlahti-details-v1.json'),
    import('../../../data/osm/toolonlahti-parts-v1.json'),
  ]),
} satisfies AreaView
