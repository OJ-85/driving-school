import type { Lesson } from '../learning/lessons'

export type LessonLanguage = 'fi' | 'sv' | 'en'
type Overview = Pick<Lesson, 'title' | 'goal' | 'summary'>

const areas: Record<string, {sv:string, en:string}> = {
  Harjoitusrata: { sv: 'Övningsbana', en: 'Practice course' },
  'Suljettu harjoitusrata': { sv:'Avstängd övningsbana', en:'Closed practice course' },
  'Koulun ympäristö': { sv: 'Skolområde', en: 'School area' },
  Asuntoalue: { sv: 'Bostadsområde', en: 'Residential area' },
  Taajama: { sv: 'Tätort', en: 'Built-up area' },
  Keskusta: { sv: 'Centrum', en: 'City centre' },
  Maantie: { sv: 'Landsväg', en: 'Rural road' },
  Moottoritie: { sv: 'Motorväg', en: 'Motorway' },
  'Liukas rata': { sv: 'Halkbana', en: 'Skid track' },
  'Pimeällä ajo': { sv: 'Mörkerkörning', en: 'Night driving' },
  'Vaaratilanteiden ennakointi': { sv: 'Förutse faror', en: 'Anticipating hazards' },
  Pysähtymismatkat: { sv: 'Stoppsträckor', en: 'Stopping distances' },
}

export function lessonArea(lesson: Pick<Lesson, 'area'>, language: LessonLanguage) {
  return language === 'fi' ? lesson.area : areas[lesson.area]?.[language] ?? lesson.area
}

