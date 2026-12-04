import type { TheoryQuestion } from './theory'

const circle = {
  driveId:'asemanaukio-two-lane',
  driveGoal:'Harjoittele Asemanaukion sisäkaistalta poistumista. Valitse ensin turvallinen väli ulkokaistalla.',
  reading:{title:'Liikenneturva · Liikenneympyrä',url:'https://www.liikenneturva.fi/liikenteessa/liikenneympyra/'},
}
const left = {
  driveId:'koivula-lane-change-left',
  driveGoal:'Seuraa vasemmalta takaa lähestyvän auton nopeutta ja valitse turvallinen vaihtoväli.',
}
const right = {
  driveId:'koivula-lane-change-right',
  driveGoal:'Tarkista Asemakadulla oikea katve ja siirry vasta, kun viereinen kaista on vapaa.',
}
const curb = {
  driveId:'koivula-departure',
  driveGoal:'Lähde Koivukadun taskusta niin, että takaa ajava voi jatkaa esteettä.',
  reading:{title:'Liikenneturva · Liikkeellelähtö tien reunasta',url:'https://www.liikenneturva.fi/kysymykset-ja-vastaukset/vaistamisvelvollisuus-lahdettaessa-liikkeelle-ajoradan-reunasta/'},
}
const zip = {
  driveId:'koivula-zipper',
  driveGoal:'Sovita Asemakadulla vauhtisi vasemman jonon kahden auton väliin.',
  reading:{title:'Liikenneturva · Kaistojen yhdistyminen',url:'https://www.liikenneturva.fi/kampanjat/tunne-liikennesaannot/'},
}
const narrow = {
  driveId:'koivula-narrow-street',
  driveGoal:'Valitse Pihlajakadulla odotuspaikka, jätä autoriville sivutilaa ja palaa omalle puolellesi.',
}
const priority = {
  driveId:'koivula-narrow-priority',
  driveGoal:'Tarkista B3-merkin jälkeen, että vastaantulija jättää sinulle tilaa kapeikkoon.',
}
const yieldSign = {
  driveId:'koivula-narrow-yield',
  driveGoal:'Tulkitse Pihlajakadun B4-merkki ja ajoita kapeikkoon ajaminen vastaantulijan mukaan.',
}

const circleGoal = {sv:'Öva på att lämna det inre körfältet på Asemanaukio. Välj först en säker lucka i det yttre körfältet.', en:'Practise leaving the inner lane at Asemanaukio. First choose a safe gap in the outer lane.'}
const leftGoal = {sv:'Bedöm farten hos bilen som närmar sig bakifrån till vänster och välj en säker lucka för körfältsbytet.', en:'Track the speed of the car approaching from behind on the left and choose a safe gap to change lanes.'}
const rightGoal = {sv:'Kontrollera döda vinkeln till höger på Asemakatu och byt först när körfältet bredvid är fritt.', en:'Check the right blind spot on Asemakatu and move over only when the adjacent lane is clear.'}
const curbGoal = {sv:'Kör ut ur parkeringsfickan på Koivukatu så att trafiken bakom kan fortsätta obehindrat.', en:'Pull out of the parking space on Koivukatu while allowing traffic from behind to continue unhindered.'}
const zipGoal = {sv:'Anpassa farten på Asemakatu så att du kan köra in mellan två bilar från vänster kö.', en:'Adjust your speed on Asemakatu to merge between two cars from the left-hand queue.'}
const narrowGoal = {sv:'Välj var du ska vänta på Pihlajakatu, lämna utrymme bredvid de parkerade bilarna och återgå till din sida.', en:'Choose where to wait on Pihlajakatu, give the parked cars side clearance and return to your side of the street.'}
const priorityGoal = {sv:'Kontrollera efter B3-märket att den mötande föraren lämnar plats åt dig på det smala avsnittet.', en:'After sign B3, check that the oncoming driver leaves you room to enter the narrow section.'}
const yieldSignGoal = {sv:'Tolka märke B4 på Pihlajakatu och anpassa infarten i det smala avsnittet efter den mötande bilen.', en:'Read the B4 sign on Pihlajakatu and time your entry into the narrow section around oncoming traffic.'}

