import type { LessonLanguage } from './lesson-translations'
import type { Area } from '../learning/areas'
import { ruleReviewDates } from './law-reviews'
import busStop from './bus-stop.json'
import laneChange from './lane-change.json'
import railway from './railway.json'
import { railwayReplayText } from './railway-replay-text'

export const cityReview = {
  fi: {
    bus:{
      line:'Linja 11', observations:'Havainnot ja bussin liikkeet', waiting:'Bussi odottaa tilaa',
      phases:{arriving:'Oikea vilkku · bussi saapuu pysäkille',boarding:'Bussi pysäkillä',indicating:'Vasen vilkku · bussi valmistautuu lähtöön',leaving:'Bussi siirtyy kaistalle',route:'Bussi ajokaistalla'},
    },
    lane:{
      ambulanceClear:'Annoit ambulanssille tilaa',
      ambulanceHeading:'Hälytysajoneuvon väistämisen palaute',
      ambulanceTip:'Tarkista uusinnasta, missä oikean kaistan auto oli kaistanvaihdon alussa ja milloin koko ambulanssi oli ohittanut sinut.',
      zipperClear:'Liityit vuorollasi',
      zipperHeading:'Vetoketjun palaute',
      zipperTip:'E30-merkin kohdalla jonot yhdistyvät vuorotellen. Katso uusinnasta, kuinka paljon tilaa jäi eteen ja taakse.',
      busLaneClear:'Linja-autokaista huomioitu',
      busLaneHeading:'Asemakadun linja-autokaistan palaute',
      busLaneTip:'E9.1 aloittaa oikean kaistan varauksen ja E10.1 päättää sen. Suoraan ajavan henkilöauton paikka on tällä osuudella vasemmalla.',
      passed:'Ambulanssi ohitti',
      braking:'Ambulanssi jarruttaa',
      approaching:'Ambulanssi lähestyy tai ohittaa',
      between:'Jonon autojen välissä',
      behind:'Molempien autojen takana',
      ahead:'Ensimmäisen auton edellä',
      beforeBus:'Ennen E9.1-merkkiä',
      afterBus:'E10.1 ohitettu',
      activeBus:'E9.1 · Oikea kaista varattu',
      observations:'Havainnot ja ambulanssin kulku',
      rearPassed:'Ambulanssin perä ohitti auton',
    },
    signalClear: 'Noudatit oman ajosuuntasi liikennevaloa ja ylitit risteyksen turvallisesti.',
    turnSuccess: 'Turvallinen vasen käännös',
    turnHeading: 'Vasemman käännöksen palaute',
    turnGap:'Valitsit sopivan välin. Vastaantulevat autot jatkoivat häiriöttä ja päädyit Lehmustien oikealle kaistalle.',
    turnClear: 'Noudatit vasemman käännöksen nuolivaloa, tarkistit katveen ja ajoit Lehmustien oikealle kaistalle.',
    turnTimeout: 'Käännös jäi kesken.',
    turnReview: 'Tarkastele kääntymishetkeä ja vastaantulevien etäisyyttä uusinnassa.',
    laneSuccess: 'Turvallinen kaistanvaihto',
    laneHeading: 'Kaistanvaihdon palaute',
    laneClear: 'Tarkistit peilin ja katveen, näytit vilkkua ja vaihdoit kaistaa turvalliseen väliin.',
    laneReview: 'Tarkista uusinnasta autojen väli, suuntamerkki sekä peili- ja katvehavainnot siirtymisen alussa.',
    busSuccess: 'Turvallisesti pysäkin ohi',
    busHeading: 'Bussipysäkin palaute',
    busClear: 'Sovitit nopeutesi bussin liikkeeseen ja jätit sille tilaa.',
    busReview: 'Tarkastele bussin suuntamerkkiä ja autojen väliä uusinnassa.',
    parkSuccess: 'Pysäköinti onnistui',
    parkHeading: 'Pysäköinnin palaute',
    parkClear: 'Pysäytit koko auton tavoiteruutuun, suoristit sen ja valitsit P-asennon.',
    parkTimeout: 'Pysäköinti jäi kesken ajan päättyessä.',
    parkReview: 'Katso uusinnasta ajolinja ja auton sijainti tapahtumahetkellä.',
  },
  sv: {
    bus:{
      line:'Linje 11', observations:'Observationer och bussens rörelser', waiting:'Bussen väntar på utrymme',
      phases:{arriving:'Höger blinkers · bussen kör in till hållplatsen',boarding:'Bussen står vid hållplatsen',indicating:'Vänster blinkers · bussen förbereder sig för att köra ut',leaving:'Bussen kör ut i körfältet',route:'Bussen är i körfältet'},
    },
    lane:{
      ambulanceClear:'Du gav ambulansen plats',
      ambulanceHeading:'Respons på mötet med ambulansen bakifrån',
      ambulanceTip:'Se i reprisen var bilen i höger körfält befann sig när du började byta körfält och när hela ambulansen hade passerat.',
      zipperClear:'Du körde in när det var din tur',
      zipperHeading:'Respons på växelvis sammanvävning',
      zipperTip:'Vid E30 går köerna ihop växelvis. Se hur mycket utrymme du lämnade framför och bakom bilen.',
      busLaneClear:'Du tog hänsyn till busskörfältet',
      busLaneHeading:'Respons på busskörfältet på Asemakatu',
      busLaneTip:'E9.1 anger var höger körfält blir reserverat och E10.1 var reservationen upphör. I den här övningen fortsätter du rakt fram i vänster körfält.',
      passed:'Ambulansen har passerat',
      braking:'Ambulansen bromsar',
      approaching:'Ambulansen närmar sig eller kör förbi',
      between:'Mellan bilarna i kön',
      behind:'Bakom båda bilarna',
      ahead:'Framför den första bilen',
      beforeBus:'Före E9.1',
      afterBus:'E10.1 passerat',
      activeBus:'E9.1 · Höger körfält reserverat',
      observations:'Observationer och ambulansens passage',
      rearPassed:'Ambulansens bakre del passerade bilen',
    },
    signalClear: 'Du följde signalen för din färdriktning och passerade korsningen säkert.',
    turnSuccess: 'Säker vänstersväng',
    turnHeading: 'Respons på vänstersvängen',
    turnGap:'Du valde en säker lucka och svängde in i höger körfält på Lehmustie. De mötande bilarna kunde fortsätta obehindrat.',
    turnClear: 'Du följde vänsterpilsignalen, kontrollerade döda vinkeln och körde in i höger körfält på Lehmustie.',
    turnTimeout: 'Du hann inte slutföra svängen.',
    turnReview: 'Se i reprisen när du började svänga och hur långt borta de mötande bilarna var.',
    laneSuccess: 'Säkert körfältsbyte',
    laneHeading: 'Respons på körfältsbytet',
    laneClear: 'Du kontrollerade spegeln och döda vinkeln, blinkade och bytte körfält i en säker lucka.',
    laneReview: 'Granska avståndet mellan bilarna, din blinkers och dina spegel- och dödavinkelkontroller när du började byta körfält.',
    busSuccess: 'Säker passage vid hållplatsen',
    busHeading: 'Respons på körningen vid hållplatsen',
    busClear: 'Du anpassade farten efter bussen och gav den utrymme.',
    busReview: 'Granska bussens blinkers och avståndet mellan fordonen i reprisen.',
    parkSuccess: 'Parkeringen lyckades',
    parkHeading: 'Respons på parkeringen',
    parkClear: 'Du stannade med hela bilen rakt i rutan och valde P.',
    parkTimeout: 'Du hann inte slutföra parkeringen.',
    parkReview: 'Granska din färdlinje och bilens läge vid händelsen i reprisen.',
  },
  en: {
    bus:{
      line:'Route 11', observations:'Observations and bus movements', waiting:'Bus waiting for space',
      phases:{arriving:'Right indicator · bus approaching the stop',boarding:'Bus at the stop',indicating:'Left indicator · bus preparing to leave',leaving:'Bus pulling into the lane',route:'Bus in the lane'},
    },
    lane:{
      ambulanceClear:'You made room for the ambulance',
      ambulanceHeading:'Feedback on giving way to the ambulance',
      ambulanceTip:'Use the replay to see where the car in the right lane was when you started moving across and when the rear of the ambulance passed you.',
      zipperClear:'You merged in turn',
      zipperHeading:'Zipper merge feedback',
      zipperTip:'The queues merge in turn at E30. Check the replay to see how much space you left ahead and behind.',
      busLaneClear:'You respected the bus lane',
      busLaneHeading:'Asemakatu bus lane feedback',
      busLaneTip:'E9.1 marks the start of the reserved right lane and E10.1 marks its end. In this exercise you continue straight in the left lane through that section.',
      passed:'Ambulance has passed',
      braking:'Ambulance braking',
      approaching:'Ambulance approaching or passing',
      between:'Between the two cars in the queue',
      behind:'Behind both cars',
      ahead:'Ahead of the first car',
      beforeBus:'Before E9.1',
      afterBus:'Past E10.1',
      activeBus:'E9.1 · Right lane reserved',
      observations:'Observations and ambulance passage',
      rearPassed:'Rear of the ambulance passed your car',
    },
    signalClear: 'You followed the signal for your direction and crossed the junction safely.',
    turnSuccess: 'Safe left turn',
    turnHeading: 'Left turn feedback',
    turnGap:'You chose a safe gap and turned into the right lane on Lehmustie. The oncoming cars continued unhindered.',
    turnClear: 'You followed the left-turn arrow signal, checked your blind spot and entered the right lane on Lehmustie.',
    turnTimeout: 'Time ran out before you completed the turn.',
    turnReview: 'Use the replay to check when you began turning and how far away the oncoming cars were.',
    laneSuccess: 'Safe lane change',
    laneHeading: 'Lane change feedback',
    laneClear: 'You checked the mirror and blind spot, signalled and changed lanes into a safe gap.',
    laneReview: 'Check the replay for the gap, your signal and your mirror and blind spot checks as you started moving across.',
    busSuccess: 'Bus stop passed safely',
    busHeading: 'Bus stop feedback',
    busClear: 'You adjusted your speed to the bus and gave it room.',
    busReview: 'Use the replay to check the bus’s indicator and the gap between the vehicles.',
    parkSuccess: 'Parking completed',
    parkHeading: 'Parking feedback',
    parkClear: 'You stopped with the whole car straight inside the bay and selected Park.',
    parkTimeout: 'Time ran out before you completed parking.',
    parkReview: 'Use the replay to check your path and the car’s position when the event occurred.',
  },
}

