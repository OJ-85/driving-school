import type { LessonLanguage } from './lesson-translations'
import type { Area } from '../learning/areas'
import motorway from './motorway.json'
import overtaking from './overtaking.json'
import ruralTour from './rural-tour.json'
import voice from './instructor-voice.json'
import { ruleReviewDates } from './law-reviews'

export const ruralReview = {
  fi: {
    entrySuccess: 'Turvallinen liittyminen maantielle',
    entryHeading: 'Maantieliittymän palaute',
    entryClear: 'Tarkistit molemmat suunnat, liityit sopivaan väliin ja jatkoit omalla kaistalla.',
    entryReview: 'Tarkista ajolinjasi, havaintosi ja maantien liikenne tapahtumahetkellä.',
    entryChecks: 'Havainnot ja liikenne Harjuntiellä',
    entered: 'Auto siirtyi Harjuntielle',
    established: 'Käännös päättyi',
    clearedLeft: 'Vasemmalta tullut auto ohitti liittymän',
    clearedRight: 'Oikealta tullut auto ohitti liittymän',
    brakedLeft: 'Vasemmalta tullut auto alkoi jarruttaa',
    brakedRight: 'Oikealta tullut auto alkoi jarruttaa',
    entryYield: 'Vertaa uusinnassa hetkeä, jolloin ajoit Harjuntielle, siihen, milloin toinen auto alkoi jarruttaa.',
    timeout: 'Maantieosuus jäi kesken.',
    meetSuccess: 'Turvallinen kohtaaminen',
    passSuccess: 'Turvallinen ohitus',
    passHeading: 'Peltotien palaute',
    meetClear: 'Säilytit turvavälin ja kohtasit vastaantulijat omalla kaistalla.',
    passClear: 'Valitsit turvallisen välin, ohitit vasemmalta ja palasit omalle kaistalle.',
    noPass: 'Ohitus jäi tekemättä. Turvallinen päätös voi olla jäädä perään. Voit harjoitella ohitusta uudessa ajossa.',
    passReview: 'Tarkista ajolinja ja liikenteen sijainti tapahtumahetkellä.',
    arrival: 'Saavuit määränpäähän',
    detourArrival: 'Palasit kiertotieltä Järvitielle',
    detourHeading: 'Kiertotien reittipalaute',
    signedExit: (n:number,place:string,direction:string) => `Liittymässä ${n} kohteen ${place} nuoli osoitti ${direction}.`,
    routeHeading: 'Järvitien reittipalaute',
    routeTimeout: 'Aika päättyi ennen määränpäätä.',
    motorwaySuccess: 'Turvallisesti Koivulan rampille',
    motorwayIncomplete: 'Moottoritieajo jäi kesken',
    motorwayClear: 'Liityit muun liikenteen väliin ja hidastit poistumisrampille.',
    motorwayReview: 'Tarkastele liittymistä ja poistumista uusinnassa.',
    checks: 'Havainnot, kaistanvaihdot ja nopeusrajoitukset',
    limitAhead: (limit:number) => 'Vaihtuva merkki näyttää ' + limit + ' km/h',
    currentLimit: (limit:number) => 'Voimassa oleva rajoitus ' + limit + ' km/h',
    merged: 'Liittyminen päättyi',
    exitLane: 'Auto hidastuskaistalla',
    junction: (number:number) => number + '. liittymä',
  },
  sv: {
    entrySuccess: 'Säker infart på landsvägen',
    entryHeading: 'Respons på infarten till landsvägen',
    entryClear: 'Du såg åt båda hållen, körde ut i en säker lucka och fortsatte i ditt körfält.',
    entryReview: 'Granska din färdlinje, dina observationer och landsvägstrafiken vid händelsen.',
    entryChecks: 'Observationer och trafik på Harjuntie',
    entered: 'Bilen körde ut på Harjuntie',
    established: 'Svängen avslutades',
    clearedLeft: 'Bilen från vänster passerade korsningen',
    clearedRight: 'Bilen från höger passerade korsningen',
    brakedLeft: 'Bilen från vänster började bromsa',
    brakedRight: 'Bilen från höger började bromsa',
    entryYield: 'Jämför i reprisen när du körde ut på Harjuntie och när den andra bilen började bromsa.',
    timeout: 'Du hann inte slutföra landsvägskörningen.',
    meetSuccess: 'Säkert möte',
    passSuccess: 'Säker omkörning',
    passHeading: 'Respons på körningen på Peltotie',
    meetClear: 'Du höll säkerhetsavståndet och stannade i ditt körfält när du mötte trafiken.',
    passClear: 'Du valde en säker lucka, körde om till vänster och återvände till ditt körfält.',
    noPass: 'Du körde inte om. Det kan vara säkert att stanna bakom. Du kan öva på omkörningen igen.',
    passReview: 'Kontrollera din färdlinje och var de andra fordonen befann sig vid händelsen.',
    arrival: 'Du nådde ditt mål',
    detourArrival: 'Du återvände till Järvitie efter omledningen',
    detourHeading: 'Respons på omledningen',
    signedExit: (n:number,place:string,direction:string) => `I korsning ${n} pekade pilen mot ${place} ${direction}.`,
    routeHeading: 'Respons på rutten längs Järvitie',
    routeTimeout: 'Tiden tog slut innan du nådde målet.',
    motorwaySuccess: 'Säkert till avfartsrampen mot Koivula',
    motorwayIncomplete: 'Motorvägskörningen blev ofullständig',
    motorwayClear: 'Du körde in i en lucka i trafiken och saktade in till avfartsrampen.',
    motorwayReview: 'Granska infarten och utfarten i reprisen.',
    checks: 'Observationer, körfältsbyten och hastighetsgränser',
    limitAhead: (limit:number) => 'Det variabla märket visar ' + limit + ' km/h',
    currentLimit: (limit:number) => 'Gällande hastighetsgräns ' + limit + ' km/h',
    merged: 'Infarten slutförd',
    exitLane: 'Bilen i retardationsfältet',
    junction: (number:number) => 'Korsning ' + number,
  },
  en: {
    entrySuccess: 'Safe entry onto the main road',
    entryHeading: 'Main road entry feedback',
    entryClear: 'You checked both ways, joined in a safe gap and continued in your lane.',
    entryReview: 'Check your path, observations and the main road traffic at the time of the event.',
    entryChecks: 'Observations and traffic on Harjuntie',
    entered: 'Entered Harjuntie',
    established: 'Turn completed',
    clearedLeft: 'Car from the left cleared the junction',
    clearedRight: 'Car from the right cleared the junction',
    brakedLeft: 'Car from the left started braking',
    brakedRight: 'Car from the right started braking',
    entryYield: 'Compare your entry onto Harjuntie with the moment the other car began to brake in the replay.',
    timeout: 'Time ran out before you completed the rural drive.',
    meetSuccess: 'Oncoming traffic passed safely',
    passSuccess: 'Safe overtake',
    passHeading: 'Peltotie driving feedback',
    meetClear: 'You kept a safe following distance and stayed in your lane as oncoming traffic passed.',
    passClear: 'You chose a safe gap, passed on the left and returned to your lane.',
    noPass: 'You stayed behind. That can be the safe choice. You can practise overtaking on another drive.',
    passReview: 'Check your path and the positions of other vehicles at the time of the event.',
    arrival: 'You reached your destination',
    detourArrival: 'You rejoined Järvitie after the diversion',
    detourHeading: 'Diversion route feedback',
    signedExit: (n:number,place:string,direction:string) => `At junction ${n}, the arrow for ${place} pointed ${direction}.`,
    routeHeading: 'Järvitie route feedback',
    routeTimeout: 'Time ran out before you reached your destination.',
    motorwaySuccess: 'Safe exit onto the Koivula ramp',
    motorwayIncomplete: 'Motorway drive incomplete',
    motorwayClear: 'You merged into a gap in traffic and slowed for the exit ramp.',
    motorwayReview: 'Review your merge and exit in the replay.',
    checks: 'Observations, lane changes and speed limits',
    limitAhead: (limit:number) => 'Variable sign shows ' + limit + ' km/h',
    currentLimit: (limit:number) => 'Current limit ' + limit + ' km/h',
    merged: 'Merge completed',
    exitLane: 'Car in the deceleration lane',
    junction: (number:number) => 'Junction ' + number,
  },
}

