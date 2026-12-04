import type { TheoryQuestion } from './theory'

const departure = {driveId:'koivula-bus-departure', driveGoal:'Tarkkaile pysäkillä olevan bussin vilkkua ja tee tilaa sen lähtiessä liikkeelle.'}
const arrival = {driveId:'koivula-bus-arrival', driveGoal:'Seuraa pysäkille kääntyvän bussin perää ja jätä sille riittävästi tilaa.'}
const lane = {driveId:'koivula-bus-lane', driveGoal:'Tunnista bussikaistan alku ja loppu sekä tarkista viereinen liikenne ennen kaistanvaihtoa.'}
const tram = {driveId:'koivula-tram-crossing', driveGoal:'Arvioi raitiovaunun tarvitsema tila ja pidä sen kulkureitti vapaana.'}
const clear = {driveId:'koivula-railway-clear', driveGoal:'Sovita nopeus näkyvyyteen ja tarkista radan molemmat suunnat ennen ylitystä.'}
const train = {driveId:'koivula-railway-train', driveGoal:'Pysähdy turvallisesti ennen rataa ja tarkista ylityspaikka uudelleen junan jälkeen.'}

const departureGoal = {
  sv:'Håll uppsikt över blinkern på bussen vid hållplatsen och lämna plats när den kör ut.',
  en:'Watch the indicator on the bus at the stop and make room as it pulls out.',
}
const arrivalGoal = {
  sv:'Följ bakdelen på bussen när den svänger in till hållplatsen och lämna tillräckligt med utrymme.',
  en:'Watch the rear of the bus as it turns into the stop and give it enough space.',
}
const laneGoal = {
  sv:'Se var busskörfältet börjar och slutar och kontrollera trafiken intill innan du byter körfält.',
  en:'Identify the start and end of the bus lane and check the traffic alongside before changing lanes.',
}
const tramGoal = {
  sv:'Bedöm hur mycket utrymme spårvagnen behöver och håll dess väg fri.',
  en:'Judge how much space the tram needs and keep its path clear.',
}
const clearGoal = {
  sv:'Anpassa farten till sikten och se längs spåret åt båda hållen innan du korsar det.',
  en:'Adjust your speed to the visibility and check both directions along the tracks before crossing.',
}
const trainGoal = {
  sv:'Stanna på säkert avstånd före spåret och kontrollera korsningen igen när tåget har passerat.',
  en:'Stop safely before the tracks and check the crossing again after the train passes.',
}

