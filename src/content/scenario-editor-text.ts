import type { LessonLanguage } from './lesson-translations'
import type { AuthoredCrossing } from './authored-scenario'

export const editorWeather:Record<'sv'|'en',Record<AuthoredCrossing['conditions'],string>>={
  sv:{day:'Dagsljus',dusk:'Skymning',night:'Mörker','low-sun':'Lågt stående sol',fog:'Dimma',snowfall:'Snöfall',slush:'Vårslask',leaves:'Höstkväll med våta löv'},
  en:{day:'Daylight',dusk:'Dusk',night:'Darkness','low-sun':'Low sun',fog:'Fog',snowfall:'Snowfall',slush:'Spring slush',leaves:'Autumn evening with wet leaves'},
}
export const editorJunctionText={
  sv:{rain:'Sommar · regn och våt väg',snow:'Vinter · snötäckt väg',cross:'Korsande trafik',right:'Bil från höger',tram:'Spårvagn',ambulance:'Ambulans'},
  en:{rain:'Summer · rain and wet road',snow:'Winter · snow-covered road',cross:'Cross traffic',right:'Car from the right',tram:'Tram',ambulance:'Ambulance'},
}

// Field keys match the JSON format and the form. The Finnish labels are in index.html.
const englishFields={
  title:'Exercise name',brief:'Driving instructions',template:'Scenario',conditions:'Light and weather',
  carKmh:'Initial speed of your car (km/h)',walkerSpeed:'Pedestrian speed (m/s)',
  pavementOffset:'Pedestrian distance from the kerb (m)',
  oncomingDistanceM:'Initial distance to the oncoming car (m)',oncomingKmh:'Oncoming car speed (km/h)',
  walkerDistanceM:'Initial distance to the pedestrian (m)',animalDistanceM:'Initial distance to the animal along the road (m)',
  animalSpeed:'Animal speed across the road (m/s)',triggerDistanceM:'Distance from your car to the crossing point when the animal starts moving (m)',
  streetUserKmh:'Target speed of the other road user (km/h)',distancePastSignM:'Starting distance beyond the entry sign (m)',
  seed:'Traffic seed',density:'Cross traffic density',circulatingKmh:'Speed of the car in the roundabout (km/h)',
  entryGapM:'Distance from the circulating car to the Koivukatu entrance (m)',
  riderKmh:'Cycle track user speed (km/h)',riderDistanceM:'Distance to the start of the cycle crossing (m)',
  firstDistanceM:'Distance from the first oncoming car to the centre of the junction (m)',
  oncomingGapM:'Bumper-to-bumper gap between oncoming cars (m)',
  firstKmh:'First oncoming car speed (km/h)',secondKmh:'Second oncoming car speed (km/h)',initialArrow:'Initial arrow signal',
}
export type EditorField=keyof typeof englishFields
export const editorFields:Record<'sv'|'en',Record<EditorField,string>>={
  en:englishFields,
  sv:{
    title:'Övningens namn',brief:'Köranvisningar',template:'Scenario',conditions:'Ljus och väder',
    carKmh:'Din bils starthastighet (km/h)',walkerSpeed:'Fotgängarens hastighet (m/s)',
    pavementOffset:'Fotgängarens avstånd till kantstenen (m)',
    oncomingDistanceM:'Avstånd till den mötande bilen vid start (m)',oncomingKmh:'Den mötande bilens hastighet (km/h)',
    walkerDistanceM:'Avstånd till fotgängaren vid start (m)',animalDistanceM:'Avstånd längs vägen till djuret vid start (m)',
    animalSpeed:'Djurets hastighet över vägen (m/s)',triggerDistanceM:'Avstånd från din bil till korsningsstället när djuret börjar röra sig (m)',
    streetUserKmh:'Den andra trafikantens målhastighet (km/h)',distancePastSignM:'Startpunktens avstånd från märket där gatan börjar (m)',
    seed:'Slumptal för trafiken',density:'Mängd korsande trafik',circulatingKmh:'Hastighet för bilen i rondellen (km/h)',
    entryGapM:'Avstånd från bilen i rondellen till infarten från Koivukatu (m)',
    riderKmh:'Hastighet på cykelbanan (km/h)',riderDistanceM:'Avstånd till början av cykelbanans fortsättning (m)',
    firstDistanceM:'Avstånd från den första mötande bilen till korsningens mitt (m)',
    oncomingGapM:'Avstånd mellan de mötande bilarnas stötfångare (m)',
    firstKmh:'Första mötande bilens hastighet (km/h)',secondKmh:'Andra mötande bilens hastighet (km/h)',initialArrow:'Pilsignal vid start',
  },
}