const strengthGroup: Partial<Record<string,keyof typeof strengths.en>> = {
  'koivula-rural-tour':'tour', 'koivula-rural-tour-generated-v1':'tour',
  'soratie-kelirikko':'thaw', 'harjuntie-ennakoiva':'economy',
  'koivula-rural-right':'entry', 'koivula-rural-left':'entry',
  'koivula-overtaking-meet':'meet', 'koivula-overtaking-pass':'pass', 'peltotie-second-car':'choice',
  'peltotie-sudden-stop':'suddenStop','peltotie-phone':'phone','peltotie-passenger':'passenger','peltotie-fatigue':'fatigue',
  'koivula-signposted-koskela':'signs', 'koivula-signposted-rantala':'signs', 'rantavayla-koivula':'motorway',
  'koivula-detour-koskela':'detour',
  'rantavayla-talvi':'winterMotorway', 'rantavayla-kesa-120':'summerMotorway',
}
const strengths = {
  sv: {
    thaw: {
      'Ajoneuvon käsittely':'Du höll dig på din sida av grusvägen.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du valde fast underlag eller anpassade farten till skadan i vägen.',
    },
    economy: {
      'Ajoneuvon käsittely':'Du undvek att bromsa och sedan öka till samma fart igen på den fria raksträckan.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du anpassade farten till den lägre hastighetsgränsen i byn.',
    },
    tour: {
      'Ajoneuvon käsittely': 'Du höll din körlinje på den kurviga landsvägen.',
      'Muiden huomioiminen': 'Du stannade i ditt körfält vid möten.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du anpassade farten till hastighetsgränserna i byarna.',
    },
    entry: {
      'Ajoneuvon käsittely': 'Du svängde in i rätt körfält och fortsatte längs landsvägen.',
      'Muiden huomioiminen': 'Du blinkade och lämnade utrymme för landsvägstrafiken.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du såg åt båda hållen och anpassade farten till landsvägen.',
    },
    suddenStop: {
      'Ajoneuvon käsittely': 'Du höll dig i ditt körfält när farten ändrades.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du anpassade farten när bilen framför bromsade och höll ett säkert avstånd.',
    },
    phone: {
      'Oman toiminnan hallinta': 'Du lät telefonen ligga medan du körde.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du höll ett säkert avstånd när bilen framför bromsade.',
    },
    passenger: {
      'Oman toiminnan hallinta': 'Du väntade till pausen med att läsa inbjudan.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du höll ett säkert avstånd när bilen framför bromsade.',
    },
    fatigue: {'Oman toiminnan hallinta':'Du kände igen tröttheten och parkerade på rastplatsen.'},
    choice: {
      'Ajoneuvon käsittely':'Du höll din färdlinje och följde hastighetsbegränsningen.',
      'Muiden huomioiminen':'Du gav båda mötande bilarna utrymme.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du anpassade körningen till det tillgängliga utrymmet.',
    },
    meet: {
      'Ajoneuvon käsittely': 'Du höll din färdlinje och följde hastighetsbegränsningen.',
      'Muiden huomioiminen': 'Du lämnade det mötande körfältet fritt.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du anpassade hastigheten till bilen framför.',
    },
    pass: {
      'Ajoneuvon käsittely': 'Du höll din färdlinje och följde hastighetsbegränsningen.',
      'Muiden huomioiminen': 'Du lämnade utrymme till den omkörda bilen när du gick tillbaka.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du valde en fri sträcka för omkörningen.',
    },
    signs: {
      'Ajoneuvon käsittely': 'Du höll din färdlinje och följde hastighetsbegränsningen.',
      'Oman toiminnan hallinta': 'Du följde de två orienteringstavlorna till ditt mål.',
    },
    detour: {
      'Ajoneuvon käsittely': 'Du höll dig i ditt körfält och anpassade farten till svängarna.',
      'Oman toiminnan hallinta': 'Du följde omledningsskyltarna tillbaka till Järvitie.',
    },
    winterMotorway: {
      'Ajoneuvon käsittely': 'Du anpassade farten till vintergränsen, det variabla märket och avfartsrampen.',
      'Muiden huomioiminen': 'Du valde en säker lucka när du körde in på vintermotorvägen.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du uppmärksammade den ändrade hastighetsgränsen och avfartsskylten mot Koivula.',
    },
    summerMotorway: {
      'Ajoneuvon käsittely': 'Du saktade in i retardationsfältet före den lägre hastighetsgränsen på rampen.',
      'Muiden huomioiminen': 'Du valde en säker lucka i den snabbare trafiken.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du kontrollerade körfältet bredvid dig före både påfarten och avfarten.',
    },
    motorway: {
      'Ajoneuvon käsittely': 'Du körde in från accelerationsfältet och saktade in till avfartsrampen.',
      'Muiden huomioiminen': 'Du körde in i en lucka utan att hindra trafiken.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du kontrollerade trafiken före körfältsbytena och hittade avfartsrampen mot Koivula.',
    },
  },
  en: {
    thaw: {
      'Ajoneuvon käsittely':'You stayed on your side of the gravel road.',
      'Liikennetilanteiden ennakointi ja hallinta':'You chose firm ground or adjusted your speed to cross the damaged section.',
    },
    economy: {
      'Ajoneuvon käsittely':'You avoided braking and accelerating back to the same speed on the clear straight.',
      'Liikennetilanteiden ennakointi ja hallinta':'You adjusted your speed to the lower limit in the village.',
    },
    tour: {
      'Ajoneuvon käsittely': 'You held your line on the winding rural road.',
      'Muiden huomioiminen': 'You stayed in your lane when meeting oncoming traffic.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You adjusted your speed to the village limits.',
    },
    entry: {
      'Ajoneuvon käsittely': 'You turned into the correct lane and continued along the main road.',
      'Muiden huomioiminen': 'You signalled and left room for main road traffic.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You checked both ways and adjusted your speed to the main road.',
    },
    suddenStop: {
      'Ajoneuvon käsittely': 'You stayed in your lane as your speed changed.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You adjusted your speed when the car ahead braked and kept a safe distance.',
    },
    phone: {
      'Oman toiminnan hallinta': 'You left your phone alone while driving.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You kept a safe distance when the car ahead braked.',
    },
    passenger: {
      'Oman toiminnan hallinta': 'You saved the invitation for a break.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You kept a safe distance when the car ahead braked.',
    },
    fatigue: {'Oman toiminnan hallinta':'You recognised the signs of tiredness and parked in the rest area.'},
    choice: {
      'Ajoneuvon käsittely':'You maintained your line and stayed within the speed limit.',
      'Muiden huomioiminen':'You left room for both oncoming cars.',
      'Liikennetilanteiden ennakointi ja hallinta':'You adjusted your driving to the space available.',
    },
    meet: {
      'Ajoneuvon käsittely': 'You maintained your line and stayed within the speed limit.',
      'Muiden huomioiminen': 'You left oncoming traffic room in its own lane.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You matched your speed to the car ahead.',
    },
    pass: {
      'Ajoneuvon käsittely': 'You maintained your line and stayed within the speed limit.',
      'Muiden huomioiminen': 'You left a safe gap to the vehicle you passed when returning to your lane.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You chose a clear stretch of road for the overtake.',
    },
    signs: {
      'Ajoneuvon käsittely': 'You maintained your line and stayed within the speed limit.',
      'Oman toiminnan hallinta': 'You followed the two direction signs to your destination.',
    },
    detour: {
      'Ajoneuvon käsittely': 'You stayed in your lane and adjusted your speed for the turns.',
      'Oman toiminnan hallinta': 'You followed the diversion signs back to Järvitie.',
    },
    winterMotorway: {
      'Ajoneuvon käsittely': 'You adjusted your speed for the winter limit, the variable sign and the exit ramp.',
      'Muiden huomioiminen': 'You chose a safe gap to join the motorway in winter.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You spotted the change in speed limit and the Koivula exit sign.',
    },
    summerMotorway: {
      'Ajoneuvon käsittely': 'You slowed in the deceleration lane before the lower ramp limit took effect.',
      'Muiden huomioiminen': 'You chose a safe gap in faster traffic.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You checked the adjacent lane before merging and before exiting.',
    },
    motorway: {
      'Ajoneuvon käsittely': 'You joined from the acceleration lane and slowed for the exit ramp.',
      'Muiden huomioiminen': 'You merged into a gap without disrupting traffic.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You checked traffic before changing lanes and found the Koivula exit ramp.',
    },
  },
}