export const laneVariantStrengths: Record<'sv'|'en', Partial<Record<string,Partial<Record<Area,string>>>>> = {
  sv: {
    'koivula-emergency-behind': {
      'Ajoneuvon käsittely':'Du rätade upp bilen i höger körfält så att ambulansen kunde passera.',
      'Muiden huomioiminen':'Du höll vänster körfält fritt för ambulansen och lät bilen i körfältet bredvid fortsätta.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du kontrollerade höger spegel och döda vinkeln innan du bytte körfält.',
    },
    'koivula-zipper': {
      'Ajoneuvon käsittely':'Du följde den avsmalnande vägen in i körfältet som fortsatte.',
      'Muiden huomioiminen':'Du tog din plats mellan de två bilarna när det var din tur.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du kontrollerade spegeln och döda vinkeln innan du körde in i kön.',
    },
    'koivula-bus-lane': {
      'Ajoneuvon käsittely':'Du körde i ett tillåtet körfält längs den reserverade sträckan.',
      'Muiden huomioiminen':'Du gav bilen i vänster körfält utrymme och blinkade före körfältsbytet.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du kontrollerade vänster spegel och döda vinkeln innan du bytte körfält.',
    },
  },
  en: {
    'koivula-emergency-behind': {
      'Ajoneuvon käsittely':'You straightened up in the right lane so the ambulance could pass.',
      'Muiden huomioiminen':'You kept the left lane clear for the ambulance and let the car alongside continue.',
      'Liikennetilanteiden ennakointi ja hallinta':'You checked your right mirror and blind spot before moving over.',
    },
    'koivula-zipper': {
      'Ajoneuvon käsittely':'You followed the narrowing road into the continuing lane.',
      'Muiden huomioiminen':'You took your turn and merged between the two cars.',
      'Liikennetilanteiden ennakointi ja hallinta':'You checked your mirror and blind spot before joining the queue.',
    },
    'koivula-bus-lane': {
      'Ajoneuvon käsittely':'You used a permitted lane throughout the reserved section.',
      'Muiden huomioiminen':'You left room for the car in the left lane and signalled before moving over.',
      'Liikennetilanteiden ennakointi ja hallinta':'You checked your left mirror and blind spot before moving over.',
    },
  },
}

