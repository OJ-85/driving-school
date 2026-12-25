import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Taka-Töölö ja Meilahti',
    sv: 'Bortre Tölö och Mejlans',
    en: 'Taka-Töölö and Meilahti',
  },
  scene: {
    fi: 'Taka-Töölön ja Meilahden kadut, raitiotiet, sairaala-alue, puistot ja ranta kolmiulotteisena: Mannerheimintie, Nordenskiöldinkatu, Topeliuksenkatu ja Paciuksenkatu',
    sv: 'Gatorna, spårvägarna, sjukhusområdet, parkerna och stranden i Bortre Tölö och Mejlans i tre dimensioner: Mannerheimvägen, Nordenskiöldsgatan, Topeliusgatan och Paciusgatan',
    en: 'Streets, tram lines, the hospital area, parks and the shore of Taka-Töölö and Meilahti in three dimensions: Mannerheimintie, Nordenskiöldinkatu, Topeliuksenkatu and Paciuksenkatu',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennustyypistä: vajat, kioskit ja muut pienet rakennukset yksi kerros, pientalot kaksi ja muut kuusi. Meri tulee OSM:n rantaviivasta. Sillat ja tunnelit näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadstypen: förråd, kiosker och andra små byggnader en våning, småhus två och övriga sex. Havet kommer från OSM:s strandlinje. Broar och tunnlar visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights; missing heights are estimated from the building type: sheds, kiosks and other small buildings one storey, houses two, others six. The sea comes from the OSM coastline. Bridges and tunnels are shown flat.',
  },
  street: 'Topeliuksenkatu',
  load: () => Promise.all([
    import('../../../data/osm/taka-toolo-meilahti-v1.json'),
    import('../../../data/osm/taka-toolo-meilahti-landscape-v1.json'),
    import('../../../data/osm/taka-toolo-meilahti-details-v1.json'),
    import('../../../data/osm/taka-toolo-meilahti-parts-v1.json'),
  ]),
} satisfies AreaView