export const urbanLaneQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...circle, id:'asemanaukio-opastus', section:'8 ja 35 §',
    translations:{
      sv:{prompt:'Du kör i det inre körfältet i rondellen på Asemanaukio. Körfältslinjen svänger åt vänster. För att nå avfarten till Puistotie måste du korsa linjen åt höger. Vad innebär det för din färdväg?',
        choices:['Innan jag kör ut måste jag byta körfält och kontrollera att det finns plats till höger.', 'Att korsa linjen i en rondell räknas alltid som att köra rakt fram.', 'Vid avfarten har det inre körfältet företräde framför det yttre.'],
        explanation:'Följ gränserna för ditt körfält. Här fortsätter det inre körfältet runt mittön, så vägen till Puistotie går via ett annat körfält.', driveGoal:circleGoal.sv},
      en:{prompt:'You are in the inner lane of the Asemanaukio roundabout. The lane line curves left. To reach the Puistotie exit, you must cross the line to the right. What does that mean for your route?',
        choices:['Before exiting, I must change lanes and check there is room on the right.', 'Crossing a line on a roundabout always counts as going straight ahead.', 'At the exit the inner lane has priority over the outer lane.'],
        explanation:'Follow the edges of your lane. Here the inner lane continues around the island, so reaching Puistotie takes you through another lane.', driveGoal:circleGoal.en},
    },
    prompt:'Ajat Asemanaukion sisäkaistalla. Kaistaviiva kaartuu vasemmalle, ja Puistotien haaraan päästäksesi sinun on ylitettävä viiva oikealle. Mitä tämä merkitsee ajolinjasi kannalta?',
    choices:[
      'Ennen poistumista minun on tehtävä kaistanvaihto ja varmistettava tila oikealla.',
      'Kaartuvassa ympyrässä viivan ylitys kuuluu aina suoraan ajamiseen.',
      'Poistumishaaran kohdalla sisäkaista saa etusijan ulkokaistaan nähden.',
    ],
    correct:0, explanation:'Seuraa kaistasi rajoja. Tässä ympyrässä sisäkaista jatkuu saarekkeen ympäri, joten reitti Puistotielle kulkee toisen ajokaistan kautta.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-rinnakkain', section:'35 §',
    translations:{
      sv:{prompt:'Du kör i rondellens inre körfält och ser din avfart. En bil kör bredvid dig i det yttre körfältet. Vad avgör om du kan flytta över till det körfältet?',
        choices:['Om min främre stötfångare är lite framför den andra bilens front.', 'Om jag kan flytta över säkert utan att i onödan hindra bilen i det yttre körfältet.', 'Om jag har blinkat höger längre än föraren bredvid.'],
        explanation:'Den som flyttar sig i sidled i rondellen ansvarar för att bytet kan genomföras säkert. När bilarna kör i bredd visar fronternas inbördes läge inte att det finns en lucka.', driveGoal:circleGoal.sv},
      en:{prompt:'You are in the inner lane of a roundabout and can see your exit. A car is beside you in the outer lane. What determines whether you can move into its lane?',
        choices:['Whether my front bumper is slightly ahead of the other car’s nose.', 'Whether I can move over safely without unnecessarily impeding the driver in the outer lane.', 'Whether my right indicator has been on longer than the other driver’s indicator.'],
        explanation:'The driver moving sideways is responsible for a safe lane change. When two cars are alongside, the position of their front bumpers alone does not establish a gap.', driveGoal:circleGoal.en},
    },
    prompt:'Olet ympyrän sisäkaistalla ja näet oman poistumishaarasi. Ulkokaistalla vieressäsi ajaa auto. Mikä ratkaisee, voitko siirtyä sen kaistalle?',
    choices:[
      'Onko etupuskurini jo hieman toisen auton keulan edellä.',
      'Voinko siirtyä turvallisesti häiritsemättä tarpeettomasti ulkokaistalla ajavaa.',
      'Onko oikea vilkkuni ollut päällä pidempään kuin viereisen auton vilkku.',
    ],
    correct:1, explanation:'Samassa ympyrässä ajavista autoista sivusuunnassa siirtyvä vastaa vaihdon turvallisuudesta. Rinnakkain ajettaessa pelkkä keulojen järjestys ei osoita vapaata väliä.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-katoava-auto', section:'4 ja 35 §',
    translations:{
      sv:{prompt:'Du såg nyss en blå bil i höger spegel i rondellens yttre körfält. Nu är spegeln tom och du har inte sett bilen passera dig. Vad behöver du veta innan du styr åt höger?',
        choices:['Om min blinkers har hunnit blinka två gånger.', 'Om någon väntar vid väjningspliktsmärket vid nästa infart.', 'Om den blå bilen nu är i döda vinkeln snett bakom mig till höger.'],
        explanation:'I en kurva ändras bilens läge i spegeln snabbt. Håll din egen kurs stadig och kontrollera åt sidan var bilen är.', driveGoal:circleGoal.sv},
      en:{prompt:'A blue car was in your right mirror in the outer lane of the roundabout. The mirror now looks empty, and you have not seen the car pass you. What do you need to establish before steering right?',
        choices:['Whether my indicator has flashed twice.', 'Whether anyone is waiting at the give-way sign at the next entrance.', 'Whether the blue car has moved into my blind spot behind and to the right.'],
        explanation:'On a curve the car’s position in the mirror changes quickly. Hold your course steady and look to the side to establish where it is.', driveGoal:circleGoal.en},
    },
    prompt:'Sininen auto näkyi äsken ympyrän ulkokaistalla oikeassa peilissä. Nyt peili näyttää tyhjältä, etkä ole nähnyt auton menevän edellesi. Mitä selvität ennen ohjaamista oikealle?',
    choices:[
      'Onko autoni vilkku ehtinyt välähtää kahdesti.',
      'Onko seuraavan tulosuunnan kärkikolmion takana odottajia.',
      'Onko sininen auto siirtynyt peilin katveeseen oikealle takaviistoon.',
    ],
    correct:2, explanation:'Kaartavalla tiellä auton sijainti peilikuvassa muuttuu nopeasti. Varmista sivulle katsomalla, mihin auto jäi, ja pidä oma ajolinja vakaana.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-lisakierros', section:'35 §',
    translations:{
      sv:{prompt:'Du är redan i höjd med avfarten till Puistotie. Ditt inre körfält fortsätter runt rondellen men det yttre körfältet bredvid dig är upptaget. Hur kommer du fram säkert?',
        choices:['Jag fortsätter ett varv till och förbereder utfarten vid nästa säkra tillfälle.', 'Jag stannar i det inre körfältet vid avfarten och väntar på en lucka.', 'Jag svänger tvärare så att jag hinner förbi framför bilen bredvid.'],
        explanation:'Här fortsätter ditt körfält runt rondellen. Ett extra varv ger dig tid att hitta en säker lucka utan att tvärstanna eller skära över en annan bils färdväg.', driveGoal:circleGoal.sv},
      en:{prompt:'You are already level with the Puistotie exit. Your inner lane continues around the roundabout, but the outer lane beside you is occupied. How do you reach your destination safely?',
        choices:['I go round again and prepare to exit at the next safe opportunity.', 'I stop in the inner lane beside the exit and wait for a gap.', 'I turn more sharply to cut ahead of the car beside me.'],
        explanation:'Your lane continues around this roundabout. Another circuit gives you time to find a safe gap without stopping abruptly or cutting across someone’s path.', driveGoal:circleGoal.en},
    },
    prompt:'Puistotien haara on jo kohdallasi. Jatkuvalta sisäkaistaltasi saisi kiertää uuden kierroksen, mutta viereinen ulkokaista on varattu. Miten pääset turvallisesti perille?',
    choices:[
      'Jatkan kierroksen ja valmistaudun poistumaan seuraavan turvallisen tilaisuuden tullen.',
      'Pysähdyn sisäkaistalle poistumishaaran kohdalle odottamaan aukkoa.',
      'Käännyn jyrkemmin, jotta ehdin viereisen auton etupuolitse.',
    ],
    correct:0, explanation:'Tässä ympyrässä oma kaista jatkuu. Lisäkierros antaa aikaa löytää turvallinen siirtymisväli ilman äkkipysähdystä tai toisen ajolinjan leikkaamista.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-kaksi-merkkia', section:'48 §',
    translations:{
      sv:{prompt:'Du har bytt till det yttre körfältet. Bytet är klart och blinkern har slocknat. Du passerar ännu en avfart före Puistotie. Hur visar du förare vid infarterna var du tänker köra ut?',
        choices:['Jag låter blinkern vara av eftersom jag redan blinkade vid körfältsbytet.', 'Jag blinkar höger inför min avfart när jag har passerat avfarten före den.', 'Jag blinkar vänster vid Puistotie så att de som vill köra in väntar.'],
        explanation:'Det första tecknet gällde körfältsbytet. Ett nytt högertecken visar din avsikt att köra ut också för den som inte såg bytet.', driveGoal:circleGoal.sv},
      en:{prompt:'You have moved into the outer lane. The change is complete and the indicator has cancelled. You pass one more exit before Puistotie. How do you tell drivers at the entrances where you will leave?',
        choices:['I leave the indicator off because I already signalled when moving into the outer lane.', 'I signal right for my exit once I have passed the preceding exit.', 'I signal left at Puistotie so drivers waiting to enter stay put.'],
        explanation:'The first signal announced the lane change. A fresh right signal tells even drivers who missed that move that you intend to exit.', driveGoal:circleGoal.en},
    },
    prompt:'Olet vaihtanut ulkokaistalle. Kaistanvaihto on ohi ja vilkku sammunut. Ohitat vielä yhden haaran ennen Puistotietä. Miten kerrot tulijoille, mistä poistut?',
    choices:[
      'Jätän vilkun pois, koska käytin sitä jo siirtyessäni ulkokaistalle.',
      'Näytän oikeaa vilkkua ennen omaa poistumistani, kun edellinen haara on ohitettu.',
      'Näytän vasenta vilkkua Puistotien kohdalla, jotta tulijat pysyvät paikallaan.',
    ],
    correct:1, explanation:'Ensimmäinen merkki kertoi kaistanvaihdosta. Uusi oikea suuntamerkki kertoo poistumisesta myös sille tulijalle, joka ei nähnyt aiempaa siirtymistä.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-kaksi-kolmiota', section:'24 ja 35 § sekä liite 3.2, B5',
    translations:{
      sv:{prompt:'En bil väntar vid väjningspliktsmärket vid infarten till rondellen och ger dig plats. Kan du av det dra slutsatsen att det är säkert att byta från det inre till det yttre körfältet?',
        choices:['Ja, när bilen vid infarten stannar reserveras hela det yttre körfältet för mig.', 'Ja, om föraren vid infarten har sett min högerblinkers.', 'Nej. Jag kontrollerar också dem som redan kör i det yttre körfältet.'],
        explanation:'Den väntande förarens väjningsplikt gäller infarten till rondellen. Du behöver bedöma trafiken i körfältet bredvid dig inne i rondellen för sig.', driveGoal:circleGoal.sv},
      en:{prompt:'A car waiting at the give-way sign at the roundabout entrance leaves you room. Does that tell you it is safe to change from the inner lane to the outer lane?',
        choices:['Yes, the waiting car reserves the whole outer lane for me.', 'Yes, if its driver has seen my right indicator.', 'No. I check separately for traffic already in the outer lane.'],
        explanation:'The waiting driver’s duty to give way concerns entering the roundabout. You still need to assess traffic in the lane beside you on the roundabout.', driveGoal:circleGoal.en},
    },
    prompt:'Ympyrän tulossa odottava auto antaa sinulle tilaa kärkikolmion takaa. Voitko tästä päätellä, että sisäkaistalta on turvallista vaihtaa ulos?',
    choices:[
      'Kyllä, sillä tulijan pysähtyminen varaa koko ulkokaistan käyttööni.',
      'Kyllä, jos tulija on nähnyt oikean vilkkuni.',
      'En. Tarkistan erikseen jo ympyrässä ulkokaistaa ajavat.',
    ],
    correct:2, explanation:'Tulijan väistämisvelvollisuus koskee ympyrään saapumista. Sisällä rinnakkain kulkevien kaistojen tilanne on tarkistettava erikseen.',
  },
  {
    kind:'text', ...left, id:'asemakatu-sulkeutuva-tila', section:'35 §',
    translations:{
      sv:{prompt:'Vid två blickar i vänster spegel ser du att bilen bakom har blivit tydligt större i spegeln. Just nu är luckan precis en billängd. Hur bedömer du ett körfältsbyte?',
        choices:['Jag bedömer också hur snabbt bilen närmar sig och låter den passera först om luckan stängs.', 'Jag jämför bara bilarnas längd eftersom avståndet förblir detsamma under bytet.', 'Jag börjar byta genast eftersom min blinkers får kön bredvid att stanna.'],
        explanation:'Du behöver tillräckligt med utrymme under hela sidoförflyttningen. En snabbare bil kan hinna upp dig innan du är inne i det nya körfältet.', driveGoal:leftGoal.sv},
      en:{prompt:'On two successive looks in the left mirror, the car behind appears noticeably larger on the second look. Right now the gap is just long enough for your car. How do you assess a lane change?',
        choices:['I also assess how quickly the car is approaching and let it go first if the gap is closing.', 'I compare only the lengths of the cars because the gap stays the same during the move.', 'I start the change immediately because my indicator stops the adjacent queue.'],
        explanation:'You need enough room throughout the move. A faster vehicle can catch up before you are fully in the new lane.', driveGoal:leftGoal.en},
    },
    prompt:'Vasemmassa peilissä takana tuleva auto näkyy kahdella peräkkäisellä vilkaisulla selvästi suurempana. Väli riittäisi juuri nyt autosi pituudelle. Miten arvioit vaihtoa?',
    choices:[
      'Arvioin myös lähestymisnopeuden ja annan auton mennä ensin, jos väli sulkeutuu.',
      'Vertaan vain autojen pituuksia, koska etäisyys pysyy samana siirtymisen ajan.',
      'Aloitan vaihdon heti, sillä vilkun syttyminen pysäyttää viereisen jonon.',
    ],
    correct:0, explanation:'Auton paikalle tarvitaan tilaa koko siirtymisen ajan. Nopeammin ajava voi saavuttaa sinut jo ennen kuin autosi on uudella kaistalla.',
  },
  {
    kind:'text', ...right, id:'asemakatu-peilin-valinta', section:'35 §',
    translations:{
      sv:{prompt:'Du vill flytta från vänster körfält till höger på en enkelriktad gata. I innerbackspegeln ser du en bil rakt bakom dig. Vad behöver du ännu veta?',
        choices:['Om föraren i bilen bakom har vridit på huvudet.', 'Om någon är bredvid dig till höger eller snett bakom dig där innerbackspegeln inte visar trafiken.', 'Om mötande körfält är fritt längs hela gatan.'],
        explanation:'Bilen i innerbackspegeln visar bara en del av situationen. Höger sidospegel och en kontroll av döda vinkeln till höger kompletterar bilden av det körfält du vill till.', driveGoal:rightGoal.sv},
      en:{prompt:'You intend to move from the left lane to the right on a one-way street. In the interior mirror you see a car directly behind. What else do you need to know?',
        choices:['Whether the driver behind has turned their head.', 'Whether someone is alongside on the right or behind at an angle outside the interior mirror’s view.', 'Whether the oncoming lane is clear for the full length of the street.'],
        explanation:'The car in the interior mirror is only part of the picture. Use the right mirror and check the right blind spot to assess the lane you intend to enter.', driveGoal:rightGoal.en},
    },
    prompt:'Aiot siirtyä yksisuuntaisella kadulla vasemmalta kaistalta oikealle. Taustapeilissä näet auton suoraan takanasi. Mitä tietoa vielä tarvitset?',
    choices:[
      'Onko takana näkyvän auton kuljettaja kääntänyt päätään.',
      'Onko oikealla vieressä tai takaviistossa joku, jota taustapeili ei näytä.',
      'Onko vastaantulijoiden kaista vapaa koko kadun pituudelta.',
    ],
    correct:1, explanation:'Taustapeilistä näkyvä auto kertoo vain osan tilanteesta. Oikea sivupeili ja oikean katveen tarkistus täydentävät kuvan tavoitekaistasta.',
  },
  {
    kind:'text', ...left, id:'asemakatu-vilkun-kesto', section:'48 §',
    translations:{
      sv:{prompt:'Bilens front är redan i vänster körfält men bakdelen korsar fortfarande körfältslinjen. När avslutar du tecknet för körfältsbytet?',
        choices:['När framhjulet först rör vid linjen.', 'När någon bakom saktar in och visar att de har sett mig.', 'När sidoförflyttningen är avslutad.'],
        explanation:'Tecknet visar vilken rörelse som pågår. Det ska synas i god tid före bytet och under hela förflyttningen.', driveGoal:leftGoal.sv},
      en:{prompt:'The front of your car is in the left lane, but the rear is still crossing the lane line. When do you stop signalling the lane change?',
        choices:['When the front wheel first touches the line.', 'When someone behind slows to show they have seen me.', 'When the sideways move is complete.'],
        explanation:'The signal tells others about the manoeuvre in progress. Give it in good time before changing lanes and keep it on throughout the move.', driveGoal:leftGoal.en},
    },
    prompt:'Etuosa on jo siirtynyt vasemmalle kaistalle, mutta auton takaosa ylittää edelleen kaistaviivaa. Milloin päätät kaistanvaihdon suuntamerkin?',
    choices:[
      'Kun etupyörä koskettaa ensimmäisen kerran viivaa.',
      'Kun joku takana hidastaa ja osoittaa huomanneensa minut.',
      'Kun sivuttaissiirtymä on päättynyt.',
    ],
    correct:2, explanation:'Merkki kertoo muille käynnissä olevasta liikkeestä. Sen pitää näkyä ajoissa ennen vaihtoa ja jatkua koko siirtymisen ajan.',
  },
  {
    kind:'text', ...right, id:'asemakatu-uutena-tietona', section:'35 §',
    translations:{
      sv:{prompt:'Du blinkar höger men är fortfarande helt i ditt körfält. När du tittar över axeln ser du en bil som du inte såg nyss. Vad gör du?',
        choices:['Jag stannar i mitt körfält och avstår från eller skjuter upp bytet tills det är fritt.', 'Jag genomför bytet genast eftersom jag redan har börjat blinka.', 'Jag styr lite åt höger för att få föraren bredvid att bromsa.'],
        explanation:'En ny observation kan ändra ditt beslut. Om du avstår från bytet ska du också släcka blinkern så att andra förstår din avsikt.', driveGoal:rightGoal.sv},
      en:{prompt:'You have signalled right but are still entirely in your lane. A shoulder check reveals a car you had not seen. What do you do?',
        choices:['I stay in my lane and cancel or postpone the change until there is room.', 'I complete the change immediately because I have already signalled.', 'I steer slightly right to make the driver beside me slow down.'],
        explanation:'New information can change your plan. If you cancel the move, cancel the signal too so others can understand your intended path.', driveGoal:rightGoal.en},
    },
    prompt:'Olet näyttänyt oikeaa vilkkua mutta ajat vielä kokonaan omalla kaistallasi. Olkatarkistuksessa huomaat auton, jota et äsken nähnyt. Mitä teet nyt?',
    choices:[
      'Pysyn omalla kaistallani ja perun tai siirrän vaihdon, kunnes tila on vapaa.',
      'Vien aloittamani merkinannon vuoksi vaihdon heti loppuun.',
      'Käännän renkaita hiukan oikealle saadakseni viereisen hidastamaan.',
    ],
    correct:0, explanation:'Aikomusta voi muuttaa uuden havainnon perusteella. Jos perut vaihdon, sammuta myös vilkku, jotta muut ymmärtävät ajolinjasi.',
  },
  {
    kind:'text', ...curb, id:'tasku-odotus', section:'35 §',
    translations:{
      sv:{prompt:'Du har kontrollerat trafiken från en parkeringsficka men väntar en stund på en passagerare innan du kör. Vad gör du precis före starten?',
        choices:['Jag litar på den första kontrollen om jag inte hör något motorljud bakifrån.', 'Jag kontrollerar trafiken och döda vinkeln igen eftersom läget kan ha ändrats.', 'Jag tittar bara framåt genom vindrutan eftersom bilen har stått stilla.'],
        explanation:'Trafiken har fortsatt att röra sig medan din bil stod stilla. Den sista kontrollen ska visa läget när du faktiskt kör ut.', driveGoal:curbGoal.sv},
      en:{prompt:'You checked traffic from a kerbside parking space, then waited a moment for a passenger. What do you do just before pulling out?',
        choices:['I trust my first check if I hear no engine behind me.', 'I check traffic and my blind spot again because the approach may have changed.', 'I check only through the windscreen because my car has not moved.'],
        explanation:'Other traffic has moved while you were stationary. Your final check needs to reflect conditions when you actually pull out.', driveGoal:curbGoal.en},
    },
    prompt:'Olet tarkistanut liikenteen pysäköintitaskussa. Odotat vielä matkustajaa hetken ennen lähtöä. Mitä teet havainnoille juuri ennen liikkeellelähtöä?',
    choices:[
      'Luotan ensihavaintoon, jos takaa ei kuulu moottorin ääntä.',
      'Tarkistan liikenteen ja katveen uudelleen, sillä lähestymistilanne on voinut muuttua.',
      'Tarkistan vain etulasin läpi, koska auto on pysynyt paikallaan.',
    ],
    correct:1, explanation:'Liikenne on liikkunut, vaikka oma autosi seisoi. Viimeisen havainnon pitää kuvata tilannetta silloin, kun siirrät autoa.',
  },
  {
    kind:'text', ...curb, id:'tasku-lahdon-suunta', section:'48 §',
    translations:{
      sv:{prompt:'Bilen står i en parkeringsficka till höger med fronten i färdriktningen. Gatan fortsätter rakt fram och du ska flytta åt vänster ut i trafiken. Hur visar du att du tänker köra ut?',
        choices:['Jag blinkar höger eftersom jag kör ut från höger kant.', 'Jag använder varningsblinkers tills jag har samma fart som kön.', 'Jag blinkar vänster innan jag börjar flytta ut i körfältet.'],
        explanation:'Andra trafikanter behöver veta åt vilket håll bilen ska röra sig. Även på en rak gata ska du ge tecken när du lämnar vägkanten.', driveGoal:curbGoal.sv},
      en:{prompt:'Your car is facing the direction of travel in a space at the right kerb. The street continues straight, and you will move left to join traffic. How do you signal your intention?',
        choices:['I signal right because I am leaving the right kerb.', 'I use hazard lights until I reach the speed of the queue.', 'I signal left before starting to move out into the lane.'],
        explanation:'Other road users need to know which way your car will move. A straight street still requires a signal when pulling away from the kerb.', driveGoal:curbGoal.en},
    },
    prompt:'Autosi on oikean reunan taskussa keula ajosuuntaan. Katu jatkuu suoraan, ja siirryt taskusta vasemmalle liikennevirtaan. Miten osoitat lähtöaikeesi?',
    choices:[
      'Oikealla vilkulla, koska lähden kadun oikeasta reunasta.',
      'Hätävilkuilla siihen asti, kunnes saavutan jonon nopeuden.',
      'Vasemmalla vilkulla jo ennen kuin lähden siirtymään ajokaistalle.',
    ],
    correct:2, explanation:'Muu liikenne tarvitsee tiedon siitä, mihin suuntaan autosi liikkuu. Tien suora linja ei poista merkinannon tarvetta reunasta lähdettäessä.',
  },
  {
    kind:'text', ...curb, id:'tasku-etupuskuri', section:'35 §',
    translations:{
      sv:{prompt:'En bil närmar sig i körfältet bredvid din parkeringsficka. Om du kör ut med fronten nu måste föraren bromsa kraftigt. Var är det lämpligt att vänta?',
        choices:['I fickan så att körfältet förblir fritt.', 'Med fronten halvvägs ute i körfältet så att föraren säkert ser min avsikt.', 'Snett i körfältet eftersom bakdelen fortfarande ryms i fickan.'],
        explanation:'Sidoförflyttningen påverkar den andra föraren redan när fronten kommer ut i färdvägen. Välj först en lucka där du hinner köra ut säkert.', driveGoal:curbGoal.sv},
      en:{prompt:'A car is approaching in the lane beside your parking space. If you push the nose of your car out now, the other driver will have to brake hard. Where should you wait?',
        choices:['In the space, leaving the other driver’s path clear.', 'With the nose halfway into the lane so the other driver sees my intention.', 'At an angle in the lane because the rear still fits in the space.'],
        explanation:'The sideways move affects the other driver as soon as the front enters their path. First choose a gap that lets you pull out safely.', driveGoal:curbGoal.en},
    },
    prompt:'Taskun vieressä kulkeva auto lähestyy. Jos työnnät nyt auton keulan kaistalle, se joutuu jarruttamaan voimakkaasti. Mikä on sopiva odotuspaikka?',
    choices:[
      'Taskussa niin, että kaistalla ajavan reitti säilyy vapaana.',
      'Keula puoliksi kaistalla, jotta toinen näkee varmasti lähtöaikeeni.',
      'Ajokaistalla vinossa, koska takaosa mahtuu vielä taskuun.',
    ],
    correct:0, explanation:'Sivuttaissiirtymä alkaa jo keulan tullessa toisen ajolinjalle. Valitse ensin väli, jossa ehdit lähteä turvallisesti.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-merkki', section:'liite 3.5, E30',
    translations:{
      sv:{prompt:'På märke E30 framför dig går två grenar ihop till en pil. Vad säger märket till dem som kör i de två körfälten i samma riktning?',
        choices:['Hela vänstra kön kör först.', 'Fordonen kör växelvis in i det fortsatta körfältet.', 'Alla i höger körfält måste alltid stanna vid märket.'],
        explanation:'Växelvis körning gäller där körfälten går samman enligt märket. Förarna i båda köerna kan då förutse i vilken ordning de ska köra.', driveGoal:zipGoal.sv},
      en:{prompt:'On sign E30 ahead, two branches join into a single arrow. What does the sign tell drivers in the two lanes travelling in the same direction?',
        choices:['The entire left queue goes first.', 'Vehicles take turns moving into the continuing lane.', 'Traffic in the right lane must always stop at the sign.'],
        explanation:'Alternating turns apply at the marked merge. This gives drivers in both queues a predictable order.', driveGoal:zipGoal.en},
    },
    prompt:'Edessä olevassa E30-merkissä kaksi haaraa yhtyy yhdeksi nuoleksi. Mitä merkki kertoo kahdella samaan suuntaan johtavalla kaistalla ajaville?',
    choices:[
      'Vasen jono ajaa kokonaan ensin.',
      'Ajoneuvot etenevät jatkuvalle kaistalle vuorotellen.',
      'Oikean kaistan liikenne on pysäytettävä aina merkin kohdalle.',
    ],
    correct:1, explanation:'Vuorottelu koskee juuri merkillä osoitettua yhdistymistä. Se antaa molemmista jonoista tuleville ennakoitavan etenemisjärjestyksen.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-edellisen-pera', section:'liite 3.5, E30',
    translations:{
      sv:{prompt:'Bilen framför dig i höger kö har just kört in i det gemensamma körfältet. Första bilen i vänster kö är redo att köra in bakom den. Du står näst i tur från höger. Vilken lucka väljer du?',
        choices:['Direkt bakom föregående bil från höger och före bilen från vänster.', 'Först bakom den allra sista bilen i hela vänstra kön.', 'Bakom första bilen från vänster när det finns en säker lucka.'],
        explanation:'När en bil från höger har kört är det vänstra köns tur. Anpassa farten i god tid så att det finns plats när din tur kommer.', driveGoal:zipGoal.sv},
      en:{prompt:'The previous car from the right queue has just moved into the continuing lane. The first car from the left is ready to follow it. You are next in the right queue. Which gap do you aim for?',
        choices:['Immediately behind the previous car from the right, ahead of the car from the left.', 'Only behind the very last car in the entire left queue.', 'Behind the first car from the left once the gap is safe.'],
        explanation:'After one car goes from the right, the next turn belongs to the left. Adjust your approach speed to leave space for your turn.', driveGoal:zipGoal.en},
    },
    prompt:'Oikean jonon edellinen auto on juuri siirtynyt yhdistyvälle kaistalle. Vasemman jonon ensimmäinen auto on sen takana valmiina etenemään. Olet oikean jonon seuraava kuljettaja. Mihin väliin sovitat autosi?',
    choices:[
      'Edellisen oikealta tulleen perään ennen vasemmalta tulevaa.',
      'Vasta koko vasemman jonon viimeisen auton taakse.',
      'Vasemman jonon ensimmäisen auton taakse, kun väli on turvallinen.',
    ],
    correct:2, explanation:'Kun yksi auto on edennyt oikealta, seuraava vuoro kuuluu vasemmalle. Sovita vauhti jo lähestyessä niin, että vuorosi kohdalle jää tilaa.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-liian-pieni-vali', section:'3 ja 20 § sekä liite 3.5, E30',
    translations:{
      sv:{prompt:'Det skulle vara din tur där körfälten går ihop, men bilen framför stannar och det finns inte plats för din bil. Vad gör du?',
        choices:['Jag saktar in eller stannar vid behov och väntar på tillräckligt utrymme.', 'Jag kör fram tätt intill den andra bilens bakre stötfångare så att kön hålls ihop.', 'Jag passerar den stillastående bilen på vägrenen för att behålla min tur.'],
        explanation:'Turordningen avgör vilken kö som kör men skapar inget bromsutrymme. Följ trafiken också efter sammanvävningen.', driveGoal:zipGoal.sv},
      en:{prompt:'It would be your turn at the merge, but the car ahead stops and there is no room for your vehicle. What do you do?',
        choices:['I slow or stop as needed and wait for enough space.', 'I take my turn and pull up close to the rear bumper so the queue stays together.', 'I pass the stopped car on the shoulder to keep my turn.'],
        explanation:'Taking turns organises the queues but does not create stopping space. Watch traffic beyond the merge too.', driveGoal:zipGoal.en},
    },
    prompt:'Yhdistymiskohdassa olisi vuorosi, mutta edessä ajava pysähtyy eikä autollesi jää tilaa. Miten toimit?',
    choices:[
      'Hidastan tai pysähdyn tarvittaessa ja odotan riittävää tilaa.',
      'Jatkan omalla vuorollani takapuskurin tuntumaan, jotta jono ei katkea.',
      'Ohitan pysähtyneen auton pientareen kautta säilyttääkseni vuoroni.',
    ],
    correct:0, explanation:'Vuorottelu järjestää jonot mutta ei lisää pysähtymistilaa. Seuraa myös yhdistymiskohdan jälkeen etenevää liikennettä.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-ennakointi', section:'4 ja 20 § sekä liite 3.5, E30',
    translations:{
      sv:{prompt:'Du kör i kö mot en plats där körfälten går ihop. Föraren bredvid behöver komma in framför dig. Hur skapar du plats utan att den som följer bakom måste tvärbromsa?',
        choices:['Jag håller luckan stängd fram till sammanvävningen och bromsar sedan.', 'Jag lättar på gasen i god tid och låter avståndet framåt växa.', 'Jag blinkar vänster för att visa att den andra föraren ska bromsa.'],
        explanation:'En liten fartändring tidigt låter luckan växa gradvis. Föraren bakom får också tid att anpassa sin fart.', driveGoal:zipGoal.sv},
      en:{prompt:'You are approaching a merge in a queue. The driver alongside needs a place ahead of you. How can you make room without forcing the driver behind to brake suddenly?',
        choices:['I keep the gap closed until the merge point and then brake.', 'I ease off the accelerator early and allow the gap ahead to grow.', 'I signal left to tell the driver beside me to brake.'],
        explanation:'A small speed adjustment made early opens the gap gradually. The driver behind also has time to adapt.', driveGoal:zipGoal.en},
    },
    prompt:'Ajat jonossa kohti kaistojen yhdistymistä. Vierellä ajava tarvitsee paikan edelläsi. Miten voit tehdä tilaa aiheuttamatta äkkijarrutusta takanasi?',
    choices:[
      'Pidän välin suljettuna yhdistymiskohtaan asti ja jarrutan sitten.',
      'Kevennän kaasua ajoissa ja annan etäisyyden edellä ajavaan kasvaa.',
      'Vilkutan vasemmalle merkiksi siitä, että vieressä ajavan pitäisi jarruttaa.',
    ],
    correct:1, explanation:'Pieni nopeuden muutos riittävän kaukana antaa välin kasvaa vähitellen. Myös takanasi ajava ehtii mukauttaa vauhtiaan.',
  },
  {
    kind:'text', ...left, id:'vetoketju-tavallinen-vaihto', section:'35 § sekä liite 3.5, E30',
    translations:{
      sv:{prompt:'I går övade du på sammanvävning vid märke E30. I dag kör du på en vanlig gata där båda körfälten fortsätter. Kan du räkna med att förarna turas om när du vill byta till kön bredvid?',
        choices:['Ja, om du byter för att kön är kortare.', 'Ja, om du har kört bredvid den andra bilen tillräckligt länge.', 'Nej. Vid ett vanligt körfältsbyte måste du själv kontrollera att du kan byta säkert.'],
        explanation:'E30 gäller den utmärkta sammanvävningen. Mellan två fortsatta körfält innebär din avsikt att byta inte att den andra föraren måste skapa en lucka.', driveGoal:leftGoal.sv},
      en:{prompt:'Yesterday you practised a merge marked with E30. Today you are on an ordinary street where both lanes continue. Can you expect alternating turns when you want to move into the adjacent queue?',
        choices:['Yes, if you are changing because that queue is shorter.', 'Yes, if you have driven beside the other car for long enough.', 'No. In an ordinary lane change you must check that you can move over safely.'],
        explanation:'E30 applies to a marked merge. When both lanes continue, wanting to change lanes does not oblige the driver alongside to open a gap.', driveGoal:leftGoal.en},
    },
    prompt:'Harjoittelit eilen E30-merkillä osoitettua yhdistymistä. Tänään ajat tavallisella kadulla, jonka molemmat kaistat jatkuvat. Voitko odottaa vuorottelua halutessasi viereiseen jonoon?',
    choices:[
      'Kyllä, jos vaihdon syynä on lyhyempi jono.',
      'Kyllä, jos olet ajanut rinnakkain toisen kanssa riittävän pitkään.',
      'Et. Tavallisessa kaistanvaihdossa sinun on itse varmistettava turvallinen siirtyminen.',
    ],
    correct:2, explanation:'E30 koskee merkittyä kaistojen yhdistymistä. Kahden jatkuvan kaistan välillä pelkkä vaihtoaikomus ei velvoita vieressä ajavaa avaamaan väliä.',
  },
  {
    kind:'text', ...narrow, id:'kapeikko-odotuspaikka', section:'30 §',
    translations:{
      sv:{prompt:'Parkerade bilar tar upp en del av din sida av gatan. En mötande bil är redan nära och två bilar ryms inte i bredd. Var väntar du?',
        choices:['Före den första parkerade bilen så att den mötande kan köra ut ur det smala avsnittet.', 'Bredvid den parkerade bilen så att jag ser bakom nästa bil.', 'Mitt i det smala avsnittet så att den mötande ser att jag väntar.'],
        explanation:'Hindret på din sida skulle tvinga dig in i den mötandes färdväg. Vänta där du lämnar utrymme även för den mötande bilen att komma ut.', driveGoal:narrowGoal.sv},
      en:{prompt:'Parked cars take up part of your side of the street. An oncoming car is already close, and two cars cannot pass side by side. Where do you wait?',
        choices:['Before the first parked car, leaving room for the oncoming car to clear the narrow section.', 'Beside the parked car so I can see behind the next one.', 'In the middle of the narrow section so the other driver knows I am waiting.'],
        explanation:'The obstruction on your side would force you into the oncoming driver’s path. Wait where the other vehicle has room to leave the narrow section.', driveGoal:narrowGoal.en},
    },
    prompt:'Pysäköidyt autot vievät osan omasta puolestasi. Vastaantulija on jo lähellä, eikä väliin mahdu kahta autoa rinnakkain. Mihin jätät oman autosi odottamaan?',
    choices:[
      'Ennen ensimmäistä pysäköityä autoa niin, että vastaantulija mahtuu ulos kapeikosta.',
      'Pysäköidyn auton rinnalle, jotta näen seuraavan auton taakse.',
      'Keskelle kapeikkoa, jotta vastaantulija tietää minun odottavan.',
    ],
    correct:0, explanation:'Oman puolen este pakottaisi sinut vastaantulijan ajolinjalle. Odota kohdassa, jossa myös vastaantulijan poistumisreitille jää tilaa.',
  },
  {
    kind:'text', ...narrow, id:'kapeikko-oven-tila', section:'3 ja 5 §',
    translations:{
      sv:{prompt:'När du passerar en rad parkerade bilar ser du en förare i den första bilen. Hur påverkar det din körning?',
        choices:['Jag kör alldeles intill bilen eftersom den står parkerad.', 'Jag lämnar plats i sidled för en dörr som kan öppnas och anpassar farten efter utrymmet.', 'Jag kör närmare så fort jag ser att sidospegeln är infälld.'],
        explanation:'Situationen runt en stillastående bil kan ändras. Utrymme i sidled och tillräckligt låg fart ger tid att reagera om en dörr eller en person rör sig.', driveGoal:narrowGoal.sv},
      en:{prompt:'As you pass a row of parked cars, you see a driver in the first one. How does this affect your path?',
        choices:['I drive very close to its side because the car is stationary.', 'I leave side clearance for a door that may open and adapt my speed to the available space.', 'I move closer as soon as I see its side mirror is folded in.'],
        explanation:'Conditions around a stationary car can change. Side clearance and a sufficiently low speed give you time to react to a moving door or person.', driveGoal:narrowGoal.en},
    },
    prompt:'Pysäköityjen autojen riviä sivuuttaessasi näet ensimmäisessä autossa kuljettajan. Miten tämä vaikuttaa ajolinjaasi?',
    choices:[
      'Ajan aivan kyljen vierestä, koska pysäköity auto pysyy paikallaan.',
      'Varaan sivutilaa mahdollisesti avautuvalle ovelle ja sovitan nopeuden käytettävissä olevaan tilaan.',
      'Siirryn lähemmäs heti, kun näen sivupeilin olevan käännettynä sisään.',
    ],
    correct:1, explanation:'Myös paikallaan olevan auton ympäristö voi muuttua. Sivutila ja riittävän pieni nopeus antavat aikaa reagoida oven tai ihmisen liikkeeseen.',
  },
  {
    kind:'text', ...narrow, id:'kapeikko-paluu', section:'35 ja 48 §',
    translations:{
      sv:{prompt:'Du passerar den sista bilen i en parkerad rad. Dess front är fortfarande i höjd med din högra sidoruta. När kan du gå tillbaka till höger?',
        choices:['När ratten i min bil har passerat den parkerade bilens front.', 'Så fort jag har gett tecken åt höger.', 'När det finns plats för hela bilen och jag har kontrollerat höger sida och gett tecken.'],
        explanation:'Bakhjulen och bilens bakre hörn följer en annan linje än fronten. Börja gå tillbaka först när också bakdelen har utrymme.', driveGoal:narrowGoal.sv},
      en:{prompt:'You are passing the last car in a parked row. Its nose is still level with your right side window. When can you move back to the right?',
        choices:['When my steering wheel has passed the parked car’s nose.', 'As soon as I have signalled right.', 'When there is room for my whole car and I have checked the right side and signalled.'],
        explanation:'The rear wheels and rear corner follow a different path from the nose. Start moving back only when the rear has clearance too.', driveGoal:narrowGoal.en},
    },
    prompt:'Olet sivuuttamassa autorivin viimeistä autoa. Sen keula näkyy vielä oikean sivuikkunasi kohdalla. Milloin voit palata takaisin oikealle?',
    choices:[
      'Kun ohjauspyöräsi on ohittanut pysäköidyn auton keulan.',
      'Heti, kun olet näyttänyt oikeaa vilkkua.',
      'Kun koko autosi mahtuu palaamaan ja olet tarkistanut oikean puolen sekä näyttänyt merkin.',
    ],
    correct:2, explanation:'Takapyörät ja auton takakulma kulkevat eri linjaa kuin keula. Aloita paluu vasta, kun myös auton takaosalle on tilaa.',
  },
  {
    kind:'text', ...priority, id:'kapeikko-b3-merkitys', section:'liite 3.2, B3',
    translations:{
      sv:{prompt:'Vid början av ett smalt vägavsnitt ser du ett blått B3-märke med vit pil i din riktning. En mötande bil saktar in vid en väntplats. Vad anger märket?',
        choices:['Mötande trafik har väjningsplikt på det här vägavsnittet.', 'Gatan är enkelriktad från och med märket.', 'Trafik i min riktning får också använda gångbanan vid avsmalningen.'],
        explanation:'B3 anger vem som har företräde vid möte på den utmärkta platsen. Kontrollera ändå att den andra föraren faktiskt lämnar plats.', driveGoal:priorityGoal.sv},
      en:{prompt:'At the start of a narrow section you see a blue B3 sign with a white arrow for your direction. An oncoming car slows at a waiting place. What does the sign indicate?',
        choices:['Oncoming traffic has been assigned the duty to give way at this section.', 'The street becomes one-way from here.', 'Traffic in my direction may also use the pavement here.'],
        explanation:'B3 governs priority when opposing traffic meets at the marked location. Make sure the other driver actually leaves room.', driveGoal:priorityGoal.en},
    },
    prompt:'Kapeikon alussa sinulla on sininen B3-merkki, jossa oman suunnan nuoli on valkoinen. Vastakkaisella puolella auto hidastaa odotuspaikkaan. Mitä merkki kertoo?',
    choices:[
      'Vastasuunnalle on määrätty väistämisvelvollisuus tässä kohtaamispaikassa.',
      'Katu on tästä eteenpäin yksisuuntainen.',
      'Oma suunta saa käyttää myös jalkakäytävää kapeikon kohdalla.',
    ],
    correct:0, explanation:'B3 liittyy vastakkaisten ajosuuntien kohtaamiseen määrätyssä tienkohdassa. Varmista vielä, että toinen tosiasiallisesti jättää kulkutilan.',
  },
  {
    kind:'text', ...priority, id:'kapeikko-b3-varattu', section:'3 § ja liite 3.2, B3',
    translations:{
      sv:{prompt:'Du har företräde på ett smalt vägavsnitt, men en mötande bil är redan halvvägs genom det. Ni ryms inte i bredd. Vad gör du innan du kör in?',
        choices:['Jag kör sakta mot den mötande bilen för att få den att backa ut.', 'Jag ger den mötande bilen plats att köra ut och kör sedan in när avsnittet är fritt.', 'Jag kör till mitten och stannar för att visa att den andra föraren har väjningsplikt.'],
        explanation:'Märket anger turordningen. Förvärra inte en redan farlig situation genom att köra in där den andra föraren inte kan väja säkert.', driveGoal:priorityGoal.sv},
      en:{prompt:'You have priority at a narrow section, but an oncoming car is already halfway through it. The vehicles cannot pass each other. What do you do before entering?',
        choices:['I drive slowly towards the oncoming car to make it reverse out.', 'I leave room for the oncoming car to clear the section and enter once it is free.', 'I drive to the middle and stop to make the other driver’s duty to yield clear.'],
        explanation:'The sign sets the order of passage. Avoid worsening a hazard by entering a space where the other driver cannot safely give way.', driveGoal:priorityGoal.en},
    },
    prompt:'Sinulla on etuajo-oikeus kapeikossa, mutta vastaantulija on jo sen puolivälissä. Ajoneuvot eivät mahdu kohtaamaan. Mitä teet ennen kapeikkoa?',
    choices:[
      'Etenen hitaasti vastaantulijaa kohti, jotta se peruuttaa pois.',
      'Jätän vastaantulijalle tilaa poistua ja ajan sitten vapaaseen kapeikkoon.',
      'Ajan keskelle ja pysähdyn, jotta vastasuunnan väistämisvelvollisuus tulee selväksi.',
    ],
    correct:1, explanation:'Merkki kertoo ajovuorosta. Jo syntynyttä vaaratilannetta ei saa pahentaa ajamalla tilaan, josta toinen ei voi turvallisesti väistää.',
  },
  {
    kind:'text', ...yieldSign, id:'kapeikko-b4-tyhja', section:'liite 3.2, B4',
    translations:{
      sv:{prompt:'Ett runt B4-märke anger att du ska väja för mötande trafik. Du ser hela det smala vägavsnittet och båda tillfarterna. Ingen kommer emot. Hur gör du?',
        choices:['Jag stannar alltid exakt vid märket.', 'Jag väntar tills minst en bil från andra hållet har passerat.', 'Jag kontrollerar att vägen är fri och kör in med lämplig fart.'],
        explanation:'Märket anger turordningen vid möte. När du är ensam och ser att vägen är fri kräver B4 i sig inget stopp.', driveGoal:yieldSignGoal.sv},
      en:{prompt:'A circular B4 sign requires you to give way to oncoming traffic. You can see the entire narrow section and both approaches. No one is coming the other way. What do you do?',
        choices:['I always stop exactly at the sign.', 'I wait until at least one vehicle from the other direction has taken a turn.', 'I confirm the way is clear and enter at a suitable speed.'],
        explanation:'The sign sets the order when vehicles meet. If you are alone and can see the clear road, B4 alone does not require a stop.', driveGoal:yieldSignGoal.en},
    },
    prompt:'Pyöreä B4-merkki velvoittaa väistämään vastaantulijoita. Näet koko kapeikon ja kummankin lähestymissuunnan. Vastaan ei ole tulossa ketään. Miten toimit?',
    choices:[
      'Pysähdyn aina täsmälleen merkin kohdalle.',
      'Odotan, kunnes vähintään yksi vastakkaisen suunnan auto on käyttänyt vuoronsa.',
      'Varmistan vapaan kulun ja etenen kapeikkoon sopivalla nopeudella.',
    ],
    correct:2, explanation:'Merkki määrää ajovuoron kohtaamistilanteessa. Kun ajat yksin ja näet vapaan tien, pakollista pysähdystä ei synny pelkän B4-merkin vuoksi.',
  },
]