export const editorText={
  fi:{
    title:'Skenaarioeditori',close:'Sulje',drive:'Testaa ajoa',edit:'Muokkaa skenaariota',save:'Tallenna JSON-tiedosto',upload:'Avaa skenaariotiedosto',
    groups:{crosswalk:'Suojatiet',junction:'Risteykset',roundabout:'Puistoympyrä',turns:'Kääntyminen Lehmustielle',night:'Metsätie',shared:'Piha-, kävely- ja pyöräkadut'},
    second:'Toinen poistumisliittymä',scripted:'Tilanteen alkuperäinen liikenne',
    opened:'Avattu',saved:'Skenaario ladattavissa selaimen latauksissa.',large:'Skenaariotiedosto on liian suuri.',json:'Tiedosto ei ole kelvollista JSONia.',
    unreadable:'Tiedostoa ei voitu lukea.',required:'Täytä tämä kenttä.',invalid:'Tarkista kentän arvo.',
    file:'Valitse harjoituksen JSON-tiedosto.',format:'Tämä skenaariotiedoston muoto ei ole tuettu.',labels:'Tarkista harjoituksen nimi ja ajo-ohje.',
    night:'Tarkista Metsätien tilanne.',street:'Tarkista katutyyppi.',turn:'Tarkista kääntymistilanne.',arrow:'Tarkista nuolivalon alkutila.',
    exit:'Tarkista kiertoliittymän poistumissuunta.',junction:'Tarkista risteystilanne.',density:'Liikennetiheys ei sovi tähän risteykseen.',
    seed:'Liikenteen siemenen tulee olla kokonaisluku.',crossing:'Tarkista suojatien tilanne ja keli.',
  },
  sv:{
    title:'Scenarioredigerare',close:'Stäng',drive:'Provkör',edit:'Redigera scenariot',save:'Spara JSON-fil',upload:'Öppna scenariofil',
    groups:{crosswalk:'Övergångsställen',junction:'Korsningar',roundabout:'Rondellen Puistoympyrä',turns:'Sväng in på Lehmustie',night:'Metsätie',shared:'Gårdsgator, gågator och cykelgator'},
    second:'Andra avfarten',scripted:'Scenariots ursprungliga trafik',
    opened:'Öppnat',saved:'Scenariot finns bland webbläsarens hämtade filer.',large:'Scenariofilen är för stor.',json:'Filen innehåller inte giltig JSON.',
    unreadable:'Det gick inte att läsa filen.',required:'Fyll i det här fältet.',invalid:'Kontrollera värdet i fältet.',
    file:'Välj övningens JSON-fil.',format:'Scenariofilens format stöds inte.',labels:'Kontrollera övningens namn och köranvisningar.',
    night:'Kontrollera scenariot på Metsätie.',street:'Kontrollera gatutypen.',turn:'Kontrollera svängsituationen.',arrow:'Kontrollera pilsignalen vid start.',
    exit:'Kontrollera avfarten från rondellen.',junction:'Kontrollera korsningssituationen.',density:'Trafikmängden passar inte för den här korsningen.',
    seed:'Slumptalet för trafiken ska vara ett heltal.',crossing:'Kontrollera scenariot vid övergångsstället och vädret.',
  },
  en:{
    title:'Scenario editor',close:'Close',drive:'Test drive',edit:'Edit scenario',save:'Save JSON file',upload:'Open scenario file',
    groups:{crosswalk:'Pedestrian crossings',junction:'Junctions',roundabout:'Puistoympyrä roundabout',turns:'Turning onto Lehmustie',night:'Metsätie',shared:'Residential shared streets, pedestrian streets and bicycle streets'},
    second:'Second exit',scripted:'Original scenario traffic',
    opened:'Opened',saved:'Find the scenario in your browser downloads.',large:'The scenario file is too large.',json:'The file is not valid JSON.',
    unreadable:'Could not read the file.',required:'Fill in this field.',invalid:'Check the value in this field.',
    file:'Choose the exercise JSON file.',format:'This scenario file format is unsupported.',labels:'Check the exercise name and driving instructions.',
    night:'Check the Metsätie scenario.',street:'Check the street type.',turn:'Check the turn scenario.',arrow:'Check the initial arrow signal.',
    exit:'Check the roundabout exit.',junction:'Check the junction scenario.',density:'This traffic density is unavailable at this junction.',
    seed:'The traffic seed must be a whole number.',crossing:'Check the crossing scenario and weather.',
  },
}

export function editorRange(language:LessonLanguage,label:string,min:number,max:number) {
  const number=(n:number)=>n.toLocaleString(language,{useGrouping:false,maximumFractionDigits:8})
  const bounds=number(min)+'–'+number(max)
  return label+' · '+({fi:'Sallittu väli',sv:'Tillåtet intervall',en:'Allowed range'}[language])+' '+bounds+'.'
}