export function ruralStrengths(id:string, language:'sv' | 'en'): Partial<Record<Area,string>> | undefined {
  const group = strengthGroup[id]
  return group && strengths[language][group]
}

type RuleFamily = 'rural-tour' | 'rural-entry' | 'overtaking' | 'signposted' | 'motorway'
type RuleText = {title:string, tip:string}
const rules: Record<'sv' | 'en', Record<RuleFamily, Partial<Record<string,RuleText>>>> = {
  sv: {
    'rural-tour': {
      roughSpeed: {title:'Farten var för hög vid skadan i vägen', tip:'Håll ögonen på vägytan och sakta ner före det mjuka partiet. Lämna utrymme åt mitten och kanten när du väljer en fastare färdlinje.'},
      speedCycle: {title:'Du bromsade och accelererade tillbaka till samma fart', tip:'På en fri raksträcka kan du hålla jämn fart med små gasjusteringar. Jämför hastighetsmätaren före inbromsningen och efter accelerationen.'},
      limit: {title:'Du överskred hastighetsgränsen', tip:'Läs den nya gränsen i god tid och sakta ner före märket.'},
      lane: {title:'Du kom över i det mötande körfältet', tip:'Följ kurvan i ditt eget körfält.'},
      edge: {title:'Bilen körde av vägen', tip:'Anpassa farten till kurvan och håll bilen på körbanan.'},
      conflict: {title:'Det mötande körfältet var blockerat', tip:'Lämna det mötande körfältet fritt före mötet.'},
      contact: {title:'Kollision med en mötande bil', tip:'Håll bilen i ditt eget körfält också i kurvor.'},
    },
    'rural-entry': {
      look: {title:'Du kontrollerade inte båda hållen på landsvägen', tip:'Se åt vänster och höger precis innan du kör ut på landsvägen.'},
      signal: {title:'Blinkers saknades före svängen', tip:'Blinka i god tid före korsningen och fortsätt blinka genom hela svängen.'},
      yield: {title:'En förare på landsvägen måste bromsa', tip:'Väjningspliktsmärket kräver att du väjer. Visa det i god tid genom att sakta in eller stanna. Vänta på en lucka där föraren på landsvägen slipper bromsa.'},
      contact: {title:'Kollision med trafik på landsvägen', tip:'Bedöm den närmande bilens hastighet och låt den passera korsningen om det behövs.'},
      route: {title:'Du lämnade rutten vid infarten', tip:'Sväng åt det angivna hållet och räta upp bilen i ditt körfält.'},
      speed: {title:'Du överskred hastighetsgränsen', tip:'Lätta på gasen och håll den gällande hastighetsbegränsningen.'},
    },
    'overtaking': {
      phone: {title:'Du använde telefonen i handen under körningen', tip:'Låt meddelandet vänta tills du har parkerat på ett säkert ställe.'},
      passenger: {title:'Du läste passagerarens inbjudan under körningen', tip:'Be passageraren visa inbjudan under en paus och följ trafiken.'},
      restSignal: {title:'Blinkers saknades när du svängde in på rastplatsen', tip:'Blinka höger innan du kör åt sidan.'},
      fatigue: {title:'Du fortsatte köra trött förbi rastplatsen', tip:'Känn igen upprepade gäspningar och tunga ögonlock. Parkera på ett säkert ställe och vila.'},
      following: {title:'Avståndet till bilen framför blev för kort', tip:'Anpassa hastigheten till bilen framför och lämna utrymme för att bromsa.'},
      solid: {title:'Du korsade spärrlinjen', tip:'Håll dig till höger om den dubbla spärrlinjen. Du får varken köra på linjen eller korsa den.'},
      outCheck: {title:'Du missade en kontroll före omkörningen', tip:'Kontrollera vänster sidospegel och döda vinkeln till vänster innan du kör ut.'},
      backCheck: {title:'Du missade spegelkontrollen före återgången', tip:'Kontrollera i spegeln att avståndet till den omkörda bilen är tillräckligt.'},
      signal: {title:'Blinkers saknades vid körfältsbytet', tip:'Blinka åt det håll du ska byta innan du flyttar dig och håll blinkern på under bytet.'},
      gap: {title:'Den fria sträckan räckte inte för omkörningen', tip:'Låt den mötande bilen passera och bedöm den fria sträckan på nytt.'},
      meeting: {title:'En mötande förare måste bromsa', tip:'Håll det mötande körfältet fritt och lämna tillräckligt avstånd vid mötet.'},
      returnGap: {title:'Du gick tillbaka för nära den omkörda bilen', tip:'Öka avståndet till den omkörda bilen innan du går tillbaka till ditt körfält.'},
      contact: {title:'Kollision på landsvägen', tip:'Bedöm hastighetsskillnaden och avståndet mellan fordonen innan du byter körfält.'},
      edge: {title:'Du körde av körbanan', tip:'Håll bilen på den belagda vägen.'},
      speed: {title:'Du överskred hastighetsgränsen', tip:'Håll landsvägens hastighetsbegränsning även under omkörningen.'},
    },
    'signposted': {
      closed: {title:'Du körde in i avspärrningen vid omledningen', tip:'Kontrollera pilen på den gula Koskela-skylten före korsningen. Det är förbjudet att köra in på den avstängda delen av Järvitie.'},
      direction: {title:'Du valde en annan väg', tip:'Jämför ditt mål med ortnamnen och pilarna på orienteringstavlan.'},
      edge: {title:'Bilen lämnade körbanan', tip:'Sakta in före svängen och håll bilen på körbanan.'},
      lane: {title:'Du körde in i det mötande körfältet', tip:'Avsluta svängen i körfältet för din färdriktning.'},
      signal: {title:'Blinkers saknades vid svängen', tip:'Blinka före svängen och håll blinkern på medan du svänger.'},
      speed: {title:'Du överskred hastighetsgränsen', tip:'Anpassa hastigheten till den skyltade begränsningen.'},
    },
    'motorway': {
      mergeLook: {title:'Du missade en kontroll vid påfarten', tip:'Kontrollera vänster sidospegel och döda vinkeln till vänster innan du kör in.'},
      exitLook: {title:'Du missade en kontroll före avfarten', tip:'Kontrollera höger sidospegel och döda vinkeln till höger innan du går in i retardationsfältet.'},
      mergeSignal: {title:'Vänster blinkers saknades vid påfarten', tip:'Blinka vänster innan du flyttar dig och håll blinkern på under körfältsbytet.'},
      exitSignal: {title:'Höger blinkers saknades vid avfarten', tip:'Blinka höger i god tid och håll blinkern på under hela körfältsbytet.'},
      yield: {title:'En förare på motorvägen måste bromsa', tip:'Låt bilen bredvid köra före och anpassa hastigheten till en fri lucka.'},
      gap: {title:'Avståndet till bilen framför blev för kort', tip:'Lämna tillräckligt utrymme om bilen framför måste bromsa.'},
      contact: {title:'Kollision på motorvägen', tip:'Följ trafiken i speglarna och kontrollera att luckan är fri innan du flyttar dig.'},
      route: {title:'Bilen lämnade rutten', tip:'Håll dig i körfältet och följ skyltarna mot Koivula.'},
      missedExit: {title:'Du missade avfarten till Koivula', tip:'Målet i övningen är Koivula. Kör in i retardationsfältet så tidigt som möjligt. Om du missar avfarten, fortsätt till nästa. Backa inte.'},
      speed: {title:'Du överskred hastighetsgränsen', tip:'Kontrollera hastighetsmärket vid vägen. Sakta in innan en lägre begränsning börjar, även på avfartsrampen.'},
      reverse: {title:'Du backade på motorvägen', tip:'Fortsätt i färdriktningen till nästa avfart.'},
    },
  },
  en: {
    'rural-tour': {
      roughSpeed: {title:'Too fast over the damaged surface', tip:'Watch the road surface and slow down before the soft patch. Leave room towards the centre and edge when you choose a firmer line.'},
      speedCycle: {title:'You braked and then sped back up to the same speed', tip:'On a clear straight, hold an even speed with small throttle changes. Compare the speedometer before braking and after accelerating again.'},
      limit: {title:'You exceeded the speed limit', tip:'Read the new limit early and slow down before the sign.'},
      lane: {title:'You moved into the opposing lane', tip:'Follow the bend within your lane.'},
      edge: {title:'The car left the road', tip:'Adjust your speed for the bend and keep the car on the road.'},
      conflict: {title:'You blocked the oncoming vehicle’s path', tip:'Leave the opposing lane clear before you meet.'},
      contact: {title:'Collision with an oncoming car', tip:'Keep the car in your lane around bends as well.'},
    },
    'rural-entry': {
      look: {title:'You missed a check along the main road', tip:'Look left and right just before joining the main road.'},
      signal: {title:'Turn signal missing', tip:'Signal in good time before reaching the junction and keep signalling throughout the turn.'},
      yield: {title:'A driver on the main road had to brake', tip:'The sign requires you to give way. Show this early by slowing down or stopping. Wait for a gap that lets you join without making the driver on the main road brake.'},
      contact: {title:'Collision with traffic on the main road', tip:'Judge the approaching car’s speed and let it pass the junction if needed.'},
      route: {title:'You left the route while joining', tip:'Turn in the indicated direction and straighten up in your lane.'},
      speed: {title:'Speed limit exceeded', tip:'Ease off the accelerator and stay within the posted limit.'},
    },
    'overtaking': {
      phone: {title:'You used a hand-held phone while driving', tip:'Leave the message until you have parked somewhere safe.'},
      passenger: {title:'You read the passenger’s invitation while driving', tip:'Ask the passenger to show it during a break and keep watching the traffic.'},
      restSignal: {title:'No signal when pulling into the rest area', tip:'Signal right before moving over to the side.'},
      fatigue: {title:'You drove on past the rest area while tired', tip:'Recognise repeated yawning and heavy eyelids. Park somewhere safe and rest.'},
      following: {title:'Following distance too short', tip:'Match your speed to the vehicle ahead and leave room to brake.'},
      solid: {title:'You crossed the solid line', tip:'Stay to the right of the double solid line. You must not drive on it or cross it.'},
      outCheck: {title:'Check missed before overtaking', tip:'Check your left mirror and left blind spot before pulling out.'},
      backCheck: {title:'Mirror check missed before returning', tip:'Check your mirror to make sure you are far enough ahead of the vehicle you passed.'},
      signal: {title:'Lane-change signal missing', tip:'Signal in the direction of the change before moving across and keep the indicator on during the change.'},
      gap: {title:'Too little room to overtake', tip:'Let the oncoming car pass and reassess the clear stretch of road.'},
      meeting: {title:'An oncoming driver had to brake', tip:'Leave the oncoming lane clear and give approaching vehicles enough room to pass.'},
      returnGap: {title:'You moved back too close to the vehicle you passed', tip:'Increase the gap before returning to your lane.'},
      contact: {title:'Collision on the rural road', tip:'Judge the speed difference and the gap between vehicles before moving across.'},
      edge: {title:'You left the carriageway', tip:'Keep the car on the paved road.'},
      speed: {title:'Speed limit exceeded', tip:'Stay within the rural road speed limit throughout the overtake.'},
    },
    'signposted': {
      closed: {title:'You drove into the diversion barrier', tip:'Check the arrow on the yellow Koskela sign before the junction. You must not drive onto the closed section of Järvitie.'},
      direction: {title:'You took a different route', tip:'Match your destination to the place names and arrows on the direction sign.'},
      edge: {title:'The car left the carriageway', tip:'Slow down before the turn and keep the car on the road.'},
      lane: {title:'You entered the oncoming lane', tip:'Finish the turn in the lane for your direction of travel.'},
      signal: {title:'Turn signal missing', tip:'Signal before turning and keep the indicator on through the turn.'},
      speed: {title:'Speed limit exceeded', tip:'Adjust your speed to the posted limit.'},
    },
    'motorway': {
      mergeLook: {title:'Check missed before merging', tip:'Check your left mirror and blind spot before merging.'},
      exitLook: {title:'Check missed before exiting', tip:'Check your right mirror and blind spot before moving into the deceleration lane.'},
      mergeSignal: {title:'Left signal missing at the merge', tip:'Signal left before moving across and keep the indicator on during the lane change.'},
      exitSignal: {title:'Right signal missing at the exit', tip:'Signal right in good time and keep signalling throughout the lane change.'},
      yield: {title:'A driver on the motorway had to brake', tip:'Let the vehicle alongside move ahead and adjust your speed to an available gap.'},
      gap: {title:'Following distance too short', tip:'Leave enough space for the vehicle ahead to brake.'},
      contact: {title:'Collision on the motorway', tip:'Watch traffic in your mirrors and check that the gap is clear before moving across.'},
      route: {title:'The car left the route', tip:'Stay in lane and follow the signs to Koivula.'},
      missedExit: {title:'You missed the Koivula exit', tip:'Koivula is the destination in this exercise. Move into the deceleration lane as early as possible. If you miss the exit, continue to the next one. Do not reverse.'},
      speed: {title:'Speed limit exceeded', tip:'Check the roadside speed sign. Slow down before a lower limit begins, including on the exit ramp.'},
      reverse: {title:'You reversed on the motorway', tip:'Continue in the direction of travel to the next exit.'},
    },
  },
}