// Lesson numbers identify the same syllabus entries in both the picker and saved progress.
const translations: Partial<Record<number, Record<'sv' | 'en', Overview>>> = {
  1: {
    sv: { title: 'Körställning och kontroll före start', goal: 'Gör förarplatsen klar inför avfärden.',
      summary: 'Du ställde in sätet, kontrollerade speglarna, stängde dörren och spände fast bältet.' },
    en: { title: 'Driving position and pre-drive checks', goal: 'Prepare the driver’s seat and cockpit before setting off.',
      summary: 'You adjusted the seat, checked the mirrors, closed the door and fastened your seat belt.' },
  },
  2: {
    sv: { title: 'Starta och stanna', goal: 'Öva på att släppa bromsen och bedöma hur lång sträcka du behöver för att stanna.',
      summary: 'Du körde i väg och stannade med hela bilen i målrutan.' },
    en: { title: 'Moving off and stopping', goal: 'Practise releasing the brake and judging how much space you need to stop.',
      summary: 'You moved off and stopped with the whole car inside the target bay.' },
  },
  3: {
    sv: { title: 'Styrning och körlinje', goal: 'Anpassa styrningen och farten när du byter riktning flera gånger i följd.',
      summary: 'Du styrde genom båda portarna och stannade med bilen rakt i rutan.' },
    en: { title: 'Steering and positioning', goal: 'Adjust your steering and speed through successive changes of direction.',
      summary: 'You steered through both gates and stopped squarely in the bay.' },
  },
  4: {
    sv: { title: 'Backa in i en ruta', goal: 'Kontrollera utrymmet bakom bilen och håll rätt kurs när du backar.',
      summary: 'Du kontrollerade utrymmet bakom bilen, backade in i den blå rutan och parkerade.' },
    en: { title: 'Reversing into a bay', goal: 'Check the space behind the car and control its path as you reverse.',
      summary: 'You checked the space behind you, reversed into the blue bay and parked.' },
  },
  5: {
    sv: { title: 'Likvärdiga korsningar', goal: 'Bedöm när du kan köra genom en likvärdig korsning.',
      summary: 'Du kontrollerade den tomma korsningen och passerade nästa korsning utan att hindra bilen från höger.' },
    en: { title: 'Equal-priority junctions', goal: 'Judge when you can cross a junction where the roads have equal priority.',
      summary: 'You checked the empty junction and crossed the next one without interfering with the vehicle approaching from the right.' },
  },
  6: {
    sv: { title: 'Övergångsställen och cykelbanans fortsättning', goal: 'Se efter gående även där sikten är skymd. Kontrollera när du svänger att cyklisten kan fortsätta obehindrat.',
      summary: 'Du gav den gående utrymme vid båda övergångsställena och såg efter cyklisten innan du svängde höger.' },
    en: { title: 'Pedestrian crossings and cycle track crossings', goal: 'Look for pedestrians even where your view is blocked. When turning, make sure the cyclist can continue unhindered.',
      summary: 'You gave the pedestrian room at both crossings and checked for the cyclist before turning right.' },
  },
  7: {
    sv: { title: 'Väjningsplikt och stoppmärke', goal: 'Känn igen när du har väjningsplikt, välj en säker lucka och stanna vid stopplinjen när du kommer till ett stoppmärke.',
      summary: 'Du valde en säker lucka vid väjningsmärket och stannade innan du passerade korsningen med stoppmärke.' },
    en: { title: 'Give way and stop signs', goal: 'Recognise when you must give way, choose a safe gap and stop at the stop line when you reach a stop sign.',
      summary: 'You chose a safe gap at the give way sign and stopped before crossing the junction with the stop sign.' },
  },
  8: {
    sv: { title: 'Cirkulationsplats', goal: 'Välj en säker lucka när du kör in. Hitta den andra utfarten och ge tecken i rätt tid.',
      summary: 'Du körde in i cirkulationsplatsen utan att hindra trafiken och visade din avsikt att köra ut före andra utfarten.' },
    en: { title: 'Roundabouts', goal: 'Choose a safe gap to enter the roundabout. Identify the second exit and signal in time.',
      summary: 'You entered the roundabout without impeding traffic and signalled your intention to leave before the second exit.' },
  },
  9: {
    sv: { title: 'Trafikljus och placering före sväng', goal: 'Hitta signalen för din färdriktning, bedöm om du kan stanna och placera bilen för en vänstersväng.',
      summary: 'Du stannade vid stopplinjen för rött, bedömde det växlande ljuset och svängde med pilsignalen in i höger körfält på Lehmustie.' },
    en: { title: 'Traffic lights and positioning for a turn', goal: 'Identify the light for your direction, judge whether you can stop and position the car for a left turn.',
      summary: 'You respected the stop line at the red light, assessed the changing signal and followed the arrow into the right lane on Lehmustie.' },
  },
  10: {
    sv: { title: 'Körfältsbyte i centrum', goal: 'Se efter trafik i körfältet bredvid, ge tecken och välj en lucka där du kan byta körfält.',
      summary: 'Du bytte körfält åt båda hållen. Vid varje byte kontrollerade du spegeln och döda vinkeln på den sidan och lät bilen bredvid fortsätta obehindrat.' },
    en: { title: 'Changing lanes in the city centre', goal: 'Check traffic in the next lane, signal and time your lane change for a safe gap.',
      summary: 'You changed lanes in both directions. Each time you checked the mirror and blind spot on that side and let the adjacent car continue unhindered.' },
  },
  11: {
    sv: { title: 'Bussar och hållplatser', goal: 'Förutse vad bussen ska göra och anpassa farten när den kör in till eller ut från hållplatsen.',
      summary: 'Du höll avstånd till bussen som körde in till hållplatsen och gav bussen som blinkade ut utrymme att ansluta till trafiken.' },
    en: { title: 'Buses and bus stops', goal: 'Anticipate what the bus will do and adjust your speed as it pulls into or leaves the stop.',
      summary: 'You kept your distance from the bus pulling in and gave the signalling bus room to rejoin traffic.' },
  },
  12: {
    sv: { title: 'Parkering i centrum', goal: 'Parkera i en rak ruta och i en snedställd ruta. Backa också in i en ficka längs gatan.',
      summary: 'Du parkerade på tre olika slags platser och kontrollerade utrymmet bakåt innan du backade in i parkeringsfickan.' },
    en: { title: 'City centre parking', goal: 'Park in a perpendicular bay and an angled bay, then reverse into a parallel space at the kerb.',
      summary: 'You parked in three different types of space and checked behind you before reversing into the parallel space.' },
  },
  13: {
    sv: { title: 'Kör ut på landsväg', goal: 'Bedöm trafikens hastighet på landsvägen, välj en säker lucka och sväng in i ditt körfält.',
      summary: 'Du körde ut på en landsväg med 80 km/h åt båda hållen och anpassade körningen till den övriga trafiken.' },
    en: { title: 'Joining a rural road', goal: 'Judge the speed of traffic on the main road, choose a safe gap and turn into your lane.',
      summary: 'You joined the 80 km/h road in both directions and adjusted your driving to the traffic.' },
  },
  14: {
    sv: { title: 'Omkörning och möte', goal: 'Håll säkerhetsavståndet och avgör när du kan köra om. Lämna utrymme för både mötande trafik och fordonet du kör om.',
      summary: 'Du mötte trafik i ditt eget körfält och körde om en långsammare bil på en fri vägsträcka.' },
    en: { title: 'Overtaking and meeting oncoming traffic', goal: 'Keep a safe following distance and identify a safe opportunity to overtake. Leave room for both oncoming traffic and the vehicle you pass.',
      summary: 'You stayed in your lane when meeting traffic and overtook a slower car on a clear stretch of road.' },
  },
  15: {
    sv: { title: 'Självständig körning med vägvisning', goal: 'Läs vägvisningen längs landsvägen och hitta själv till det angivna resmålet.',
      summary: 'Du hittade till Koskela och Rantala med hjälp av vägvisningen längs Järvitie.' },
    en: { title: 'Following direction signs independently', goal: 'Read the direction signs on the rural road and find your own way to the given destination.',
      summary: 'You found Koskela and Rantala by following the direction signs along Järvitie.' },
  },
  16: {
    sv: { title: 'Motorvägskörning', goal: 'Välj en lucka när du kör in på motorvägen, håll säkerhetsavståndet och följ vägvisningen till avfarten.',
      summary: 'Du körde in på Rantaväylä och tog avfarten mot Koivula.' },
    en: { title: 'Motorway driving', goal: 'Choose a gap to join the motorway, keep a safe following distance and follow the sign to your exit.',
      summary: 'You joined Rantaväylä and took the Koivula exit ramp.' },
  },
  17: {
    sv: { title: 'Undanmanöver och kurvtagning på halt underlag', goal: 'Anpassa farten innan du styr. Väj för hindret på snö och håll bilen mellan kantlinjerna i den isiga kurvan.',
      summary: 'Du återgick till din körlinje efter undanmanövern och klarade den isiga kurvan. I reprisen ser du var du började styra och vilken fart du hade inför kurvan.' },
    en: { title: 'Avoiding an obstacle and cornering on slippery roads', goal: 'Adjust your speed before steering. Avoid the obstacle on snow and stay between the edge lines on the icy bend.',
      summary: 'You returned to your original path after avoiding the obstacle and completed the icy bend. The replay shows where you started steering and your speed on approach.' },
  },
  18: {
    sv: { title: 'Att se i skymning och mörker', goal: 'Håll uppsikt över kanterna av övergångsstället i skymningen. På den obelysta landsvägen ska du växla mellan hel- och halvljus och markera när du ser en gående på vägrenen.',
      summary: 'Du gav den gående utrymme i skymningen och upptäckte personen på vägrenen utan att blända den mötande föraren.' },
    en: { title: 'Seeing in twilight and darkness', goal: 'Watch both ends of the crossing at dusk. On the unlit country road, switch between main beam and dipped headlights and indicate when you spot the pedestrian on the shoulder.',
      summary: 'You gave the pedestrian room at dusk and spotted the person on the shoulder without dazzling the oncoming driver.' },
  },
  19: {
    sv: { title: 'Skymd sikt vid ett övergångsställe och en korsning', goal: 'Identifiera vad som skymmer sikten när du närmar dig. Välj var du stannar och varifrån du kan se förbi hindret.',
      summary: 'Du stannade jämsides med skåpbilen och kontrollerade sidogatan som skymdes av snövallen innan du korsade den.' },
    en: { title: 'Obstructed views at a crossing and a junction', goal: 'Identify what blocks your view as you approach. Choose where to stop and where to look from so you can see beyond the obstruction.',
      summary: 'You stopped alongside the van and checked the side street hidden by the snowbank before crossing.' },
  },
  20: {
    sv: { title: 'Hur hastighet och väggrepp påverkar stoppsträckan', goal: 'Bromsa på samma sätt varje gång. Jämför i återkopplingen den sträcka du körde innan du bromsade med själva bromssträckan.',
      summary: 'Du bromsade på torr asfalt och på is från båda starthastigheterna. Jämför dina stoppsträckor i tabellen över dina framsteg.' },
    en: { title: 'How speed and grip affect stopping distance', goal: 'Brake the same way on each run. Use the feedback to compare the distance travelled before braking with the braking distance itself.',
      summary: 'You braked on dry asphalt and on ice from both starting speeds. Compare your stopping distances in the table in your progress view.' },
  },
}

export function lessonOverview(lesson: Lesson, language: LessonLanguage): Overview {
  return language === 'fi' ? lesson : translations[lesson.number]?.[language] ?? lesson
}