export const publicTransportQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...departure, id:'joukkoliikenne-kuusikymmenta', section:'26 §',
    translations:{
      sv:{
        prompt:'Hastighetsgränsen är 60 km/h. Du närmar dig en hållplats i körfältet intill den. Bussen blinkar vänster för att köra ut. Vad gör du?',
        choices:[
          'Jag fortsätter som förut eftersom väjningsplikten bara gäller upp till 50 km/h.',
          'Jag lämnar plats för bussen och stannar vid behov.',
          'Jag väjer först när bussens front är mitt i mitt körfält.',
        ],
        explanation:'Även en hastighetsgräns på exakt 60 km/h omfattas av regeln om att väja för en buss som lämnar en hållplats. Blinkern ger dig tid att sakta ner.',
        driveGoal:departureGoal.sv,
      },
      en:{
        prompt:'The speed limit is 60 km/h. You approach a bus stop in the lane beside it. The bus signals left to pull out. What do you do?',
        choices:[
          'I carry on because the duty to give way only applies up to 50 km/h.',
          'I make room for the bus and stop if needed.',
          'I give way only once the front of the bus is in the middle of my lane.',
        ],
        explanation:'The rule about giving way to a bus pulling out also applies when the limit is exactly 60 km/h. Its indicator gives you time to slow down.',
        driveGoal:departureGoal.en,
      },
    },
    prompt:'Tiellä on 60 km/h:n rajoitus. Lähestyt pysäkkiä sen viereisellä kaistalla, kun bussi näyttää vasenta vilkkua lähteäkseen. Mitä teet?',
    choices:[
      'Jatkan ennallaan, sillä velvollisuus väistää päättyy 50 km/h:n rajoitukseen.',
      'Teen bussille tilaa ja pysähdyn tarvittaessa.',
      'Väistän vasta, kun bussin keula on oman kaistani keskellä.',
    ],
    correct:1, explanation:'Myös tasan 60 km/h kuuluu pysäkiltä lähtevän bussin väistämissäännön piiriin. Lähtöaikeen osoittava vilkku antaa aikaa hidastaa.',
  },
  {
    kind:'text', ...departure, id:'joukkoliikenne-rajoitus', section:'4, 26 ja 35 §',
    translations:{
      sv:{
        prompt:'Hållplatsen ligger på en väg med gränsen 80 km/h. Du kör i 40 km/h på grund av kö när bussen blinkar vänster för att köra ut. Vad avgör om den särskilda väjningsregeln gäller?',
        choices:[
          'Bussens fart när den börjar köra.',
          'Min aktuella körhastighet.',
          'Vägens hastighetsgräns. Regeln för vägar med en gräns på högst 60 km/h gäller inte här.',
        ],
        explanation:'Det är den tillåtna hastigheten på vägen som avgör. Bussföraren måste se till att det är säkert att köra ut, och du behöver ändå vara beredd på att bussen börjar röra sig.',
        driveGoal:departureGoal.sv,
      },
      en:{
        prompt:'The stop is on a road with an 80 km/h limit. Congestion has slowed you to 40 km/h when a bus signals left to pull out. What determines whether the special give-way rule applies?',
        choices:[
          'The speed of the bus as it moves off.',
          'My speed at that moment.',
          'The speed limit on the road. The rule for roads with a limit of 60 km/h or less does not apply here.',
        ],
        explanation:'The posted limit determines whether the rule applies. The bus driver must check that it is safe to pull out, and you still need to anticipate the bus moving.',
        driveGoal:departureGoal.en,
      },
    },
    prompt:'Pysäkki on 80 km/h:n tiellä. Ajat ruuhkan takia 40 km/h, kun bussi vilkuttaa pysäkiltä vasemmalle. Mikä ratkaisee erityisen väistämissäännön soveltumisen?',
    choices:[
      'Bussin nopeus sen lähtiessä liikkeelle.',
      'Oma hetkellinen ajonopeuteni.',
      'Tien nopeusrajoitus. Enintään 60 km/h:n teitä koskeva sääntö ei tässä sovellu.',
    ],
    correct:2, explanation:'Ratkaisevaa on tiellä sallittu nopeus. Bussin on varmistettava siirtymisen turvallisuus, ja sinun on silti varauduttava sen liikkeeseen.',
  },
  {
    kind:'text', ...departure, id:'joukkoliikenne-pyorakaista', section:'26 §',
    translations:{
      sv:{
        prompt:'Ett cykelfält går intill hållplatsen och du kör i körfältet direkt till vänster om cykelfältet. Gränsen är 50 km/h. Bussen blinkar för att köra ut. Vem lämnar du plats för?',
        choices:[
          'Bussen som lämnar hållplatsen, även om det finns ett cykelfält mellan oss.',
          'Bara dem som kör i cykelfältet eftersom bussen inte står intill mitt körfält.',
          'Bussen bara om det redan finns en cyklist i cykelfältet.',
        ],
        explanation:'När körfältet intill hållplatsen är ett cykelfält gäller väjningsplikten också för förare som närmar sig i körfältet närmast cykelfältet.',
        driveGoal:departureGoal.sv,
      },
      en:{
        prompt:'There is a cycle lane beside the stop. You are in the lane immediately to its left. The limit is 50 km/h and the bus signals to leave the stop. Who do you make room for?',
        choices:[
          'The bus pulling out, even though a cycle lane separates us.',
          'Only people in the cycle lane, because the bus is not beside my lane.',
          'The bus only if there is already a cyclist in the cycle lane.',
        ],
        explanation:'When the lane beside the stop is a cycle lane, the duty to give way also applies to vehicles approaching in the lane immediately beside the cycle lane.',
        driveGoal:departureGoal.en,
      },
    },
    prompt:'Pysäkin vieressä kulkee pyöräkaista ja ajat heti sen vasemmalla puolella. Rajoitus on 50 km/h. Bussi vilkuttaa lähteäkseen pysäkiltä. Kenelle annat tilaa?',
    choices:[
      'Pysäkiltä lähtevälle bussille, vaikka pyöräkaista erottaa meidät.',
      'Vain pyöräkaistalla ajaville, sillä bussi ei ole kaistani vieressä.',
      'Bussille ainoastaan silloin, kun pyöräkaistalla on jo pyöräilijä.',
    ],
    correct:0, explanation:'Kun pysäkin vieressä on pyöräkaista, väistämisvelvollisuus ulottuu myös sitä seuraavalle ajokaistalle.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-pera', section:'20 §',
    translations:{
      sv:{
        prompt:'Framdelen av bussen framför dig är redan inne i hållplatsfickan. Bakdelen är fortfarande framför dig och bussen saktar ner. Vad avgör när du kan köra förbi?',
        choices:[
          'Jag kan köra förbi så snart den högra blinkern tänds.',
          'Jag kan köra förbi när bussens front har passerat hållplatsmärket.',
          'Jag följer bussens bakdel och väntar tills jag kan passera med säkert avstånd.',
        ],
        explanation:'Håll uppsikt över bussens bakdel. Det långa fordonet behöver plats tills svängen är klar. Sakta ner så att avståndet räcker.',
        driveGoal:arrivalGoal.sv,
      },
      en:{
        prompt:'The front of the bus ahead has entered the bus bay. Its rear is still in front of you and the bus is slowing. How do you judge when you can pass?',
        choices:[
          'I can pass as soon as its right indicator comes on.',
          'I can pass once the front of the bus is beyond the bus stop sign.',
          'I watch the rear of the bus and wait until there is room to pass at a safe distance.',
        ],
        explanation:'Watch the rear of the bus. A long vehicle needs room until it has completed its turn. Slowing helps you keep your distance.',
        driveGoal:arrivalGoal.en,
      },
    },
    prompt:'Edellä ajavan bussin keula on jo pysäkkisyvennyksessä. Sen perä on yhä edessäsi ja sen nopeus laskee. Minkä perusteella päätät, milloin voit ajaa bussin ohi?',
    choices:[
      'Voin ajaa ohi heti oikean vilkun syttyessä.',
      'Voin ajaa ohi, kun pysäkkimerkki jää bussin keulan taakse.',
      'Seuraan bussin takaosaa ja odotan, että voin sivuuttaa sen turvalliselta etäisyydeltä.',
    ],
    correct:2, explanation:'Seuraa bussin takaosaa. Pitkä ajoneuvo tarvitsee tilaa käännöksen loppuun asti, ja hidastaminen säilyttää välin.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-koroke', section:'liite 3.5, E6',
    translations:{
      sv:{
        prompt:'Du letar efter parkering. Hållplatsplattformen sträcker sig 15 meter från hållplatsmärket. Får du parkera din personbil intill plattformens bortre ände?',
        choices:[
          'Ja, eftersom avståndet till märket är över 12 meter.',
          'Nej, parkeringsförbudet gäller längs hållplatsplattformen.',
          'Ja, mellan bussarnas avgångar.',
        ],
        explanation:'När det finns en hållplatsplattform avgör plattformens läge. En parkerad bil längs den kan hindra bussen från att komma intill passagerarna.',
        driveGoal:arrivalGoal.sv,
      },
      en:{
        prompt:'You are looking for parking. A bus stop platform extends 15 metres from the stop sign. May you park a car alongside the far end of the platform?',
        choices:[
          'Yes, because it is more than 12 metres from the sign.',
          'No, parking is prohibited alongside the platform.',
          'Yes, between scheduled buses.',
        ],
        explanation:'At a stop with a platform, its position matters. A car parked alongside could prevent the bus from pulling up beside passengers.',
        driveGoal:arrivalGoal.en,
      },
    },
    prompt:'Etsit pysäköintipaikkaa. Pysäkkikorokkeen pää ulottuu 15 metrin päähän pysäkkimerkistä. Saatko jättää henkilöauton korokkeen kohdalle siihen päähän?',
    choices:[
      'Saan, koska merkkiin on yli 12 metriä.',
      'En, sillä pysäköintikielto kattaa pysäkkikorokkeen kohdan.',
      'Saan bussien vuorovälin ajaksi.',
    ],
    correct:1, explanation:'Korokkeellisella pysäkillä ratkaisee korokkeen sijainti. Sen kohdalle pysäköity auto vaikeuttaisi bussin pääsyä matkustajien viereen.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-pysakkimerkki', section:'liite 3.5, E6',
    translations:{
      sv:{
        prompt:'Hållplatsen har varken plattform eller vägmarkering som avgränsar hållplatsområdet. Du tänker parkera tio meter efter hållplatsmärket. Vad gör du?',
        choices:[
          'Jag letar efter en plats minst 12 meter från märket och kontrollerar övriga parkeringsregler.',
          'Jag parkerar eftersom jag redan har passerat märket.',
          'Jag parkerar eftersom området inte är utmärkt på körbanan.',
        ],
        explanation:'Utan plattform eller vägmarkering får en personbil inte parkeras närmare märket än 12 meter på någon sida.',
        driveGoal:arrivalGoal.sv,
      },
      en:{
        prompt:'The bus stop has no platform or road marking defining the stop area. You plan to park ten metres beyond the stop sign. What do you do?',
        choices:[
          'I look for a place at least 12 metres from the sign and check the other parking restrictions.',
          'I park because I have already passed the sign.',
          'I park because the limit of the stop area is not painted on the road.',
        ],
        explanation:'Without a platform or road marking, a car may not be parked less than 12 metres from the sign on either side.',
        driveGoal:arrivalGoal.en,
      },
    },
    prompt:'Pysäkillä ei ole koroketta eikä pysäkkialuetta rajaavaa tiemerkintää. Suunnittelet pysäköiväsi kymmenen metriä pysäkkimerkin jälkeen. Miten toimit?',
    choices:[
      'Etsin paikan vähintään 12 metrin päästä merkistä ja tarkistan myös muut pysäköintirajoitukset.',
      'Pysäköin, koska ohitin jo pysäkkimerkin.',
      'Pysäköin, koska alueen rajaa ei ole maalattu tiehen.',
    ],
    correct:0, explanation:'Ilman koroketta ja tiemerkintää henkilöauton pysäköintikielto ulottuu alle 12 metrin päähän merkistä sen molemmin puolin.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-kyydista', section:'liite 3.5, E6',
    translations:{
      sv:{
        prompt:'Du vill släppa av en passagerare i en hållplatsficka. Bussen bakom skulle då behöva stanna i körfältet och vänta. Var släpper du av passageraren?',
        choices:[
          'I fickan så länge jag låter motorn gå.',
          'Vid hållplatsmärket om passageraren redan har lossat bältet.',
          'På en annan tillåten plats där passageraren kan stiga ur säkert.',
        ],
        explanation:'Även ett kort stopp i hållplatsområdet förutsätter att busstrafiken kan komma fram obehindrat.',
        driveGoal:arrivalGoal.sv,
      },
      en:{
        prompt:'You want to drop off a passenger in a bus bay. A bus behind you would have to wait in the traffic lane. Where do you drop the passenger off?',
        choices:[
          'In the bay as long as I leave the engine running.',
          'Beside the stop sign if the passenger has already unfastened their seat belt.',
          'Somewhere else where stopping is allowed and the passenger can get out safely.',
        ],
        explanation:'Even a brief stop in the bus stop area is allowed only if it leaves bus traffic unobstructed.',
        driveGoal:arrivalGoal.en,
      },
    },
    prompt:'Haluat jättää matkustajan pysäkkisyvennykseen. Takana tuleva bussi joutuisi vuoksesi jäämään ajokaistalle odottamaan. Missä jätät matkustajan?',
    choices:[
      'Syvennyksessä, kunhan en sammuta moottoria.',
      'Pysäkkimerkin kohdalla, jos matkustaja on jo avannut turvavyönsä.',
      'Toisessa sallitussa paikassa, jossa poistuminen on turvallista.',
    ],
    correct:2, explanation:'Lyhytkin pysähdys pysäkkialueella edellyttää, että bussiliikenne pääsee kulkemaan esteettä.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-ryhmitys', section:'35 § ja liite 3.5, E9',
    translations:{
      sv:{
        prompt:'Du ska svänga höger i nästa korsning. Längst till höger finns ett busskörfält. Får du använda det för att gruppera inför svängen med en vanlig personbil?',
        choices:[
          'Ja, om jag byter körfält säkert och använder fältet för att gruppera inför svängen.',
          'Ja, men bara om jag har passagerare i bilen.',
          'Nej, jag får inte gruppera i busskörfältet ens för att svänga.',
        ],
        explanation:'Alla fordon får använda busskörfältet för att gruppera inför en sväng. Kontrollera speglar och döda vinkeln och visa tecken när du byter körfält.',
        driveGoal:laneGoal.sv,
      },
      en:{
        prompt:'You intend to turn right at the next junction. The rightmost lane is a bus lane. May you use it to get into position for the turn in an ordinary car?',
        choices:[
          'Yes, if I change lanes safely and use the lane to get into position for the turn.',
          'Yes, but only if I have passengers in my car.',
          'No, I may not enter the bus lane even to get into position for a turn.',
        ],
        explanation:'All vehicles may use the bus lane to get into position for a turn. Check your mirrors and blind spot and signal when moving across.',
        driveGoal:laneGoal.en,
      },
    },
    prompt:'Aiot kääntyä seuraavasta risteyksestä oikealle. Oikeassa reunassa kulkee linja-autokaista. Saatko käyttää sitä ryhmittymiseen tavallisella henkilöautolla?',
    choices:[
      'Saan, kun varmistan turvallisen kaistanvaihdon ja käytän kaistaa käännökseen ryhmittymiseen.',
      'Saan vain, jos autossani on matkustajia.',
      'En saa ryhmittyä bussikaistalle edes kääntymistä varten.',
    ],
    correct:0, explanation:'Kääntymiseen ryhmittyminen on sallittu kaikille ajoneuvoille. Peilit, katve ja suuntamerkki kuuluvat myös tälle kaistalle siirtymiseen.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-taksi', section:'liite 3.5, E9',
    translations:{
      sv:{
        prompt:'På märket för busskörfält står också TAXI. Vad betyder texten för dig när du kör rakt fram i en privat personbil?',
        choices:[
          'Jag får använda fältet om jag kör en vän gratis till stationen.',
          'Även taxibilar får använda fältet. Att jag kör en vän ger inte min bil samma rätt.',
          'Jag får använda fältet så länge ingen taxi syns.',
        ],
        explanation:'Texten TAXI ger också taxibilar rätt att använda körfältet. Antalet passagerare i en privat bil eller resans mål ger inte den rätten.',
        driveGoal:laneGoal.sv,
      },
      en:{
        prompt:'The bus lane sign also says TAXI. What does that mean when you are driving straight ahead in a private car?',
        choices:[
          'I can use the lane if I am taking a friend to the station for free.',
          'Taxis may also use the lane. Giving a friend a lift does not give my car the same right.',
          'I can use the lane as long as there are no taxis in sight.',
        ],
        explanation:'The TAXI marking extends permission to taxis. The number of passengers in a private car and the destination do not confer that permission.',
        driveGoal:laneGoal.en,
      },
    },
    prompt:'Bussikaistan merkissä on myös teksti TAXI. Mitä lisämerkintä merkitsee, kun ajat yksityisellä henkilöautolla suoraan?',
    choices:[
      'Voin käyttää kaistaa, jos vien maksutta ystävän asemalle.',
      'Myös taksit voivat käyttää kaistaa. Ystävän kuljettaminen ei anna autolleni samaa oikeutta.',
      'Voin käyttää kaistaa niin kauan kuin yhtään taksia ei näy.',
    ],
    correct:1, explanation:'TAXI laajentaa kaistan käyttöoikeuden takseille. Ratkaisevaa ei ole henkilöauton matkustajamäärä tai matkan päämäärä.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-pyora', section:'liite 3.5, E9',
    translations:{
      sv:{
        prompt:'Du kontrollerar busskörfältet längst till höger före en sväng. Vem får köra där även utan tilläggsskylt?',
        choices:[
          'Endast bussförare.',
          'Alla förare som kör under 40 km/h.',
          'Även cyklister och mopedister.',
        ],
        explanation:'Också cyklar och mopeder får använda ett busskörfält längst till höger på körbanan. Kontrollera döda vinkeln innan du styr in i deras färdlinje.',
        driveGoal:laneGoal.sv,
      },
      en:{
        prompt:'Before turning, you check the bus lane at the right edge of the carriageway. Who is allowed to travel in it without an additional plate?',
        choices:[
          'Only bus drivers.',
          'Any driver travelling below 40 km/h.',
          'Cyclists and moped riders as well.',
        ],
        explanation:'Bicycles and mopeds may also use a bus lane at the right edge of the carriageway. Check your blind spot before moving into their path.',
        driveGoal:laneGoal.en,
      },
    },
    prompt:'Tarkistat ajoradan oikeassa reunassa kulkevan bussikaistan ennen kääntymistä. Kenen on sallittua ajaa siellä, vaikkei lisäkilpeä ole?',
    choices:[
      'Vain linja-autonkuljettajan.',
      'Kenen tahansa alle 40 km/h ajavan kuljettajan.',
      'Myös pyöräilijän ja mopoilijan.',
    ],
    correct:2, explanation:'Oikean reunan bussikaistaa saavat käyttää myös polkupyörät ja mopot. Tarkista katve ennen kuin siirryt niiden ajolinjalle.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-pysaytys', section:'37 §',
    translations:{
      sv:{
        prompt:'Din passagerare vill stiga av vid en butik. Det enda körfältet intill kanten är ett busskörfält, och där finns ingen hållplats. Vad får du göra?',
        choices:[
          'Släppa av passageraren på nästa plats där det är tillåtet att stanna.',
          'Stanna i busskörfältet bara medan dörren öppnas.',
          'Stanna i busskörfältet om det ser tomt ut i spegeln.',
        ],
        explanation:'Du får inte stanna frivilligt med personbil i busskörfältet för att släppa av en passagerare.',
        driveGoal:laneGoal.sv,
      },
      en:{
        prompt:'A passenger asks to get out beside a shop. The only kerbside lane is a bus lane and there is no bus stop here. What are you allowed to do?',
        choices:[
          'Drop the passenger off at the next place where stopping is allowed.',
          'Stop in the bus lane just long enough to open the door.',
          'Stop in the bus lane if it looks empty in the mirror.',
        ],
        explanation:'You may not voluntarily stop a car in a bus lane to drop off a passenger.',
        driveGoal:laneGoal.en,
      },
    },
    prompt:'Matkustaja pyytää jättämään hänet liikkeen kohdalle. Ainoa reunakaista on bussikaista, eikä kohdalla ole pysäkkiä. Mikä on sallittu ratkaisu?',
    choices:[
      'Jätän matkustajan seuraavassa paikassa, jossa pysäyttäminen on sallittu.',
      'Pysähdyn bussikaistalle vain oven avaamisen ajaksi.',
      'Pysähdyn bussikaistalle, jos näen peilistä sen olevan tyhjä.',
    ],
    correct:0, explanation:'Linja-autokaistalle ei saa vapaaehtoisesti pysäyttää henkilöautoa matkustajan jättämistä varten.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-vasemmalta', section:'11 §',
    translations:{
      sv:{
        prompt:'En spårvagn närmar sig från vänster i en likvärdig korsning utan trafikljus eller märken. Era färdlinjer korsas. Hur gör du?',
        choices:[
          'Jag kör först eftersom jag är till höger om spårvagnen.',
          'Jag ger spårvagnen fri passage genom korsningen.',
          'Jag kör först om jag ska rakt fram.',
        ],
        explanation:'Här ska spårvagnen ges fri passage. Den vanliga regeln om trafik från höger ger inte bilen företräde i den här situationen.',
        driveGoal:tramGoal.sv,
      },
      en:{
        prompt:'A tram approaches from the left at an equal-priority junction with no lights or signs. Your paths cross. What do you do?',
        choices:[
          'I go first because I am on the tram’s right.',
          'I leave the tram a clear path through the junction.',
          'I go first if I am continuing straight ahead.',
        ],
        explanation:'In this situation the tram must have an unobstructed path. The usual give-way-to-the-right rule does not give the car priority here.',
        driveGoal:tramGoal.en,
      },
    },
    prompt:'Valo-ohjaamattomassa tasa-arvoisessa risteyksessä vasemmalta lähestyy raitiovaunu. Merkkejä ei ole. Ajolinjanne risteävät. Miten toimit?',
    choices:[
      'Ajan ensin, sillä olen raitiovaunun oikealla puolella.',
      'Jätän raitiovaunulle tilan kulkea risteyksen läpi.',
      'Ajan ensin, jos aion jatkaa suoraan.',
    ],
    correct:1, explanation:'Esteettömän kulun antaminen raitiovaunulle ratkaisee tilanteen. Tavallinen oikealta tulevan ajoneuvon sääntö ei anna tässä autolle etusijaa.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-matkustaja', section:'24 §',
    translations:{
      sv:{
        prompt:'Du är på väg att passera en stillastående spårvagn på höger sida vid en hållplats. Passagerare stiger ur spårvagnen och kliver ut i din körväg. Vad gör du?',
        choices:[
          'Jag kör mellan passagerarna i gångfart.',
          'Jag tutar så att passagerarna stannar vid dörren.',
          'Jag väntar och ger passagerarna fri passage.',
        ],
        explanation:'När du passerar en spårvagn på höger sida vid en hållplats ska de som stiger av eller på kunna ta sig fram obehindrat.',
        driveGoal:tramGoal.sv,
      },
      en:{
        prompt:'You are about to pass a stationary tram on its right at a stop. Passengers are stepping off into your path. What do you do?',
        choices:[
          'I drive between the passengers at walking pace.',
          'I sound the horn so the passengers stay by the door.',
          'I wait and give the passengers a clear path.',
        ],
        explanation:'When you pass a tram on its right at a stop, passengers getting off or boarding must be able to move freely.',
        driveGoal:tramGoal.en,
      },
    },
    prompt:'Olet sivuuttamassa pysäkillä seisovaa raitiovaunua autolla oikealta. Matkustajat astuvat vaunusta ajolinjallesi. Miten toimit?',
    choices:[
      'Jatkan kävelyvauhtia matkustajien välistä.',
      'Annan äänimerkin, jotta matkustajat jäävät ovelle.',
      'Odotan ja annan matkustajille esteettömän kulun.',
    ],
    correct:2, explanation:'Raitiovaunusta poistuvien ja siihen nousevien on päästävä kulkemaan vapaasti, kun vaunu sivuutetaan oikealta pysäkin kohdalla.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-vaunun-ohitus', section:'31 §',
    translations:{
      sv:{
        prompt:'Du kör bakom en spårvagn i rörelse på en dubbelriktad gata. Spåren ligger i mitten och det finns plats för säker omkörning till höger. På vilken sida får du köra om här?',
        choices:[
          'På höger sida.',
          'Bara på vänster sida.',
          'På valfri sida eftersom spårvagnen går på räls.',
        ],
        explanation:'Spårens läge gör att du här kan köra om på höger sida som vanligt. Kontrollera att det finns tillräckligt med utrymme längs hela spårvagnen.',
        driveGoal:tramGoal.sv,
      },
      en:{
        prompt:'You are following a moving tram on a two-way street. The tracks are in the middle and there is room to pass safely on the right. On which side may you overtake here?',
        choices:[
          'On the right.',
          'Only on the left.',
          'On either side because the tram runs on rails.',
        ],
        explanation:'The position of the tracks allows you to overtake on the right as usual here. Check that you have enough clearance alongside the full length of the tram.',
        driveGoal:tramGoal.en,
      },
    },
    prompt:'Ajat liikkuvan raitiovaunun perässä kaksisuuntaisella kadulla. Kiskot ovat keskellä ja oikealla on tilaa turvalliseen ohitukseen. Kummalta puolelta voit näissä oloissa ohittaa?',
    choices:[
      'Oikealta.',
      'Vain vasemmalta.',
      'Kummalta puolelta tahansa, koska vaunu kulkee kiskoilla.',
    ],
    correct:0, explanation:'Tässä kiskojen sijainti mahdollistaa ohittamisen normaalisti oikealta. Varmista sivutila koko vaunun matkalta.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-kiskovali', section:'37 §',
    translations:{
      sv:{
        prompt:'Du vill släppa av en passagerare vid gatukanten. Bilens hjul skulle stå utanför spåren, men karossen skulle vara i vägen för spårvagnen. Får du stanna här?',
        choices:[
          'Ja, eftersom hjulen inte står på rälsen.',
          'Nej, bilen skulle hindra spårtrafiken.',
          'Ja, om passageraren stiger ur mot trottoaren.',
        ],
        explanation:'Hela bilen måste rymmas utanför det utrymme spårvagnen behöver. Även ett kort stopp kan blockera spårvagnens väg.',
        driveGoal:tramGoal.sv,
      },
      en:{
        prompt:'You want to drop off a passenger at the kerb. Your wheels would be clear of the tracks, but the body of the car would obstruct a tram. May you stop here?',
        choices:[
          'Yes, because the wheels are clear of the rails.',
          'No, the stopped car would obstruct rail traffic.',
          'Yes, if the passenger gets out on the pavement side.',
        ],
        explanation:'Consider the position of the entire car and the space the tram needs. Even a brief stop can block its path.',
        driveGoal:tramGoal.en,
      },
    },
    prompt:'Olet jättämässä matkustajaa kadun reunaan. Auton pyörät jäisivät kiskojen ulkopuolelle, mutta kori olisi raitiovaunun tiellä. Voitko pysähtyä tähän?',
    choices:[
      'Voin, koska pyörät eivät ole kiskon päällä.',
      'En voi, sillä pysähtyvä auto haittaisi kiskoliikennettä.',
      'Voin, jos matkustaja poistuu jalkakäytävän puolelta.',
    ],
    correct:1, explanation:'Kiskojen kohdalla ratkaisee koko auton sijainti ja vaunun tarvitsema tila. Lyhytkin pysähdys voi tukkia vaunun reitin.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-nakema', section:'11 §',
    translations:{
      sv:{
        prompt:'Träd skymmer sikten åt höger före en plankorsning utan bommar. En bil ligger tätt bakom dig. Hur väljer du fart inför korsningen?',
        choices:[
          'Jag håller samma fart som bilen bakom ända fram till spåret.',
          'Jag saktar ner först om jag hör ett tåg.',
          'Jag saktar ner i god tid så att jag kan kontrollera spåret och stanna före det.',
        ],
        explanation:'Anpassa farten efter vad du själv kan se. Varken bilen bakom eller tystnaden vid spåret visar att övergången är fri.',
        driveGoal:clearGoal.sv,
      },
      en:{
        prompt:'Trees block your view to the right before a level crossing without barriers. A car is following closely. How do you choose your approach speed?',
        choices:[
          'I keep to the following car’s speed all the way to the tracks.',
          'I slow down only if I hear a train.',
          'I slow down early enough to check the tracks and stop before them.',
        ],
        explanation:'Set your speed according to what you can see. Neither the close-following car nor silence from the tracks tells you the crossing is clear.',
        driveGoal:clearGoal.en,
      },
    },
    prompt:'Puut peittävät näkymän oikealle ennen puomitonta tasoristeystä. Takana tuleva auto pysyy lähellä. Miten valitset lähestymisnopeuden?',
    choices:[
      'Pidän takana tulevan vauhdin kiskoille asti.',
      'Hidastan vasta, jos kuulen junan äänen.',
      'Hidastan ajoissa niin, että voin tarkistaa radan ja pysähtyä ennen sitä.',
    ],
    correct:2, explanation:'Valitse vauhti oman näkemäsi mukaan. Takana ajavan läheisyys tai radan hiljaisuus ei kerro, että ylitys olisi vapaa.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-suojalaitteet', section:'11 §',
    translations:{
      sv:{
        prompt:'Du närmar dig en plankorsning. Bommarna är helt uppe och varningsljusen är släckta. Vad kontrollerar du fortfarande?',
        choices:[
          'Jag ser längs spåret åt båda hållen och kontrollerar att jag kommer över i ett svep.',
          'Jag kontrollerar bara om bilen bakom följer efter mig.',
          'Jag kontrollerar bara bommens läge eftersom ljusen inte blinkar.',
        ],
        explanation:'Även vid en plankorsning med skyddsanordningar ska du hålla uppsikt över spårtrafiken. Kontrollera läget innan du kör ut på spåret.',
        driveGoal:clearGoal.sv,
      },
      en:{
        prompt:'You approach a level crossing. The barriers are fully raised and the warning lights are off. What do you still check?',
        choices:[
          'I look along the tracks in both directions and check there is room to clear the crossing in one go.',
          'I check only whether the car behind is following me.',
          'I check only the position of the barrier because the lights are not flashing.',
        ],
        explanation:'You must still look for rail traffic at a crossing with protective equipment. Make the checks before committing to the crossing.',
        driveGoal:clearGoal.en,
      },
    },
    prompt:'Lähestyt tasoristeystä. Puomit ovat täysin ylhäällä ja varoitusvalot ovat pimeinä. Minkä tarkistuksen teet vielä?',
    choices:[
      'Tarkistan radan suunnat ja sen, että pääsen yli yhdellä kertaa.',
      'Tarkistan vain, seuraako takana tuleva auto perässäni.',
      'Tarkistan ainoastaan puomin asennon, koska valot eivät vilku.',
    ],
    correct:0, explanation:'Myös suojalaittein varustettua rataa lähestyttäessä pitää tarkkailla raideliikennettä. Tee havainto ennen kuin sitoudut ylitykseen.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-nouseva-puomi', section:'11 §',
    translations:{
      sv:{
        prompt:'Tåget har passerat och bommen är på väg upp. Din bil skulle redan få plats under den. När får du börja korsa spåret?',
        choices:[
          'Så snart bilens tak går fritt under bommen.',
          'Först när bommen är helt uppe, signalerna tillåter passage och jag har kontrollerat att spåret är fritt.',
          'Så snart en mötande bil börjar köra över.',
        ],
        explanation:'Du får inte köra ut medan bommen fortfarande rör sig uppåt. Följ signalerna och kontrollera själv om ytterligare ett tåg närmar sig.',
        driveGoal:trainGoal.sv,
      },
      en:{
        prompt:'A train has passed and the barrier is rising. Your car would already fit underneath it. When may you start crossing?',
        choices:[
          'As soon as the roof of my car can clear the barrier.',
          'Only once the barrier is fully raised, the signals permit crossing and I have checked the tracks are clear.',
          'As soon as a driver on the other side starts across.',
        ],
        explanation:'A barrier that is still rising rules out starting the crossing. Observe the signals and check for another train yourself.',
        driveGoal:trainGoal.en,
      },
    },
    prompt:'Juna on mennyt ja puomi nousee. Autosi mahtuisi jo puomin alta. Milloin voit lähteä ylittämään rataa?',
    choices:[
      'Heti, kun autoni katto mahtuu puomin alle.',
      'Vasta kun puomi on kokonaan ylhäällä, opasteet sallivat ylityksen ja olen varmistanut radan vapaaksi.',
      'Heti, kun vastaantulija lähtee ylitykseen.',
    ],
    correct:1, explanation:'Myös ylöspäin liikkuva puomi estää ylityksen. Seuraa opasteita ja varmista itse, onko uutta junaa tulossa.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-aanivaroitus', section:'11 §',
    translations:{
      sv:{
        prompt:'Varningsklockan vid en plankorsning ringer. Du ser ännu inget tåg. Vad gör du?',
        choices:[
          'Jag kör över om den första rälen ser fri ut.',
          'Jag kör ut på spåret för att höra från vilket håll tåget kommer.',
          'Jag stannar på säkert avstånd från spåret.',
        ],
        explanation:'Ljudsignalen från plankorsningen räcker för att du ska stanna. Håll dig före spåret medan du söker efter tåget med blicken.',
        driveGoal:trainGoal.sv,
      },
      en:{
        prompt:'The warning bell at a level crossing is sounding. You cannot see a train yet. What do you do?',
        choices:[
          'I cross if the first rail looks clear.',
          'I drive onto the tracks to listen for the direction the train is coming from.',
          'I stop at a safe distance from the tracks.',
        ],
        explanation:'The crossing’s own audible warning is enough to require a stop. Stay clear of the tracks while looking for the train.',
        driveGoal:trainGoal.en,
      },
    },
    prompt:'Tasoristeyksen varoituskello soi. Et vielä näe junaa. Mitä teet?',
    choices:[
      'Ylitän radan, jos ensimmäinen kisko näyttää vapaalta.',
      'Ajan kiskoille kuuntelemaan, kummalta puolelta juna lähestyy.',
      'Pysähdyn turvallisen etäisyyden päähän radasta.',
    ],
    correct:2, explanation:'Tasoristeyksen oma ääniopaste riittää pysähtymisen perusteeksi. Älä siirry kiskoille etsimään näköyhteyttä junaan.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-tyokone', section:'11 §',
    translations:{
      sv:{
        prompt:'En liten underhållsmaskin på räls närmar sig en plankorsning utan bommar. Hur gör du vid korsningen?',
        choices:[
          'Jag väntar före spåret och ger också underhållsmaskinen fri passage.',
          'Jag kör över först eftersom väjningsplikten bara gäller person- och godståg.',
          'Jag kör fram till den första rälen för att visa att jag vill över.',
        ],
        explanation:'Även annan utrustning som går på järnvägsräls ska få fri passage. Maskinens storlek eller uppgift ändrar inte regeln.',
        driveGoal:trainGoal.sv,
      },
      en:{
        prompt:'A small rail maintenance vehicle is approaching a level crossing without barriers. What do you do at the crossing?',
        choices:[
          'I wait before the tracks and give the maintenance vehicle a clear path too.',
          'I cross first because the duty to give way applies only to passenger and freight trains.',
          'I drive up onto the first rail to show that I intend to cross.',
        ],
        explanation:'Other equipment travelling on railway tracks must also have a clear path. Its size or job does not change the crossing rule.',
        driveGoal:trainGoal.en,
      },
    },
    prompt:'Puomittomalla radalla lähestyy pieni kiskoilla kulkeva kunnossapitokone. Miten toimit ylityspaikassa?',
    choices:[
      'Odotan ennen rataa ja annan myös työkoneen kulkea esteettä.',
      'Ylitän ensin, sillä väistämisvelvollisuus koskee vain matkustaja- ja tavarajunia.',
      'Ajan ensimmäiselle kiskolle näyttämään työkoneelle, että aion ylittää.',
    ],
    correct:0, explanation:'Myös muu rautatiekiskoilla kulkeva laite tarvitsee esteettömän kulun. Koneen koko tai tehtävä ei muuta ylityssääntöä.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-raiteet', section:'11 § ja liite 3.1, A29.2',
    translations:{
      sv:{
        prompt:'Det första tåget har just passerat vägen vid en plankorsning med två eller flera spår. Den sista vagnen skymmer ännu sikten mot nästa spår. Vad tar du reda på innan du kör?',
        choices:[
          'Om kön bakom mig har vuxit.',
          'Om alla spår är fria från trafik som närmar sig och jag kan ta mig över säkert.',
          'Om det första tåget höll tidtabellen.',
        ],
        explanation:'Ett annat tåg kan närma sig på ett annat spår, även från motsatt håll. Vänta före spåren tills du kan kontrollera dem alla.',
        driveGoal:trainGoal.sv,
      },
      en:{
        prompt:'The first train has just passed the road at a crossing with two or more tracks. Its last carriage still blocks your view of the next track. What do you establish before setting off?',
        choices:[
          'Whether the queue behind me has grown.',
          'Whether every track is clear of approaching traffic and I can cross safely.',
          'Whether the first train was on time.',
        ],
        explanation:'Another train could be approaching on a different track, including from the opposite direction. Wait before the tracks until you can check all of them.',
        driveGoal:trainGoal.en,
      },
    },
    prompt:'Kaksi- tai useampiraiteisen tasoristeyksen ensimmäinen juna on juuri ohittanut tien. Viimeinen vaunu peittää vielä näkymän toiselle raiteelle. Mitä selvität ennen lähtöä?',
    choices:[
      'Onko odottava jono takanani kasvanut.',
      'Ovatko kaikki raiteet vapaita lähestyvästä liikenteestä ja voinko ylittää ne turvallisesti.',
      'Kulkiko ensimmäinen juna aikataulunsa mukaisesti.',
    ],
    correct:1, explanation:'Toinen juna voi lähestyä toisella raiteella myös vastakkaisesta suunnasta. Pysy ennen rataa, kunnes voit varmistaa kaikkien raiteiden tilanteen.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-tasoristeyksen-ohitus', section:'32 §',
    translations:{
      sv:{
        prompt:'Traktorn framför dig saktar ner strax före en plankorsning. För att köra om skulle du behöva använda det mötande körfältet på själva korsningen. Vad gör du?',
        choices:[
          'Jag kör om ifall jag ser längs spåret åt båda hållen.',
          'Jag kör om ifall traktorföraren ger mig ett handtecken.',
          'Jag ligger kvar bakom traktorn och bedömer möjligheten att köra om på nytt efter plankorsningen.',
        ],
        explanation:'Du får inte använda den mötande trafikens sida för att köra om i en plankorsning eller omedelbart före den.',
        driveGoal:clearGoal.sv,
      },
      en:{
        prompt:'The tractor ahead slows just before a railway level crossing. Overtaking it would take you into the opposing lane on the crossing. What do you do?',
        choices:[
          'I overtake if I can see along the tracks in both directions.',
          'I overtake if the tractor driver gives me a hand signal.',
          'I stay behind the tractor and reassess the opportunity to overtake after the crossing.',
        ],
        explanation:'You may not use the opposing side of the road to overtake on a level crossing or immediately before it.',
        driveGoal:clearGoal.en,
      },
    },
    prompt:'Edellä ajava traktori hidastaa juuri ennen rautatien tasoristeystä. Ohitus veisi vastaantulevien kaistalle tasoristeyksen kohdalla. Mitä teet?',
    choices:[
      'Ohitan, jos pystyn näkemään radan molempiin suuntiin.',
      'Ohitan, jos traktorin kuljettaja antaa minulle käsimerkin.',
      'Jään traktorin taakse ja arvioin ohituspaikan uudelleen tasoristeyksen jälkeen.',
    ],
    correct:2, explanation:'Vastaantulevan liikenteen puolta ei saa käyttää ohittamiseen tasoristeyksessä eikä välittömästi ennen sitä.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-pysakointi', section:'38 §',
    translations:{
      sv:{
        prompt:'Du vill parkera vid vägkanten 20 meter efter en plankorsning. Var kan du leta efter en parkeringsplats?',
        choices:[
          'Minst 30 meter från plankorsningen om parkering också i övrigt är tillåten.',
          'Direkt efter rälsen eftersom avståndsregeln bara gäller före korsningen.',
          'På den planerade platsen om jag inte skymmer kryssmärket.',
        ],
        explanation:'När du parkerar måste avståndet till en plankorsning vara minst 30 meter på båda sidor om korsningen.',
        driveGoal:clearGoal.sv,
      },
      en:{
        prompt:'You want to park at the side of the road 20 metres beyond a railway level crossing. Where can you look for a parking place?',
        choices:[
          'At least 30 metres from the crossing, provided parking is otherwise permitted.',
          'Immediately beyond the rails because the distance rule only applies on the approach.',
          'At the place I had planned, provided I do not obscure the crossbuck sign.',
        ],
        explanation:'When parking, you must leave at least 30 metres on either side of a railway level crossing.',
        driveGoal:clearGoal.en,
      },
    },
    prompt:'Haluat pysäköidä autosi tien reunaan 20 metriä rautatien tasoristeyksen jälkeen. Missä voit etsiä pysäköintipaikkaa?',
    choices:[
      'Vähintään 30 metrin päässä tasoristeyksestä, jos pysäköinti on muutenkin sallittu.',
      'Heti kiskojen jälkeen, koska etäisyysraja koskee vain lähestymissuuntaa.',
      'Suunnittelemassani paikassa, jos en peitä vinoristiä.',
    ],
    correct:0, explanation:'Rautatien tasoristeyksen kummallekin puolelle on jätettävä pysäköitäessä vähintään 30 metriä.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-ylitys', section:'11 §',
    translations:{
      sv:{
        prompt:'Du har kontrollerat spåret åt båda hållen och det finns plats på andra sidan plankorsningen. Hur kör du över?',
        choices:[
          'Jag stannar en gång till mitt på spåret för att kontrollera speglarna.',
          'Jag kör kontrollerat över hela korsningen utan dröjsmål.',
          'Jag saktar ner på rälsen för att en gång till kontrollera spåret i sidospeglarna.',
        ],
        explanation:'Gör de kontroller som behövs innan du kör ut på spåret. När det är fritt och du börjar köra ska du fortsätta över utan dröjsmål.',
        driveGoal:clearGoal.sv,
      },
      en:{
        prompt:'You have checked the tracks in both directions and there is space beyond the level crossing. How do you drive across?',
        choices:[
          'I stop again in the middle of the tracks to check my mirrors.',
          'I drive steadily across the entire crossing without delay.',
          'I slow on the rails to check the tracks again in the side mirrors.',
        ],
        explanation:'Make the checks needed for your decision before entering the tracks. Once it is clear and you set off, continue across without delay.',
        driveGoal:clearGoal.en,
      },
    },
    prompt:'Olet varmistanut radan molemmat suunnat, ja tasoristeyksen toisella puolella on tilaa. Miten ajat itse ylityksen?',
    choices:[
      'Pysähdyn vielä raiteiden keskelle tarkistamaan peilit.',
      'Ajan hallitusti koko ylityksen viivyttelemättä.',
      'Hiljennän kiskoilla tarkistaakseni radan suunnat vielä sivupeileistä.',
    ],
    correct:1, explanation:'Tee ylityspäätöksen vaatimat tarkistukset ennen rataa. Kun tie on vapaa ja lähdet, jatka radan yli viipymättä.',
  },
]