export function ruralRule<T extends RuleText>(family:RuleFamily, key:string, rule:T, language:LessonLanguage): T {
  const translation = language !== 'fi' && rules[language][family][key]
  return translation ? {...rule, ...translation} : rule
}

// These numbers are simulator scoring targets. Keep them out of the statute label.
function exerciseTarget(id:string, language:LessonLanguage) {
  const {returnSeconds} = overtaking.triggers
  const followingSeconds = id==='motorway.gap' ? motorway.triggers.followingSeconds : overtaking.triggers.followingSeconds
  const speed = ruralTour.scenarios.thaw.thaw.targetKmh
  switch (id) {
    case 'motorway.gap':
    case 'overtaking.following': return {
      fi:`Tässä harjoituksessa tavoite on vähintään ${followingSeconds} sekunnin turvaväli.`,
      sv:`I övningen är målet ett avstånd på minst ${followingSeconds} sekunder till bilen framför.`,
      en:`This exercise aims for a gap of at least ${followingSeconds} seconds behind the vehicle ahead.`,
    }[language]
    case 'overtaking.returnGap': return {
      fi:`Jätä tässä harjoituksessa ohitetulle autolle vähintään ${returnSeconds} sekunnin väli sen nopeudella.`,
      sv:`Lämna i övningen minst ${returnSeconds} sekunders avstånd räknat med den omkörda bilens fart.`,
      en:`In this exercise, leave a gap of at least ${returnSeconds} seconds at the speed of the vehicle you passed.`,
    }[language]
    case 'rural-tour.roughSpeed': return {
      fi:`Harjoituksen tavoite vaurion kohdalla on enintään ${speed} km/h.`,
      sv:`Övningens mål är högst ${speed} km/h vid vägskadan.`,
      en:`The target in this exercise is at most ${speed} km/h over the damaged surface.`,
    }[language]
  }
}