type CityWorld = 'street' | 'left-turn' | 'lane-change' | 'bus-stop' | 'parking' | 'roadworks' | 'railway'
export const parkingVariantStrengths: Record<'sv'|'en',Record<string,Partial<Record<Area,string>>>> = {
  sv:{
    'koivula-parking-disc':{
      'Ajoneuvon käsittely':'Du parkerade hela bilen inom den markerade platsen vid vägkanten.',
      'Muiden huomioiminen':'Du angav starttiden enligt tilläggstavlan.',
    },
    'koivula-parking-junction':{
      'Ajoneuvon käsittely':'Du parkerade parallellt med vägen intill höger kantsten.',
      'Muiden huomioiminen':'Du lämnade korsningen och fem meter på båda sidor fria.',
    },
    'koivula-stop-passenger':{
      'Ajoneuvon käsittely':'Du stannade parallellt med vägen vid kanten.',
      'Muiden huomioiminen':'Du släppte av passageraren där ett kort stopp var tillåtet.',
    },
    'koivula-park-shopping':{
      'Ajoneuvon käsittely':'Du parkerade hela bilen på parkeringsplatsen längs gatan.',
      'Muiden huomioiminen':'Du följde förbuden mot att stanna och parkera.',
    },
    'koivula-parking-crosswalk':{
      'Ajoneuvon käsittely':'Du parkerade parallellt med vägen intill höger kantsten vid butiken.',
      'Muiden huomioiminen':'Du lämnade övergångsstället och de fem metrarna före det fria.',
    },
  },
  en:{
    'koivula-parking-disc':{
      'Ajoneuvon käsittely':'You parked entirely within the marked roadside space.',
      'Muiden huomioiminen':'You displayed the start time as required by the supplementary plate.',
    },
    'koivula-parking-junction':{
      'Ajoneuvon käsittely':'You parked parallel to the road beside the right kerb.',
      'Muiden huomioiminen':'You kept the junction and five metres on either side clear.',
    },
    'koivula-stop-passenger':{
      'Ajoneuvon käsittely':'You stopped parallel to the kerb.',
      'Muiden huomioiminen':'You dropped off your passenger where a brief stop was allowed.',
    },
    'koivula-park-shopping':{
      'Ajoneuvon käsittely':'You parked the whole car within the roadside parking area.',
      'Muiden huomioiminen':'You followed the stopping and parking restrictions.',
    },
    'koivula-parking-crosswalk':{
      'Ajoneuvon käsittely':'You parked parallel to the right kerb by the shop.',
      'Muiden huomioiminen':'You kept the crossing and the five metres before it clear.',
    },
  },
}

export const cityStrengths: Record<'sv' | 'en', Record<CityWorld, Partial<Record<Area,string>>>> = {
  sv: {
    'street': {
      'Liikennetilanteiden ennakointi ja hallinta': 'Du följde trafiksignalen för din färdriktning.',
    },
    roadworks: {
      'Muiden huomioiminen':'Du följde trafikdirigerarens stopptecken och gav den mötande bilen plats.',
      'Ajoneuvon käsittely':'Du passerade arbetsområdet i det öppna körfältet och återgick till höger.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du anpassade farten till den tillfälliga hastighetsbegränsningen.',
    },
    railway: {
      'Muiden huomioiminen':'Du gav tåget fri passage.',
      'Liikennetilanteiden ennakointi ja hallinta':'Du kontrollerade spåret åt båda hållen innan du körde över.',
      'Ajoneuvon käsittely':'Du körde över det fria spåret utan att stanna på rälsen.',
    },
    'left-turn': {
      'Ajoneuvon käsittely': 'Du placerade bilen rätt före svängen och följde körfältet genom den.',
      'Muiden huomioiminen': 'Du visade att du tänkte svänga och lämnade de mötande bilarnas färdlinje fri.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du följde vänsterpilen och kontrollerade döda vinkeln.',
    },
    'lane-change': {
      'Ajoneuvon käsittely': 'Du rätade upp bilen i målkörfältet före målet.',
      'Muiden huomioiminen': 'Du blinkade och gav bilen i körfältet bredvid utrymme.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du kontrollerade spegeln och döda vinkeln åt det håll du skulle byta körfält.',
    },
    'bus-stop': {
      'Muiden huomioiminen': 'Du gav bussen utrymme vid hållplatsen.',
      'Liikennetilanteiden ennakointi ja hallinta': 'Du anpassade farten efter bussens rörelse.',
    },
    'parking': {
      'Ajoneuvon käsittely': 'Du stannade med hela bilen i den markerade rutan och valde P.',
      'Muiden huomioiminen': 'Du visade att du tänkte parkera och lämnade utrymme till bilarna bredvid.',
    },
  },
  en: {
    'street': {
      'Liikennetilanteiden ennakointi ja hallinta': 'You followed the traffic signal for your direction.',
    },
    roadworks: {
      'Muiden huomioiminen':'You obeyed the controller’s stop sign and gave the oncoming car room.',
      'Ajoneuvon käsittely':'You passed the work zone in the open lane and returned to the right.',
      'Liikennetilanteiden ennakointi ja hallinta':'You adjusted your speed to the temporary limit.',
    },
    railway: {
      'Muiden huomioiminen':'You gave the train a clear path.',
      'Liikennetilanteiden ennakointi ja hallinta':'You checked both ways along the track before crossing.',
      'Ajoneuvon käsittely':'You crossed the clear track without stopping on the rails.',
    },
    'left-turn': {
      'Ajoneuvon käsittely': 'You positioned the car correctly and followed the lane through the turn.',
      'Muiden huomioiminen': 'You signalled your turn and kept the path of oncoming traffic clear.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You followed the left-turn arrow and checked your blind spot.',
    },
    'lane-change': {
      'Ajoneuvon käsittely': 'You straightened up in the target lane before the finish.',
      'Muiden huomioiminen': 'You signalled and left room for the car in the adjacent lane.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You checked the mirror and blind spot on the side you moved towards.',
    },
    'bus-stop': {
      'Muiden huomioiminen': 'You left room for the bus at the stop.',
      'Liikennetilanteiden ennakointi ja hallinta': 'You adjusted your speed to the movement of the bus.',
    },
    'parking': {
      'Ajoneuvon käsittely': 'You stopped with the whole car in the marked bay and selected Park.',
      'Muiden huomioiminen': 'You signalled your intention to park and left room beside the other cars.',
    },
  },
}

