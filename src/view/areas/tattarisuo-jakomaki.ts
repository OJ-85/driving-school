import type { AreaView } from '../area-list'

export default {
  title: {
    fi: 'Tattarisuo ja Jakomäki',
    sv: 'Tattarmossen och Jakobacka',
    en: 'Tattarisuo and Jakomäki',
  },
  scene: {
    fi: 'Tattarisuon teollisuusalue, Jakomäki sekä Lahdenväylän ja Porvoonväylän haara kolmiulotteisena',
    sv: 'Tattarmossens industriområde, Jakobacka och förgreningen av Lahtisleden och Borgåleden i tre dimensioner',
    en: 'The Tattarisuo industrial area, Jakomäki and the fork of Lahdenväylä and Porvoonväylä in three dimensions',
  },
  note: {
    fi: 'Rakennusten korkeudet tulevat OSM:n kerros- ja korkeustiedoista, ja puuttuvat korkeudet arvioidaan rakennuksen tyypistä ja koosta. Sillat ja alikulut näkyvät tasossa.',
    sv: 'Byggnadshöjderna kommer från OSM:s uppgifter om våningar och höjd, och saknade höjder uppskattas utifrån byggnadens typ och storlek. Broar och underfarter visas i samma plan.',
    en: 'Building heights come from OSM storeys and heights, and missing heights are estimated from the type and size of the building. Bridges and underpasses are shown flat.',
  },
  street: 'Tattarikatu',
  load: () => Promise.all([
    import('../../../data/osm/tattarisuo-jakomaki-v1.json'),
    import('../../../data/osm/tattarisuo-jakomaki-landscape-v1.json'),
    import('../../../data/osm/tattarisuo-jakomaki-details-v1.json'),
    import('../../../data/osm/tattarisuo-jakomaki-parts-v1.json'),
  ]),
} satisfies AreaView
