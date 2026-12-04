import type { TheoryQuestion } from './theory'
import { inspectionSeeds, inspectionSource } from './technical-checks'

import { vehicleActEditions } from './law-reviews'

const vehicleAct = vehicleActEditions.fi
const inspection = {title:'Traficom · Ajokoeohje, ajoneuvon valmistelu', url:inspectionSource}
const tyreGuide = {title:'Traficom · Auton kesä- ja talvirenkaat', url:'https://www.traficom.fi/fi/autoilijat/vinkkeja-liikenteeseen/auton-kesa-ja-talvirenkaat'}

const cabin = {driveId:'course-inspection', driveGoal:'Valmistele ohjaamo lähtöön ja tarkista peilit omasta ajoasennostasi.', reading:inspection}
const belt = {...cabin, driveGoal:'Kiinnitä vyö lähtötarkastuksessa ennen ajoa.'}
const condition = {driveId:'course-technical-inspection', driveGoal:'Tee annettu kuntotarkastus ja päätä havaintosi perusteella, voiko autolla lähteä ajoon.', law:vehicleAct, reading:inspection}
const wheel = {...condition, driveGoal:'Kierrä auto rengastehtävässä ja etsi sivupinnoista vaurioita.'}
const light = {...condition, driveGoal:'Vertaa lähivalojen kuvioita seinällä ajovalotehtävässä.'}
const coolant = {...condition, driveGoal:'Lue kylmän auton nestetaso säiliön merkeistä jäähdytysnestetehtävässä.'}
const oil = {...condition, driveGoal:'Seuraa öljynpainevaloa ennen käynnistystä ja sen jälkeen.'}
const tyres = {driveId:wheel.driveId, inspectionSeed:inspectionSeeds.tyres.sound, driveGoal:wheel.driveGoal, reading:tyreGuide}
const pressure = {...tyres, law:vehicleAct}
const wet = {driveId:'course-braking-wet', driveGoal:'Vertaa jarrutusmatkoja märällä radalla eri lähtönopeuksilla.', reading:tyreGuide}

const cabinGoal = {sv:'Gör förarplatsen klar och kontrollera speglarna från din egen körställning.', en:'Prepare the driving position and check the mirrors from your seat.'}
const beltGoal = {sv:'Spänn fast bältet vid startkontrollen innan du kör.', en:'Fasten your seat belt during the pre-drive check before moving off.'}
const conditionGoal = {sv:'Gör den tilldelade kontrollen och avgör utifrån vad du ser om bilen kan köras.', en:'Carry out the assigned inspection and decide from what you observe whether the car can be driven.'}
const wheelGoal = {sv:'Gå runt bilen och leta efter skador på däckens sidor.', en:'Walk around the car and look for damage on the tyre sidewalls.'}
const lightGoal = {sv:'Jämför halvljusens ljusbilder på väggen vid kontrollen av strålkastarna.', en:'Compare the dipped beam patterns on the wall during the headlight check.'}
const coolantGoal = {sv:'Läs av nivån mot behållarens markeringar när du kontrollerar kylvätskan på den kalla bilen.', en:'Check coolant in the cold car by reading the level against the reservoir markings.'}
const oilGoal = {sv:'Följ oljetryckslampan före och efter motorstart.', en:'Watch the oil pressure warning light before and after the engine starts.'}
const wetGoal = {sv:'Jämför bromssträckor från olika utgångshastigheter på den våta banan.', en:'Compare braking distances from different starting speeds on the wet course.'}

