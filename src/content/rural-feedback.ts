import type { LessonLanguage } from './lesson-translations'
import type { Area } from '../learning/areas'

export const ruralReview = {
  fi: {
    entrySuccess: 'Turvallinen liittyminen maantielle',
    entryHeading: 'Maantieliittymän palaute',
    entryClear: 'Tarkistit molemmat suunnat, liityit sopivaan väliin ja jatkoit omalla kaistalla.',
    entryReview: 'Tarkista ajolinjasi, havaintosi ja maantien liikenne tapahtumahetkellä.',
    timeout: 'Maantieosuus jäi kesken.',
    meetSuccess: 'Turvallinen kohtaaminen',
    passSuccess: 'Turvallinen ohitus',
    passHeading: 'Peltotien palaute',
    meetClear: 'Säilytit turvavälin ja kohtasit vastaantulijat omalla kaistalla.',
    passClear: 'Valitsit turvallisen välin, ohitit vasemmalta ja palasit omalle kaistalle.',
    noPass: 'Ohitus jäi tekemättä. Turvallinen päätös voi olla jäädä perään. Voit harjoitella ohitusta uudessa ajossa.',
    passReview: 'Tarkista ajolinja ja liikenteen sijainti tapahtumahetkellä.',
    arrival: 'Saavuit määränpäähän',
    routeHeading: 'Järvitien reittipalaute',
    routeTimeout: 'Aika päättyi ennen määränpäätä.',
    motorwaySuccess: 'Turvallisesti Koivulan rampille',
    motorwayIncomplete: 'Moottoritieajo jäi kesken',
    motorwayClear: 'Liityit muun liikenteen väliin ja hidastit poistumisrampille.',
    motorwayReview: 'Tarkastele liittymistä ja poistumista uusinnassa.',
    checks: 'Havainnot ja kaistanvaihdot',
    merged: 'Liittyminen päättyi',
    exitLane: 'Auto hidastuskaistalla',
    junction: (number:number) => number + '. liittymä',
  },
  sv: {
    entrySuccess: 'Säker infart på landsvägen',
    entryHeading: 'Respons på infarten till landsvägen',
    entryClear: 'Du såg åt båda hållen, körde ut i en säker lucka och fortsatte i ditt körfält.',
    entryReview: 'Granska din färdlinje, dina observationer och landsvägstrafiken vid händelsen.',
    timeout: 'Du hann inte slutföra landsvägskörningen.',
    meetSuccess: 'Säkert möte',
    passSuccess: 'Säker omkörning',
    passHeading: 'Respons på körningen på Peltotie',
    meetClear: 'Du höll säkerhetsavståndet och stannade i ditt körfält när du mötte trafiken.',
    passClear: 'Du valde en säker lucka, körde om till vänster och återvände till ditt körfält.',
    noPass: 'Du körde inte om. Det kan vara säkert att stanna bakom. Du kan öva på omkörningen igen.',
    passReview: 'Kontrollera din färdlinje och var de andra fordonen befann sig vid händelsen.',
    arrival: 'Du nådde ditt mål',
    routeHeading: 'Respons på rutten längs Järvitie',
    routeTimeout: 'Tiden tog slut innan du nådde målet.',
    motorwaySuccess: 'Säkert till avfartsrampen mot Koivula',
    motorwayIncomplete: 'Motorvägskörningen blev ofullständig',
    motorwayClear: 'Du körde in i en lucka i trafiken och saktade in till avfartsrampen.',
    motorwayReview: 'Granska infarten och utfarten i reprisen.',
    checks: 'Observationer och körfältsbyten',
    merged: 'Infarten slutförd',
    exitLane: 'Bilen i retardationsfältet',
    junction: (number:number) => 'Korsning ' + number,
  },
  en: {
    entrySuccess: 'Safe entry onto the main road',
    entryHeading: 'Main road entry feedback',
    entryClear: 'You checked both ways, joined in a safe gap and continued in your lane.',
    entryReview: 'Check your path, observations and the main road traffic at the time of the event.',
    timeout: 'Time ran out before you completed the rural drive.',
    meetSuccess: 'Oncoming traffic passed safely',
    passSuccess: 'Safe overtake',
    passHeading: 'Peltotie driving feedback',
    meetClear: 'You kept a safe following distance and stayed in your lane as oncoming traffic passed.',
    passClear: 'You chose a safe gap, passed on the left and returned to your lane.',
    noPass: 'You stayed behind. That can be the safe choice. You can practise overtaking on another drive.',
    passReview: 'Check your path and the positions of other vehicles at the time of the event.',
    arrival: 'You reached your destination',
    routeHeading: 'Järvitie route feedback',
    routeTimeout: 'Time ran out before you reached your destination.',
    motorwaySuccess: 'Safe exit onto the Koivula ramp',
    motorwayIncomplete: 'Motorway drive incomplete',
    motorwayClear: 'You merged into a gap in traffic and slowed for the exit ramp.',
    motorwayReview: 'Review your merge and exit in the replay.',
    checks: 'Observations and lane changes',
    merged: 'Merge completed',
    exitLane: 'Car in the deceleration lane',
    junction: (number:number) => 'Junction ' + number,
  },
}