type RuleFamily = Exclude<CityWorld, 'street'> | 'shared' | 'departure' | 'shared-street'
type RuleText = {title:string, tip:string}
const rules: Record<'sv' | 'en', Record<RuleFamily, Partial<Record<string,RuleText>>>> = {
  sv: {
    'railway': {
      look: {title:'Du kontrollerade inte banan åt båda hållen', tip:'Se längs banan åt båda hållen nära plankorsningen innan du kör över.'},
      yield: {title:'Du började köra över när tåget närmade sig eller korsade vägen', tip:'Vänta före banan tills hela tåget har passerat vägen och du har sett att banan är fri.'},
      stopped: {title:'Du stannade i plankorsningen', tip:'Försäkra dig före spåren om att du kan köra över utan att stanna.'},
      contact: {title:'Kollision med tåget', tip:'Håll hela bilen utanför banan när tåget passerar.'},
      lane: {title:'Du kom över i det mötande körfältet', tip:'Kör i Ratatiens högra körfält hela vägen över.'},
      edge: {title:'Du körde av Ratatiens körbana', tip:'Håll dig i ditt körfält över banan.'},
    },
    'roadworks': {
      stop: {title:'Du körde förbi trafikdirigentens stopptecken', tip:'Stanna före dirigenten. Vänta på hens tillstånd också efter att den mötande bilen har passerat arbetsområdet.'},
      limit: {title:'Du överskred hastighetsgränsen vid vägarbetet', tip:'Sakta ner före 30-märket. På Siltatie gäller 50 km/h igen först vid 50-märket.'},
      worker: {title:'Kollision med trafikdirigenten', tip:'Lämna ett tryggt avstånd i sidled vid dirigenten och vänta på tillstånd innan du kör in på arbetsplatsen.'},
      signal: {title:'Blinkers saknades vid sidoförflyttningen', tip:'Blinka vänster innan du kör förbi arbetsområdet och höger innan du återvänder. Börja i god tid och blinka under hela körfältsbytet.'},
      lane: {title:'Du körde i det mötande körfältet utanför det dirigerade området eller före tillstånd', tip:'Håll till höger fram till stoppstället. Återvänd till ditt körfält efter arbetsområdet.'},
      closed: {title:'Du körde in på det avstängda arbetsområdet', tip:'Styr till vänster före avspärrningen när du har fått tillstånd. Håll hela bilen utanför schaktet.'},
      contact: {title:'Kollision med en mötande bil', tip:'Håll till höger fram till stoppstället och låt den mötande bilen passera innan du flyttar ut.'},
      edge: {title:'Du lämnade körvägen vid vägarbetet', tip:'Håll dig på körbanan. Använd vänster körfält för att passera arbetsområdet och återvänd till ditt körfält före målet.'},
    },
    'shared-street': {
      limit: {title:'Du överskred hastighetsgränsen', tip:'Kontrollera märket där gatan börjar och sakta ner före det.'},
      pace: {title:'Farten motsvarade inte gångfart', tip:'Sakta ner till gångfart och lämna utrymme också för fotgängarens nästa steg.'},
      blocked: {title:'Fotgängaren måste stanna', tip:'Vänta före fotgängarens väg så att hen kan fortsätta gå.'},
      cyclePace: {title:'Du reagerade inte när cyklisten saktade in', tip:'Lätta på gasen i tid när avståndet till cyklisten minskar. Anpassa farten efter cyklisten.'},
      cycleGap: {title:'För lite utrymme runt cyklisten', tip:'Anpassa farten efter den som kör framför. Lämna utrymme för inbromsning och för att cykeln kan röra sig i sidled.'},
      touch: {title:'Kollision med en annan trafikant på gatan', tip:'Följ färdriktningen och stanna bilen innan färdlinjerna möts.'},
      route: {title:'Du lämnade övningens körväg', tip:'Stanna kvar på gatan och följ målet som uppgiften anger.'},
      through: {title:'Du fortsatte längs gågatan förbi fastigheten', tip:'Det finns ingen annan körbar förbindelse till fastigheten. Kör in genom porten till gården och stanna där.'},
    },
    departure: {
      mirror:{title:'Spegelkontroll saknades',tip:'Kontrollera trafiken bakifrån i backspegeln eller vänster sidospegel innan du kör ut.'},
      shoulder:{title:'Vänster döda vinkel kontrollerades inte',tip:'Se över vänster axel innan du kör ut.'},
      signal:{title:'Vänster blinkers saknades vid starten',tip:'Blinka vänster innan du kör ut så att andra hinner se vad du tänker göra.'},
      earlyCancel:{title:'Blinkersen släcktes under utfarten',tip:'Behåll vänster blinkers tills du har kommit in i körfältet.'},
      traffic:{title:'Bilen bakom fick bromsa',tip:'Låt bilen bakifrån passera innan du kör ut i dess färdlinje.'},
      nearMiss:{title:'För kort avstånd till bilen bakifrån',tip:'Vänta i fickan tills bilen har passerat och det finns utrymme i körfältet.'},
      collision:{title:'Bilarna kolliderade',tip:'Kontrollera utrymmet bredvid bilen och vänta på en säker lucka.'},
    },
    'shared': {
      priorityEnd: {title:'Föraren från höger måste bromsa efter att huvudleden upphörde', tip:'B2 avslutar Koivukatus huvudled. Låt den som kommer från höger fortsätta obehindrat i den likvärdiga korsningen vid Pajukatu.'},
      emergencyYield: {title:'Ambulansen måste bromsa', tip:'Kontrollera också den vänstra sidogatan. Lämna korsningen fri för ett fordon med siren och blåljus.'},
      emergencyContact: {title:'Kollision med ambulansen', tip:'Sakta ner före korsningen och se till att hela ambulansen har passerat din färdlinje innan du kör över.'},
      tramYield: {title:'Spårvagnen måste bromsa', tip:'Håll spåren fria. Vänta före korsningen om din överfart skulle tvinga den närmande vagnen att sakta ner.'},
      tramContact: {title:'Kollision med spårvagnen', tip:'Följ hela vagnens rörelse. Kör över spåren först när din färdlinje är fri.'},
      turnContact: {title:'Kollision med en svängande bil', tip:'Den mötande bilen svängde in i din färdlinje utan blinkers. Sakta ner så snart du ser att den byter riktning.'},
      redLight: {title:'Stopplinjen passerades vid rött ljus', tip:'Vänta på grönt innan du passerar stopplinjen.'},
      amberLight: {title:'Stopplinjen passerades vid gult ljus', tip:'Bedöm om du kan stanna säkert när signalen växlar till gult. Stanna om det kan ske utan fara eller olägenhet.'},
      solidLine: {title:'Du körde på spärrlinjen', tip:'Håll hjulen i ditt körfält. Påbörja svängen i korsningen där spärrlinjen har upphört.'},
      laneArrow: {title:'Du körde i en annan riktning än körfältspilen visade', tip:'Kontrollera pilen i ditt körfält före korsningen och följ den genom korsningen.'},
    },
    'left-turn': {
      mirror: {title:'Spegelkontrollen saknades', tip:'Kontrollera bakomvarande trafik i backspegeln eller vänster sidospegel före svängen.'},
      shoulder: {title:'Döda vinkeln till vänster kontrollerades inte', tip:'Se över vänster axel före svängen.'},
      signal: {title:'Vänster blinkers saknades', tip:'Blinka åt vänster i god tid och håll blinkern på genom svängen.'},
      position: {title:'Du låg för långt till höger före svängen', tip:'Närma dig korsningen i den vänstra delen av ditt körfält, till höger om mittlinjen.'},
      yield: {title:'En mötande bil måste bromsa', tip:'Välj en lucka där du hinner svänga utan att hindra den mötande trafiken.'},
      nearMiss:{title:'Nära kollision med en mötande bil',tip:'Följ också nästa bil i kön. Börja svänga när det finns utrymme att korsa det mötande körfältet.'},
      contact: {title:'Kollision med en mötande bil', tip:'Vänta på din sida och se till att det även finns utrymme till nästa bil.'},
      route: {title:'Du lämnade rutten i vänstersvängen', tip:'Stanna på din sida före korsningen och räta upp bilen i höger körfält på Lehmustie.'},
    },
    'lane-change': {
      ambulanceBraked:{title:'Ambulansen bakom dig måste sakta in',tip:'Kontrollera backspegeln och trafiken i höger körfält i god tid. Välj en säker lucka till höger så att vänster körfält blir fritt.'},
      ambulanceContact:{title:'Kollision med den omkörande ambulansen',tip:'Håll en stadig kurs och lämna plats tills hela ambulansen har passerat.'},
      noPass:{title:'Ambulansen kunde inte passera',tip:'Anpassa hastigheten och placeringen så att ambulansen kan passera obehindrat.'},
      slot:{title:'För litet utrymme till bilen bakom',tip:'Kontrollera luckan bakåt i spegeln och döda vinkeln innan du kör in i kön.'},
      order:{title:'Du körde in före den första bilens tur',tip:'Låt den första bilen i vänster kö passera och kör in bakom den. Nästa bil lämnar plats åt dig.'},
      reserved:{title:'Du fortsatte rakt fram i busskörfältet',tip:'Välj en säker lucka före E9.1. I den här övningen är höger körfält reserverat längs hela den skyltade sträckan.'},
      nearMiss:{title:'Nära kollision med bilen i körfältet bredvid',tip:'Bedöm bilens hastighet och lämna mer utrymme mellan era färdlinjer.'},
      followerNearMiss:{title:'Nära kollision med nästa bil i kön',tip:'Kontrollera även var nästa bil i kön befinner sig innan du byter till körfältet som fortsätter.'},
      ambulanceNearMiss:{title:'Nära kollision med ambulansen',tip:'Följ ambulansen i speglarna och lämna utrymme längs dess färdlinje.'},
      mirror: {title:'Sidospegeln kontrollerades inte', tip:'Kontrollera sidospegeln på den sida du ska flytta dig mot.'},
      shoulder: {title:'Döda vinkeln kontrollerades inte', tip:'Se över axeln på den sida du ska byta till strax innan du börjar flytta dig.'},
      signal: {title:'Blinkers vid körfältsbytet', tip:'Blinka åt det håll du ska byta innan du börjar flytta dig och håll blinkern på under bytet.'},
      rear: {title:'En bil i körfältet bredvid måste bromsa', tip:'Låt bilen som närmar sig bakifrån passera innan du byter körfält.'},
      front: {title:'Du körde in för nära bilen framför', tip:'Lämna tillräckligt avstånd till bilen framför dig i det nya körfältet.'},
      contact: {title:'Kollision med en bil i körfältet bredvid', tip:'Kontrollera att det finns utrymme bredvid bilen innan du flyttar dig.'},
      kerb: {title:'Bilen träffade kantstenen', tip:'Räta upp bilen innan du når körbanans kant.'},
      missed: {title:'Du avslutade körningen utanför målkörfältet', tip:'Byt till det angivna körfältet och räta upp bilen före målet.'},
    },
    'bus-stop': {
      yield: {title:'Bussen fick inte utrymme att lämna hållplatsen', tip:'Sakta in när bussen blinkar vänster och ge den plats att köra ut.'},
      distance: {title:'Avståndet till bussen blev för kort', tip:'Lätta på gasen i god tid och lämna utrymme att bromsa bakom bussen.'},
      nearMiss: {title:'Nära kollision med bussen', tip:'Följ bussens rörelse och sakta in i god tid så att hela bussen får plats.'},
      contact: {title:'Kollision med bussen', tip:'Anpassa hastigheten till bussen framför dig och stanna vid behov.'},
    },
    'parking': {
      discMissing: {title:'Starttiden för parkeringen angavs inte', tip:'Ställ parkeringsskivan synlig innan du lämnar en plats med tilläggsskylten H19.'},
      discTime: {title:'Tiden på skivan motsvarade inte ankomsten', tip:'Ställ in den faktiska ankomsttiden eller nästa hel- eller halvtimme, beroende på vilken som kommer först.'},
      junctionArea: {title:'Bilen stod inne i korsningen', tip:'Förläng i tankarna sidogatans båda körbanekanter över gatan. Området mellan dem hör till korsningen, också på sidan med obruten kantsten.'},
      junctionGap: {title:'Avståndet till korsningen var under fem meter', tip:'Lämna minst fem meter mellan hela bilen och kanten av den närmaste korsande körbanan eller dess tänkta förlängning, också efter korsningen.'},
      noStopping: {title:'Du stannade där det är förbjudet att stanna', tip:'Kör förbi märket C37 utan att stanna när inget hindrar dig. Också en kort avstigning för en passagerare kräver en plats där det är tillåtet att stanna.'},
      noParking: {title:'Du valde parkeringsförbud för ett butiksbesök', tip:'C38 tillåter ett kort stopp för att släppa av en passagerare. Fortsätt till parkeringsplatsen som märket E2 visar för butiksbesöket.'},
      onCrosswalk: {title:'Bilen blev stående på övergångsstället', tip:'Lämna hela övergångsstället fritt. Välj i den här uppgiften en plats minst fem meter före övergångsstället.'},
      crosswalkGap: {title:'Mindre än fem meter före övergångsstället', tip:'Mät det fria avståndet från bilens närmaste punkt till kanten av den första randen.'},
      curbPosition: {title:'Bilen hamnade utanför den avsedda platsen vid kantstenen', tip:'Välj platsen som uppgiften anger vid butiken, intill den högra kantstenen.'},
      curbAlignment: {title:'Bilen stod snett vid gatukanten', tip:'Räta upp bilen parallellt med vägen intill den högra kantstenen.'},
      signal: {title:'Blinkers saknades före parkeringen', tip:'Blinka åt höger innan du kör in på parkeringsplatsen.'},
      rear: {title:'Utrymmet bakom bilen kontrollerades inte', tip:'Kontrollera backspegeln eller se över axeln innan du börjar backa.'},
      position: {title:'Bilen stod utanför rutan', tip:'Placera hela bilen innanför linjerna innan du väljer P.'},
      alignment: {title:'Bilen stod i fel riktning', tip:'Räta upp bilen längs rutan i den riktning uppgiften anger.'},
      reverse: {title:'Du backade inte in i fickan', tip:'Placera dig bredvid den främre bilen och backa in i den lediga fickan.'},
      contact: {title:'Kollision med en parkerad bil', tip:'Stanna innan du når bilen bredvid och korrigera din färdlinje.'},
      kerb: {title:'Bilen träffade trottoarkanten', tip:'Håll bilen på körbanan och följ avståndet till kantstenen.'},
      route: {title:'Du lämnade parkeringsområdet', tip:'Parkera i den blåmarkerade rutan.'},
    },
  },
  en: {
    'railway': {
      look: {title:'You did not check both directions along the track', tip:'Look both ways along the track close to the level crossing before you cross.'},
      yield: {title:'You started to cross while a train was approaching or crossing', tip:'Wait before the track until the whole train has passed and you have checked that the line is clear.'},
      stopped: {title:'You stopped on the level crossing', tip:'Before the rails, make sure you can cross without stopping.'},
      contact: {title:'Collision with the train', tip:'Keep the whole car clear of the track while the train passes.'},
      lane: {title:'You moved into the oncoming lane', tip:'Stay in the right-hand lane of Ratatie all the way across.'},
      edge: {title:'You left the Ratatie carriageway', tip:'Stay in your lane across the track.'},
    },
    'roadworks': {
      stop: {title:'You passed the traffic controller’s stop sign', tip:'Stop before the controller. Wait for their permission even after the oncoming car has passed the work zone.'},
      limit: {title:'You exceeded the roadworks speed limit', tip:'Slow down before the 30 sign. On Siltatie the limit returns to 50 km/h at the 50 sign.'},
      worker: {title:'Collision with the traffic controller', tip:'Leave a safe sideways gap at the controller and wait for permission before driving into the work zone.'},
      signal: {title:'No signal for the sideways move', tip:'Signal left before moving out to pass the work zone and right before returning. Start early and keep signalling throughout each lane change.'},
      lane: {title:'You used the opposing lane outside the controlled section or before permission', tip:'Keep right up to the stopping point. Return to your lane after the work zone.'},
      closed: {title:'You drove into the closed work zone', tip:'After permission, steer left before the barrier. Keep the whole car clear of the trench.'},
      contact: {title:'Collision with an oncoming car', tip:'Keep right up to the stopping point and let the oncoming car pass before you move over.'},
      edge: {title:'You left the route through the roadworks', tip:'Stay on the road. Use the left lane to pass the work zone and return to your lane before the finish.'},
    },
    'shared-street': {
      limit: {title:'You exceeded the speed limit', tip:'Check the sign where the street begins and slow down before it.'},
      pace: {title:'Your speed was above walking pace', tip:'Slow to walking pace and leave room for the pedestrian’s next step as well.'},
      blocked: {title:'The pedestrian had to stop', tip:'Wait before the pedestrian’s path so they can keep walking.'},
      cyclePace: {title:'You did not react when the cyclist slowed down', tip:'Ease off early when the gap to the cyclist closes. Match your speed to the cyclist.'},
      cycleGap: {title:'Too little space around the cyclist', tip:'Match your speed to the rider ahead. Leave room for braking and for the bike moving sideways.'},
      touch: {title:'Collision with another street user', tip:'Watch which way they are going and stop the car before your paths meet.'},
      route: {title:'You left the exercise route', tip:'Stay on the street and follow the destination given in the exercise.'},
      through: {title:'You drove on along the pedestrian street past the property', tip:'There is no other drivable access to this property. Drive through the gate into the yard and stop there.'},
    },
    departure: {
      mirror:{title:'Mirror check missed',tip:'Check traffic behind you in the rear-view or left mirror before pulling out.'},
      shoulder:{title:'Left blind spot unchecked',tip:'Look over your left shoulder before pulling out.'},
      signal:{title:'Left indicator missing when pulling out',tip:'Signal left before moving so others have time to see your intention.'},
      earlyCancel:{title:'Indicator cancelled while pulling out',tip:'Keep signalling left until you have moved into the lane.'},
      traffic:{title:'The car behind had to brake',tip:'Let the approaching car pass the bay before moving into its path.'},
      nearMiss:{title:'Too little clearance from the car approaching from behind',tip:'Wait in the bay until the approaching car has passed and there is room in the lane.'},
      collision:{title:'The cars collided',tip:'Check the space beside you and wait for a safe gap before pulling out.'},
    },
    'shared': {
      priorityEnd: {title:'A driver from the right had to brake after the priority road ended', tip:'B2 ends the priority on Koivukatu. At the equal junction with Pajukatu, let the driver from the right continue unhindered.'},
      emergencyYield: {title:'The ambulance had to brake', tip:'Check the side street on the left too. Keep the junction clear for a vehicle using its siren and blue lights.'},
      emergencyContact: {title:'Collision with the ambulance', tip:'Slow down before the junction and make sure the whole ambulance has passed your path before you cross.'},
      tramYield: {title:'The tram had to brake', tip:'Keep the tracks clear. Wait before the junction if crossing would force the approaching tram to slow down.'},
      tramContact: {title:'Collision with the tram', tip:'Watch the whole tram go by. Cross the tracks only when your path is clear.'},
      turnContact: {title:'Collision with a turning car', tip:'The oncoming car turned across your path without signalling. Slow down as soon as you see it change direction.'},
      redLight: {title:'Stop line crossed on red', tip:'Wait for green before crossing the stop line.'},
      amberLight: {title:'Stop line crossed on amber', tip:'When the light changes to amber, judge whether you can stop safely. Stop if you can do so without danger or inconvenience.'},
      solidLine: {title:'You drove onto the solid line', tip:'Keep the wheels inside the approach lane. Start turning in the junction after the solid line ends.'},
      laneArrow: {title:'You left in a different direction from the lane arrow', tip:'Check the arrow in your lane before the junction and follow its direction through the junction.'},
    },
    'left-turn': {
      mirror: {title:'Mirror check missed', tip:'Check traffic behind you in the rear-view or left mirror before turning.'},
      shoulder: {title:'Left blind spot check missed', tip:'Look over your left shoulder before turning.'},
      signal: {title:'Left turn signal missing', tip:'Signal left in good time and keep the indicator on through the turn.'},
      position: {title:'Approach position too far right', tip:'Approach on the left of your lane while staying to the right of the centre line.'},
      yield: {title:'An oncoming driver had to brake', tip:'Choose a gap that lets you turn without disrupting oncoming traffic.'},
      nearMiss:{title:'Near miss with an oncoming car',tip:'Watch the next car in line too. Start turning when you have room to cross the oncoming lane.'},
      contact: {title:'Collision with an oncoming car', tip:'Wait on your side of the road and check that there is room before the next car too.'},
      route: {title:'The left turn went off route', tip:'Stay on your side before the junction and straighten up in the right lane on Lehmustie.'},
    },
    'lane-change': {
      ambulanceBraked:{title:'The ambulance behind you had to slow down',tip:'Check the rear-view mirror and traffic in the right lane early. Choose a safe gap on the right so the left lane is clear.'},
      ambulanceContact:{title:'Collision with the passing ambulance',tip:'Hold a steady line and leave room until the rear of the ambulance has passed.'},
      noPass:{title:'The ambulance could not pass',tip:'Choose a speed and position that let the ambulance pass freely.'},
      slot:{title:'Too little room for the following car',tip:'Check the rear of the gap in your mirror and blind spot before joining the queue.'},
      order:{title:'You merged before the first car had its turn',tip:'Let the first car in the left queue go ahead and merge behind it. The next car leaves room for you.'},
      reserved:{title:'You continued straight in the bus lane',tip:'Choose a safe gap before E9.1. In this exercise the right lane is reserved throughout the signed section.'},
      nearMiss:{title:'Near miss with the car in the adjacent lane',tip:'Judge the other car’s speed and leave more space between your paths.'},
      followerNearMiss:{title:'Near miss with the following car in the merging queue',tip:'Check where the next car in the queue is before moving into the continuing lane.'},
      ambulanceNearMiss:{title:'Near miss with the ambulance',tip:'Follow the ambulance in your mirrors and leave room for its path.'},
      mirror: {title:'Side mirror check missed', tip:'Check the side mirror on the side you are moving towards.'},
      shoulder: {title:'Blind spot check missed', tip:'Look over your shoulder on the side you are moving towards just before moving across.'},
      signal: {title:'Lane-change signal timing', tip:'Signal in the direction of the change before moving across and keep the indicator on until the change is complete.'},
      rear: {title:'A driver in the adjacent lane had to brake', tip:'Let the car approaching from behind pass before changing lanes.'},
      front: {title:'You moved in too close behind another car', tip:'Leave enough space behind the car ahead in your new lane.'},
      contact: {title:'Collision with a car in the adjacent lane', tip:'Check there is room beside your car before moving across.'},
      kerb: {title:'The car hit the kerb', tip:'Straighten up before you reach the edge of the road.'},
      missed: {title:'Drive finished outside the target lane', tip:'Move into the indicated lane and straighten up before the finish.'},
    },
    'bus-stop': {
      yield: {title:'You did not give the departing bus room', tip:'Slow down when the bus signals left and give it room to pull out.'},
      distance: {title:'Following distance behind the bus was too short', tip:'Ease off the accelerator early and leave space to brake behind the bus.'},
      nearMiss: {title:'Near miss with the bus', tip:'Watch how the bus moves and slow down early to leave room for its full length.'},
      contact: {title:'Collision with the bus', tip:'Match your speed to the bus ahead and stop if necessary.'},
    },
    'parking': {
      discMissing: {title:'The parking start time was not shown', tip:'Set the parking disc and leave it on display before you leave a space marked with the H19 plate.'},
      discTime: {title:'The disc time did not match your arrival', tip:'Set your actual arrival time or the next full or half hour, whichever comes first.'},
      junctionArea: {title:'The car reached into the junction', tip:'Imagine both edges of the side street continuing across the road. The area between them is part of the junction, also on the side with an unbroken kerb.'},
      junctionGap: {title:'Less than five metres from the junction', tip:'Leave at least five metres between the whole car and the edge of the nearest crossing carriageway, or its imagined extension, also after the junction.'},
      noStopping: {title:'You stopped in a no-stopping zone', tip:'Drive past the C37 sign without stopping when nothing forces you to. Even a quick passenger drop-off needs a place where stopping is allowed.'},
      noParking: {title:'You chose a no-parking zone for a shopping stop', tip:'C38 allows a short stop to let a passenger out. For the shopping stop, continue to the parking area shown by the E2 sign.'},
      onCrosswalk: {title:'The car was left on the pedestrian crossing', tip:'Keep the whole crossing clear. In this exercise, choose a space at least five metres before the crossing.'},
      crosswalkGap: {title:'Less than five metres before the crossing', tip:'Measure the gap from the point of the car nearest the crossing to the edge of the first stripe.'},
      curbPosition: {title:'The car missed the intended kerbside space', tip:'Choose the space the exercise gives outside the shop, next to the right-hand kerb.'},
      curbAlignment: {title:'The car was parked at an angle to the kerb', tip:'Straighten the car so it is parallel to the road next to the right-hand kerb.'},
      signal: {title:'Parking signal missing', tip:'Signal right before moving into the parking space.'},
      rear: {title:'Rear check missed', tip:'Check the rear-view mirror or look over your shoulder before reversing.'},
      position: {title:'Part of the car was outside the bay', tip:'Move the whole car inside the marked bay before selecting Park.'},
      alignment: {title:'The car was facing the wrong way', tip:'Straighten the car along the bay in the direction given in the exercise.'},
      reverse: {title:'You did not reverse into the space', tip:'Pull up alongside the car in front of the space, then reverse into it.'},
      contact: {title:'Collision with a parked car', tip:'Stop before reaching the other car and adjust your path.'},
      kerb: {title:'The car hit the pavement kerb', tip:'Keep the car on the road and watch your distance from the kerb.'},
      route: {title:'You left the parking area', tip:'Park in the bay highlighted in blue.'},
    },
  },
}

