import schoolZone from './school-zone.json'
import { kallioId, kallioText } from './kallio-approach'
import { kallioYieldId, kallioYieldText } from './kallio-crossings'
import { plannedKallioId, plannedText } from './kallio-route-drive'
import { cityDriveCopy } from './city-drives'
import { queueText, stationChangeId, stationChangeText, stationId, stationQueueId, stationText, stationWalkId, stationWalkText } from './kamppi-station'
import { cycleCrossingId, cycleCrossingText, unsignedCycleId, unsignedCycleText } from './cycle-crossing-practice'
import type { LessonLanguage } from './lesson-translations'

export interface GuidedTask { id: string, title: string, brief: string }
type TaskText = Pick<GuidedTask, 'title' | 'brief'>

const translations: Partial<Record<string, Record<'sv' | 'en', TaskText>>> = {
  [kallioId]:kallioText,
  [kallioYieldId]:kallioYieldText,
  [plannedKallioId]:plannedText,
  [stationId]:stationText,
  [stationQueueId]:queueText,
  [stationWalkId]:stationWalkText,
  [stationChangeId]:stationChangeText,
  ...cityDriveCopy,
  [cycleCrossingId]:cycleCrossingText,
  [unsignedCycleId]:unsignedCycleText,
  'koivula-school-zone': {
    sv:{title:'Förbi skolan', brief:`Kör längs Koulukatu förbi skolgrinden. Följ hastighetsmärkena och håll uppsikt över barnen på gångbanan. I den här övningen är målet högst ${schoolZone.triggers.cautionSpeed} km/h vid barnen.`},
    en:{title:'Passing the school', brief:`Drive along Koulukatu past the school gate. Watch the speed limit signs and the children on the pavement. The target in this exercise is no more than ${schoolZone.triggers.cautionSpeed} km/h alongside the children.`},
  },
  'koivula-practice': {
    sv:{title:'Start och backning', brief:'Stanna i den gula rutan. Kontrollera spegeln och se över axeln. Backa sedan in i den blå rutan och välj P.'},
    en:{title:'Moving off and reversing', brief:'Stop in the yellow bay. Check a mirror and look over your shoulder. Then reverse into the blue bay and select P.'},
  },
  'asemanaukio-two-lane': {
    sv:{title:'Från inre körfältet till Puistotie', brief:'Du börjar i det inre körfältet i cirkulationsplatsen på Asemanaukio. En bil närmar sig i det yttre körfältet till höger. Kontrollera spegeln och döda vinkeln till höger, välj en ledig lucka och blinka höger före körfältsbytet. Kör ut från det yttre körfältet till Puistotie. Kör ett varv till om du inte hinner köra ut säkert.'},
    en:{title:'From the inner lane to the Puistotie exit', brief:'Start in the inner lane of the Asemanaukio roundabout. A car is approaching in the outer lane on your right. Check your mirror and right blind spot, choose a clear gap and signal right before changing lanes. Exit from the outer lane onto Puistotie. Go around again if you cannot exit safely.'},
  },
  'koivula-roundabout-first': {
    sv:{title:'Första avfarten', brief:'Kör från Koivukatu in i Puistoympyrä. Ta första avfarten till den östra delen av Lehmustie. Väj för trafiken i cirkulationsplatsen och blinka höger innan du kör ut.'},
    en:{title:'First exit', brief:'Enter Puistoympyrä from Koivukatu. Take the first exit onto the eastern branch of Lehmustie. Give way to traffic on the roundabout and signal right before leaving.'},
  },
  'koivula-roundabout-third': {
    sv:{title:'Tredje avfarten', brief:'Kör från Koivukatu in i Puistoympyrä. Ta tredje avfarten till den västra delen av Lehmustie. Väj för trafiken i cirkulationsplatsen och blinka höger innan du kör ut.'},
    en:{title:'Third exit', brief:'Enter Puistoympyrä from Koivukatu. Take the third exit onto the western branch of Lehmustie. Give way to traffic on the roundabout and signal right before leaving.'},
  },
  'koivula-narrow-street': {
    sv:{title:'Möte på en smal gata', brief:'Tre parkerade bilar tar upp plats på din sida av Pihlajakatu. Bedöm avståndet till den mötande bilen, välj när du kan passera de parkerade bilarna och återgå sedan till din sida.'},
    en:{title:'Meeting traffic on a narrow street', brief:'Three parked cars narrow your side of Pihlajakatu. Judge the distance to the oncoming car, choose when to pass the parked cars and return to your side of the street.'},
  },
  'koivula-narrow-priority': {
    sv:{title:'Företräde på en smal gata', brief:'I din riktning står märke B3 och i motsatt riktning B4. Kontrollera att den mötande bilen lämnar dig plats. Passera raden av bilar och återgå till din sida.'},
    en:{title:'Priority on a narrow street', brief:'Sign B3 faces you and B4 faces the oncoming driver. Check that the other car is leaving you room. Pass the row of cars and return to your side of the street.'},
  },
  'koivula-narrow-yield': {
    sv:{title:'Väj på en smal gata', brief:'I din riktning står märke B4 och i motsatt riktning B3. Låt vid behov den mötande bilen passera avsmalningen först. Välj ett säkert tillfälle att köra förbi raden av bilar.'},
    en:{title:'Giving way on a narrow street', brief:'Sign B4 faces you and B3 faces the oncoming driver. Let the other car through the narrow section first when necessary. Choose a safe time to pass the row of cars.'},
  },
  'soratie-kelirikko': {
    sv:{title:'Tjällossning på Soratie', brief:'Våren har mjukat upp grusvägen. Ett långt mjukt spår följs av en vattenfylld grop. Sakta in i god tid. Välj fast underlag på din sida eller kör långsamt över skadan. I övningen är målet högst 20 km/h vid skadan.'},
    en:{title:'Spring thaw on Soratie', brief:'The spring thaw has softened the gravel road. A long soft rut is followed by a water-filled hollow. Slow down early. Choose firm ground on your side or drive slowly over the damage. The exercise target is no more than 20 km/h at the damaged section.'},
  },
  'harjuntie-ennakoiva': {
    sv:{title:'Planera farten inför byn', brief:'Håll jämn fart på Harjunties fria raksträcka. I början av Kylätie sänks gränsen från 60 till 40 km/h. Läs märket i god tid, lätta på gasen och bromsa vid behov före märket.'},
    en:{title:'Planning your speed into the village', brief:'Maintain a steady speed along the clear straight on Harjuntie. At the start of Kylätie the limit drops from 60 to 40 km/h. Read the sign early, ease off the accelerator and brake before the sign if needed.'},
  },
  'koivula-detour-koskela': {
    sv:{title:'Omledning till Koskela', brief:'Järvitie är avstängd på grund av ett broarbete. Följ de gula skyltarna mot Koskela längs byvägarna, återvänd till Järvitie efter arbetet och fortsätt mot Koskela.'},
    en:{title:'Diversion to Koskela', brief:'Järvitie is closed for bridge works. Follow the yellow signs to Koskela along the village roads. Rejoin Järvitie beyond the works and continue towards Koskela.'},
  },
  'rantavayla-talvi': {
    sv:{title:'Vintermotorväg med variabel hastighetsgräns', brief:'På den plogade Rantaväylä är vintergränsen 100 km/h. Följ det variabla hastighetsmärket och anpassa farten till den nya gränsen redan när du når märket. Ta avfarten till Koivula.'},
    en:{title:'Winter motorway with a variable speed limit', brief:'The ploughed Rantaväylä motorway has a winter limit of 100 km/h. Watch the variable speed sign and adjust your speed to the new limit by the time you reach it. Take the Koivula exit.'},
  },
  'rantavayla-kesa-120': {
    sv:{title:'Sommarmotorväg med 120 km/h', brief:'Sommargränsen på Rantaväylä är 120 km/h. Bedöm från accelerationsfältet farten på bilen som närmar sig bakifrån och välj en lämplig lucka. Följ skylten till Koivula och sakta in i retardationsfältet före 60-märket.'},
    en:{title:'Summer motorway at 120 km/h', brief:'The summer limit on Rantaväylä is 120 km/h. From the acceleration lane, judge the speed of the car approaching from behind and merge into a suitable gap. Follow the sign to Koivula and slow down in the deceleration lane before the 60 km/h sign.'},
  },
  'peltotie-phone': {
    sv:{title:'Telefonen på Peltotie', brief:'Ett meddelande kommer till din telefon medan du kör. Bestäm hur du ska agera och håll uppsikt över farten på bilen framför.'},
    en:{title:'A phone message on Peltotie', brief:'A message arrives on your phone while you are driving. Decide how to respond and watch the speed of the car ahead.'},
  },
  'peltotie-passenger': {
    sv:{title:'Passageraren vill ha din uppmärksamhet', brief:'Passageraren vill visa dig ett inbjudningskort. Anpassa ditt agerande till trafiken och håll ett säkert avstånd till bilen framför.'},
    en:{title:'A passenger asks for your attention', brief:'Your passenger wants to show you an invitation. Respond with the traffic situation in mind and maintain a safe following distance.'},
  },
  'peltotie-fatigue': {
    sv:{title:'Trötthet på landsvägen', brief:'Du kör längs Peltotie efter en lång dag. Lägg märke till tecknen på trötthet. Till höger visar en skylt med en gran och ett bord en rastplats. Ett P-märke anger var du kan parkera.'},
    en:{title:'Tiredness on a country road', brief:'You are driving along Peltotie after a long day. Recognise the signs of tiredness. A sign on the right showing a spruce and a table marks a rest area. A P sign shows where to park.'},
  },
  'koivula-parking-disc': {
    sv:{title:'Parkering med parkeringsskiva', brief:'Parkera på en markerad plats på Kauppakatu för att handla. Läs tilläggstavlan under P-märket. Blinka höger, stanna vid kanten och välj P. Ange parkeringens början innan du lämnar bilen.'},
    en:{title:'Parking with a parking disc', brief:'Park in a marked space on Kauppakatu to visit the shop. Read the supplementary plate below the P sign. Signal right, stop at the edge and select P. Set your parking start time before leaving the car.'},
  },
  'koivula-parking-junction': {
    sv:{title:'Parkering nära en T-korsning', brief:'Pajakatu ansluter från vänster till Kauppakatu. Välj en plats vid Kauppakatus högra kant nära hörnhuset, före eller efter sidogatan. Föreställ dig hur sidogatans körbanekanter förlängs över korsningen. Ge tecken, stanna och bekräfta platsen genom att välja P.'},
    en:{title:'Parking near a T-junction', brief:'Pajakatu joins Kauppakatu from the left. Choose a space on the right of Kauppakatu near the corner house, before or after the side street. Judge where the edges of the side street would extend across the junction. Signal, stop and confirm your position by selecting P.'},
  },
  'koivula-stop-passenger': {
    sv:{title:'Släpp av en passagerare där skyltarna tillåter', brief:'Passageraren stiger ur vid butiken och du fortsätter genast. Läs märkena på höger sida och välj en plats för ett kort stopp. Blinka höger, stanna vid kanten och välj P för att släppa av passageraren.'},
    en:{title:'Dropping off a passenger where signs permit', brief:'Your passenger will get out by the shop and you will continue straight away. Read the signs on the right and choose a place for a brief stop. Signal right, stop at the edge and select P to confirm the drop-off.'},
  },
  'koivula-park-shopping': {
    sv:{title:'Välj en plats för ett butiksbesök', brief:'Du lämnar bilen medan du handlar. Följ märkena på höger sida och välj en tillåten parkeringsplats framför butiken. Blinka höger, stanna vid kanten och bekräfta platsen genom att välja P.'},
    en:{title:'Choosing a space for a shopping trip', brief:'You will leave the car while you shop. Follow the signs on the right and choose a place in front of the shop where parking is permitted. Signal right, stop at the edge and select P to confirm your space.'},
  },
  'koivula-parking-crosswalk': {
    sv:{title:'Gatuparkering före ett övergångsställe', brief:'Parkera vid butiken intill höger kantsten före övergångsstället. Ge tecken, bedöm avståndet från bilens front till övergångsställets början och lämna minst fem meter fritt. Bekräfta parkeringen genom att välja P.'},
    en:{title:'Roadside parking before a pedestrian crossing', brief:'Park by the shop against the right kerb before the crossing. Signal and judge the distance from the front of the car to the start of the crossing. Leave at least five metres clear. Select P to confirm.'},
  },
  'koivula-living-street': {
    sv:{title:'Fotgängare på en gårdsgata', brief:'Kör genom Pihlajapiha. Sakta in före gårdsgatans märke, ge fotgängaren som korsar gatan fri passage och fortsätt förbi märket som anger gårdsgatans slut.'},
    en:{title:'A pedestrian on a residential shared street', brief:'Drive through Pihlajapiha. Slow down for the residential shared street sign, give the pedestrian room to cross and continue past the sign marking the end of the shared street.'},
  },
  'koivula-pedestrian-street': {
    sv:{title:'Hem via en gågata', brief:'Du ska hem till Kauppakuja. Den enda körbara förbindelsen till fastigheten går via gågatan. Låt fotgängaren gå över. Där gatan svänger åt vänster kör du rakt fram genom porten och stannar med hela bilen innanför.'},
    en:{title:'Reaching home via a pedestrian street', brief:'You are going home to Kauppakuja. The pedestrian street is the only vehicle access to your property. Let the pedestrian cross. Where the street bends left, drive straight through the gate and stop with the whole car inside.'},
  },
  'koivula-bicycle-street': {
    sv:{title:'Följ cyklistens fart', brief:'Följ cyklisten på Pyöräkuja. Lägg märke till hur cyklisten saktar in vid pollarna. Håll tillräckligt avstånd och fortsätt till märket för cykelgatans slut.'},
    en:{title:'Following a cyclist’s pace', brief:'Follow the cyclist on Pyöräkuja. Watch for the cyclist slowing by the bollards. Leave enough room and continue to the sign marking the end of the bicycle street.'},
  },
  'koivula-railway-train': {
    sv:{title:'Tåg vid en plankorsning utan bommar', brief:'Kör längs Ratatie till den enkelspåriga plankorsningen. Den saknar bommar och varningsljus. Kontrollera båda riktningarna, lämna tåget fri passage och korsa spåret först när du kan köra över utan dröjsmål.'},
    en:{title:'A train at a level crossing without barriers', brief:'Follow Ratatie to the single-track level crossing. It has no barriers or warning lights. Check both directions, give the train room to pass and cross only when you can clear the track without delay.'},
  },
  'koivula-railway-clear': {
    sv:{title:'Kontrollera spåret vid en öppen plankorsning', brief:'Närma dig plankorsningen på Ratatie så att du kan stanna före spåret. Titta åt båda hållen från en plats med god sikt. Kör över utan uppehåll när vägen är fri.'},
    en:{title:'Checking a level crossing without barriers', brief:'Approach the Ratatie level crossing at a speed that lets you stop before the track. Check both directions from a place with a good view. Cross in one movement once the route is clear.'},
  },
  'koivula-emergency-behind': {
    sv:{title:'Utryckningsfordon bakifrån', brief:'Du kör i vänster körfält på Asemakatu. En ambulans närmar sig bakifrån under utryckning. Titta i backspegeln och kontrollera trafiken i höger körfält. Välj en säker lucka, ge tecken och låt ambulansen passera till vänster.'},
    en:{title:'An emergency vehicle behind you', brief:'You are in the left lane on Asemakatu. An ambulance on an emergency call is approaching from behind. Look in the interior mirror and check the right lane. Choose a safe gap, signal and let the ambulance pass on the left.'},
  },
  'koivula-zipper': {
    sv:{title:'Blixtlåsprincipen på Asemakatu', brief:'Asemakatus två körfält går ihop efter märke E30. Två bilar kör i vänster körfält. Låt den första köra före och anpassa farten så att du kommer in bakom den och före den andra bilen.'},
    en:{title:'Merging in turn on Asemakatu', brief:'The two lanes on Asemakatu merge beyond sign E30. Two cars are travelling on the left. Let the first one go ahead and adjust your speed to merge behind it and before the second car.'},
  },
  'koivula-bus-lane': {
    sv:{title:'Busskörfältet börjar på Asemakatu', brief:'Du fortsätter rakt fram med personbil på enkelriktade Asemakatu. Höger körfält blir ett busskörfält längre fram. Följ märkena ovanför körbanan och bilen som närmar sig från vänster. Välj en säker lucka och fortsätt till målet i ett tillåtet körfält.'},
    en:{title:'A bus lane begins on Asemakatu', brief:'Continue straight in a passenger car on one-way Asemakatu. The right lane becomes a bus lane ahead. Watch the overhead signs and the car approaching on the left. Choose a safe gap and continue to the finish in a permitted lane.'},
  },
  'koivula-priority-road': {
    sv:{title:'Förkörsrätten upphör', brief:'Fortsätt rakt fram på Koivukatu över Lehmustie och Pajukatu. Håll uppsikt över trafiken från sidogatorna och se efter var förkörsrätten upphör.'},
    en:{title:'The end of a priority road', brief:'Continue straight along Koivukatu across Lehmustie and Pajukatu. Watch the traffic on the side streets and look for the point where your priority ends.'},
  },
  'koivula-unsignaled-turn': {
    sv:{title:'Mötande bil svänger utan att blinka', brief:'Fortsätt rakt fram på Koivukatu. Följ den mötande bilens färdlinje och anpassa farten så att du hinner stanna vid behov.'},
    en:{title:'An oncoming car turns without signalling', brief:'Continue straight along Koivukatu. Watch the path of the oncoming car and adjust your speed so you can stop if necessary.'},
  },
  'koivula-rain-yield': {
    sv:{title:'Väjningsplikt i regn', brief:'Slå på vindrutetorkarna och sakta in på den våta asfalten före väjningspliktsmärket. Kontrollera trafiken på Lehmustie åt båda hållen och välj en säker lucka.'},
    en:{title:'Giving way in the rain', brief:'Switch on the wipers and slow down on the wet asphalt before the give way sign. Check traffic on Lehmustie in both directions and choose a safe gap.'},
  },
  'koivula-pedestrian-night': {
    sv:{title:'Övergångsställe i mörker', brief:'Närma dig det upplysta övergångsstället med halvljus. Kontrollera också de mörkare partierna mellan gatlyktornas ljusfält.'},
    en:{title:'A pedestrian crossing after dark', brief:'Approach the lit crossing with dipped headlights. Also check the darker stretches between the pools of light from the street lamps.'},
  },
  'koivula-pedestrian-low-sun': {
    sv:{title:'Övergångsställe i motljus', brief:'Den låga solen lyser längs Koivukatu. Sakta in i god tid så att du hinner upptäcka fotgängaren som närmar sig från höger och lämna fri passage.'},
    en:{title:'A pedestrian crossing in low sunlight', brief:'The low sun shines along Koivukatu. Slow down early enough to spot the pedestrian approaching from the right and give them room to cross.'},
  },
  'koivula-pedestrian-fog': {
    sv:{title:'Övergångsställe i dimma', brief:'Tät morgondimma ligger över Koivukatu och asfalten är våt. Sakta in före övergångsstället och håll uppsikt över den högra kanten där en fotgängare närmar sig.'},
    en:{title:'A pedestrian crossing in fog', brief:'There is dense morning fog on Koivukatu and the asphalt is wet. Slow down before the crossing and watch the right edge, where a pedestrian is approaching.'},
  },
  'koivula-pedestrian-slush': {
    sv:{title:'Snömodd före övergångsstället', brief:'Smältvatten har gjort Koivukatu våt. Det ligger modd i körfältet före övergångsstället. Börja sakta in på asfalten där greppet är bättre och ge fotgängaren från höger fri passage.'},
    en:{title:'Slush before a pedestrian crossing', brief:'Meltwater has soaked Koivukatu. There is slush in the lane before the crossing. Start slowing on the asphalt where grip is better and give the pedestrian from the right room to cross.'},
  },
  'koivula-pedestrian-leaves': {
    sv:{title:'Våta löv på väg mot övergångsstället', brief:'Det skymmer på Koivukatu och våta löv ligger före övergångsstället. Håll uppsikt över vägbanan och gångbanan till höger. Anpassa farten så att fotgängaren kan gå över.'},
    en:{title:'Wet leaves at an autumn crossing', brief:'At dusk on Koivukatu there are wet leaves before the crossing. Watch the road surface and the pavement on the right. Adjust your approach so the pedestrian can cross.'},
  },
  'koivula-running-child': {
    sv:{title:'Ett barn springer ut på övergångsstället', brief:'Ett barn står på gångbanan nära övergångsstället. Följ barnets rörelser och anpassa farten så att du kan ge barnet plats att gå över.'},
    en:{title:'A child runs onto a crossing', brief:'A child is standing on the pavement near the crossing. Watch their movements and adjust your approach speed so you can give them room to cross.'},
  },
  'course-safe-exit': {
    sv:{title:'Stig ur bilen säkert', brief:'Bilen är parkerad med växelväljaren i P. Säkra bilen, kontrollera trafiken på förarsidan och stig ur säkert.'},
    en:{title:'Getting out of the car safely', brief:'The car is parked with the selector in P. Secure the car, check traffic on the driver’s side and get out safely.'},
  },
  'course-manual-launch': {
    sv:{title:'Koppling och start', brief:'Trampa ned kopplingen helt och lägg i ettan. Ge gas, lyft kopplingen till dragläget och släpp upp den när bilen rullar. Stanna i den gula rutan och lägg i friläge.'},
    en:{title:'Clutch control and moving off', brief:'Press the clutch fully down and select first gear. Apply the accelerator, lift the clutch to the biting point and release it as the car moves. Stop in the yellow bay and select neutral.'},
  },
  'course-manual-gear-changes': {
    sv:{title:'Växla under körning', brief:'Starta på ettan och öka farten på den långa raksträckan. Växla till tvåan och sedan trean. Sakta in före målrutan och växla ned till tvåan. Stanna i den gula rutan och lägg i friläge.'},
    en:{title:'Changing gear on the move', brief:'Move off in first and accelerate along the long straight. Change up to second and third. Slow down before the finish bay and change back to second. Stop in the yellow bay and select neutral.'},
  },
  'course-manual-hill-start': {
    sv:{title:'Start i backe med parkeringsbroms', brief:'Bilen står i uppförsbacke med parkeringsbromsen ilagd. Trampa ned kopplingen, lägg i ettan, ge gas och hitta dragläget. Lossa parkeringsbromsen och kör uppför. Stanna i den gula rutan, dra åt parkeringsbromsen och lägg i friläge.'},
    en:{title:'Hill start with the parking brake', brief:'The car is waiting uphill with its parking brake on. Press the clutch, select first gear, apply the accelerator and find the biting point. Release the parking brake and move uphill. Stop in the yellow bay, apply the parking brake and select neutral.'},
  },
  'course-avoidance-dry': {
    sv:{title:'Undanmanöver på torr asfalt', brief:'Startfarten är 30 km/h. Väj för konraden genom porten till höger och återgå till din färdlinje genom den sista porten. Anpassa fart och styrning till greppet på banan.'},
    en:{title:'Obstacle avoidance on dry asphalt', brief:'Start at 30 km/h. Avoid the row of cones through the gate on the right, then return to your original path through the final gate. Adjust your speed and steering to the grip available.'},
  },
  'course-driver-assists': {
    sv:{title:'ABS och antisladdsystem på snö', brief:'Välj förarstöden före start. Startfarten är 30 km/h. Bromsa och väj för konraden genom porten till höger. Gå sedan tillbaka åt vänster genom den andra porten. I återkopplingen kan du jämföra samma körning med olika inställningar.'},
    en:{title:'ABS and stability control on snow', brief:'Choose your driver assists before starting. Start at 30 km/h. Brake and steer around the row of cones through the right-hand gate. Then move back left through the second gate. The feedback shows how the same drive unfolds with different settings.'},
  },
  'course-avoidance-ice': {
    sv:{title:'Undanmanöver på is', brief:'Startfarten är 30 km/h. Väj för konraden genom porten till höger och återgå till din färdlinje genom den sista porten. Anpassa fart och styrning till greppet på banan.'},
    en:{title:'Obstacle avoidance on ice', brief:'Start at 30 km/h. Avoid the row of cones through the gate on the right, then return to your original path through the final gate. Adjust your speed and steering to the grip available.'},
  },
  'course-corner-dry': {
    sv:{title:'Kurvkörning på torr asfalt', brief:'Startfarten är 30 km/h. Anpassa farten före högerkurvan, håll hela bilen mellan kantlinjerna och räta upp bilen mot mållinjen.'},
    en:{title:'Cornering on dry asphalt', brief:'Start at 30 km/h. Adjust your speed before the right-hand bend, keep the whole car between the edge lines and straighten up for the finish line.'},
  },
  'course-corner-snow': {
    sv:{title:'Kurvkörning på snö', brief:'Startfarten är 30 km/h. Anpassa farten före högerkurvan, håll hela bilen mellan kantlinjerna och räta upp bilen mot mållinjen.'},
    en:{title:'Cornering on snow', brief:'Start at 30 km/h. Adjust your speed before the right-hand bend, keep the whole car between the edge lines and straighten up for the finish line.'},
  },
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
  'course-three-point-turn': {
    sv: { title: 'Vändning i tre steg', brief: 'Kontrollera spegeln och döda vinkeln före varje start. Blinka vänster, kör åt vänster och stanna. Backa åt höger och stanna igen. Kör åt vänster, räta upp bilen och stanna i den gula rutan i motsatt färdriktning.' },
    en: { title: 'Three-point turn', brief: 'Check the mirror and blind spot before each move. Signal left, drive left and stop. Reverse right and stop again. Drive left, straighten up and stop in the yellow bay facing the opposite way.' },
  },
  'course-reverse-corner': {
    sv: { title: 'Backa runt ett hörn', brief: 'Kontrollera spegeln och döda vinkeln. Backa långsamt över den första gula linjen. Styr åt höger mellan konerna och räta upp bilen före den andra linjen. Stanna rakt i den blå rutan och välj P.' },
    en: { title: 'Reversing around a corner', brief: 'Check a mirror and your blind spot. Reverse slowly past the first yellow line. Steer right between the cones and straighten up before the second line. Stop squarely in the blue bay and select P.' },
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
  'peltotie-second-car': {
    sv: { title: 'Två mötande bilar på Peltotie', brief: 'Bilen framför dig kör långsammare. Bakom den första mötande bilen närmar sig en till. Bedöm om du hinner köra om och återvända till ditt körfält utan att störa någon. Du kan också stanna bakom och hålla säkerhetsavstånd.' },
    en: { title: 'Two oncoming cars on Peltotie', brief: 'A slower car is ahead. A second car is approaching behind the first oncoming car. Decide whether you have time to overtake and return to your lane without affecting other drivers. You can also stay behind at a safe distance.' },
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
  return language === 'fi' ? task : translatedTask(task.id, language) ?? task
}

export function translatedTask(id: string, language: 'sv' | 'en') {
  return translations[id==='koivula-rural-tour-generated-v1' ? 'koivula-rural-tour' : id]?.[language]
}
