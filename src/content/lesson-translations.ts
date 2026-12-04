import type { Lesson } from '../learning/lessons'

export type LessonLanguage = 'fi' | 'sv' | 'en'
type Overview = Pick<Lesson, 'title' | 'goal'>

// Lesson numbers identify the same syllabus entries in both the picker and saved progress.
const translations: Partial<Record<number, Record<'sv' | 'en', Overview>>> = {
  1: {
    sv: { title: 'Körställning och kontroll före start', goal: 'Gör förarplatsen klar inför avfärden.' },
    en: { title: 'Driving position and pre-drive checks', goal: 'Prepare the driver’s seat and cockpit before setting off.' },
  },
  2: {
    sv: { title: 'Starta och stanna', goal: 'Öva på att släppa bromsen och bedöma hur lång sträcka du behöver för att stanna.' },
    en: { title: 'Moving off and stopping', goal: 'Practise releasing the brake and judging how much space you need to stop.' },
  },
  3: {
    sv: { title: 'Styrning och körlinje', goal: 'Anpassa styrningen och farten när du byter riktning flera gånger i följd.' },
    en: { title: 'Steering and positioning', goal: 'Adjust your steering and speed through successive changes of direction.' },
  },
  4: {
    sv: { title: 'Backa in i en ruta', goal: 'Kontrollera utrymmet bakom bilen och håll rätt kurs när du backar.' },
    en: { title: 'Reversing into a bay', goal: 'Check the space behind the car and control its path as you reverse.' },
  },
  5: {
    sv: { title: 'Likvärdiga korsningar', goal: 'Bedöm när du kan köra genom en likvärdig korsning.' },
    en: { title: 'Equal-priority junctions', goal: 'Judge when you can cross a junction where the roads have equal priority.' },
  },
  6: {
    sv: { title: 'Övergångsställen och cykelbanans fortsättning', goal: 'Se efter gående även där sikten är skymd. Kontrollera när du svänger att cyklisten kan fortsätta obehindrat.' },
    en: { title: 'Pedestrian crossings and cycle track crossings', goal: 'Look for pedestrians even where your view is blocked. When turning, make sure the cyclist can continue unhindered.' },
  },
  7: {
    sv: { title: 'Väjningsplikt och stoppmärke', goal: 'Känn igen när du har väjningsplikt, välj en säker lucka och stanna vid stopplinjen när du kommer till ett stoppmärke.' },
    en: { title: 'Give way and stop signs', goal: 'Recognise when you must give way, choose a safe gap and stop at the stop line when you reach a stop sign.' },
  },
  8: {
    sv: { title: 'Cirkulationsplats', goal: 'Välj en säker lucka när du kör in. Hitta den andra utfarten och ge tecken i rätt tid.' },
    en: { title: 'Roundabouts', goal: 'Choose a safe gap to enter the roundabout. Identify the second exit and signal in time.' },
  },
  9: {
    sv: { title: 'Trafikljus och placering före sväng', goal: 'Hitta signalen för din färdriktning, bedöm om du kan stanna och placera bilen för en vänstersväng.' },
    en: { title: 'Traffic lights and positioning for a turn', goal: 'Identify the light for your direction, judge whether you can stop and position the car for a left turn.' },
  },
  10: {
    sv: { title: 'Körfältsbyte i centrum', goal: 'Se efter trafik i körfältet bredvid, ge tecken och välj en lucka där du kan byta körfält.' },
    en: { title: 'Changing lanes in the city centre', goal: 'Check traffic in the next lane, signal and time your lane change for a safe gap.' },
  },
  11: {
    sv: { title: 'Bussar och hållplatser', goal: 'Förutse vad bussen ska göra och anpassa farten när den kör in till eller ut från hållplatsen.' },
    en: { title: 'Buses and bus stops', goal: 'Anticipate what the bus will do and adjust your speed as it pulls into or leaves the stop.' },
  },
  12: {
    sv: { title: 'Parkering i centrum', goal: 'Parkera i en rak ruta och i en snedställd ruta. Backa också in i en ficka längs gatan.' },
    en: { title: 'City centre parking', goal: 'Park in a perpendicular bay and an angled bay, then reverse into a parallel space at the kerb.' },
  },
  13: {
    sv: { title: 'Kör ut på landsväg', goal: 'Bedöm trafikens hastighet på landsvägen, välj en säker lucka och sväng in i ditt körfält.' },
    en: { title: 'Joining a rural road', goal: 'Judge the speed of traffic on the main road, choose a safe gap and turn into your lane.' },
  },
  14: {
    sv: { title: 'Omkörning och möte', goal: 'Håll säkerhetsavståndet och avgör när du kan köra om. Lämna utrymme för både mötande trafik och fordonet du kör om.' },
    en: { title: 'Overtaking and meeting oncoming traffic', goal: 'Keep a safe following distance and identify a safe opportunity to overtake. Leave room for both oncoming traffic and the vehicle you pass.' },
  },
  15: {
    sv: { title: 'Självständig körning med vägvisning', goal: 'Läs vägvisningen längs landsvägen och hitta själv till det angivna resmålet.' },
    en: { title: 'Following direction signs independently', goal: 'Read the direction signs on the rural road and find your own way to the given destination.' },
  },
  16: {
    sv: { title: 'Motorvägskörning', goal: 'Välj en lucka när du kör in på motorvägen, håll säkerhetsavståndet och följ vägvisningen till avfarten.' },
    en: { title: 'Motorway driving', goal: 'Choose a gap to join the motorway, keep a safe following distance and follow the sign to your exit.' },
  },
  17: {
    sv: { title: 'Undanmanöver och kurvtagning på halt underlag', goal: 'Anpassa farten innan du styr. Väj för hindret på snö och håll bilen mellan kantlinjerna i den isiga kurvan.' },
    en: { title: 'Avoiding an obstacle and cornering on slippery roads', goal: 'Adjust your speed before steering. Avoid the obstacle on snow and stay between the edge lines on the icy bend.' },
  },
  18: {
    sv: { title: 'Att se i skymning och mörker', goal: 'Håll uppsikt över kanterna av övergångsstället i skymningen. På den obelysta landsvägen ska du växla mellan hel- och halvljus och markera när du ser en gående på vägrenen.' },
    en: { title: 'Seeing in twilight and darkness', goal: 'Watch both ends of the crossing at dusk. On the unlit country road, switch between main beam and dipped headlights and indicate when you spot the pedestrian on the shoulder.' },
  },
  19: {
    sv: { title: 'Skymd sikt vid ett övergångsställe och en korsning', goal: 'Identifiera vad som skymmer sikten när du närmar dig. Välj var du stannar och varifrån du kan se förbi hindret.' },
    en: { title: 'Obstructed views at a crossing and a junction', goal: 'Identify what blocks your view as you approach. Choose where to stop and where to look from so you can see beyond the obstruction.' },
  },
  20: {
    sv: { title: 'Hur hastighet och väggrepp påverkar stoppsträckan', goal: 'Bromsa på samma sätt varje gång. Jämför i återkopplingen den sträcka du körde innan du bromsade med själva bromssträckan.' },
    en: { title: 'How speed and grip affect stopping distance', goal: 'Brake the same way on each run. Use the feedback to compare the distance travelled before braking with the braking distance itself.' },
  },
}

export function lessonOverview(lesson: Lesson, language: LessonLanguage): Overview {
  return language === 'fi' ? lesson : translations[lesson.number]?.[language] ?? lesson
}