export function cityRule<T extends RuleText>(family:RuleFamily, key:string, rule:T, language:LessonLanguage): T {
  if (language === 'fi') return rule
  const copy = rules[language]
  const translation = copy[family][key] ?? copy.shared[key]
  return translation ? {...rule, ...translation} : rule
}

function cityRuleContext(id:string,language:LessonLanguage) {
  const {observationSeconds,signalLeadSeconds}=laneChange.triggers
  switch (id) {
    case 'railway.look': return railwayReplayText[language].timing(railway.triggers.observationDistance,railway.triggers.observationSeconds)
    case 'bus-stop.yield': {
      const limit=busStop.map.limit
      return {
        fi:`Torikadun rajoitus on ${limit} km/h. Kun rajoitus on enintään 60 km/h, samalla tai viereisellä kaistalla pysäkkiä lähestyvän on väistettävä lähtöä vilkulla osoittavaa bussia.`,
        sv:`På Torikatu gäller ${limit} km/h. Vid högst 60 km/h ska den som närmar sig hållplatsen i samma eller intilliggande körfält väja för en buss som blinkar för att köra ut.`,
        en:`The limit on Torikatu is ${limit} km/h. Where the limit is 60 km/h or less, drivers approaching the stop in the same or adjacent lane must give way to a bus signalling to pull out.`,
      }[language]
    }
    case 'lane-change.mirror':
    case 'lane-change.shoulder': return {
      fi:`Harjoitus hyväksyy tarkistuksen viimeisten ${observationSeconds} sekunnin aikana ennen sivusiirtymän alkua.`,
      sv:`I övningen räknas kontrollen under de sista ${observationSeconds} sekunderna före sidoförflyttningen.`,
      en:`This exercise counts checks made in the last ${observationSeconds} seconds before you start moving sideways.`,
    }[language]
    case 'lane-change.signal': {
      const lead=signalLeadSeconds.toLocaleString(language)
      return {
        fi:`Aloita vilkutus hyvissä ajoin. Harjoituksessa vilkun on oltava päällä vähintään ${lead} s ennen sivusiirtymää.`,
        sv:`Börja blinka i god tid. I övningen ska du blinka minst ${lead} s före sidoförflyttningen.`,
        en:`Signal in good time. This exercise requires at least ${lead} s of signalling before you start moving sideways.`,
      }[language]
    }
    case 'bus-stop.distance':
    case 'lane-change.front':
    case 'lane-change.slot': {
      const seconds=(id==='bus-stop.distance' ? busStop : laneChange).triggers.shortGapSeconds.toLocaleString(language)
      const rear=id==='lane-change.slot'
      return {
        fi:`Harjoitus havaitsi alle ${seconds} s välin ${rear?'takana ajavan nopeudella':'nopeudellasi'}. Jätä selvästi enemmän tilaa.`,
        sv:`Övningen registrerade ett avstånd under ${seconds} s vid ${rear?'den bakomvarande bilens hastighet':'din hastighet'}. Lämna betydligt mer utrymme.`,
        en:`The exercise recorded a gap under ${seconds} s at ${rear?'the following car’s speed':'your speed'}. Leave considerably more room.`,
      }[language]
    }
  }
}

