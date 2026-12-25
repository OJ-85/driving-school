import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Länsisatama, Jätkäsaari ja Länsiväylä',
    sv: 'Västra hamnen, Busholmen och Västerleden',
    en: 'Länsisatama, Jätkäsaari and Länsiväylä',
  },
  scene: {
    fi: 'Länsisataman, Jätkäsaaren ja Ruoholahden kadut, rakennukset, rannat ja Länsiväylä Lauttasaaren sillalle kolmiulotteisena',
    sv: 'Gatorna, byggnaderna, stränderna i Västra hamnen, Busholmen och Gräsviken och Västerleden till Drumsö bro i tre dimensioner',
    en: 'Streets, buildings and shores of Länsisatama, Jätkäsaari and Ruoholahti and Länsiväylä to the Lauttasaari bridge in three dimensions',
  },
  note: {
    fi: 'Meri ja laiturit tulevat OSM:n rantaviivasta, rakennusten korkeudet OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet ovat kuusi kerrosta. Laiturin reunan korkeus ja sillat ovat mallinnusratkaisuja.',
    sv: 'Havet och kajerna kommer från OSM:s strandlinje, byggnadshöjderna från OSM:s uppgifter om våningar och höjd, och saknade höjder är sex våningar. Kajkantens höjd och broarna är modellval.',
    en: 'The sea and quays come from the OSM coastline, building heights from OSM storeys and heights; missing heights are six storeys. Quay edge height and bridges are modelling choices.',
  },
  street: 'Tyynenmerenkatu',
  load: () => Promise.all([
    import('../../../data/osm/lansisatama-v1.json'),
    import('../../../data/osm/lansisatama-landscape-v1.json'),
    import('../../../data/osm/lansisatama-details-v1.json'),
    import('../../../data/osm/lansisatama-parts-v1.json'),
  ]),
} satisfies AreaView
