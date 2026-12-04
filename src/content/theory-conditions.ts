import type { TheoryQuestion } from './theory'
import { stoppingDistanceSource as model } from './braking-surfaces'

const weather = {title:'Liikenneturva · Vaikeat ajo-olosuhteet',url:'https://www.liikenneturva.fi/liikenteessa/vaikeat-ajo-olosuhteet/'}
const blackIce = {title:'Liikenneturva · Musta jää',url:'https://www.liikenneturva.fi/ajankohtaista/alhainen-ajonopeus-auttaa-kun-musta-jaa-yllattaa/'}
const anticipation = {title:'Liikenneturva · Ennakoiva ajo',url:'https://www.liikenneturva.fi/liikenteessa/ennakoiva-ajo/'}

const dry = {driveId:'course-braking-dry', driveGoal:'Vertaa radalla ennen jarrutusta kuljettua matkaa ja varsinaista jarrutusmatkaa.'}
const wet = {driveId:'course-braking-wet', driveGoal:'Kokeile samaa lähtönopeutta märällä ja kuivalla radalla ja vertaa pysähdyspaikkoja.'}
const snow = {driveId:'course-braking-snow', driveGoal:'Tarkastele lumisen radan pysähtymismatkaa eri lähtönopeuksilla.'}
const ice = {driveId:'course-braking-ice', driveGoal:'Vertaa jäällä tarvitsemaasi jarrutusmatkaa kuivaan asfalttiin.'}
const corner = {driveId:'course-corner-snow', driveGoal:'Valitse lumiseen kaarteeseen tulonopeus, jolla auto pysyy kaistallasi.'}
const iceCorner = {driveId:'course-corner-ice', driveGoal:'Sovita nopeus ennen jäistä kaarretta ja seuraa auton ajolinjaa.'}
const ruts = {driveId:'course-corner-ruts', driveGoal:'Seuraa ajolinjaa, kun pyörät kulkevat lumelta jäisiin polanneuriin.'}
const avoid = {driveId:'course-avoidance-snow', driveGoal:'Arvioi ennen kartioriviä, kuinka paljon tilaa väistö lumella tarvitsee.'}
const night = {driveId:'metsatie-night-meeting', driveGoal:'Vertaa havaintoetäisyyttä lähi- ja kaukovaloilla kohtaamisen aikana.'}
const dusk = {driveId:'koivula-pedestrian-dusk', driveGoal:'Tarkista hämärän suojatien reunat ja sovita nopeutesi siihen, mitä näet.'}
const dark = {driveId:'koivula-pedestrian-night', driveGoal:'Lähesty pimeää suojatietä niin, että huomaat jalankulkijan ja voit antaa hänelle esteettömän kulun.'}
const bank = {driveId:'koivula-snowbank-yield', driveGoal:'Lähesty lumivallin peittämää risteystä niin, että voit pysähtyä ennen risteävää liikennettä.'}
const school = {driveId:'koivula-school-zone', driveGoal:'Seuraa tien reunalla olevia lapsia ja jätä aikaa reagoida heidän liikkeisiinsä.'}

const dryGoal = {sv:'Jämför sträckan du kör före inbromsningen med själva bromssträckan på banan.', en:'On the track, compare the distance travelled before braking with the braking distance.'}
const wetGoal = {sv:'Prova samma utgångsfart på våt och torr bana och jämför var du stannar.', en:'Try the same starting speed on the wet and dry tracks and compare where you stop.'}
const snowGoal = {sv:'Jämför stoppsträckan på snöbanan vid olika utgångsfarter.', en:'Compare stopping distances on the snowy track at different starting speeds.'}
const iceGoal = {sv:'Jämför bromssträckan på is med den du behöver på torr asfalt.', en:'Compare the braking distance you need on ice with the distance on dry asphalt.'}
const cornerGoal = {sv:'Välj en ingångsfart som låter dig hålla ditt körfält i den snöiga kurvan.', en:'Choose an entry speed that lets you stay in your lane through the snowy bend.'}
const iceCornerGoal = {sv:'Anpassa farten före den isiga kurvan och följ bilens spår genom den.', en:'Adjust your speed before the icy bend and watch the line your car takes.'}
const rutsGoal = {sv:'Följ bilens körlinje när hjulen går från snö till isiga hjulspår.', en:'Watch your line as the wheels move from snow into the icy ruts.'}
const avoidGoal = {sv:'Bedöm före konraden hur mycket plats du behöver för att väja på snön.', en:'Before the row of cones, judge how much room you need to steer around it on snow.'}
const nightGoal = {sv:'Jämför hur långt du ser med halvljus och helljus när du möter en bil.', en:'Compare how far you can see on dipped and main beam when meeting an oncoming car.'}
const duskGoal = {sv:'Kontrollera båda ändarna av övergångsstället i skymningen och anpassa farten efter sikten.', en:'Check both ends of the crossing at dusk and match your speed to what you can see.'}
const darkGoal = {sv:'Närma dig övergångsstället i mörkret så att du upptäcker den gående och kan låta personen korsa vägen obehindrat.', en:'Approach the crossing after dark at a speed that lets you spot the pedestrian and give them a clear path across.'}
const bankGoal = {sv:'Närma dig korsningen där en snövall skymmer sikten så att du hinner stanna före den korsande trafiken.', en:'Approach the junction hidden by a snowbank at a speed that lets you stop short of crossing traffic.'}
const schoolGoal = {sv:'Håll uppsikt över barnen vid vägkanten och lämna tid att reagera på hur de rör sig.', en:'Watch the children at the roadside and leave yourself time to react to their movements.'}