// Other drives reuse rural translations. Only date findings from the reviewed scenarios.
export function reviewedRuralRule<T extends RuleText>(family:RuleFamily, key:string, rule:T, language:LessonLanguage) {
  const translated=ruralRule(family,key,rule,language)
  const id=family+'.'+key
  const lawCheckedOn=ruleReviewDates.get(id)
  const target=exerciseTarget(id,language)
  return {...translated, ...(target && {tip:translated.tip+' '+target}), ...(lawCheckedOn && {lawCheckedOn})}
}

// Reports from before the rural source review store Finnish text instead of a rule ID.
// Match only known previous wording when translating them, without upgrading their citations.
export const previousRuralFeedback: Record<string,{section:string,tip?:string}> = {
  'motorway.mergeSignal':{section:'48 §'},
  'motorway.exitSignal':{section:'48 §',tip:'Näytä oikeaa vilkkua hyvissä ajoin ennen siirtymistä.'},
  'motorway.yield':{section:'59 §'},
  'motorway.missedExit':{section:'59 ja 60 §',tip:'Jos ohitat liittymän, jatka seuraavaan liittymään. Suunnittele poistuminen opasteen kohdalla.'},
  'motorway.gap':motorway.rules.gap,
  'signposted.speed':{section:'Harjoituksen nopeusrajoitus'},
  'rural-entry.signal':{section:'48 §',tip:voice['rural-entry-signal']},
  'rural-entry.yield':{section:'B5',tip:voice['rural-entry-yield']},
  'rural-entry.contact':{section:'B5'},
  'rural-entry.speed':{section:'Harjoituksen nopeusrajoitus'},
  'overtaking.phone':{section:'98 §'},
  'overtaking.fatigue':{section:'17 §'},
  'overtaking.solid':{section:'K3',tip:voice['overtaking-solid']},
  'overtaking.signal':{section:'48 §'},
  'overtaking.gap':{section:'32 §'},
  'overtaking.following':overtaking.rules.following,
  'overtaking.returnGap':overtaking.rules.returnGap,
  'overtaking.speed':{section:'Harjoituksen nopeusrajoitus'},
  'rural-tour.roughSpeed':{section:'Tieliikennelaki 5 § ja harjoituksen tilannenopeustavoite',tip:ruralTour.rules.roughSpeed.tip},
  'rural-tour.limit':{section:'Osuuden nopeusrajoitus'},
  'rural-tour.lane':{section:'Ajoneuvon paikka ajoradalla'},
  'rural-tour.conflict':{section:'Kohtaaminen maantiellä'},
  'rural-tour.contact':{section:'Kohtaaminen maantiellä'},
}
