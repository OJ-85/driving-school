import type { LessonLanguage } from './lesson-translations'

export interface GuidedTask { id: string, title: string, brief: string }
type TaskText = Pick<GuidedTask, 'title' | 'brief'>

const translations: Partial<Record<string, Record<'sv' | 'en', TaskText>>> = {
  'course-technical-inspection': {
    sv:{title:'Teknisk kontroll av bilen', brief:'Gör förarplatsen klar och kontrollera däck, strålkastare, kylvätska och varningslampa. Avgör utifrån dina observationer om bilen kan köras.'},
    en:{title:'Vehicle condition check', brief:'Prepare the cockpit and check the tyres, headlights, coolant and warning light. Use your observations to decide whether the car is fit to drive.'},
  },
  'koivula-tram-crossing': {
    sv: { title: 'Spårvagn från vänster', brief: 'Fortsätt rakt fram på Koivukatu över spåren på Lehmustie. Håll uppsikt över spårvagnen från vänster och välj en lucka där hela bilen hinner över utan att hindra den.' },
    en: { title: 'Tram approaching from the left', brief: 'Continue straight along Koivukatu across the tracks on Lehmustie. Watch the tram approaching from the left. Choose a gap that lets your whole car clear the tracks without holding up the tram.' },
  },
  'koivula-scooter-turn': {
    sv: { title: 'Elsparkcyklist på cykelbanans fortsättning', brief: 'Sväng höger från Koivukatu till Lehmustie. En elsparkcyklist närmar sig bakifrån till höger på cykelbanan. Kontrollera spegeln och döda vinkeln och låt cyklisten fortsätta rakt fram.' },
    en: { title: 'E-scooter rider at a cycle crossing', brief: 'Turn right from Koivukatu onto Lehmustie. An e-scooter rider is approaching from behind on the cycle path to your right. Check your mirror and blind spot and let the rider continue straight.' },
  },
  'koivula-emergency-crossing': {
    sv: { title: 'Utryckningsfordon i korsningen', brief: 'Fortsätt rakt fram på Koivukatu. Lyssna efter sirenen och kontrollera sidogatorna. Ge ambulansen fri väg och vänta på en säker lucka innan du korsar vägen.' },
    en: { title: 'Emergency vehicle at the junction', brief: 'Drive straight ahead on Koivukatu. Listen for the siren and check the side streets. Make room for the ambulance and check that you have a clear gap before crossing.' },
  },
  'peltotie-sudden-stop': {
    sv: { title: 'Bilen framför bromsar plötsligt', brief: 'Följ den blå bilen på Peltotie. Håll tillräckligt avstånd för att hinna reagera om farten ändras. Fortsätt i ditt körfält när trafiken börjar röra sig igen.' },
    en: { title: 'The car ahead brakes suddenly', brief: 'Follow the blue car on Peltotie. Leave enough distance to react when its speed changes. Stay in your lane when traffic starts moving again.' },
  },
  'metsatie-moose': {
    sv: { title: 'Älg på landsvägen i skymningen', brief: 'Kör längs Metsätie i skymningen. Håll uppsikt över vägkanterna, markera när du ser djuret och anpassa farten så att du hinner stanna.' },
    en: { title: 'Moose on a rural road at dusk', brief: 'Drive along Metsätie at dusk. Watch the verges, mark the animal sighting and adjust your speed so that you can stop if necessary.' },
  },
  'metsatie-deer': {
    sv:{title:'Hjort på vänstra vägrenen',brief:'Håll också uppsikt över vägens vänstra kant. Markera när du upptäcker djuret och ge hjorten utrymme att korsa vägen.'},
    en:{title:'Deer on the left verge',brief:'Watch the left edge of the road as well. Mark your animal sighting and give the deer room to cross.'},
  },
  'metsatie-reindeer': {
    sv: { title: 'Ren i körfältet', brief: 'En ren står på vägen. Markera när du ser den, sakta in i god tid och vänta tills din väg är fri.' },
    en: { title: 'Reindeer in the lane', brief: 'A reindeer is standing in the road. Mark the sighting, slow down early and wait until your path is clear.' },
  },
  'koivula-pedestrian-cold-start': {
    sv: { title: 'Immiga rutor en vintermorgon', brief: 'Bilen står stilla på Koivukatu med imma på vindrutan och sidorutorna. Rikta varm luft mot rutorna och vänta tills du ser vägen och övergångsställets kanter innan du kör iväg.' },
    en: { title: 'Misted windows on a winter morning', brief: 'Your car is stationary on Koivukatu. The windscreen and side windows are misted up. Direct warm air at the windows and wait until you can see the road and the edges of the crossing before moving off.' },
  },
  'koivula-pedestrian-snowfall': {
    sv: { title: 'Övergångsställe i snöfall', brief: 'Snön har täckt övergångsställets ränder. Hitta övergångsstället med hjälp av vägmärkena och ge dig tid att bromsa på snön när en gående närmar sig från höger.' },
    en: { title: 'Pedestrian crossing in snowfall', brief: 'Snow has covered the stripes. Use the crossing signs to locate the crossing and allow time to brake on the snowy road as a pedestrian approaches from the right.' },
  },
  'course-corner-ruts': {
    sv: { title: 'Kurvkörning i isiga hjulspår', brief: 'Två isiga hjulspår löper genom den snöiga kurvan. Anpassa farten före kurvan och håll bilen i körfältet. Greppet beror på var varje däck har kontakt med vägbanan.' },
    en: { title: 'Cornering in icy ruts', brief: 'Two icy wheel ruts run through the snowy bend. Adjust your entry speed and keep the car in its lane. Grip changes with the road surface under each tyre.' },
  },
  'koivula-departure': {
    sv: { title: 'Start från vägkanten', brief: 'Kör ut från parkeringsfickan till höger körfält på Koivukatu. Kontrollera spegeln och döda vinkeln till vänster, blinka vänster och välj en säker lucka. D är valt.' },
    en: { title: 'Moving off from the kerb', brief: 'Leave the parking bay and join the right lane on Koivukatu. Check the mirror and your left blind spot, signal left and choose a safe gap. Drive is selected.' },
  },
  'course-inspection': {
    sv: { title: 'Körställning och kontroll före start', brief: 'Stäng dörren, ställ in sitthöjden och spänn fast bältet. Kontrollera sedan vänster sidospegel, innerbackspegeln och höger sidospegel. Avsluta kontrollen när du är klar.' },
    en: { title: 'Driving position and pre-drive checks', brief: 'Close the door, adjust the seat height and fasten your seat belt. Then check the left mirror, interior mirror and right mirror. Finish the check when you are ready.' },
  },
  'course-start-stop': {
    sv: { title: 'Starta och stanna', brief: 'Håll bromsen nedtryckt och välj D. Kör i väg och stanna med hela bilen i den gula rutan.' },
    en: { title: 'Moving off and stopping', brief: 'Hold the brake down and select D. Move off and stop with the whole car inside the yellow bay.' },
  },
  'course-steering': {
    sv: { title: 'Styrning och körlinje', brief: 'Kör genom den vänstra konporten och sedan den högra. Räta upp bilen i den gula rutan och stanna.' },
    en: { title: 'Steering and positioning', brief: 'Drive through the left cone gate and then the right one. Straighten the car in the yellow bay and stop.' },
  },
  'course-reverse': {
    sv: { title: 'Backa in i en ruta', brief: 'Kontrollera spegeln och se över axeln innan du backar. Välj R, backa helt in i den blå rutan, stanna och välj P.' },
    en: { title: 'Reversing into a bay', brief: 'Check your mirror and look over your shoulder before reversing. Select R, reverse fully into the blue bay, stop and select P.' },
  },
  'koivula-empty': {
    sv: { title: 'Likvärdig korsning utan trafik', brief: 'Kontrollera båda sidogatorna och kör rakt fram när korsningen är fri.' },
    en: { title: 'Equal-priority junction with no traffic', brief: 'Check both side streets and continue straight ahead when the junction is clear.' },
  },
  'koivula-right': {
    sv: { title: 'Likvärdig korsning', brief: 'Fortsätt rakt fram på Koivukatu genom korsningen. Håll uppsikt över sidogatorna och anpassa farten.' },
    en: { title: 'Equal-priority junction', brief: 'Continue straight along Koivukatu through the junction. Watch the side streets and adjust your speed.' },
  },
  'koivula-pedestrian': {
    sv: { title: 'En gående närmar sig övergångsstället', brief: 'Närma dig övergångsstället på Koivukatu. En person kommer gående från höger för att korsa gatan.' },
    en: { title: 'A pedestrian approaches the crossing', brief: 'Approach the crossing on Koivukatu. A pedestrian coming from the right intends to cross.' },
  },
  'koivula-stopped-at-crossing': {
    sv: { title: 'En bil har stannat före övergångsstället', brief: 'En skåpbil har stannat i höger körfält före övergångsstället. Kör fram jämsides och kontrollera sikten innan du fortsätter.' },
    en: { title: 'A vehicle has stopped before the crossing', brief: 'A van has stopped in the right lane just before the crossing. Draw alongside and check what you can see before continuing.' },
  },
  'koivula-cycle-turn': {
    sv: { title: 'Högersväng över cykelbanans fortsättning', brief: 'Följ körfältspilen till höger in på Lehmustie. En cyklist närmar sig snett bakifrån till höger. Kontrollera spegeln och döda vinkeln, blinka och välj en säker tidpunkt för svängen. Du styr bilen själv.' },
    en: { title: 'Right turn across a cycle track crossing', brief: 'Follow the lane arrow right onto Lehmustie. A cyclist is approaching from behind on your right. Check your mirror and blind spot, signal and choose a safe moment to turn. You steer the car yourself.' },
  },
  'koivula-yield': {
    sv: { title: 'Väjningsplikt på en trafikerad gata', brief: 'Du har väjningsplikt på Koivukatu. Se efter korsande trafik från båda håll och korsa Lehmustie när du har en säker lucka.' },
    en: { title: 'Give way at a busy junction', brief: 'There is a give way sign on Koivukatu. Check for crossing traffic from both directions and cross Lehmustie when there is a safe gap.' },
  },
  'koivula-stop': {
    sv: { title: 'Stoppmärke och skymd sikt', brief: 'Ett staket i hörnet skymmer sikten åt vänster. Stanna vid stopplinjen, kontrollera att luckan räcker och fortsätt rakt fram.' },
    en: { title: 'Stop sign with an obstructed view', brief: 'A fence on the corner blocks your view to the left. Stop at the stop line, check for a safe gap and continue straight ahead.' },
  },
  'koivula-roundabout': {
    sv: { title: 'Enfilig cirkulationsplats', brief: 'Kör in från Koivukatu och ta andra utfarten, rakt fram mot Puistotie. Lämna företräde åt bilen i cirkulationsplatsen. Blinka höger efter första utfarten.' },
    en: { title: 'Single-lane roundabout', brief: 'Enter from Koivukatu and take the second exit, straight ahead onto Puistotie. Give way to the car on the roundabout. Signal right after the first exit.' },
  },
  'koivula-left-turn': {
    sv:{title:'Vänstersväng över mötande trafik', brief:'Följ körfältspilen åt vänster in på Lehmustie. Håll dig till höger om spärrlinjen före korsningen. Kontrollera spegeln och den döda vinkeln till vänster, blinka och invänta en säker lucka i den mötande trafiken.'},
    en:{title:'Left turn across oncoming traffic', brief:'Follow the lane arrow to turn left onto Lehmustie. Stay to the right of the solid line before the junction. Check the mirror and your left blind spot, signal and wait for a safe gap in oncoming traffic.'},
  },
  'koivula-roadworks-controller': {
    sv:{title:'Trafikdirigering vid vägarbetet på Siltatie', brief:'Det högra körfältet är avstängt för grävarbete. Anpassa farten till arbetsplatsens hastighetsbegränsning, följ trafikdirigerarens stopptecken och vänta på din tur. När dirigenten har stigit åt sidan och gett tecken att köra, passera i det öppna körfältet och återgå till höger.'},
    en:{title:'Traffic controller at the Siltatie roadworks', brief:'The right lane is closed for excavation. Observe the roadworks speed limit, obey the traffic controller’s stop signal and wait your turn. When the controller steps aside and signals you to proceed, pass in the open lane and return to the right.'},
  },
  'koivula-signals-red': {
    sv: { title: 'Rött ljus i korsningen', brief: 'Närma dig stopplinjen. Vänta på grönt och kontrollera att korsningen är fri innan du kör vidare.' },
    en: { title: 'Red light at a junction', brief: 'Approach the stop line. Wait for green and check the junction is clear before crossing.' },
  },
  'koivula-signals-amber': {
    sv: { title: 'Grönt ljus växlar till gult', brief: 'Kör rakt fram på Koivukatu. Bedöm om du kan stanna när ljuset växlar från grönt till gult.' },
    en: { title: 'Green light changes to amber', brief: 'Continue straight along Koivukatu. Judge whether you can stop when the green light changes to amber.' },
  },
  'koivula-protected-left': {
    sv: { title: 'Vänstersväng med grön pil', brief: 'Placera bilen för svängen före stopplinjen. Kontrollera spegeln och döda vinkeln till vänster, blinka vänster och följ pilsignalen. Sväng in i höger körfält på Lehmustie.' },
    en: { title: 'Left turn on a green arrow', brief: 'Position the car for the turn before the stop line. Check the mirror and left blind spot, signal left and follow the left arrow signal. Turn into the right lane on Lehmustie.' },
  },
  'koivula-lane-change-left': {
    sv: { title: 'Körfältsbyte åt vänster', brief: 'Kör längs den enkelriktade Asemakatu. Byt till vänster körfält före målet. En snabbare bil närmar sig bakifrån i körfältet bredvid. Kontrollera spegeln och döda vinkeln och visa din avsikt med blinkersen.' },
    en: { title: 'Changing lanes to the left', brief: 'Drive along one-way Asemakatu. Move to the left lane before the finish. A faster car is approaching from behind in that lane. Check your mirror and blind spot and signal your intention.' },
  },
  'koivula-lane-change-right': {
    sv: { title: 'Körfältsbyte åt höger', brief: 'Kör längs den enkelriktade Asemakatu. Byt till höger körfält före målet. En bil i körfältet bredvid ligger nära din döda vinkel. Kontrollera spegeln och döda vinkeln och visa din avsikt med blinkersen.' },
    en: { title: 'Changing lanes to the right', brief: 'Drive along one-way Asemakatu. Move to the right lane before the finish. A car in that lane is close to your blind spot. Check your mirror and blind spot and signal your intention.' },
  },
  'koivula-bus-arrival': {
    sv: { title: 'Bussen kör in till hållplatsen', brief: 'Buss 11 saktar in och blinkar höger. Följ bussen och fortsätt förbi hållplatsen när ditt körfält är fritt.' },
    en: { title: 'Bus arriving at a stop', brief: 'The number 11 bus slows down and signals right. Follow it and continue past the stop when your lane is clear.' },
  },
  'koivula-bus-departure': {
    sv: { title: 'Bussen lämnar hållplatsen', brief: 'Närma dig hållplatsen på Torikatu. Håll uppsikt över bussens vänstra blinkers och ge den utrymme att köra ut i ditt körfält. Fortsätt med tillräckligt avstånd.' },
    en: { title: 'Bus leaving a stop', brief: 'Approach the stop on Torikatu. Watch for the bus signalling left and give it room to pull out safely into your lane. Continue at a safe following distance.' },
  },
  'koivula-parking-square': {
    sv: { title: 'Parkera i en rak ruta', brief: 'Kör framåt in i den blåmarkerade rutan till höger. Blinka höger, sväng och räta upp bilen i rutans riktning. Stanna och välj P när du är klar.' },
    en: { title: 'Parking in a perpendicular bay', brief: 'Drive forwards into the bay highlighted in blue on your right. Signal right, turn and straighten the car in line with the bay. Stop and select P when finished.' },
  },
  'koivula-parking-angled': {
    sv: { title: 'Parkera i en snedställd ruta', brief: 'Kör framåt in i den snedställda rutan. Blinka höger och följ de sneda vita linjerna. Lämna plats för bilarna bredvid. Stanna och välj P när du är klar.' },
    en: { title: 'Parking in an angled bay', brief: 'Drive forwards into the angled bay. Signal right and follow the angled white lines. Leave room for adjacent cars. Stop and select P when finished.' },
  },
  'koivula-parking-parallel': {
    sv: { title: 'Fickparkering', brief: 'Du startar bredvid den främre bilen. Blinka höger, kontrollera utrymmet bakom dig och backa in mellan bilarna. Du kan köra framåt för att rätta till läget. Stanna och välj P när du är klar.' },
    en: { title: 'Parallel parking', brief: 'Start alongside the front car. Signal right, check the space behind you and reverse between the two cars. You can pull forwards to adjust your position. Stop and select P when finished.' },
  },
  'koivula-rural-tour': {
    sv: { title: 'Från Harjuntie till Järvitie', brief: 'Kör längs landsvägen till Järvitie. Följ hastighetsgränserna genom byarna och håll dig i ditt körfält i kurvorna.' },
    en: { title: 'From Harjuntie to Järvitie', brief: 'Follow the rural road to Järvitie. Watch the speed limits through the villages and stay in your lane around bends.' },
  },
  'koivula-rural-right': {
    sv: { title: 'Högersväng in på en landsväg med 80 km/h', brief: 'Sväng höger från Myllytie in på Harjuntie. Vid väjningsmärket ska du ge företräde åt trafik från båda håll. Blinka, sväng in i ditt körfält och anpassa farten till landsvägstrafiken.' },
    en: { title: 'Turning right onto an 80 km/h road', brief: 'Turn right from Myllytie onto Harjuntie. At the give way sign, yield to traffic from both directions. Signal, turn into your lane and match your speed to the traffic.' },
  },
  'koivula-rural-left': {
    sv: { title: 'Vänstersväng in på en landsväg med 80 km/h', brief: 'Sväng vänster från Myllytie in på Harjuntie. Vid väjningsmärket ska du ge företräde åt trafik från båda håll. Blinka, sväng in i ditt körfält och anpassa farten till landsvägstrafiken.' },
    en: { title: 'Turning left onto an 80 km/h road', brief: 'Turn left from Myllytie onto Harjuntie. At the give way sign, yield to traffic from both directions. Signal, turn into your lane and match your speed to the traffic.' },
  },
  'koivula-overtaking-meet': {
    sv: { title: 'Möte på landsväg', brief: 'En långsammare bil kör framför dig. En spärrlinje skiljer körriktningarna åt. Anpassa farten till bilen framför, håll säkerhetsavståndet och stanna i ditt körfält när du möter trafik.' },
    en: { title: 'Meeting oncoming traffic on a rural road', brief: 'A slower car is ahead. A solid line separates the directions of travel. Match the speed of the car ahead, keep a safe gap and stay in your lane when meeting other traffic.' },
  },
  'koivula-overtaking-pass': {
    sv: { title: 'Omkörning på landsväg', brief: 'En långsammare bil kör framför dig. Bedöm den mötande trafiken och den fria vägsträckan. Kör om till vänster när det finns en säker lucka och återvänd till ditt körfält med gott avstånd till bilen du körde om.' },
    en: { title: 'Overtaking on a rural road', brief: 'A slower car is ahead. Assess oncoming traffic and the clear stretch of road. Overtake on the left when a safe gap opens and leave enough space ahead of the other car before returning to your lane.' },
  },
  'koivula-signposted-koskela': {
    sv: { title: 'Följ skyltarna till Koskela', brief: 'Följ vägvisningen till Koskela. Välj själv väg och anpassa farten inför korsningarna.' },
    en: { title: 'Follow the signs to Koskela', brief: 'Follow the signs to Koskela. Choose your own route and adjust your speed for the junctions.' },
  },
  'koivula-signposted-rantala': {
    sv: { title: 'Följ skyltarna till Rantala', brief: 'Följ vägvisningen till Rantala. Välj själv väg och anpassa farten inför korsningarna.' },
    en: { title: 'Follow the signs to Rantala', brief: 'Follow the signs to Rantala. Choose your own route and adjust your speed for the junctions.' },
  },
  'rantavayla-koivula': {
    sv: { title: 'Från motorvägen till avfarten mot Koivula', brief: 'Anpassa farten till trafiken på accelerationsfältet. Kontrollera spegeln och döda vinkeln, blinka och kör in i en ledig lucka. Följ skyltarna mot Koivula och sänk farten inför avfartsrampen.' },
    en: { title: 'Taking the Koivula motorway exit', brief: 'On the acceleration lane, adjust your speed to the traffic. Check your mirror and blind spot, signal and merge into a clear gap. Follow the signs to Koivula and slow down for the exit ramp.' },
  },
  'course-avoidance-snow': {
    sv: { title: 'Undanmanöver på snö', brief: 'Du startar i 30 km/h. Väj för konraden genom den högra porten och återgå till din körlinje genom den sista porten. Anpassa farten och styrningen till greppet.' },
    en: { title: 'Avoiding an obstacle on snow', brief: 'Start at 30 km/h. Avoid the row of cones through the right-hand gate and return to your original path through the last gate. Adjust your speed and steering to the grip available.' },
  },
  'course-corner-ice': {
    sv: { title: 'Kurvtagning på is', brief: 'Du startar i 30 km/h. Anpassa farten före högerkurvan, håll hela bilen mellan kantlinjerna och räta upp den inför mållinjen.' },
    en: { title: 'Cornering on ice', brief: 'Start at 30 km/h. Adjust your speed before the right-hand bend, keep the whole car between the edge lines and straighten up for the finish line.' },
  },
  'koivula-pedestrian-dusk': {
    sv: { title: 'Övergångsställe i skymning', brief: 'Det skymmer på Koivukatu. Håll uppsikt över övergångsställets högra sida och ge den gående utrymme.' },
    en: { title: 'Pedestrian crossing at dusk', brief: 'Dusk is falling on Koivukatu. Watch the right-hand edge of the crossing and give the pedestrian room.' },
  },
  'metsatie-night-meeting': {
    sv: { title: 'Möte på mörk landsväg', brief: 'Kör längs den obelysta Metsätie. Blända av innan du bländar den mötande föraren. Markera när du ser en gående utan reflex på vägrenen.' },
    en: { title: 'Meeting oncoming traffic on an unlit road', brief: 'Drive along unlit Metsätie. Dip your headlights before dazzling the oncoming driver. Mark the sighting when you see the pedestrian without a reflector on the shoulder.' },
  },
  'koivula-snowbank-yield': {
    sv: { title: 'Väjningsplikt vid en snövall', brief: 'Snön täcker väjningslinjen. Väjningsmärket syns på höger sida av vägen. Sänk farten och kontrollera gatan till vänster igen när du kan se förbi snövallen. Ge företräde åt korsande trafik från båda håll.' },
    en: { title: 'Give way beside a snowbank', brief: 'Snow covers the give way line. The give way sign is visible on the right. Slow down and check the side street on your left again from a point where you can see past the snowbank. Give way to crossing traffic from both directions.' },
  },
  'course-braking-dry': {
    sv: { title: 'Bromssträcka på torr asfalt', brief: 'Tryck ned bromsen helt så snart övningen börjar och håll den nedtryckt tills bilen stannar.' },
    en: { title: 'Braking distance on dry asphalt', brief: 'Press the brake fully as soon as the exercise starts and hold it down until the car stops.' },
  },
  'course-braking-wet': {
    sv: { title: 'Bromssträcka på våt asfalt', brief: 'Tryck ned bromsen helt så snart övningen börjar och håll den nedtryckt tills bilen stannar.' },
    en: { title: 'Braking distance on wet asphalt', brief: 'Press the brake fully as soon as the exercise starts and hold it down until the car stops.' },
  },
  'course-braking-snow': {
    sv: { title: 'Bromssträcka på snö', brief: 'Tryck ned bromsen helt så snart övningen börjar och håll den nedtryckt tills bilen stannar.' },
    en: { title: 'Braking distance on snow', brief: 'Press the brake fully as soon as the exercise starts and hold it down until the car stops.' },
  },
  'course-braking-ice': {
    sv: { title: 'Bromssträcka på is', brief: 'Tryck ned bromsen helt så snart övningen börjar och håll den nedtryckt tills bilen stannar.' },
    en: { title: 'Braking distance on ice', brief: 'Press the brake fully as soon as the exercise starts and hold it down until the car stops.' },
  },
}

export function guidedTaskText(task: GuidedTask, language: LessonLanguage): TaskText {
  return language === 'fi' ? task : translations[task.id]?.[language] ?? task
}