export const inspectionQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...cabin, id:'lahto-istuin', section:'3 §',
    translations:{
      sv:{prompt:'Du sätter dig i en hyrbil. När du trycker bromspedalen i botten lyfter ryggen från ryggstödet. Vad gör du innan du kör?',
        choices:['Jag flyttar sätet så att jag kan bromsa fullt med stöd för ryggen.', 'Jag lutar ryggstödet bakåt så att benet blir rakt.', 'Jag ställer in speglarna och provar i första korsningen om bromskraften räcker.'],
        explanation:'Kontrollera att du når pedalerna medan bilen står stilla. Ryggen ska ha stöd också när du bromsar hårt.', driveGoal:cabinGoal.sv},
      en:{prompt:'You get into a hire car. When you press the brake pedal fully, your back lifts away from the backrest. What do you do before driving?',
        choices:['I move the seat so I can press the brake fully from a stable driving position.', 'I recline the backrest so my leg straightens.', 'I adjust the mirrors and test at the first junction whether I can brake hard enough.'],
        explanation:'Check your reach to the pedals while stationary. The backrest should still support you under firm braking.', driveGoal:cabinGoal.en},
    },
    prompt:'Istut vuokra-autoon. Jarrupolkimen painaminen pohjaan nostaa selkäsi irti selkänojasta. Mitä teet ennen lähtöä?',
    choices:[
      'Siirrän istuinta niin, että saan painettua jarrua tukevassa ajoasennossa.',
      'Kallistan selkänojaa taakse, jotta jalka suoristuu.',
      'Säädän peilit ja kokeilen ensimmäisessä risteyksessä, riittääkö jarruvoima.',
    ],
    correct:0, explanation:'Tarkista polkimien ulottuvuus auton seistessä. Selkänojan tuen pitää säilyä myös voimakkaassa jarrutuksessa.',
  },
  {
    kind:'text', ...cabin, id:'lahto-peilit', section:'3 §',
    translations:{
      sv:{prompt:'Du ställde in speglarna och höjde sedan sätet för att se bättre framåt. Vad kontrollerar du på nytt?',
        choices:['Bara att innerbackspegeln fortfarande sitter vågrätt.', 'Att du ser de områden du behöver i alla tre speglarna från den nya körställningen.', 'Att sidospeglarna visar samma område som innerbackspegeln.'],
        explanation:'När du ändrar sitthöjden flyttas också ögonens position. Kontrollera speglarna från den ställning du ska köra i.', driveGoal:cabinGoal.sv},
      en:{prompt:'You adjusted the mirrors and then raised the seat to see ahead more easily. What do you check again?',
        choices:['Only that the interior mirror is still level.', 'That all three mirrors show the areas you need from your new driving position.', 'That the side mirrors show the same area as the interior mirror.'],
        explanation:'Raising the seat changes your eye position. Check the mirrors from the position in which you will drive.', driveGoal:cabinGoal.en},
    },
    prompt:'Säädit peilit ja nostit sen jälkeen istuinta nähdäksesi paremmin eteen. Mitä tarkistat uudestaan?',
    choices:[
      'Että vain keskimmäinen peili on edelleen vaakasuorassa.',
      'Että kaikista kolmesta peilistä näkyvät tarvittavat alueet uudesta ajoasennosta.',
      'Että sivupeilit näyttävät samaa kohtaa kuin keskimmäinen peili.',
    ],
    correct:1, explanation:'Istuimen korkeuden muutos siirtää silmien paikkaa. Tarkista peilien näkymät siitä asennosta, jossa ajat.',
  },
  {
    kind:'text', ...cabin, id:'lahto-ovi', section:'3 §',
    translations:{
      sv:{prompt:'Varningslampan för öppen dörr lyser. Passagerardörren ser nästan stängd ut. Hur förbereder du starten?',
        choices:['Jag låser dörrarna med centrallåset och kör.', 'Jag kör sakta så att passageraren kan dra igen dörren medan bilen rullar.', 'Jag ser till att bilen står stilla och ber passageraren stänga dörren ordentligt.'],
        explanation:'Kontrollera före start att dörren har gått i lås. Låsknappen drar inte igen en dörr som står på glänt.', driveGoal:cabinGoal.sv},
      en:{prompt:'The door warning light is on. The passenger door looks almost closed. How do you prepare to leave?',
        choices:['I use the central locking and drive off.', 'I drive slowly so the passenger can pull the door shut on the move.', 'I keep the car stationary and ask the passenger to close the door properly.'],
        explanation:'Make sure the door has latched before moving off. The lock button will not pull an ajar door closed.', driveGoal:cabinGoal.en},
    },
    prompt:'Oven varoitusvalo palaa. Matkustajan puoleinen ovi näyttää olevan melkein kiinni. Miten aloitat matkan?',
    choices:[
      'Lukitsen ovet keskuslukituksella ja lähden.',
      'Lähden hitaasti, jotta matkustaja voi vetää oven kiinni vauhdissa.',
      'Varmistan auton pysymisen paikallaan ja pyydän sulkemaan oven kunnolla.',
    ],
    correct:2, explanation:'Varmista ennen liikkeellelähtöä, että ovi on salpautunut. Lukituspainike ei vedä raolleen jäänyttä ovea kiinni.',
  },
  {
    kind:'text', ...cabin, id:'lahto-paatuki', section:'3 §',
    translations:{
      sv:{prompt:'Den förra föraren var kortare än du. Det justerbara huvudstödet sitter nu bakom din nacke. Hur ställer du in det?',
        choices:['Jag höjer stödet bakom bakhuvudet och placerar det nära huvudet enligt bilens instruktioner.', 'Jag sänker stödet till skulderbladen för att kunna vrida på huvudet.', 'Jag lutar ryggstödet tills huvudstödet hamnar nedanför axlarna.'],
        explanation:'Huvudstödet begränsar huvudets rörelse i förhållande till kroppen vid en påkörning bakifrån. Kontrollera höjden i din egen körställning.', driveGoal:cabinGoal.sv},
      en:{prompt:'The last driver was shorter than you. The adjustable head restraint is now behind your neck. How do you set it?',
        choices:['I raise it to support the back of my head and position it close to my head as the handbook directs.', 'I lower it to shoulder-blade level to give my head room to turn.', 'I recline the seat until the restraint is below my shoulders.'],
        explanation:'The restraint limits head movement relative to the body in a rear-end collision. Check its height in your driving position.', driveGoal:cabinGoal.en},
    },
    prompt:'Edellinen kuljettaja oli sinua lyhyempi. Säädettävä pääntuki jää nyt niskasi taakse. Miten asetat sen?',
    choices:[
      'Nostan tuen suojaamaan takaraivoa ja säädän sen lähelle päätä auton ohjeen mukaan.',
      'Lasken tuen lapaluiden tasolle saadakseni tilaa kääntää päätä.',
      'Kallistan selkänojaa, kunnes pääntuki jää hartioita alemmas.',
    ],
    correct:0, explanation:'Pääntuki rajoittaa pään liikettä suhteessa vartaloon peräänajossa. Tarkista korkeus omassa ajoasennossasi.',
  },
  {
    kind:'text', ...belt, id:'lahto-vyo', section:'90 §',
    translations:{
      sv:{prompt:'Hur placerar du trepunktsbältet innan du kör?',
        choices:['Jag drar höftdelen över magen och lägger diagonaldelen över överarmen.', 'Jag placerar höftdelen lågt över höfterna och diagonaldelen över axeln.', 'Jag drar diagonaldelen under armen för att hålla den borta från halsen.'],
        explanation:'Ett åtsittande bälte fördelar krafterna vid en kollision över bäckenet och överkroppen. Räta ut bandet och strama åt det.', driveGoal:beltGoal.sv},
      en:{prompt:'How do you position a three-point seat belt before driving?',
        choices:['I put the lap section across my stomach and the diagonal section over my upper arm.', 'I place the lap section low across my hips and the diagonal section over my shoulder.', 'I pass the diagonal section under my arm to keep it away from my neck.'],
        explanation:'A snug belt transfers crash forces to the pelvis and upper body. Straighten the webbing and remove slack.', driveGoal:beltGoal.en},
    },
    prompt:'Miten asetat kolmipisteturvavyön ennen ajoa?',
    choices:[
      'Nostan alaosan vatsan päälle ja lasken olkaosan käsivarren yli.',
      'Vedän alaosan matalalle lantiolle ja olkaosan olkapään yli.',
      'Vedän olkaosan kainalon alta, jotta se pysyy poissa kaulalta.',
    ],
    correct:1, explanation:'Tiiviisti istuva vyö välittää törmäyksen voimia lantioon ja ylävartaloon. Suorista hihna ja poista löysyys.',
  },
  {
    kind:'text', ...belt, id:'lahto-takki', section:'90 §',
    translations:{
      sv:{prompt:'En tjock vinterjacka gör att bilbältet sitter löst. Hur rättar du till det?',
        choices:['Jag drar diagonaldelen bakom ryggen och spänner bara höftdelen.', 'Jag lämnar bältet ännu lösare så att spännet inte trycker mot jackan.', 'Jag öppnar eller tar av jackan och stramar åt bältet nära kroppen.'],
        explanation:'Ett tjockt plagg kan lämna utrymme mellan kroppen och bältet. Lägg höftdelen under jackan mot höfterna.', driveGoal:beltGoal.sv},
      en:{prompt:'A bulky winter coat leaves your seat belt loose. How do you correct this?',
        choices:['I put the shoulder section behind my back and tighten only the lap section.', 'I leave more slack so the buckle does not press into the coat.', 'I open or remove the coat and tighten the belt close to my body.'],
        explanation:'Bulky clothing can leave space between you and the belt. Route the lap section under the coat against your hips.', driveGoal:beltGoal.en},
    },
    prompt:'Paksu toppatakki jättää turvavyön löysäksi. Miten korjaat tilanteen?',
    choices:[
      'Siirrän olkavyön selän taakse ja kiristän vain lantiovyön.',
      'Jätän vyöhön lisää löysää, jotta solki ei paina takkia.',
      'Avaan tai riisun takin ja kiristän vyön lähelle vartaloa.',
    ],
    correct:2, explanation:'Muhkea vaate voi jättää vartalon ja vyön väliin tilaa. Aseta vyön alaosa takin alle lantiota vasten.',
  },
  {
    kind:'text', ...belt, id:'lahto-takapenkki', section:'90 §',
    translations:{
      sv:{prompt:'En vuxen passagerare sitter i baksätet på en personbil. Sittplatsen har bilbälte och resan är två kvarter lång. Vad ska passageraren göra på den här vanliga stadsresan?',
        choices:['Spänna fast bältet innan bilen kör i väg.', 'Hålla bältet i handen och spänna fast det först på en större väg.', 'Spänna fast det bara om sätet framför är tomt.'],
        explanation:'Skyldigheten att använda bälte gäller även i baksätet. Den gäller också vid en kort, långsam stadsresa.', driveGoal:beltGoal.sv},
      en:{prompt:'An adult sits in a rear seat fitted with a seat belt. The trip is two blocks. What should the passenger do on this ordinary city journey?',
        choices:['Fasten the belt before the car moves.', 'Hold the belt and fasten it only on a bigger road.', 'Fasten it only if the seat in front is empty.'],
        explanation:'The duty to wear a seat belt also applies in the back. A short journey or low speed does not remove that duty.', driveGoal:beltGoal.en},
    },
    prompt:'Aikuinen matkustaja istuu henkilöauton takapenkillä, jossa on turvavyö. Matka on kaksi korttelia. Miten hän toimii tavallisella kaupunkimatkalla?',
    choices:[
      'Kiinnittää turvavyön ennen liikkeellelähtöä.',
      'Pitää vyötä kädessä ja kiinnittää sen vasta suuremmalla tiellä.',
      'Kiinnittää vyön vain, jos paikka hänen edessään on tyhjä.',
    ],
    correct:0, explanation:'Turvavyön käyttövelvollisuus koskee myös takapenkkiä. Tavallisen ajomatkan pituus tai alhainen nopeus ei poista sitä.',
  },
  {
    kind:'text', ...condition, id:'lahto-lainattu', section:'12 §',
    translations:{
      sv:{prompt:'Du ska köra din väns bil. Vem ansvarar för att bilen är i trafikdugligt skick?',
        choices:['Enbart den registrerade ägaren.', 'Även jag som förare, trots att bilen tillhör min vän.', 'Den som senast besiktade bilen, fram till nästa besiktning.'],
        explanation:'Utöver ägaren eller den registrerade innehavaren ansvarar också föraren för skicket på en bil som används i trafik.', driveGoal:conditionGoal.sv},
      en:{prompt:'You are about to drive a friend’s car. Who is responsible for making sure it is roadworthy?',
        choices:['Only the registered owner.', 'I share that responsibility as the driver even though the car is my friend’s.', 'The person who last inspected the car, until its next inspection.'],
        explanation:'Along with the owner or registered keeper, the driver is responsible for the roadworthiness of a car used in traffic.', driveGoal:conditionGoal.en},
    },
    prompt:'Lähdet ystäväsi autolla. Kenen tehtävä on huolehtia auton liikennekelpoisuudesta?',
    choices:[
      'Yksin rekisteriin merkityn omistajan.',
      'Myös minun kuljettajana, vaikka auto on ystäväni.',
      'Viimeksi auton katsastaneen henkilön seuraavaan katsastukseen asti.',
    ],
    correct:1, explanation:'Omistajan tai rekisteriin merkityn haltijan lisäksi kuljettaja vastaa liikenteessä käytettävän auton kunnosta.',
  },
  {
    kind:'text', ...condition, id:'lahto-tyoauto', section:'12 §',
    translations:{
      sv:{prompt:'Innan du kör upptäcker du ett fel i arbetsgivarens bil som påverkar säkerheten och som du inte kan åtgärda själv. Vem underrättar du?',
        choices:['Jag antecknar felet enbart i min egen körjournal.', 'Jag berättar om felet för besiktaren vid nästa periodiska besiktning.', 'Jag meddelar arbetsgivaren utan dröjsmål och låter bilen stå.'],
        explanation:'Som anställd förare ska du utan dröjsmål berätta för arbetsgivaren om brister du upptäcker och inte själv kan åtgärda. Beskriv var felet finns och vad du såg.', driveGoal:conditionGoal.sv},
      en:{prompt:'Before driving your employer’s car you find a safety-related defect you cannot fix yourself. Who do you tell?',
        choices:['I record it only in my own driving log.', 'I tell the inspector at the next periodic inspection.', 'I notify my employer without delay and leave the faulty car parked.'],
        explanation:'An employee driving the vehicle must promptly report defects they find and cannot fix. Describe where the fault is and what you observed.', driveGoal:conditionGoal.en},
    },
    prompt:'Havaitset työnantajan autossa ennen ajoa turvallisuuteen vaikuttavan vian, jota et voi itse korjata. Kenelle ilmoitat siitä?',
    choices:[
      'Jätän merkinnän ainoastaan omaan ajopäiväkirjaani.',
      'Kerron viasta katsastajalle seuraavassa määräaikaiskatsastuksessa.',
      'Ilmoitan viipymättä työnantajalle ja jätän viallisen auton ajoon ottamatta.',
    ],
    correct:2, explanation:'Työntekijänä ajavan on ilmoitettava työnantajalle havaitsemastaan puutteesta, jota hän ei pysty korjaamaan. Kerro, missä vika on ja mitä havaitsit.',
  },
  {
    kind:'text', ...wheel, inspectionSeed:inspectionSeeds.tyres.fault, id:'lahto-pullistuma', section:'12 §',
    translations:{
      sv:{prompt:'Bilen godkändes vid besiktningen i går. I dag syns en ny bula på framdäcket efter att det träffat kantstenen. Vad gör du?',
        choices:['Jag låter bilen stå och ordnar så att det skadade däcket byts.', 'Jag kontrollerar bara mönsterdjupet och kör om det räcker.', 'Jag flyttar det skadade däcket till bakaxeln och använder det som vanligt.'],
        explanation:'En bula på däcksidan tyder på en skada i däckets stomme. Gårdagens besiktning säger inget om skicket efter stöten.', driveGoal:wheelGoal.sv},
      en:{prompt:'The car passed its inspection yesterday. Today there is a new bulge on a front tyre after it struck a kerb. What do you do?',
        choices:['I leave the car parked and arrange to have the damaged tyre replaced.', 'I only check the tread depth and drive on if it is sufficient.', 'I move the damaged tyre to the rear axle and use it normally.'],
        explanation:'A sidewall bulge suggests damage to the tyre structure. Yesterday’s inspection cannot establish its condition after the impact.', driveGoal:wheelGoal.en},
    },
    prompt:'Auto läpäisi katsastuksen eilen. Tänään eturenkaassa näkyy uusi pullistuma reunakiveen osumisen jälkeen. Miten toimit?',
    choices:[
      'Jätän auton paikalleen ja järjestän vaurioituneen renkaan vaihdon.',
      'Tarkistan vain urasyvyyden ja jatkan, jos se riittää.',
      'Siirrän vaurioituneen renkaan taka-akselille ja käytän sitä normaalisti.',
    ],
    correct:0, explanation:'Sivupinnan pullistuma viittaa renkaan rakenteen vaurioitumiseen. Aiempi katsastus ei kerro renkaan kunnosta iskun jälkeen.',
  },
  {
    kind:'text', ...wheel, inspectionSeed:inspectionSeeds.tyres.sound, id:'lahto-kierros', section:'12 §',
    translations:{
      sv:{prompt:'Du har tittat på däcken på förarsidan. Vad gör du innan du bekräftar att du har kontrollerat alla fyra däckens sidor?',
        choices:['Jag bedömer däcken på andra sidan utifrån att bilen står rakt.', 'Jag går runt till bilens andra sida och kontrollerar även de däcken.', 'Jag ser efter att varningslampan för däcktrycket är släckt.'],
        explanation:'En skada på en däcksida kan vara osynlig från bilens andra sida. Tryckvarningen ersätter inte en visuell kontroll av däcken.', driveGoal:wheelGoal.sv},
      en:{prompt:'You have looked at the tyres on the driver’s side. What do you do before confirming that you have checked all four tyre sidewalls?',
        choices:['I infer the condition of the other side from the car standing level.', 'I walk around the car and inspect the tyres on the other side too.', 'I check that the tyre pressure warning light is off.'],
        explanation:'Damage to one sidewall can be invisible from the opposite side of the car. A pressure warning system cannot replace looking at the tyres.', driveGoal:wheelGoal.en},
    },
    prompt:'Olet katsonut kuljettajan puoleiset renkaat. Mitä teet ennen kuin kuittaat kaikkien neljän renkaan sivupinnat tarkastetuiksi?',
    choices:[
      'Päättelen toisen puolen kunnon siitä, että auto seisoo suorassa.',
      'Kierrän myös auton toiselle puolelle ja tarkistan sen renkaat.',
      'Varmistan mittaristosta, ettei rengaspaineen varoitusvalo pala.',
    ],
    correct:1, explanation:'Yksittäisen renkaan kyljen vaurio voi jäädä huomaamatta toiselta puolelta autoa. Painevaroitin ei korvaa renkaiden katsomista.',
  },
  {
    kind:'text', ...light, inspectionSeed:inspectionSeeds.lights.fault, id:'lahto-valokuvio', section:'12 §',
    translations:{
      sv:{prompt:'Du kontrollerar halvljuset mot en vägg på plan mark. Vänster strålkastare ger en ljusbild men den högra är mörk. Vad innebär det?',
        choices:['En ljusbild räcker för att bekräfta att båda strålkastarna fungerar.', 'Helljuset kan ersätta det trasiga halvljuset också när jag möter trafik.', 'Felet i höger halvljus ska åtgärdas före avfärd.'],
        explanation:'Genom att jämföra ljusbilderna ser du vilken sida som saknas. Åtgärda felet och kontrollera sedan att båda halvljusen fungerar.', driveGoal:lightGoal.sv},
      en:{prompt:'You check the dipped headlights against a wall on level ground. The left lamp casts a beam, but the right lamp is dark. What follows from this?',
        choices:['One beam pattern confirms both lamps work.', 'Using main beam makes up for the fault even when meeting oncoming traffic.', 'The right dipped headlight needs repair before departure.'],
        explanation:'Comparing the beams shows which lamp is missing. Have the fault corrected and then check both dipped headlights.', driveGoal:lightGoal.en},
    },
    prompt:'Tarkistat lähivalot tasaisella alustalla seinää vasten. Vasen valo piirtää kuvion, mutta oikea ajovalo on pimeä. Mitä havainnosta seuraa?',
    choices:[
      'Yksi valokuvio riittää vahvistamaan molempien valojen toiminnan.',
      'Kaukovalojen käyttäminen korvaa vian myös vastaantulijoita kohdattaessa.',
      'Oikean lähivalon vika on korjattava ennen lähtöä.',
    ],
    correct:2, explanation:'Vertaamalla valaisimia havaitset, kumpi valo puuttuu. Korjaa vika ja varmista sen jälkeen molempien lähivalojen toiminta.',
  },
  {
    kind:'text', ...light, inspectionSeed:inspectionSeeds.lights.sound, id:'lahto-valokatkaisin', section:'12 §',
    translations:{
      sv:{prompt:'Ljusreglaget står i automatläge på en ljus gårdsplan. Hur kontrollerar du att just halvljuset fungerar?',
        choices:['Jag slår på halvljuset och kontrollerar båda strålkastarnas ljusbilder.', 'Jag kontrollerar bara att instrumentpanelens bakgrundsbelysning lyser.', 'Jag testar körriktningsvisarna med varningsblinkers.'],
        explanation:'I automatläge kan varselljusen vara tända. Se till att den ljusfunktion du vill kontrollera verkligen är inkopplad.', driveGoal:lightGoal.sv},
      en:{prompt:'The light switch is on automatic in a brightly lit yard. How do you check the dipped headlights specifically?',
        choices:['I select dipped beam and check the pattern produced by each headlight.', 'I only check that the dashboard backlight is on.', 'I test the indicators using the hazard switch.'],
        explanation:'Daytime running lights may be active in automatic mode. Select the actual lighting function you want to test.', driveGoal:lightGoal.en},
    },
    prompt:'Auton valokytkin on automaattiasennossa kirkkaalla pihalla. Miten tarkistat juuri lähivalojen toiminnan?',
    choices:[
      'Kytken lähivalot käyttöön ja tarkistan molempien valojen tuottaman kuvion.',
      'Tarkistan ainoastaan, että kojelaudan taustavalo palaa.',
      'Katson vilkkujen toiminnan hätävilkkukytkimellä.',
    ],
    correct:0, explanation:'Päiväajovalot voivat palaa automaattiasennossa. Varmista tarkastusta varten, että olet kytkenyt juuri halutun valotoiminnon.',
  },
  {
    kind:'text', ...coolant, inspectionSeed:inspectionSeeds.coolant.sound, id:'lahto-neste', section:'12 §',
    translations:{
      sv:{prompt:'Motorn är kall och bilen står plant. Kylvätskan syns mellan MIN- och MAX-strecken i den genomskinliga behållaren. Vad visar det?',
        choices:['Vätska måste alltid fyllas på ända upp till locket.', 'Vätskenivån ligger inom det markerade området vid kontrollen.', 'Alla delar av kylsystemet har nu konstaterats vara felfria.'],
        explanation:'Du kan bedöma nivån mot markeringarna utan att öppna locket. Nivån ensam avslöjar inte alla fel i kylsystemet.', driveGoal:coolantGoal.sv},
      en:{prompt:'The engine is cold and the car is on level ground. Coolant is visible between the MIN and MAX marks on the translucent reservoir. What does this show?',
        choices:['The reservoir must always be filled right up to the cap.', 'The level is within the marked range at the time of the check.', 'Every part of the cooling system has now been proven sound.'],
        explanation:'You can read the level against the reservoir markings without opening the cap. Level alone cannot reveal every cooling-system fault.', driveGoal:coolantGoal.en},
    },
    prompt:'Moottori on kylmä ja auto vaakasuoralla alustalla. Jäähdytysneste näkyy läpikuultavassa säiliössä MIN- ja MAX-viivojen välissä. Mitä havainto kertoo?',
    choices:[
      'Neste pitää aina lisätä säiliön korkkiin asti.',
      'Nestetaso on tarkastushetkellä merkityllä alueella.',
      'Kaikki jäähdytysjärjestelmän osat on nyt todettu ehjiksi.',
    ],
    correct:1, explanation:'Säiliön merkinnöistä voi arvioida nesteen määrää avaamatta korkkia. Pelkkä pinnankorkeus ei paljasta kaikkia järjestelmän vikoja.',
  },
  {
    kind:'text', ...coolant, inspectionSeed:inspectionSeeds.coolant.sound, id:'lahto-kuuma', section:'12 §',
    translations:{
      sv:{prompt:'Motorn är varm efter körning och du vill kontrollera kylvätskenivån. Hur gör du enligt anvisningarna för den här bilen?',
        choices:['Jag öppnar locket på den varma behållaren så att trycket utjämnas före mätningen.', 'Jag fyller genast på kallt vatten medan motorn går på full effekt.', 'Jag väntar tills motorn svalnat och läser av nivån på behållarens sida.'],
        explanation:'Om en varm trycksatt behållare öppnas kan skållhet vätska eller ånga strömma ut. Följ bilens instruktioner och gör kontrollen med kall motor.', driveGoal:coolantGoal.sv},
      en:{prompt:'The engine is hot after a drive and you want to check the coolant level. What do this car’s instructions call for?',
        choices:['I open the hot reservoir cap to release pressure before checking.', 'I immediately add cold water with the engine running at full power.', 'I let the engine cool and read the level through the side of the reservoir.'],
        explanation:'Opening a hot pressurised reservoir can release scalding liquid or steam. Follow the vehicle instructions and check when cold for a comparable reading.', driveGoal:coolantGoal.en},
    },
    prompt:'Moottori on kuuma ajon jälkeen ja haluat tarkistaa jäähdytysnesteen tason. Miten toimit tämän auton tarkastusohjeen mukaan?',
    choices:[
      'Avaan kuuman säiliön korkin, jotta paine tasaantuu ennen mittausta.',
      'Lisään kylmää vettä heti täydellä teholla käyvään moottoriin.',
      'Odotan moottorin jäähtymistä ja luen pinnan säiliön kyljestä.',
    ],
    correct:2, explanation:'Kuuman paineistetun säiliön avaaminen voi vapauttaa polttavaa nestettä tai höyryä. Tee vertailukelpoinen tarkistus kylmänä auton ohjeen mukaan.',
  },
  {
    kind:'text', ...coolant, inspectionSeed:inspectionSeeds.coolant.fault, id:'lahto-vuoto', section:'12 §',
    translations:{
      sv:{prompt:'På den kalla bilen är kylvätskan åter under MIN trots att nivån justerades i går. Hur förbereder du avfärden?',
        choices:['Jag tar reda på varför vätskan försvinner och låter åtgärda felet före körning.', 'Jag markerar den lägre nivån som ny normalnivå på behållaren.', 'Jag fyller över MAX så att vätskan ska räcka längre.'],
        explanation:'En nivå som sjunker upprepade gånger tyder på ett problem, till exempel ett läckage. En påfyllning visar inte vart vätskan tar vägen.', driveGoal:coolantGoal.sv},
      en:{prompt:'With the engine cold, coolant is below MIN again even though the level was corrected yesterday. How do you prepare to leave?',
        choices:['I find out why coolant is being lost and arrange for the fault to be fixed before driving.', 'I mark the lower level on the reservoir as the new normal.', 'I fill past MAX so the coolant will last longer.'],
        explanation:'A repeatedly falling level suggests a problem such as a leak. Topping up alone cannot tell you where the fluid is going.', driveGoal:coolantGoal.en},
    },
    prompt:'Kylmän auton jäähdytysneste on taas alle MIN-viivan, vaikka taso korjattiin eilen. Miten valmistelet lähdön?',
    choices:[
      'Selvitän nestehävikin syyn ja korjautan vian ennen ajoa.',
      'Merkitsen alemman tason säiliöön uutena normaalitasona.',
      'Täytän säiliön yli MAX-viivan, jotta neste riittää pidemmälle.',
    ],
    correct:0, explanation:'Toistuva pinnan lasku viittaa häiriöön, kuten vuotoon. Lisäys ei yksin selvitä, mihin neste katoaa.',
  },
  {
    kind:'text', ...oil, inspectionSeed:inspectionSeeds.oil.sound, id:'lahto-merkkivalo', section:'12 §',
    translations:{
      sv:{prompt:'I övningsbilen tänds den röda oljekannan när du slår på tändningen och slocknar så fort motorn startar. Hur tolkar du förloppet?',
        choices:['Oljetrycksvarningen är fortfarande aktiv.', 'Det motsvarar den här bilens normala startkontroll.', 'Tiden för oljebyte har säkert överskridits.'],
        explanation:'Följ också lampan efter att motorn startat. I den här bilen hör det till det normala startförloppet att lampan slocknar.', driveGoal:oilGoal.sv},
      en:{prompt:'In the training car the red oil-can light comes on with the ignition and goes out as soon as the engine starts. What does this sequence mean?',
        choices:['The oil pressure warning is still active.', 'It matches this car’s normal start-up check.', 'The oil change is definitely overdue.'],
        explanation:'Watch what the light does after the engine starts too. On this car it normally goes out at start-up.', driveGoal:oilGoal.en},
    },
    prompt:'Harjoitusauton punainen öljykannu syttyy virtoja kytkettäessä ja sammuu heti moottorin käynnistyttyä. Miten tulkitset tämän tapahtumasarjan?',
    choices:[
      'Öljynpainehälytys on edelleen aktiivinen.',
      'Se vastaa tämän auton normaalia käynnistystarkistusta.',
      'Öljynvaihdon määräaika on varmasti ylittynyt.',
    ],
    correct:1, explanation:'Tarkkaile lampun käyttäytymistä myös käynnistymisen jälkeen. Tässä autossa sammuminen kuuluu normaaliin käynnistykseen.',
  },
  {
    kind:'text', ...oil, inspectionSeed:inspectionSeeds.oil.fault, id:'lahto-oljynpaine', section:'12 §',
    translations:{
      sv:{prompt:'Oljestickan visar normal nivå men den röda oljetryckslampan lyser fortfarande efter start. Bilen står på gården. Vad gör du?',
        choices:['Jag låter motorn bli varm tills oljan cirkulerar bättre.', 'Jag kör som vanligt till verkstaden eftersom stickan visar att mängden räcker.', 'Jag stänger av motorn och tar reda på orsaken innan jag startar igen.'],
        explanation:'Oljenivå och oljetryck är olika saker. Otillräcklig smörjning kan snabbt skada en motor som är i gång.', driveGoal:oilGoal.sv},
      en:{prompt:'The dipstick shows a normal oil level, but the red oil pressure light stays on after starting. The car is standing in the yard. What do you do?',
        choices:['I let the engine warm up until the oil circulates better.', 'I drive to the workshop as usual because the dipstick shows enough oil.', 'I switch off the engine and investigate the warning before restarting.'],
        explanation:'Oil quantity and oil pressure are different measurements. Inadequate lubrication can quickly damage a running engine.', driveGoal:oilGoal.en},
    },
    prompt:'Öljymäärä on mittatikun mukaan normaali, mutta punainen öljynpainevalo jää palamaan käynnistyksen jälkeen. Auto seisoo pihassa. Mitä teet?',
    choices:[
      'Jätän moottorin lämpenemään, kunnes öljy kiertää paremmin.',
      'Ajan korjaamolle normaalisti, sillä mittatikku osoittaa riittävää määrää.',
      'Sammutan moottorin ja selvitän hälytyksen syyn ennen uutta käynnistystä.',
    ],
    correct:2, explanation:'Öljyn määrä ja öljynpaine ovat eri asioita. Puutteellinen voitelu voi vaurioittaa käyvää moottoria nopeasti.',
  },
  {
    kind:'text', ...tyres, id:'lahto-kesaurat', section:'104 §',
    translations:{
      sv:{prompt:'Mönsterdjupet i ett huvudspår på personbilens sommardäck är 1,4 mm. Vad beslutar du innan du kör ut på vägen?',
        choices:['Jag låter byta däcket eftersom mönsterdjupet underskrider minimikravet på 1,6 mm.', 'Jag använder däcket i tätorten eftersom kravet gäller bara på landsväg.', 'Jag godtar däcket om det andra däcket på samma axel har 3 mm mönsterdjup.'],
        explanation:'Minimidjupet gäller huvudspåren på varje enskilt däck. Djupen på två däck får inte räknas ihop till ett medelvärde.', driveGoal:wheelGoal.sv},
      en:{prompt:'A main groove in a car’s summer tyre measures 1.4 mm deep. What do you decide before taking it on the road?',
        choices:['I have the tyre replaced because it falls below the 1.6 mm minimum.', 'I use it in town because the rule applies only on country roads.', 'I accept it if the other tyre on the same axle has 3 mm of tread.'],
        explanation:'The minimum applies to the main grooves of each tyre. You cannot average the depths of two tyres.', driveGoal:wheelGoal.en},
    },
    prompt:'Henkilöauton kesärenkaan pääurasta mitataan 1,4 mm. Mitä päätät ennen tielle lähtöä?',
    choices:[
      'Vaihdatan renkaan, koska urasyvyys alittaa 1,6 mm:n vähimmäisvaatimuksen.',
      'Käytän rengasta taajamassa, koska vaatimus koskee vain maanteitä.',
      'Hyväksyn renkaan, jos saman akselin toisessa renkaassa on 3 mm urasyvyyttä.',
    ],
    correct:0, explanation:'Vähimmäissyvyys koskee kunkin renkaan pääuria. Kahden renkaan urasyvyyksistä ei lasketa keskiarvoa.',
  },
  {
    kind:'text', ...tyres, id:'lahto-talviurat', section:'105 §',
    translations:{
      sv:{prompt:'En personbil har en totalmassa på 2 000 kg. I snöväglag i januari mäter du 2,6 mm i vinterdäckets huvudspår. Uppfyller däcket djupkravet?',
        choices:['Ja, om däcket bara används i tätort.', 'Nej, i detta väglag krävs minst 3,0 mm.', 'Ja, bara däcket har en vinterdäcksmärkning på sidan.'],
        explanation:'När vädret eller väglaget kräver vinterdäck under november–mars måste den här personbilens vinterdäck ha minst tre millimeter i huvudspåren.', driveGoal:wheelGoal.sv},
      en:{prompt:'A passenger car has a gross mass of 2,000 kg. In snowy January conditions, its winter tyre measures 2.6 mm in the main grooves. Does it meet the tread depth requirement?',
        choices:['Yes, if the tyre is only used in town.', 'No, these conditions require at least 3.0 mm.', 'Yes, provided the sidewall carries a winter tyre marking.'],
        explanation:'When weather or road conditions require winter tyres from November through March, the main grooves of this car’s winter tyres must be at least three millimetres deep.', driveGoal:wheelGoal.en},
    },
    prompt:'Henkilöauton kokonaismassa on 2 000 kg. Tammikuun lumikelissä talvirenkaan pääurista mitataan 2,6 mm. Täyttyykö urasyvyysvaatimus?',
    choices:[
      'Täyttyy, jos samalla renkaalla ajetaan vain taajamassa.',
      'Ei täyty, sillä tässä kelissä vaaditaan vähintään 3,0 mm.',
      'Täyttyy, kunhan renkaan sivussa on talvirengasmerkintä.',
    ],
    correct:1, explanation:'Kun sää tai keli edellyttää talvirenkaita marras–maaliskuussa, tämän henkilöauton talvirenkaiden pääurissa pitää olla syvyyttä vähintään kolme millimetriä.',
  },
  {
    kind:'text', ...tyres, id:'lahto-talvikeli', section:'105 §',
    translations:{
      sv:{prompt:'I slutet av november är asfalten bar i tätorten men en backig del av din rutt är snöig och isig. Hur väljer du däck till en vanlig personbil?',
        choices:['Jag väljer däck bara utifrån väglaget där jag startar.', 'Jag väntar till början av december med att använda vinterdäck.', 'Jag väljer vinterdäck eftersom förhållandena längs rutten kräver det.'],
        explanation:'Bedöm väglaget längs hela den planerade resan. Skyldigheten att använda vinterdäck kan gälla redan i november.', driveGoal:wheelGoal.sv},
      en:{prompt:'In late November the streets in town are clear, but a hilly part of your route is snowy and icy. How do you choose tyres for an ordinary passenger car?',
        choices:['I base my choice only on the surface where I start.', 'I wait until the start of December before using winter tyres.', 'I choose winter tyres because conditions along the route require them.'],
        explanation:'Consider the conditions over the whole planned journey. The duty to use winter tyres can apply as early as November.', driveGoal:wheelGoal.en},
    },
    prompt:'Marraskuun lopulla taajamassa on sula asfaltti, mutta reittisi mäkinen osuus on luminen ja jäinen. Miten valitset renkaat tavalliseen henkilöautoon?',
    choices:[
      'Valitsen renkaat pelkästään lähtöpihan kelin perusteella.',
      'Odotan joulukuun alkua ennen talvirenkaiden käyttöä.',
      'Valitsen talvirenkaat, koska reitillä vallitsevat olosuhteet edellyttävät niitä.',
    ],
    correct:2, explanation:'Arvioi keli koko suunnitellulla matkalla. Talvirenkaiden käyttövelvollisuus voi alkaa jo marraskuussa.',
  },
  {
    kind:'text', ...tyres, id:'lahto-nastakevat', section:'106 §',
    translations:{
      sv:{prompt:'I april har ett bakslag i vårvädret gett is och snö längs rutten. När får du fortfarande använda dubbdäck på en personbil?',
        choices:['När vädret eller väglaget kräver dubbdäck.', 'Bara om resan sker före soluppgången.', 'Endast om sträckan är kortare än tio kilometer.'],
        explanation:'Dubbdäck får användas även efter mars när förhållandena kräver det. Kontrollera väglaget innan du byter däck.', driveGoal:wheelGoal.sv},
      en:{prompt:'A cold spell brings ice and snow along your route in April. When may you still use studded tyres on a passenger car?',
        choices:['When weather or road conditions require studded tyres.', 'Only if you drive before sunrise.', 'Only if the journey is under ten kilometres.'],
        explanation:'Studded tyres may still be used after March when conditions require them. Assess road conditions before changing tyres.', driveGoal:wheelGoal.en},
    },
    prompt:'Huhtikuussa matkan varrella on takatalven vuoksi jäätä ja lunta. Milloin henkilöauton nastarenkaita saa edelleen käyttää?',
    choices:[
      'Kun sää tai keli edellyttää nastarenkaiden käyttöä.',
      'Vain, jos ajo tapahtuu ennen auringonnousua.',
      'Ainoastaan silloin, kun matka on alle kymmenen kilometriä.',
    ],
    correct:0, explanation:'Nastarenkaiden sallittu käyttö voi jatkua maaliskuun jälkeen olosuhteiden sitä edellyttäessä. Arvioi keli ennen renkaiden vaihtoa.',
  },
  {
    kind:'text', ...tyres, id:'lahto-nastanelja', section:'106 §',
    translations:{
      sv:{prompt:'En framhjulsdriven personbil ska få dubbdäck för normal körning. På vilka hjul ska de monteras?',
        choices:['Bara fram eftersom drivhjulen behöver mest grepp.', 'På alla fyra hjul.', 'Bara bak om bilens antisladdsystem är inkopplat.'],
        explanation:'Om dubbdäck används på den här personbilen ska alla hjul ha dubbdäck. Vilka hjul som driver bilen ändrar inte kravet.', driveGoal:wheelGoal.sv},
      en:{prompt:'You are fitting studded tyres to a front-wheel-drive passenger car for normal use. Which wheels get them?',
        choices:['Only the front wheels because they need traction for driving.', 'All four wheels.', 'Only the rear wheels if stability control is on.'],
        explanation:'When this passenger car uses studded tyres, all its wheels must have them. The driven axle does not change this.', driveGoal:wheelGoal.en},
    },
    prompt:'Etuvetoiseen henkilöautoon vaihdetaan normaalikäyttöön nastarenkaat. Mihin pyöriin ne asennetaan?',
    choices:[
      'Vain eteen, koska vetävät pyörät tarvitsevat eniten pitoa.',
      'Kaikkiin neljään pyörään.',
      'Vain taakse, jos auton ajonvakautus on käytössä.',
    ],
    correct:1, explanation:'Jos henkilöautossa käytetään nastarenkaita, niitä on käytettävä kaikissa pyörissä. Vetotapa ei muuta tätä.',
  },
  {
    kind:'text', ...tyres, id:'lahto-akseli', section:'104 §',
    translations:{
      sv:{prompt:'Du köper ett nytt framdäck för stadigvarande bruk. Vad jämför du med det andra däcket på samma axel?',
        choices:['Bara däckens ytterdiameter.', 'Bara att båda däcken passar på fälgen.', 'Däckens dimensioner, konstruktion och egenskaper.'],
        explanation:'Däck på samma axel ska ha samma dimensioner, konstruktion och egenskaper. Kontrollera också vilken däckstorlek som är godkänd för bilen.', driveGoal:wheelGoal.sv},
      en:{prompt:'You buy one new front tyre for regular use. What do you compare with the other tyre on that axle?',
        choices:['Only the outside diameter of the tyres.', 'Only whether both tyres fit the rim.', 'Their dimensions, construction and characteristics.'],
        explanation:'Tyres on the same axle must match in dimensions, construction and characteristics. Also check which tyre size is approved for the car.', driveGoal:wheelGoal.en},
    },
    prompt:'Ostat vakituiseen käyttöön yhden uuden eturenkaan. Mitä vertaat saman akselin toiseen renkaaseen?',
    choices:[
      'Pelkästään renkaiden ulkohalkaisijaa.',
      'Pelkästään sitä, että kumpikin rengas sopii vanteelle.',
      'Renkaiden mittoja, rakennetta ja ominaisuuksia.',
    ],
    correct:2, explanation:'Samalla akselilla käytettävien renkaiden pitää vastata toisiaan mitoiltaan, rakenteeltaan ja ominaisuuksiltaan. Tarkista myös autolle hyväksytty rengaskoko.',
  },
  {
    kind:'text', ...pressure, id:'lahto-rengaspaine', section:'12 §',
    translations:{
      sv:{prompt:'Du lastar bilen med fyra vuxna och bagage. Var hittar du rätt däcktryck inför en lång resa?',
        choices:['I biltillverkarens uppgifter för den aktuella däckstorleken och lasten.', 'Jag använder alltid maxtrycket på däcksidan oavsett last.', 'Jag använder samma tryck som i en lika stor bil bredvid.'],
        explanation:'Tillverkaren kan ange olika tryck för lätt och full last. Läs bilens instruktionsbok eller trycktabell och mät enligt anvisningarna.', driveGoal:wheelGoal.sv},
      en:{prompt:'You load the car with four adults and luggage. Where do you find the target tyre pressures for a long trip?',
        choices:['In the vehicle manufacturer’s values for this tyre size and load.', 'I use the maximum pressure on the sidewall for every load.', 'I use the same readings as a similar-sized car next to mine.'],
        explanation:'The manufacturer may specify different pressures for light and full loads. Consult the handbook or pressure chart and measure as instructed.', driveGoal:wheelGoal.en},
    },
    prompt:'Kuormaat autoon neljä aikuista ja matkatavarat. Mistä valitset tavoitepaineet ennen pitkää matkaa?',
    choices:[
      'Auton valmistajan kyseiselle rengaskoolle ja kuormalle antamista arvoista.',
      'Renkaan sivupinnan enimmäispaineesta kaikissa kuormaustilanteissa.',
      'Samoista lukemista kuin viereisessä samankokoisessa autossa.',
    ],
    correct:0, explanation:'Valmistaja voi ilmoittaa eri paineet kevyelle ja täydelle kuormalle. Tarkista auton ohjekirja tai painetaulukko ja mittaa paineet sen ohjeella.',
  },
  {
    kind:'text', ...wet, id:'lahto-sadekeli', section:'5 §',
    translations:{
      sv:{prompt:'Sommardäckens huvudspår är 1,8 mm djupa. Det ösregnar och det finns vatten i hjulspåren. Hur bedömer du greppet?',
        choices:['Ett djup över lagens minimikrav garanterar samma våtgrepp som hos nya däck.', 'Grunda spår leder undan vatten sämre. Jag sänker farten och ökar avståndet.', 'Att köra i hjulspåren förbättrar alltid greppet eftersom vattnet kyler däcken.'],
        explanation:'Ett slitet däck har begränsad förmåga att leda undan vatten. Anpassa farten efter regnet, vattenmängden och däckens skick.', driveGoal:wetGoal.sv},
      en:{prompt:'The main grooves in your summer tyres are 1.8 mm deep. You set off in heavy rain on a road with water in the wheel tracks. How do you assess grip?',
        choices:['Exceeding the legal minimum guarantees the same wet grip as new tyres.', 'Shallow tread clears water less effectively. I reduce speed and leave more space.', 'Driving in the wheel tracks always improves grip because the water cools the tyres.'],
        explanation:'A worn tyre has limited ability to displace water. Adjust speed to the rain, the depth of water and the condition of your tyres.', driveGoal:wetGoal.en},
    },
    prompt:'Kesärenkaiden pääurissa on 1,8 mm. Lähdet rankkasateeseen tielle, jossa on vettä ajourissa. Miten arvioit pitoa?',
    choices:[
      'Lain vähimmäissyvyyden ylitys takaa saman märkäpidon kuin uusilla renkailla.',
      'Vähäinen urasyvyys heikentää veden poistumista. Pienennän nopeutta ja jätän lisää väliä.',
      'Ajourissa ajaminen parantaa aina pitoa, koska vesi viilentää renkaita.',
    ],
    correct:1, explanation:'Kuluneen renkaan kyky syrjäyttää vettä on rajallinen. Sovita nopeus sateeseen, veden määrään ja renkaiden kuntoon.',
  },
]