export function reviewedCityRule<T extends RuleText>(family:RuleFamily, key:string, rule:T, language:LessonLanguage) {
  const translated=cityRule(family,key,rule,language)
  const id=family+'.'+key
  const lawCheckedOn=ruleReviewDates.get(id)
  if (!lawCheckedOn) return translated
  const context=cityRuleContext(id,language)
  return {...translated,tip:context ? translated.tip+' '+context : translated.tip,lawCheckedOn}
}

// Only match the exact pre-review wording when translating older Finnish reports.
export const previousCityFeedback: Record<string,{section:string,tip?:string}> = {
  'bus-stop.yield':{section:'26 §',tip:busStop.rules.yield.tip},
  'bus-stop.distance':busStop.rules.distance,
  'bus-stop.contact':{section:'20 §'},
  'lane-change.ambulanceBraked':{section:'10 §'},
  'lane-change.noPass':{section:'10 §'},
  'lane-change.slot':{section:'20 ja 35 § sekä liite 3.5, E30',tip:laneChange.rules.slot.tip},
  'lane-change.mirror':laneChange.rules.mirror,
  'lane-change.shoulder':laneChange.rules.shoulder,
  'lane-change.signal':{section:'48 §',tip:laneChange.rules.signal.tip},
  'lane-change.front':laneChange.rules.front,
  'departure.mirror':{section:'35 §'},
  'departure.shoulder':{section:'35 §'},
  'departure.signal':{section:'48 §'},
  'departure.earlyCancel':{section:'48 §'},
  'roadworks.stop':{section:'8 ja 65 §'},
  'roadworks.limit':{section:'9 § ja liite 3.3, C32',tip:'Hidasta ennen 30 km/h:n merkkiä. Rajoitus vaihtuu takaisin vasta seuraavan nopeusrajoitusmerkin kohdalla.'},
  'roadworks.signal':{section:'48 §',tip:'Osoita vasemmalla vilkulla siirtyminen työalueen ohi ja oikealla paluu omalle kaistalle.'},
  'roadworks.lane':{section:'Harjoituksen ajoreitti'},
  'roadworks.contact':{section:'3 ja 30 §'},
  'railway.look':{section:'11 § ja harjoituksen havainnointitavoite',tip:railway.rules.look.tip},
  'railway.yield':{section:'11 §'},
  'railway.stopped':{section:'11 §'},
  'railway.contact':{section:'11 §'},
  'railway.lane':{section:'19 §'},
}