export const conditionsQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...dry, id:'pysahdys-osat', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'Vilka två sträckor bildar stoppsträckan från det att du upptäcker en fara tills bilen står stilla?',
        choices:['Reaktionssträckan före inbromsningen och bromssträckan under inbromsningen.', 'Bara den sträcka bilen rullar efter att jag tryckt på bromsen.', 'Summan av reaktionstiden och hastighetsbegränsningen.'],
        explanation:'Bilen rör sig medan du reagerar på faran. Lägg sträckan den hinner då till sträckan den behöver för att bromsa till stillastående.', driveGoal:dryGoal.sv},
      en:{prompt:'What makes up the distance from spotting a hazard to coming to a complete stop?',
        choices:['The distance travelled while reacting plus the distance travelled under braking.', 'Only the distance travelled after I press the brake pedal.', 'The sum of reaction time and the speed limit.'],
        explanation:'The car is still moving between the moment you see the hazard and the moment you start braking. Add that distance to the braking distance.', driveGoal:dryGoal.en},
    },
    prompt:'Mistä matka vaaran havaitsemisesta auton pysähtymiseen muodostuu?',
    choices:[
      'Ennen jarrutusta kuljetusta reaktiomatkasta ja jarrutuksen aikana kuljetusta matkasta.',
      'Pelkästä matkasta, jonka auto kulkee jarrupolkimen painamisen jälkeen.',
      'Reaktioajan ja nopeusrajoituksen summasta.',
    ],
    correct:0, explanation:'Auto etenee myös havainnon ja jarrutuksen alun välisen ajan. Lisää tämä matka varsinaiseen jarrutusmatkaan.',
  },
  {
    kind:'text', ...dry, id:'reaktio-50', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'Bilen håller en jämn fart på 50 km/h. Hur långt hinner den på en sekund innan du börjar bromsa?',
        choices:['Ungefär 5 meter.', 'Ungefär 14 meter.', 'Ungefär 50 meter.'],
        explanation:'Dela hastigheten i km/h med 3,6. Vid 50 km/h färdas bilen ungefär 13,9 meter per sekund.', driveGoal:dryGoal.sv},
      en:{prompt:'At a steady 50 km/h, how far does a car travel in one second before braking starts?',
        choices:['About 5 metres.', 'About 14 metres.', 'About 50 metres.'],
        explanation:'Divide the speed in km/h by 3.6. At 50 km/h the car travels about 13.9 metres each second.', driveGoal:dryGoal.en},
    },
    prompt:'Auto kulkee tasaisesti 50 km/h. Kuinka pitkälle se etenee yhden sekunnin aikana ennen jarrutusta?',
    choices:[
      'Noin 5 metriä.',
      'Noin 14 metriä.',
      'Noin 50 metriä.',
    ],
    correct:1, explanation:'Jaa kilometritunnit luvulla 3,6. Nopeus 50 km/h on noin 13,9 metriä sekunnissa.',
  },
  {
    kind:'text', ...dry, id:'reaktio-katseviive', section:'4 ja 5 §', reading:model,
    translations:{
      sv:{prompt:'Du kör i 72 km/h. Du upptäcker en fara senare och börjar bromsa en halv sekund senare, men bromsar sedan på samma sätt. Var stannar bilen?',
        choices:['Ungefär en meter längre fram.', 'På samma ställe eftersom bromsverkan är densamma.', 'Ungefär 10 meter längre fram.'],
        explanation:'I 72 km/h färdas bilen 20 meter per sekund. På den extra halva sekunden hinner den 10 meter innan samma inbromsning börjar.', driveGoal:dryGoal.sv},
      en:{prompt:'At 72 km/h, you spot a hazard late and start braking half a second later. The braking itself is identical. Where do you stop?',
        choices:['About one metre further on.', 'At the same point because the braking force is the same.', 'About 10 metres further on.'],
        explanation:'At 20 metres per second, the car covers 10 metres in half a second. The same braking manoeuvre now starts that much further along the road.', driveGoal:dryGoal.en},
    },
    prompt:'Ajat 72 km/h. Myöhäisempi havainto siirtää muuten saman jarrutuksen alkua puolella sekunnilla. Miten pysähdyspaikka muuttuu?',
    choices:[
      'Se siirtyy noin metrin eteenpäin.',
      'Se pysyy samana, kun jarrutusteho on sama.',
      'Se siirtyy noin 10 metriä eteenpäin.',
    ],
    correct:2, explanation:'Nopeus on 20 m/s. Puolessa sekunnissa auto etenee 10 metriä ennen jarrutuksen alkamista. Samanlainen jarrutus alkaa nyt tämän verran myöhemmin.',
  },
  {
    kind:'text', ...dry, id:'pysahdys-nopeus-kaksinkertainen', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'Du fördubblar farten. Reaktionstiden är oförändrad och bilen bromsar med samma konstanta retardation. Hur ändras sträckorna?',
        choices:['Reaktionssträckan fördubblas och bromssträckan fyrdubblas.', 'Båda sträckorna fördubblas.', 'Reaktionssträckan är oförändrad och bromssträckan fördubblas.'],
        explanation:'På samma tid färdas bilen dubbelt så långt i dubbel fart. Vid konstant retardation ökar bromssträckan med hastigheten i kvadrat.', driveGoal:dryGoal.sv},
      en:{prompt:'You double your speed. Reaction time stays the same and the car brakes at the same constant rate of deceleration. How do the distances change?',
        choices:['Reaction distance doubles and braking distance quadruples.', 'Both distances double.', 'Reaction distance stays the same and braking distance doubles.'],
        explanation:'In the same time, a car travelling twice as fast covers twice the distance. At constant deceleration, braking distance increases with the square of speed.', driveGoal:dryGoal.en},
    },
    prompt:'Nopeus kaksinkertaistuu. Vertailussa reaktioaika ja jarrutuksen vakiohidastuvuus pysyvät samoina. Miten matkat muuttuvat?',
    choices:[
      'Reaktiomatka kaksinkertaistuu ja jarrutusmatka nelinkertaistuu.',
      'Molemmat matkat kaksinkertaistuvat.',
      'Reaktiomatka pysyy ennallaan ja jarrutusmatka kaksinkertaistuu.',
    ],
    correct:0, explanation:'Saman ajan aikana kuljettu matka kasvaa nopeuden suhteessa. Vakiohidastuvuudella jarrutusmatka kasvaa nopeuden neliön suhteessa.',
  },
  {
    kind:'text', ...ice, id:'pysahdys-hidastuvuus', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'Två inbromsningar börjar vid samma fart. I den andra minskar farten bara hälften så snabbt som i den första. Retardationen är konstant i båda fallen. Vad händer med bromssträckan?',
        choices:['Den halveras.', 'Den fördubblas.', 'Den är oförändrad, men inbromsningen tar längre tid.'],
        explanation:'Om farten minskar hälften så snabbt behövs dubbelt så lång sträcka för att stanna från samma fart. Sträckan mäts från bromsningens början.', driveGoal:iceGoal.sv},
      en:{prompt:'Two braking runs start at the same speed. In the second run, the constant rate of deceleration is half that of the first. What happens to the braking distance?',
        choices:['It halves.', 'It doubles.', 'It stays the same, but braking takes longer.'],
        explanation:'Stopping from the same speed at half the deceleration takes twice the distance. The comparison starts when the brakes are applied.', driveGoal:iceGoal.en},
    },
    prompt:'Kahdessa jarrutuksessa alkunopeus on sama. Toisessa vakiohidastuvuus on vain puolet ensimmäisestä. Mitä varsinaiselle jarrutusmatkalle tapahtuu?',
    choices:[
      'Se puolittuu.',
      'Se kaksinkertaistuu.',
      'Se pysyy samana, mutta jarrutusaika pitenee.',
    ],
    correct:1, explanation:'Samasta nopeudesta pysäyttäminen puolella hidastuvuudella vaatii kaksinkertaisen matkan. Vertailu alkaa jarrutuksen alusta.',
  },
  {
    kind:'text', ...snow, id:'pysahdys-lumi-50', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'I modellen ger 50 km/h en reaktionssträcka på ungefär 14 m och en bromssträcka på snö på ungefär 32 m. Hur långt färdas bilen från upptäckt till stopp?',
        choices:['Ungefär 32 meter.', 'Ungefär 18 meter.', 'Ungefär 46 meter.'],
        explanation:'14 m plus 32 m blir 46 m. Modellen räknar med en sekunds reaktionstid. Lämna extra marginal i verklig trafik.', driveGoal:snowGoal.sv},
      en:{prompt:'At 50 km/h the model gives a reaction distance of about 14 m and a braking distance on snow of about 32 m. How far does the car travel from spotting the hazard to stopping?',
        choices:['About 32 metres.', 'About 18 metres.', 'About 46 metres.'],
        explanation:'Adding 14 m and 32 m gives 46 m. The model assumes a one-second reaction time. Allow a margin in real traffic.', driveGoal:snowGoal.en},
    },
    prompt:'Vertailumallissa nopeudella 50 km/h reaktiomatka on noin 14 m ja jarrutusmatka lumella noin 32 m. Kuinka pitkän matkan auto kulkee yhteensä havainnosta pysähdykseen?',
    choices:[
      'Noin 32 metriä.',
      'Noin 18 metriä.',
      'Noin 46 metriä.',
    ],
    correct:2, explanation:'Yhteen laskettuna 14 m ja 32 m ovat 46 m. Malli käyttää yhden sekunnin reaktioaikaa. Todellisessa liikenteessä arvioon tarvitaan varaa.',
  },
  {
    kind:'text', ...ice, id:'pysahdys-pito-reaktio', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'Du jämför samma utgångsfart på torr asfalt och på is. Modellen använder en sekunds reaktionstid i båda fallen. Vilken sträcka blir lika lång?',
        choices:['Reaktionssträckan.', 'Bromssträckan.', 'Hela stoppsträckan.'],
        explanation:'Före inbromsningen färdas bilen lika långt när både tid och fart är samma. På is minskar farten långsammare i modellen, vilket ger en längre bromssträcka.', driveGoal:iceGoal.sv},
      en:{prompt:'You try the same starting speed on dry asphalt and on ice. The model assumes a one-second reaction time for both. Which distance stays the same?',
        choices:['The reaction distance.', 'The braking distance.', 'The total stopping distance.'],
        explanation:'Before braking, the same speed for the same time gives the same distance. The model assumes less deceleration on ice, which makes the braking distance longer.', driveGoal:iceGoal.en},
    },
    prompt:'Kokeilet samaa alkunopeutta kuivalla asfaltilla ja jäällä. Vertailumallin reaktioaika on molemmissa yksi sekunti. Mikä osa tuloksesta säilyy samana?',
    choices:[
      'Reaktiomatka.',
      'Jarrutusmatka.',
      'Koko pysähtymismatka.',
    ],
    correct:0, explanation:'Ennen jarrutusta auto kulkee saman nopeuden vuoksi saman matkan samassa ajassa. Mallin pienempi hidastuvuus jäällä pidentää jarrutusta.',
  },
  {
    kind:'text', ...wet, id:'pysahdys-nakema-malli', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'På våt väg ger modellen ungefär 30 m stoppsträcka vid 50 km/h. Du ser bara 25 m fri körbana. Vad gör du innan sikten skyms?',
        choices:['Jag håller farten eftersom 25 meter räcker för själva reaktionen.', 'Jag sänker farten så att jag har plats att stanna helt.', 'Jag håller farten om bilen framför kör lika fort.'],
        explanation:'Den beräknade stoppsträckan är redan längre än den fria sträcka du ser. Lämna också marginal för variationer i greppet och tiden det tar att upptäcka faran.', driveGoal:wetGoal.sv},
      en:{prompt:'On a wet road the model gives a stopping distance of about 30 m at 50 km/h. You can see only 25 m of clear lane. What do you do before the obstruction limits your view?',
        choices:['Maintain speed because 25 metres is enough just to react.', 'Slow down so I have room to come to a complete stop.', 'Maintain speed if the car ahead is travelling as fast as I am.'],
        explanation:'The calculated stopping distance already exceeds the clear distance you can see. Allow extra room for changes in grip and the time it takes to notice a hazard.', driveGoal:wetGoal.en},
    },
    prompt:'Märän tien vertailussa nopeus 50 km/h tuottaa noin 30 m pysähtymismatkan. Näet vapaata kaistaa vain 25 m. Mitä päätät ennen näkemäestettä?',
    choices:[
      'Pidän nopeuden, sillä 25 metriä riittää pelkkään reagointiin.',
      'Pienennän nopeutta, jotta tilaa jää koko pysähtymiseen.',
      'Pidän nopeuden, jos edellä kulkeva ajaa yhtä nopeasti.',
    ],
    correct:1, explanation:'Laskelman pysähtymismatka ylittää jo näkyvän vapaan matkan. Säilytä myös varaa pidon ja havaintoajan vaihtelulle.',
  },
  {
    kind:'text', ...dry, id:'pysahdys-palaute', section:'5 §',
    translations:{
      sv:{prompt:'På övningsbanan visar resultatet 8 m före inbromsningen och 12 m under inbromsningen. Vad visar de 12 metrarna?',
        choices:['Hela sträckan på 20 meter från start.', 'Sträckan bilen hann innan föraren tryckte på pedalen.', 'Sträckan från bromsningens början tills bilen stod stilla.'],
        explanation:'Sträckan före inbromsningen redovisas separat. Tillsammans blev de två sträckorna 20 m i den här körningen.', driveGoal:dryGoal.sv},
      en:{prompt:'Your track results show 8 m before braking and 12 m under braking. What does the 12 m measure?',
        choices:['The whole 20 m from the start.', 'The distance covered before the driver pressed the pedal.', 'The distance from the start of braking until the car stopped.'],
        explanation:'The results show the distance before braking separately. The two distances add up to 20 m on this run.', driveGoal:dryGoal.en},
    },
    prompt:'Radan palautteessa lukee, että ennen jarrua kului 8 m ja jarrutuksen aikana 12 m. Mitä 12 metrin luku kertoo tästä suorituksesta?',
    choices:[
      'Koko 20 metrin matkan ensimmäisestä lähtöhetkestä.',
      'Matkan, jonka auto kulki ennen kuin kuljettaja painoi poljinta.',
      'Matkan jarrutuksen alusta pysähdykseen.',
    ],
    correct:2, explanation:'Jarrun alkamista edeltävä osuus näkyy erikseen. Nämä kaksi osuutta muodostavat tässä ajossa yhteensä 20 m.',
  },
  {
    kind:'text', ...snow, id:'pysahdys-malli-mittaus', section:'5 §', reading:model,
    translations:{
      sv:{prompt:'Din bromsövning och kalkylatorn ger olika stoppsträckor vid samma angivna utgångsfart. Vad kontrollerar du först?',
        choices:['När jag började bromsa och vilken reaktionstid och retardation kalkylatorn använder.', 'Vilket resultat som är kortast, eftersom det alltid är den verkliga säkerhetsmarginalen.', 'Om båda hade samma hastighetsmärke.'],
        explanation:'Kalkylatorns antaganden kan skilja sig från det som uppmättes under körningen. Jämför sträckor med motsvarande start- och slutpunkter.', driveGoal:snowGoal.sv},
      en:{prompt:'Your track run and the calculator give different stopping distances for the same stated starting speed. What do you check first?',
        choices:['When braking started and what reaction time and deceleration the calculator assumes.', 'Which result is shorter, because that always gives the actual safety margin.', 'Whether both had the same speed limit sign.'],
        explanation:'The calculator’s assumptions may differ from the measured run. Compare distances measured between equivalent start and end points.', driveGoal:snowGoal.en},
    },
    prompt:'Oma jarrutusajo ja vertailulaskuri antavat samalla nimellisellä lähtönopeudella eri pysähtymismatkan. Mitä tarkistat ensimmäiseksi?',
    choices:[
      'Milloin jarrutus alkoi ja mitä reaktioaikaa ja hidastuvuutta laskelma olettaa.',
      'Kumpi tulos on pienempi, koska se on aina todellinen turvamarginaali.',
      'Oliko molemmissa sama nopeusrajoitusmerkki.',
    ],
    correct:0, explanation:'Laskurin oletukset ja ajon mitattu suoritus voivat erota. Vertaa samoista alku- ja loppuhetkistä mitattuja matkoja.',
  },
  {
    kind:'text', ...dry, id:'vali-sekunnit', section:'20 §', reading:anticipation,
    translations:{
      sv:{prompt:'Bilen framför passerar en lyktstolpe. Varför är det bra att räkna sekunderna tills du själv passerar stolpen?',
        choices:['Jag får reda på i vilket skick den andra bilens bromsar är.', 'Jag får ett mått på tidsavståndet. Hur många meter det motsvarar beror på farten.', 'Jag kan hålla samma antal meter vid alla hastigheter.'],
        explanation:'En fast punkt gör det lättare att uppskatta avståndet under körning. Vid högre fart motsvarar samma antal sekunder fler meter.', driveGoal:dryGoal.sv},
      en:{prompt:'The car ahead passes a lamp post. Why count the seconds until you reach the same post?',
        choices:['To find out what condition the other car’s brakes are in.', 'To estimate the time gap. The distance it represents depends on my speed.', 'To use the same gap in metres at every speed.'],
        explanation:'A fixed point helps you judge the gap while driving. The same number of seconds represents a longer distance at higher speeds.', driveGoal:dryGoal.en},
    },
    prompt:'Edellä ajava ohittaa valaisinpylvään. Miksi on hyödyllistä arvioida, montako sekuntia kestää ennen kuin itse olet pylvään kohdalla?',
    choices:[
      'Saat selville toisen auton jarrujen kunnon.',
      'Saat arvion ajallisesta välistä, jonka nopeus muuntaa metreiksi.',
      'Voit käyttää samaa metrimäärää turvavälinä kaikissa nopeuksissa.',
    ],
    correct:1, explanation:'Kiinteä vertailukohta auttaa arvioimaan väliä tien päällä. Sama sekuntimäärä vastaa suuremmalla nopeudella pidempää matkaa.',
  },
  {
    kind:'text', ...wet, id:'vali-kiilaaja', section:'5 ja 20 §', reading:anticipation,
    translations:{
      sv:{prompt:'I regnet byter en bil körfält tätt framför dig och fortsätter i din fart. Hur återställer du säkerhetsavståndet i normal trafik?',
        choices:['Jag kör närmare så att föraren byter körfält igen.', 'Jag behåller det korta avståndet resten av vägen eftersom den andra föraren orsakade situationen.', 'Jag lättar på gasen och låter avståndet växa gradvis.'],
        explanation:'Anpassa ditt avstånd till den nya situationen. När du sänker farten gradvis får också trafiken bakom tid att reagera.', driveGoal:wetGoal.sv},
      en:{prompt:'In the rain, a car cuts in close ahead of you and continues at your speed. In normal traffic, how do you restore a safe gap?',
        choices:['Accelerate closer to make the driver leave my lane.', 'Keep the short gap for the rest of the trip because the other car caused it.', 'Ease off the accelerator and let the gap grow gradually.'],
        explanation:'Adjust your following distance to the new situation. Reducing speed smoothly also gives drivers behind you time to react.', driveGoal:wetGoal.en},
    },
    prompt:'Auto vaihtaa sateella kaistaa tiiviisti eteesi ja jää samaan nopeuteen. Miten rakennat turvavälin takaisin tavallisessa liikenteessä?',
    choices:[
      'Kiihdytän lähemmäs, jotta kuljettaja vaihtaa pois kaistaltani.',
      'Pidän uuden lyhyen välin loppumatkan, koska toinen auto aiheutti tilanteen.',
      'Kevennän kaasua ja annan välin kasvaa hallitusti.',
    ],
    correct:2, explanation:'Oman auton etäisyys pitää sovittaa muuttuneeseen tilanteeseen. Hallittu nopeuden vähennys antaa myös takana tuleville aikaa reagoida.',
  },
  {
    kind:'text', ...ice, id:'keli-rajoitus-jaakelissa', section:'5 §', reading:weather,
    translations:{
      sv:{prompt:'Strax efter ett hastighetsmärke övergår bar asfalt i blankis. Hur väljer du fart?',
        choices:['Jag bedömer greppet på nytt och saktar in före isen.', 'Jag håller den skyltade farten eftersom den gäller just den här vägen.', 'Jag kör närmare bilen framför för att se tidigare när den bromsar.'],
        explanation:'Hastighetsbegränsningen anger högsta tillåtna fart. På halt väglag kan du behöva köra betydligt långsammare.', driveGoal:iceGoal.sv},
      en:{prompt:'Just beyond a speed limit sign, bare asphalt gives way to smooth ice. How do you choose your speed?',
        choices:['Reassess the grip and slow down before the ice.', 'Keep to the posted speed because it was chosen for this road.', 'Move closer to the car ahead so I can see it brake sooner.'],
        explanation:'The speed limit is an upper limit. The conditions may call for a much lower speed.', driveGoal:iceGoal.en},
    },
    prompt:'Tie muuttuu paljaasta asfaltista peilijääksi heti nopeusrajoitusmerkin jälkeen. Miten valitset ajonopeuden?',
    choices:[
      'Arvioin pidon uudelleen ja hiljennän ennen jäistä osuutta.',
      'Pidän merkin osoittaman nopeuden, koska se on asetettu juuri tälle tielle.',
      'Siirryn lähemmäs edellä ajavaa, jotta näen hänen jarrutuksensa aiemmin.',
    ],
    correct:0, explanation:'Nopeusrajoitus on yläraja. Kelin edellyttämä turvallinen nopeus voi jäädä siitä selvästi.',
  },
  {
    kind:'text', ...ice, id:'keli-silta', section:'4 ja 5 §', reading:blackIce,
    translations:{
      sv:{prompt:'Temperaturen ligger nära noll. Vägen har sett torr ut och du närmar dig en bro. Vad behöver du räkna med?',
        choices:['Greppet på den senaste kilometern visar säkert vilket grepp jag har på bron.', 'Bron kan vara halare än resten av vägen, så jag anpassar farten före bron.', 'Broräckena hindrar vägbanan från att frysa.'],
        explanation:'Brobanan kyls också underifrån. Greppet på vägen fram till bron säger inte säkert hur halt det är på själva bron.', driveGoal:iceGoal.sv},
      en:{prompt:'The temperature is close to freezing. The road has looked dry as you approach a bridge. What do you allow for?',
        choices:['The last kilometre tells me exactly how much grip I will have.', 'The bridge may be more slippery than the road, so I adjust my speed before reaching it.', 'The bridge railings keep the road surface from freezing.'],
        explanation:'A bridge deck cools from below as well. The grip you felt on the approach may change on the bridge.', driveGoal:iceGoal.en},
    },
    prompt:'Ilma on lähellä nollaa. Lähestyt siltaa, vaikka tie ennen siltaa on näyttänyt kuivalta. Mihin varaudut?',
    choices:[
      'Pidon voi päätellä varmasti viimeisestä kilometristä.',
      'Sillan pinta voi olla muuta tietä liukkaampi, joten sovitan nopeuden ennen sillalle ajoa.',
      'Sillan kaiteet estävät tienpinnan jäätymisen.',
    ],
    correct:1, explanation:'Sillan kansi jäähtyy myös alapuolelta. Aiemman tienpinnan tuntuma ei takaa samaa pitoa sillalla.',
  },
  {
    kind:'text', ...iceCorner, id:'keli-musta-jaa', section:'4 ja 5 §', reading:blackIce,
    translations:{
      sv:{prompt:'En höstmorgon ser en skuggig kurva mörk och fuktig ut. Temperaturen är nära noll. Vad kan det betyda?',
        choices:['Det kan bara finnas is där jag ser vit frost.', 'Den svarta asfalten visar att greppet är lika bra som på sommaren.', 'Tunn is kan vara svår att skilja från en våt vägyta.'],
        explanation:'Beläggningens färg kan synas genom tunn is. Räkna med sämre grepp redan när du närmar dig kurvan.', driveGoal:iceCornerGoal.sv},
      en:{prompt:'On an autumn morning, a shaded bend looks dark and damp. The temperature is close to freezing. What might this mean?',
        choices:['There can only be ice where white frost is visible.', 'Black asphalt guarantees summer levels of grip.', 'A thin layer of ice can be hard to distinguish from a wet surface.'],
        explanation:'The road colour can show through thin ice. Allow for a possible loss of grip before you enter the bend.', driveGoal:iceCornerGoal.en},
    },
    prompt:'Syysaamuna varjoisan mutkan pinta näyttää tummalta ja kostealta. Lämpötila on lähellä nollaa. Mikä on perusteltu tulkinta?',
    choices:[
      'Jäätä voi olla vain kohdassa, jossa näkyy valkoista huurretta.',
      'Musta asfaltti kertoo, että pito on varmasti kesäkelin veroinen.',
      'Ohut jää voi olla vaikea erottaa märästä pinnasta.',
    ],
    correct:2, explanation:'Ohut jää voi jättää päällysteen värin näkyviin. Ennakoi pidon mahdollinen heikkeneminen jo ennen mutkaa.',
  },
  {
    kind:'text', driveId:'koivula-pedestrian-snowfall', driveGoal:'Aloita hidastaminen lumisella tiellä ennen suojatietä ja anna jalankulkijalle tilaa.', id:'keli-ensilumi', section:'5 ja 20 §', reading:weather,
    translations:{
      sv:{prompt:'När du startade var vägen bar. Nu är en livlig korsning täckt av nysnö. Hur ändrar du din körning på väg fram till korsningen?',
        choices:['Jag saktar in tidigare och lämnar mer plats till bilen framför.', 'Jag bromsar på samma ställe och från samma fart som på sommaren.', 'Jag väntar med att bromsa till stopplinjen där snön ser slät ut.'],
        explanation:'Nysnön förändrar väggreppet. Om du börjar sakta in tidigare får du mer utrymme att stanna före kön eller linjen.', driveGoal:'Börja sakta in på den snöiga vägen före övergångsstället och ge den gående plats.'},
      en:{prompt:'The road was clear when you set off. Now fresh snow covers a busy junction. What do you change on the approach?',
        choices:['Start slowing earlier and leave more room behind the car ahead.', 'Use my usual summer braking point and approach speed.', 'Wait until the stop line to brake, where the snow looks smooth.'],
        explanation:'Fresh snow changes the grip available. Slowing earlier leaves room to stop before a queue or the line.', driveGoal:'Start slowing on the snowy road before the crossing and give the pedestrian room.'},
    },
    prompt:'Ajon alussa tie oli sula. Nyt vilkas risteys on tuoreen lumen peitossa. Mitä muutat lähestymisessäsi?',
    choices:[
      'Aloitan hidastamisen aiemmin ja jätän enemmän tilaa edellä ajavaan.',
      'Käytän kesältä tuttua jarrutuskohtaa muuttamatta nopeutta.',
      'Jarrutan vasta pysäytysviivan luona, missä lumi näyttää sileältä.',
    ],
    correct:0, explanation:'Uusi pinta muuttaa käytettävissä olevaa pitoa. Aikaisempi hidastaminen jättää varaa pysähtyä ennen jonoa tai viivaa.',
  },
  {
    kind:'text', ...corner, id:'keli-mutka-tulonopeus', section:'5 §',
    translations:{
      sv:{prompt:'Du kör på en raksträcka mot en snötäckt kurva. När är det bäst att ta ner farten som mest?',
        choices:['Först i den tväraste delen av kurvan medan jag vrider mer på ratten.', 'På raksträckan innan jag styr in i kurvan.', 'Först när bilen når kantlinjen på kurvans utsida.'],
        explanation:'I kurvan behövs en del av däckens grepp för att ändra riktning. En måttlig ingångsfart ger större marginal för styrningen.', driveGoal:cornerGoal.sv},
      en:{prompt:'You are on a straight road approaching a snowy bend. When is the best time to do most of the slowing down?',
        choices:['At the sharpest part of the bend, while steering more sharply.', 'On the straight, before steering into the bend.', 'Only when the car reaches the edge line on the outside of the bend.'],
        explanation:'In the bend, changing direction uses some of the tyres’ available grip. A moderate entry speed leaves more grip for steering.', driveGoal:cornerGoal.en},
    },
    prompt:'Lähestyt lumista kaarretta suoralla tiellä. Milloin suurin tarvittava nopeuden vähennys kannattaa tehdä?',
    choices:[
      'Vasta mutkan jyrkimmässä kohdassa samalla, kun lisään ohjausta.',
      'Jo suoralla ennen kaarteeseen ohjaamista.',
      'Vasta kun ulkokaarteen reunaviiva jää auton alle.',
    ],
    correct:1, explanation:'Kaarteessa osa renkaiden pidosta tarvitaan auton suunnan muuttamiseen. Maltillinen tulonopeus jättää enemmän varaa ohjaukselle.',
  },
  {
    kind:'text', ...iceCorner, id:'keli-jaakaarre', section:'5 §',
    translations:{
      sv:{prompt:'I en isig kurva börjar bilen glida mot ytterkanten. Vad kan du ändra nästa gång för att hålla ditt spår genom samma kurva?',
        choices:['Jag går in med högre fart för att tillbringa kortare tid på isen.', 'Jag börjar närmare det mötande körfältet för att få mer utrymme.', 'Jag sänker farten innan jag går in i kurvan.'],
        explanation:'Ju högre fart i en kurva med samma radie, desto mer sidgrepp behövs. Lägre fart minskar kravet på grepp.', driveGoal:iceCornerGoal.sv},
      en:{prompt:'On an icy bend the car starts running wide. On the next attempt, what will help you hold your line through the same bend?',
        choices:['Enter faster so I spend less time on the ice.', 'Start closer to the oncoming lane to give myself more space.', 'Choose a lower speed before entering the bend.'],
        explanation:'For a bend of the same radius, higher speed demands more lateral grip. Reducing speed reduces the grip needed.', driveGoal:iceCornerGoal.en},
    },
    prompt:'Jäisessä mutkassa auto alkaa kulkea kohti ulkoreunaa. Mikä muutos seuraavan yrityksen alussa auttaa pitämään saman kaarteen ajolinjan?',
    choices:[
      'Valitsen suuremman tulonopeuden, jotta liukas kohta kestää vähemmän aikaa.',
      'Aloitan lähempää vastaantulevien kaistaa saadakseni enemmän tilaa.',
      'Valitsen pienemmän tulonopeuden ennen kaarretta.',
    ],
    correct:2, explanation:'Sama kaarresäde vaatii suuremmalla nopeudella enemmän sivuttaispitoa. Nopeuden pienentäminen laskee pitovaatimusta.',
  },
  {
    kind:'text', ...ruts, id:'keli-polanne', section:'5 §',
    translations:{
      sv:{prompt:'På en snötäckt väg glänser hjulspåren av is. Mellan spåren ser snön grövre ut. Vad behöver du tänka på när du väljer körlinje?',
        choices:['Greppet kan ändras mitt i en sväng när hjulen korsar spårkanten.', 'Greppet är likadant överallt i samma körfält.', 'Det djupaste spåret ger alltid bäst grepp i en kurva.'],
        explanation:'Underlaget kan växla även under ett enskilt däck. Måttlig fart ger dig tid att anpassa styrningen när greppet förändras.', driveGoal:rutsGoal.sv},
      en:{prompt:'The wheel ruts in a snowy road shine with ice. The snow between them looks rougher. What matters when choosing your line?',
        choices:['Grip can change mid-turn as the wheels cross the edge of a rut.', 'Every part of the same lane offers the same grip.', 'The deepest rut always gives the best grip in a bend.'],
        explanation:'The surface can change under even a single tyre. A moderate speed gives you time to adjust your steering as grip changes.', driveGoal:rutsGoal.en},
    },
    prompt:'Lumisen tien ajourat kiiltävät jäästä, ja urien välissä näkyy karkeampaa lunta. Mikä on tärkeää ajolinjan kannalta?',
    choices:[
      'Pito voi vaihtua kesken ohjausliikkeen, kun pyörät ylittävät uran reunan.',
      'Kaikki saman kaistan kohdat tarjoavat saman pidon.',
      'Syvin ura antaa aina parhaan mahdollisen pidon kaarteeseen.',
    ],
    correct:0, explanation:'Tienpinta voi vaihtua yksittäisenkin renkaan alla. Maltillinen nopeus antaa aikaa mukauttaa ohjausta pidon muuttuessa.',
  },
  {
    kind:'text', ...avoid, id:'keli-vaisto', section:'4 ja 5 §',
    translations:{
      sv:{prompt:'På snöbanan måste du väja för koner. Varför blir det lättare om du ser hindret tidigt?',
        choices:['En tidig upptäckt ökar friktionen mellan däcken och snön.', 'Jag hinner sänka farten och planera en mjukare undanmanöver.', 'Om jag ser hindret tidigt försvinner det när jag bromsar hårt.'],
        explanation:'Du får mer tid och utrymme att agera. Greppet är detsamma, men bilen behöver inte ändra riktning lika tvärt.', driveGoal:avoidGoal.sv},
      en:{prompt:'On the snowy track you need to steer around cones. Why does seeing the obstacle earlier help?',
        choices:['Spotting it early increases friction between the tyres and the snow.', 'I have time to slow down and plan a gentler steering manoeuvre.', 'An obstacle spotted early disappears when I brake hard.'],
        explanation:'Anticipation gives you more time and space. Grip stays the same, but the car can change direction less abruptly.', driveGoal:avoidGoal.en},
    },
    prompt:'Kartiot pakottavat väistämään lumella. Miksi aiemmin havaittu este parantaa onnistumisen mahdollisuutta?',
    choices:[
      'Nopea havainto kasvattaa renkaiden ja lumen välistä kitkaa.',
      'Voin laskea nopeutta ja suunnitella loivemman ohjausliikkeen.',
      'Ajoissa nähty este poistuu, kun painan jarrun pohjaan.',
    ],
    correct:1, explanation:'Ennakointi lisää käytössä olevaa aikaa ja tilaa. Pidon raja pysyy samana, mutta auton suunnan ei tarvitse muuttua yhtä äkillisesti.',
  },
  {
    kind:'text', ...ice, id:'keli-neliveto', section:'5 §',
    translations:{
      sv:{prompt:'En fyrhjulsdriven bil kommer lätt iväg från en hal korsning. Vad säger starten om hur lätt det blir att stanna?',
        choices:['Fyrhjulsdrift halverar bromssträckan i alla väglag.', 'Om hjulen inte slirar vid start blir bromssträckan densamma som på torr väg.', 'En lätt start visar inte att stoppsträckan är kort.'],
        explanation:'Fler drivande hjul kan hjälpa bilen att få ner kraften i vägen när den startar. Vid inbromsning har bland annat farten och däckens väggrepp betydelse.', driveGoal:iceGoal.sv},
      en:{prompt:'A four-wheel-drive car pulls away easily at a slippery junction. What does that tell you about stopping?',
        choices:['Four-wheel drive halves braking distance in all conditions.', 'If the wheels do not spin when pulling away, braking distance is the same as on a dry road.', 'An easy start does not establish that the stopping distance will be short.'],
        explanation:'Driving more wheels can help transmit power when moving off. When braking, factors include speed and the tyres’ grip on the road.', driveGoal:iceGoal.en},
    },
    prompt:'Nelivetoinen auto lähtee liukkaasta risteyksestä vaivattomasti. Mitä liikkeellelähdöstä voi päätellä edessä olevasta pysähtymisestä?',
    choices:[
      'Neliveto puolittaa jarrutusmatkan kaikissa keleissä.',
      'Jos pyörät eivät luista lähdössä, jarrutusmatka on sama kuin kuivalla.',
      'Hyvä liikkeellelähtö ei vielä osoita, että pysähtymismatka olisi lyhyt.',
    ],
    correct:2, explanation:'Vetävien pyörien määrä auttaa välittämään voimaa lähdössä. Jarrutuksessa ratkaisevat muun muassa nopeus ja renkaiden pito tienpintaan.',
  },
  {
    kind:'text', ...wet, id:'keli-vesiurassa', section:'5 §',
    translations:{
      sv:{prompt:'Vid skyfall har vatten samlats i hjulspåren. Vad gör du innan du når vattnet?',
        choices:['Jag sänker farten i god tid och håller en kontrollerad körlinje.', 'Jag ökar farten så att däcken kan tränga undan mer vatten.', 'Jag byter körfält tvärt utan att kontrollera trafiken bredvid.'],
        explanation:'Vattenmängden och farten påverkar risken för vattenplaning. Anpassa farten innan däcken tappar greppet.', driveGoal:wetGoal.sv},
      en:{prompt:'Heavy rain has left standing water in the wheel ruts. What should you do before reaching it?',
        choices:['Reduce speed in good time and keep my line under control.', 'Accelerate so the tyres can clear more water.', 'Change lanes suddenly without checking the traffic beside me.'],
        explanation:'Water depth and speed affect the risk of aquaplaning. Adjust your speed before the tyres start to lose grip.', driveGoal:wetGoal.en},
    },
    prompt:'Rankkasateessa ajouriin on kertynyt näkyvästi vettä. Mikä on järkevä ensimmäinen päätös ennen vesikerrosta?',
    choices:[
      'Pienennän nopeutta ajoissa ja pidän ajolinjan hallittuna.',
      'Kiihdytän, jotta renkaat ehtivät syrjäyttää enemmän vettä.',
      'Teen äkillisen kaistanvaihdon tarkistamatta viereistä liikennettä.',
    ],
    correct:0, explanation:'Veden määrä ja nopeus vaikuttavat vesiliirron riskiin. Nopeutta kannattaa sovittaa ennen kuin renkaiden ote heikkenee.',
  },
  {
    kind:'text', ...wet, id:'keli-roiske', section:'5 ja 20 §', reading:weather,
    translations:{
      sv:{prompt:'Vattendimman bakom en lastbil skymmer sikten. Hur får du mer tid att upptäcka att kön saktar in?',
        choices:['Jag kör så nära lastbilen som möjligt och följer dess bakljus.', 'Jag ökar avståndet och anpassar farten efter sikten.', 'Jag håller samma avstånd och tittar bara på kantlinjen.'],
        explanation:'Ett större avstånd ger dig tid att upptäcka förändringar. När sikten blir kortare behöver du också anpassa farten.', driveGoal:wetGoal.sv},
      en:{prompt:'Spray from a lorry’s tyres obscures your view ahead. How can you give yourself more time to notice a queue slowing?',
        choices:['Drive as close as possible to the lorry and follow its tail lights.', 'Increase the gap and adjust speed to the distance I can see.', 'Keep the same gap and look only at the edge line.'],
        explanation:'A larger gap gives you more time to spot changes. When you can see less of the road, adjust your speed as well.', driveGoal:wetGoal.en},
    },
    prompt:'Kuorma-auton renkaista nouseva vesisumu peittää näkymää eteen. Miten saat lisää aikaa havaita jonon hidastuminen?',
    choices:[
      'Ajan mahdollisimman lähelle kuorma-auton perää sen valoja seuraten.',
      'Kasvatan etäisyyttä ja sovitan nopeuden näkyvyyteen.',
      'Pidän välin muuttumattomana ja katson pelkästään tien reunaviivaa.',
    ],
    correct:1, explanation:'Suurempi väli antaa aikaa havaita muutokset. Kun näkymä lyhenee, tarvitaan myös siihen sopiva nopeus.',
  },
  {
    kind:'text', ...bank, id:'keli-maki-nakema', section:'5 §',
    translations:{
      sv:{prompt:'Du närmar dig ett backkrön och ser ännu inte vägen på andra sidan. Vad avgör vilken fart som är lämplig?',
        choices:['Jag känner vägen och utgår därför från att den är fri.', 'Jag håller samma fart som på raksträckan om ingen kör bakom mig.', 'Jag måste kunna stanna på den del av vägen som jag ser är fri.'],
        explanation:'Även vägens form kan begränsa sikten. Anpassa farten innan krönet skymmer nästa vägavsnitt.', driveGoal:bankGoal.sv},
      en:{prompt:'You are approaching the crest of a hill and cannot yet see the road beyond. What determines a suitable approach speed?',
        choices:['I know the route, so I assume the road is clear.', 'Keep the speed from the previous straight if there is no traffic behind.', 'I must be able to stop within the stretch of road I can see is clear.'],
        explanation:'The shape of the road can shorten your view. Choose your speed before the crest hides the next stretch.', driveGoal:bankGoal.en},
    },
    prompt:'Lähestyt kuperaa mäenharjaa, jonka takana tietä ei vielä näy. Mikä määrää sopivan lähestymisnopeuden?',
    choices:[
      'Oletan tien olevan vapaa, koska reitti on minulle tuttu.',
      'Pidän edellisen suoran nopeuden, jos takana ei näy liikennettä.',
      'Minun pitää pystyä pysähtymään vapaaksi näkemälläni tieosuudella.',
    ],
    correct:2, explanation:'Näkemä voi lyhentyä myös tien muodon vuoksi. Valitse nopeus ennen kuin harjanne peittää seuraavan tieosuuden.',
  },
  {
    kind:'text', ...school, id:'keli-lumivalli-lapsi', section:'4 ja 29 §',
    translations:{
      sv:{prompt:'Barn åker stjärtlapp nedför en snövall i en gård nära gatan. Vad är viktigt att hålla utkik efter?',
        choices:['Jag bedömer vart ett barn kan glida härnäst och lämnar utrymme att stanna.', 'Jag håller bara koll på om någon redan är ute på körbanan.', 'Jag avgör åt vilket håll barnen kommer att röra sig enbart utifrån vart de tittar.'],
        explanation:'Ett barn kan snabbt glida ut på körbanan. Att vara särskilt försiktig innebär också att förutse nästa möjliga rörelse.', driveGoal:schoolGoal.sv},
      en:{prompt:'Children are sledging down a snowbank in a yard close to the street. What should you watch for?',
        choices:['Consider where a child could slide next and leave room to stop.', 'Watch only for someone already on the carriageway.', 'Decide where the children will go solely from where they are looking.'],
        explanation:'A child can slide onto the road quickly. Taking particular care includes anticipating where the child might move next.', driveGoal:schoolGoal.en},
    },
    prompt:'Lapset laskevat liukurilla pihan lumivallilta lähellä katua. Mikä havainnoinnissa on olennaista?',
    choices:[
      'Arvioin myös, mihin lapsi voi seuraavaksi liukua, ja varaan pysähtymistilaa.',
      'Seuraan vain sitä, onko ajoradalla juuri nyt joku.',
      'Päätän lasten liikesuunnan pelkästään heidän katseestaan.',
    ],
    correct:0, explanation:'Lapsen liike voi jatkua ajoradalle nopeasti. Erityinen varovaisuus tarkoittaa myös seuraavan mahdollisen liikkeen ennakointia.',
  },
  {
    kind:'text', ...snow, id:'keli-jono-hidastuu', section:'4 ja 20 §', reading:anticipation,
    translations:{
      sv:{prompt:'På en snöig väg ser du bromsljus tändas flera bilar längre fram. Bilen framför dig håller ännu jämn fart. Hur använder du det du ser?',
        choices:['Jag väntar alltid tills bilen närmast framför bromsar hårt innan jag gör något.', 'Jag lättar på gasen och förbereder mig på att också min del av kön snart saktar in.', 'Jag minskar avståndet så att ingen kan köra in mellan oss.'],
        explanation:'Genom att titta längre fram kan du sakta in gradvis och behålla avståndet. Då behöver du inte förlita dig på en inbromsning i sista stund.', driveGoal:snowGoal.sv},
      en:{prompt:'On a snowy road, several cars further up the queue show brake lights. The car immediately ahead is still moving steadily. How do you use that information?',
        choices:['Always wait until the car immediately ahead brakes hard before making any change.', 'Ease off the accelerator and prepare for the slowdown to reach me.', 'Close the gap so other drivers cannot move in between us.'],
        explanation:'Looking further ahead lets you slow gradually and keep your gap. You have more options than braking at the last moment.', driveGoal:snowGoal.en},
    },
    prompt:'Näet usean auton jarruvalot kauempana lumisessa jonossa, mutta edelläsi ajava etenee vielä tasaisesti. Miten hyödynnät havaintoa?',
    choices:[
      'Odotan aina oman edellä ajavan voimakasta jarrutusta ennen mitään muutosta.',
      'Kevennän kaasua ja varaudun siihen, että hidastuminen etenee omalle kohdalleni.',
      'Kavennan väliä, jotta muut eivät ehdi jonoon väliimme.',
    ],
    correct:1, explanation:'Kauemmas katsomalla voit hidastaa asteittain ja säilyttää välin. Et jää pelkän viime hetken jarrutuksen varaan.',
  },
  {
    kind:'text', ...dusk, id:'valo-paiva', section:'49 §',
    translations:{
      sv:{prompt:'Du kör personbil mitt på dagen i klart väder och god sikt. Vilken belysning ska du använda framtill?',
        choices:['Ingen belysning i tätort eftersom jag själv ser vägen.', 'Enbart parkeringsljus så länge det är dagsljus.', 'Körljus eller varselljus.'],
        explanation:'Även i klart dagsljus ska körljusen eller varselljusen vara tända när du kör personbil.', driveGoal:duskGoal.sv},
      en:{prompt:'You are driving a car in clear daylight with good visibility. Which front lights should be on?',
        choices:['None in a built-up area because I can see the road myself.', 'Only the parking lights whenever it is daylight.', 'Headlights or daytime running lights.'],
        explanation:'Even in good daylight, a moving car must have its headlights or daytime running lights on.', driveGoal:duskGoal.en},
    },
    prompt:'Ajat henkilöautolla keskellä kirkasta päivää ja näkyvyys on hyvä. Mikä on etuvalojen käytön lähtökohta ajossa?',
    choices:[
      'Ajan ilman valoja taajamassa, koska näen tien itse.',
      'Käytän pelkästään seisontavaloja kaikessa päivänvalossa.',
      'Käytän ajovaloja tai huomiovaloja.',
    ],
    correct:2, explanation:'Myös hyvässä päivänvalossa henkilöautossa käytetään ajon aikana ajovaloja tai huomiovaloja.',
  },
  {
    kind:'text', ...dusk, id:'valo-hamara', section:'49 §',
    translations:{
      sv:{prompt:'Det börjar skymma. Bilens varselljus lyser framtill men bakljusen är släckta. Vad gör du?',
        choices:['Jag väljer ett läge där både körljusen och bakljusen lyser.', 'Jag använder bara varselljusen så länge jag ser körfältslinjerna.', 'Jag tänder bara dimbakljuset i stället för de vanliga bakljusen.'],
        explanation:'I skymning måste bilen synas också bakifrån. Kontrollera vilka lampor som faktiskt lyser även om bilen har ett automatiskt ljusläge.', driveGoal:duskGoal.sv},
      en:{prompt:'Dusk is setting in. The daytime running lights are on at the front, but the rear lights are off. What do you do?',
        choices:['Select a setting that turns on both the headlights and the rear lights.', 'Leave only the daytime running lights on while I can see the lane markings.', 'Turn on just the rear fog light to replace the other rear lights.'],
        explanation:'Other road users need to see the car from behind at dusk. Check which lights are actually on, even if the car has an automatic setting.', driveGoal:duskGoal.en},
    },
    prompt:'Ilta hämärtyy. Auton huomiovalot palavat edessä, mutta takavalot ovat pimeinä. Mitä teet?',
    choices:[
      'Valitsen valaistuksen, jolla ajovalot ja takavalot palavat.',
      'Jätän huomiovalot päälle yksinään, jos näen kaistaviivat.',
      'Sytytän vain takasumuvalon korvaamaan muut takavalot.',
    ],
    correct:0, explanation:'Hämärässä muun liikenteen on voitava havaita auto myös takaa. Varmista valojen toiminta, vaikka autossa olisi automaattiasento.',
  },
  {
    kind:'text', ...wet, id:'valo-paivasade', section:'49 §',
    translations:{
      sv:{prompt:'Det är mitt på dagen men kraftigt regn försämrar sikten tydligt. Varför kontrollerar du körljusen och bakljusen?',
        choices:['De behövs under körning bara efter solnedgången.', 'När sikten är nedsatt måste de användas också på dagen.', 'De behövs bara om ett annat fordon redan kör bakom mig.'],
        explanation:'Det är den faktiska sikten som avgör också i dagsljus. Om det är ljust ute kan automatiken låta varselljusen vara på trots regnet.', driveGoal:wetGoal.sv},
      en:{prompt:'It is only midday, but heavy rain is noticeably reducing visibility. Why check both the headlights and the rear lights?',
        choices:['They are only needed when driving after sunset.', 'Reduced visibility requires them even in daytime.', 'They are needed only if another vehicle is already following me.'],
        explanation:'Actual visibility matters as well as the time of day. Bright ambient light may leave the car in daytime running light mode despite the rain.', driveGoal:wetGoal.en},
    },
    prompt:'Kello on vasta keskipäivä, mutta voimakas sade heikentää näkyvyyttä selvästi. Miksi tarkistat ajovalot ja takavalot?',
    choices:[
      'Ne ovat ajossa tarpeen vain auringonlaskun jälkeen.',
      'Heikentynyt näkyvyys edellyttää niiden käyttöä myös päivällä.',
      'Niitä tarvitaan vain, jos perässä ajaa jo toinen ajoneuvo.',
    ],
    correct:1, explanation:'Kellonajan lisäksi ratkaisevat todelliset näkyvyysolosuhteet. Kirkas ympäristövalo saattaa pitää auton huomiovalotilassa sateestakin huolimatta.',
  },
  {
    kind:'text', ...night, id:'valo-kohtaaminen', section:'49 §',
    translations:{
      sv:{prompt:'En mötande bil kommer fram ur en kurva på en obelyst väg. När växlar du från helljus till halvljus?',
        choices:['Jag väntar alltid tills bilarna är jämsides.', 'Jag väntar på att den mötande föraren blinkar åt mig.', 'Jag bländar av innan mitt helljus kan blända den mötande föraren.'],
        explanation:'Risken för bländning avgör. Var du behöver blända av beror bland annat på vägens form och fordonens läge.', driveGoal:nightGoal.sv},
      en:{prompt:'An oncoming car appears around a bend on an unlit road. When do you switch from main beam to dipped headlights?',
        choices:['Always wait until the cars are alongside each other.', 'Wait for the oncoming driver to flash their lights at me.', 'Dip before my main beam could dazzle the other driver.'],
        explanation:'Decide based on the risk of dazzling the driver. The shape of the road and the positions of both vehicles affect when you need to dip.', driveGoal:nightGoal.en},
    },
    prompt:'Vastaantuleva auto ilmestyy valaisemattoman tien kaarteesta. Millä perusteella päätät siirtyä kaukovaloilta lähivaloille?',
    choices:[
      'Odotan aina siihen asti, että autot ovat rinnakkain.',
      'Odotan vastaantulijan antamaa valomerkkiä ennen vaihtamista.',
      'Vaihdan ennen kuin kaukovaloni voivat häikäistä toista kuljettajaa.',
    ],
    correct:2, explanation:'Häikäisyn mahdollisuus ratkaisee. Tarkka vaihtokohta riippuu muun muassa tien muodosta ja ajoneuvojen sijainnista.',
  },
  {
    kind:'text', ...night, id:'valo-edella', section:'49 §',
    translations:{
      sv:{prompt:'I mörkret har du hunnit upp en personbil som kör åt samma håll. Du kör nu nära bakom den. Hur använder du belysningen?',
        choices:['Jag använder halvljus och ser till att avståndet är säkert.', 'Jag behåller helljuset så länge jag inte ser mötande trafik.', 'Jag släcker alla lampor framtill eftersom bilen framför lyser upp vägen.'],
        explanation:'Helljus får inte användas nära bakom ett annat fordon. Ljuset kan träffa den framförvarande förarens speglar.', driveGoal:nightGoal.sv},
      en:{prompt:'After dark you catch up with a car going your way and are now close behind it. How do you use your lights?',
        choices:['Use dipped headlights and keep a safe following distance.', 'Keep main beam on as long as I cannot see oncoming traffic.', 'Switch off all front lights because the car ahead lights the road.'],
        explanation:'Main beam is prohibited when driving close behind another vehicle. The light can shine into the driver’s mirrors.', driveGoal:nightGoal.en},
    },
    prompt:'Saavutat pimeällä samaan suuntaan ajavan henkilöauton ja ajat jo lähellä sen takana. Miten käytät valoja?',
    choices:[
      'Käytän lähivaloja ja säilytän turvallisen välin.',
      'Pidän kaukovalot päällä, kunhan vastaan ei näy ketään.',
      'Sammutan kaikki etuvalot, koska edellä ajavan valot valaisevat tien.',
    ],
    correct:0, explanation:'Lähellä toisen ajoneuvon takana ajettaessa kaukovalot ovat kielletyt. Valo voi osua edellä ajavan peileihin.',
  },
  {
    kind:'text', ...dark, id:'valo-katuvalaistus', section:'49 §',
    translations:{
      sv:{prompt:'I mörkret kör du från en obelyst väg in på en gata med fungerande gatubelysning. Hur ändrar du bilens belysning?',
        choices:['Jag behåller helljuset om jag inte ser några bilar just nu.', 'Jag växlar till halvljus och låter bakljusen vara tända.', 'Jag släcker körljusen längs hela den upplysta sträckan.'],
        explanation:'Helljus får inte användas på en belyst väg. Även med gatubelysning behöver bilen egen belysning i mörkret.', driveGoal:darkGoal.sv},
      en:{prompt:'At night you leave an unlit road and enter a street with working street lighting. How do you adjust your lights?',
        choices:['Keep main beam on if there are no cars in sight right now.', 'Switch to dipped headlights and keep the rear lights on.', 'Turn off the headlights throughout the lit section.'],
        explanation:'Main beam must not be used on a lit road. The car still needs its own lights after dark.', driveGoal:darkGoal.en},
    },
    prompt:'Valaisematon tie vaihtuu toimivilla katuvaloilla valaistuksi kaduksi. Miten muutat valojen käyttöä pimeällä?',
    choices:[
      'Jatkan kaukovaloilla, jos kadulla ei juuri nyt näy autoja.',
      'Siirryn lähivaloille ja pidän takavalot toiminnassa.',
      'Sammutan ajovalot koko valaistun osuuden ajaksi.',
    ],
    correct:1, explanation:'Valaistulla tiellä ei käytetä kaukovaloja. Katuvalaistus ei poista auton oman valaistuksen tarvetta pimeällä.',
  },
  {
    kind:'text', ...night, id:'valo-palautus', section:'5 ja 49 §',
    translations:{
      sv:{prompt:'Du har passerat den mötande bilen på en obelyst landsväg. Vägen framför är fri och du bländar ingen. Hur kan du se längre längs vägrenen?',
        choices:['Jag håller blicken på den passerade bilen i spegeln.', 'Jag släcker framlamporna en stund så att ögonen vänjer sig vid mörkret.', 'Jag växlar tillbaka till helljus och kontrollerar också vägkanterna.'],
        explanation:'När helljus får användas kan du se längre. Längs vägrenen kan du nu upptäcka någon som tidigare var svår att se.', driveGoal:nightGoal.sv},
      en:{prompt:'You have passed an oncoming car on an unlit rural road. No other vehicles are ahead and you will not dazzle anyone. What helps you check the verge further ahead?',
        choices:['Keep watching the car I passed in the mirror.', 'Turn off the front lights briefly to let my eyes adapt to the dark.', 'Switch back to main beam and scan the road edges too.'],
        explanation:'When main beam can be used, it extends your view. Someone on the verge who was previously hidden may now be visible.', driveGoal:nightGoal.en},
    },
    prompt:'Kohtaaminen on ohi valaisemattomalla maantiellä. Edessä ei ole muita ajoneuvoja, etkä häikäise ketään. Mikä auttaa tarkastamaan pientareen pidemmältä?',
    choices:[
      'Jätän katseen juuri ohittamani auton peilikuvaan.',
      'Sammutan etuvalot hetkeksi, jotta silmät tottuvat pimeään.',
      'Palautan kaukovalot ja tarkistan myös tien reunat.',
    ],
    correct:2, explanation:'Kun käyttöedellytykset täyttyvät, kaukovalot pidentävät havaintoaluetta. Valojen vaihdon jälkeen pientareelta voi paljastua aiemmin katveeseen jäänyt kulkija.',
  },
  {
    kind:'text', ...night, id:'valo-lahivalomatka', section:'5 §',
    translations:{
      sv:{prompt:'När du bländar av för mötande trafik blir den upplysta vägsträckan betydligt kortare. Hur påverkar det din körning?',
        choices:['Jag bedömer om jag kan stanna på den sträcka jag nu ser och sänker farten vid behov.', 'Jag håller alltid samma fart eftersom jag snart kan använda helljuset igen.', 'Jag lägger mig på mittlinjen för att få nytta av den mötande bilens ljus.'],
        explanation:'Så snart du bländar av kan den sträcka du ser är fri bli kortare. Farten ska passa sikten också under mötet.', driveGoal:nightGoal.sv},
      en:{prompt:'Dipping your headlights for an oncoming car lights up a much shorter stretch of road. What does that mean for your driving?',
        choices:['Reassess whether I can stop within the distance I can now see and slow down if needed.', 'Always maintain speed because I can use main beam again soon.', 'Move onto the centre line to take advantage of the other car’s headlights.'],
        explanation:'The stretch you can see is clear may shorten as soon as you dip. Choose a speed that suits visibility while passing the other car too.', driveGoal:nightGoal.en},
    },
    prompt:'Kohtaamisen ajaksi vaihdetut lähivalot valaisevat selvästi lyhyemmän tieosuuden. Miten tämä vaikuttaa ajamiseen?',
    choices:[
      'Arvioin uudelleen, ehdinkö pysähtyä nyt näkyvällä matkalla, ja hidastan tarvittaessa.',
      'Pidän nopeuden aina samana, koska kaukovalot palaavat pian käyttöön.',
      'Siirryn keskiviivan päälle saadakseni vastaantulijan valokeilan käyttööni.',
    ],
    correct:0, explanation:'Vapaaksi todettu matka voi lyhentyä heti valoja vaihdettaessa. Nopeuden pitää sopia myös kohtaamisen aikaiseen näkyvyyteen.',
  },
  {
    kind:'text', driveId:'koivula-pedestrian-fog', driveGoal:'Kokeile etusumuvaloja sumussa. Vertaa tien reunojen valaistusta ja sovita nopeutesi siihen, mitä näet.', id:'valo-sumuvalot', section:'49 §',
    translations:{
      sv:{prompt:'I vilket väder får du använda de främre dimljusen på en personbil?',
        choices:['Alltid när det börjar skymma, även i klart väder.', 'Vid dimma eller kraftig nederbörd.', 'Alltid när vägen fortfarande är våt efter regnet, även om sikten är god.'],
        explanation:'De främre dimljusen får användas vid dimma eller kraftig nederbörd. En våt vägbana i klart väder räcker inte.', driveGoal:'Prova de främre dimljusen i dimman. Jämför hur vägkanterna lyses upp och anpassa farten efter sikten.'},
      en:{prompt:'In what weather may you use a car’s front fog lights?',
        choices:['Whenever dusk begins, even in clear weather.', 'In fog or heavy precipitation.', 'Whenever the road is still wet after rain, even with good visibility.'],
        explanation:'Front fog lights may be used in fog or heavy precipitation. A wet surface on its own in clear weather is insufficient.', driveGoal:'Try the front fog lights in fog. Compare how they light the road edges and adjust your speed to what you can see.'},
    },
    prompt:'Millaisessa säätilanteessa henkilöauton etusumuvaloja saa käyttää?',
    choices:[
      'Aina hämärän alkaessa, vaikka sää olisi kirkas.',
      'Sumussa tai voimakkaassa sateessa.',
      'Aina, kun tien pinta on märkä sateen jo lakattua ja näkyvyys on hyvä.',
    ],
    correct:1, explanation:'Etusumuvalojen käyttö on sidottu sumuun tai voimakkaaseen sateeseen. Pelkkä märkä päällyste kirkkaassa säässä ei riitä.',
  },
  {
    kind:'text', ...snow, id:'valo-takapoly', section:'49 §',
    translations:{
      sv:{prompt:'Det snöar inte, men fartvinden virvlar upp så mycket snö från vägen att bilen är mycket svår att se bakifrån. Vilket extra ljus får du använda?',
        choices:['Backljusen medan jag kör framåt.', 'Helljus i stället för bakljus.', 'Dimbakljuset.'],
        explanation:'Även snö, damm eller smuts som virvlar upp från vägen kan ge skäl att använda dimbakljuset om fordonet blir betydligt svårare att se bakifrån.', driveGoal:snowGoal.sv},
      en:{prompt:'No snow is falling, but snow swirling up from the road makes your car very hard to see from behind. Which additional light may you use?',
        choices:['The reversing lights while moving forward.', 'Main beam instead of rear lights.', 'The rear fog light.'],
        explanation:'Snow, dust or mud thrown up from the road can also justify using the rear fog light if it substantially reduces how well the vehicle can be seen from behind.', driveGoal:snowGoal.en},
    },
    prompt:'Taivaalta ei sada, mutta ajoviima nostaa tieltä niin paljon lunta, että autosi näkyy takaa erittäin huonosti. Mitä lisävaloa voit käyttää?',
    choices:[
      'Peruutusvaloja eteenpäin ajettaessa.',
      'Kaukovaloja takavalojen sijasta.',
      'Takasumuvaloa.',
    ],
    correct:2, explanation:'Myös tiestä nouseva lumi, pöly tai loka voi oikeuttaa takasumuvalon käyttöön, kun näkyvyys taaksepäin olennaisesti heikkenee.',
  },
  {
    kind:'text', ...wet, id:'valo-sumuvalot-pois', section:'49 §',
    translations:{
      sv:{prompt:'Du har kört i dimma med dimbakljuset tänt. Dimman lättar, vädret klarnar och inget som virvlar upp från vägen skymmer sikten. Vad gör du?',
        choices:['Jag släcker dimbakljuset och behåller den övriga belysning som förhållandena kräver.', 'Jag behåller dimbakljuset resten av vägen för säkerhets skull.', 'Jag släcker de vanliga bakljusen och lämnar dimbakljuset tänt.'],
        explanation:'Skälet att använda dimbakljuset har upphört. När sikten är god kan det starka ljuset störa föraren bakom.', driveGoal:wetGoal.sv},
      en:{prompt:'You have been driving in fog with the rear fog light on. The fog ends, the weather clears and nothing thrown up from the road obscures visibility. What do you do?',
        choices:['Turn off the rear fog light and keep the other lights needed for the conditions on.', 'Leave the rear fog light on for the rest of the trip as a precaution.', 'Turn off the normal rear lights but leave the rear fog light on.'],
        explanation:'The conditions for using the extra light have ended. A bright rear fog light can disturb following drivers in clear visibility.', driveGoal:wetGoal.en},
    },
    prompt:'Olet ajanut sumussa takasumuvalo päällä. Sumu päättyy, sää kirkastuu eikä tiestä nouse näkyvyyttä heikentävää ainesta. Mitä teet?',
    choices:[
      'Sammutan takasumuvalon ja pidän olosuhteiden edellyttämät muut valot käytössä.',
      'Pidän takasumuvalon päällä loppumatkan varmuuden vuoksi.',
      'Sammutan tavalliset takavalot mutta jätän takasumuvalon päälle.',
    ],
    correct:0, explanation:'Lisävalon käyttöperuste päättyi. Kirkas takasumuvalo voi hyvällä näkyvyydellä häiritä takana ajavaa.',
  },
  {
    kind:'text', ...dark, id:'valo-heijastin', section:'4 ja 5 §',
    translations:{
      sv:{prompt:'Du ser inga reflexer nära ett övergångsställe i mörkret. Vilken slutsats kan du dra?',
        choices:['Alla gående i närheten skulle synas tack vare reflexer.', 'Det går inte att avgöra om övergångsstället är tomt enbart utifrån det.', 'Jag kan passera utan att kontrollera kanterna.'],
        explanation:'Se över hela området och anpassa farten efter sikten. En person i mörka kläder kan synas först på nära håll.', driveGoal:darkGoal.sv},
      en:{prompt:'After dark you see no reflectors near a pedestrian crossing. What can you conclude?',
        choices:['Everyone walking nearby would show up by their reflectors.', 'That alone cannot tell me the crossing is empty.', 'I can pass the crossing without checking its edges.'],
        explanation:'Scan the whole crossing area and choose a speed that suits visibility. Someone wearing dark clothes may only become visible at close range.', driveGoal:darkGoal.en},
    },
    prompt:'Pimeän suojatien lähellä et näe yhtään heijastinta. Mitä tästä voi päätellä?',
    choices:[
      'Kaikki lähellä olevat jalankulkijat näkyisivät heijastimina.',
      'Siitä ei voi päätellä, että ylityspaikka olisi tyhjä.',
      'Suojatien voi ohittaa tarkistamatta sen reunoja.',
    ],
    correct:1, explanation:'Katso koko ylitysalue ja sovita nopeus näkyvyyteen. Tummiin vaatteisiin pukeutunut kulkija voi erottua vasta läheltä.',
  },
  {
    kind:'text', driveId:'koivula-pedestrian-low-sun', driveGoal:'Lähesty vastavalossa olevaa suojatietä niin, että ehdit antaa jalankulkijalle tilaa.', id:'valo-tuulilasi', section:'5 §', reading:weather,
    translations:{
      sv:{prompt:'Den lågt stående solen lyser genom en smutsig vindruta. Ljuset sprids och du har svårt att urskilja vad som händer på vägen. Vad gör du?',
        choices:['Jag ökar farten för att komma förbi den bländande sträckan snabbare.', 'Jag lägger mig tätt bakom bilen framför för att skärma av ljuset.', 'Jag sänker farten efter sikten och rengör rutan på ett säkert sätt innan jag kör vidare med dålig sikt.'],
        explanation:'Smuts på rutan kan förstärka bländningen. Återställ sikten och stanna vid behov på en säker plats för att rengöra rutan.', driveGoal:'Närma dig övergångsstället i motljus så att du hinner ge den gående plats.'},
      en:{prompt:'Low sunlight scatters across a dirty windscreen and makes it hard to see what is happening ahead. What do you do?',
        choices:['Speed up to get through the glare more quickly.', 'Follow very close behind the car ahead so it blocks the light.', 'Slow down to suit the visibility and clean the glass safely before driving any further with a poor view.'],
        explanation:'Dirt on the windscreen can make glare worse. Restore a clear view, stopping somewhere safe to clean the glass if necessary.', driveGoal:'Approach the crossing in low sunlight at a speed that leaves time to give the pedestrian room.'},
    },
    prompt:'Likainen tuulilasi hajottaa matalalta tulevaa valoa niin, että tien tapahtumia on vaikea erottaa. Miten toimit?',
    choices:[
      'Lisään nopeutta, jotta häikäisevä osuus päättyy nopeammin.',
      'Seuraan edellä ajavan perää aivan läheltä, jotta se varjostaa valoa.',
      'Vähennän nopeutta näkyvyyden mukaan ja puhdistan lasin turvallisesti ennen kuin jatkan huonossa näkyvyydessä.',
    ],
    correct:2, explanation:'Lasin lika voi voimistaa häikäisyä. Palauta näkyvyys ja valitse tarvittaessa turvallinen pysähtymispaikka puhdistamista varten.',
  },
  {
    kind:'text', ...dark, id:'valo-katve-kirkas', section:'4 ja 27 §',
    translations:{
      sv:{prompt:'Mittdelen av ett övergångsställe är upplyst men dess högra ände ligger i skugga. Var tittar du när du närmar dig?',
        choices:['Jag kontrollerar också den skuggiga kanten och väljer en fart som gör att jag kan stanna.', 'Jag tittar bara på den ljusa mittdelen eftersom jag säkert ser alla där i tid.', 'Jag följer enbart den mötande bilens strålkastare med blicken.'],
        explanation:'En gående kan börja gå ut från skuggan innan du ser personen i ljuset. Genom att kontrollera hela området får du mer tid att reagera.', driveGoal:darkGoal.sv},
      en:{prompt:'The middle of a pedestrian crossing is lit, but its right-hand end is in shadow. Where do you look as you approach?',
        choices:['Check the shaded edge as well and choose a speed that lets me stop.', 'Watch only the lit centre because everyone will show up there in time.', 'Watch only the headlights of the oncoming car.'],
        explanation:'A pedestrian can start crossing from the shadows before reaching the light. Checking the whole approach gives you more time to react.', driveGoal:darkGoal.en},
    },
    prompt:'Suojatien keskikohta on valaistu, mutta sen oikea pää jää varjoon. Mihin suuntaat havaintosi ennen suojatietä?',
    choices:[
      'Tarkistan myös varjoisan reunan ja valitsen nopeuden, josta voin pysähtyä.',
      'Katson vain valaistua keskikohtaa, koska kulkijat erottuvat siinä varmasti ajoissa.',
      'Seuraan pelkästään vastaan tulevan auton valoja.',
    ],
    correct:0, explanation:'Ylitys voi alkaa varjosta ennen kuin jalankulkija tulee kirkkaaseen kohtaan. Koko lähestymisalueen tarkistaminen antaa enemmän aikaa reagoida.',
  },
]