const strengthGroup: Partial<Record<string,'tour' | 'entry' | 'meet' | 'pass' | 'signs' | 'motorway'>> = {
  'koivula-rural-tour':'tour', 'koivula-rural-tour-generated-v1':'tour',
  'koivula-rural-right':'entry', 'koivula-rural-left':'entry',
  'koivula-overtaking-meet':'meet', 'koivula-overtaking-pass':'pass',
  'koivula-signposted-koskela':'signs', 'koivula-signposted-rantala':'signs', 'rantavayla-koivula':'motorway',
}
const strengths = {
  sv: {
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
    motorway: {
      'Ajoneuvon käsittely': 'Du körde in från accelerationsfältet och saktade in till avfartsrampen.',
      'Muiden huomioiminen': 'Du körde in i en lucka utan att hindra trafiken.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du kontrollerade trafiken före körfältsbytena och hittade avfartsrampen mot Koivula.',
    },
  },
  en: {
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
      limit: {title:'Du överskred hastighetsgränsen', tip:'Läs den nya gränsen i god tid och sakta ner före märket.'},
      lane: {title:'Du kom över i det mötande körfältet', tip:'Följ kurvan i ditt eget körfält.'},
      edge: {title:'Bilen körde av vägen', tip:'Anpassa farten till kurvan och håll bilen på körbanan.'},
      conflict: {title:'Det mötande körfältet var blockerat', tip:'Lämna det mötande körfältet fritt före mötet.'},
      contact: {title:'Kollision med en mötande bil', tip:'Håll bilen i ditt eget körfält också i kurvor.'},
    },
    'rural-entry': {
      look: {title:'Du kontrollerade inte båda hållen på landsvägen', tip:'Se åt vänster och höger precis innan du kör ut på landsvägen.'},
      signal: {title:'Blinkers saknades före svängen', tip:'Blinka åt det håll du ska svänga redan före korsningen.'},
      yield: {title:'En förare på landsvägen måste bromsa', tip:'Vänta på en lucka där du kan köra ut utan att hindra den övriga trafiken.'},
      contact: {title:'Kollision med trafik på landsvägen', tip:'Bedöm den närmande bilens hastighet och låt den passera korsningen om det behövs.'},
      route: {title:'Du lämnade rutten vid infarten', tip:'Sväng åt det angivna hållet och räta upp bilen i ditt körfält.'},
      speed: {title:'Du överskred hastighetsgränsen', tip:'Lätta på gasen och håll den gällande hastighetsbegränsningen.'},
    },
    'overtaking': {
      following: {title:'Avståndet till bilen framför blev för kort', tip:'Anpassa hastigheten till bilen framför och lämna utrymme för att bromsa.'},
      solid: {title:'Du korsade spärrlinjen', tip:'Stanna till höger om spärrlinjen och vänta på en lämplig omkörningssträcka.'},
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
      exitSignal: {title:'Höger blinkers saknades vid avfarten', tip:'Blinka höger i god tid innan du byter körfält.'},
      yield: {title:'En förare på motorvägen måste bromsa', tip:'Låt bilen bredvid köra före och anpassa hastigheten till en fri lucka.'},
      gap: {title:'Avståndet till bilen framför blev för kort', tip:'Lämna tillräckligt utrymme om bilen framför måste bromsa.'},
      contact: {title:'Kollision på motorvägen', tip:'Följ trafiken i speglarna och kontrollera att luckan är fri innan du flyttar dig.'},
      route: {title:'Bilen lämnade rutten', tip:'Håll dig i körfältet och följ skyltarna mot Koivula.'},
      missedExit: {title:'Du missade avfarten till Koivula', tip:'Fortsätt till nästa avfart om du missar din. Planera utfarten när du ser vägvisningen.'},
      speed: {title:'Du överskred hastighetsgränsen', tip:'Kontrollera hastighetsmärket vid vägen. Sakta in innan en lägre begränsning börjar, även på avfartsrampen.'},
      reverse: {title:'Du backade på motorvägen', tip:'Fortsätt i färdriktningen till nästa avfart.'},
    },
  },
  en: {
    'rural-tour': {
      limit: {title:'You exceeded the speed limit', tip:'Read the new limit early and slow down before the sign.'},
      lane: {title:'You moved into the opposing lane', tip:'Follow the bend within your lane.'},
      edge: {title:'The car left the road', tip:'Adjust your speed for the bend and keep the car on the road.'},
      conflict: {title:'You blocked the oncoming vehicle’s path', tip:'Leave the opposing lane clear before you meet.'},
      contact: {title:'Collision with an oncoming car', tip:'Keep the car in your lane around bends as well.'},
    },
    'rural-entry': {
      look: {title:'You missed a check along the main road', tip:'Look left and right just before joining the main road.'},
      signal: {title:'Turn signal missing', tip:'Signal in the direction of your turn before reaching the junction.'},
      yield: {title:'A driver on the main road had to brake', tip:'Wait for a gap that lets you join without disrupting traffic on the main road.'},
      contact: {title:'Collision with traffic on the main road', tip:'Judge the approaching car’s speed and let it pass the junction if needed.'},
      route: {title:'You left the route while joining', tip:'Turn in the indicated direction and straighten up in your lane.'},
      speed: {title:'Speed limit exceeded', tip:'Ease off the accelerator and stay within the posted limit.'},
    },
    'overtaking': {
      following: {title:'Following distance too short', tip:'Match your speed to the vehicle ahead and leave room to brake.'},
      solid: {title:'You crossed the solid line', tip:'Stay to the right of the solid line and wait for a suitable place to overtake.'},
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
      exitSignal: {title:'Right signal missing at the exit', tip:'Signal right in good time before moving across.'},
      yield: {title:'A driver on the motorway had to brake', tip:'Let the vehicle alongside move ahead and adjust your speed to an available gap.'},
      gap: {title:'Following distance too short', tip:'Leave enough space for the vehicle ahead to brake.'},
      contact: {title:'Collision on the motorway', tip:'Watch traffic in your mirrors and check that the gap is clear before moving across.'},
      route: {title:'The car left the route', tip:'Stay in lane and follow the signs to Koivula.'},
      missedExit: {title:'You missed the Koivula exit', tip:'If you miss your exit, continue to the next one. Plan your exit when you see the sign.'},
      speed: {title:'Speed limit exceeded', tip:'Check the roadside speed sign. Slow down before a lower limit begins, including on the exit ramp.'},
      reverse: {title:'You reversed on the motorway', tip:'Continue in the direction of travel to the next exit.'},
    },
  },
}

export function ruralRule<T extends RuleText>(family:RuleFamily, key:string, rule:T, language:LessonLanguage): T {
  const translation = language !== 'fi' && rules[language][family][key]
  return translation ? {...rule, ...translation} : rule
}
