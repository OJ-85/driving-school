import type { TheoryQuestion } from './theory'

const drive = {
  driveId:'koivula-emergency-crossing',
  driveGoal:'Paikanna ambulanssi ja anna sen ylittää Koivukatu joutumatta jarruttamaan.',
}
const behind = {
  driveId:'koivula-emergency-behind',
  driveGoal:'Paikanna takaa tuleva ambulanssi peilistä ja tee sille tilaa turvallisella kaistanvaihdolla.',
}
const driveGoal = {
  sv:'Lokalisera ambulansen och låt den korsa Koivukatu utan att behöva bromsa.',
  en:'Locate the ambulance and let it cross Koivukatu without having to brake.',
}
const behindGoal = {
  sv:'Hitta ambulansen bakom dig i spegeln och ge den plats genom ett säkert körfältsbyte.',
  en:'Locate the approaching ambulance in your mirror and make room with a safe lane change.',
}
const reading = {
  title:'Liikenneturva · Hälytysajoneuvon kohtaaminen',
  url:'https://www.liikenneturva.fi/ajankohtaista/hatavilkun-kaytto/',
}

export const emergencyQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    ...drive, kind:'text', id:'halytys-vasemmalta', section:'10 §',
    translations:{
      sv:{
        prompt:'Du närmar dig en likvärdig korsning. Från vänster kommer en ambulans med både blåljus och siren. Vem väntar?',
        choices:[
          'Jag väntar så att ambulansen får fri passage.',
          'Ambulansen väntar eftersom jag kommer från höger.',
          'Den förare som först når korsningen får köra först.',
        ],
        explanation:'Ett utryckningsfordon som använder både siren och blåljus ska få fri passage oavsett från vilket håll det kommer.', driveGoal:driveGoal.sv,
      },
      en:{
        prompt:'You approach an equal-priority junction. An ambulance comes from the left with its blue lights and siren on. Who waits?',
        choices:[
          'I wait so the ambulance has a clear path.',
          'The ambulance waits because I am on its right.',
          'Whichever driver reaches the junction first goes first.',
        ],
        explanation:'Give an emergency vehicle using both its siren and blue lights a clear path whichever direction it comes from.', driveGoal:driveGoal.en,
      },
    },
    prompt:'Lähestyt tasa-arvoista risteystä. Vasemmalta tulee ambulanssi sinivalot ja sireeni päällä. Kumpi odottaa?',
    choices:['Minä odotan niin, että ambulanssi pääsee esteettä läpi.','Ambulanssi odottaa, koska tulen sen oikealta puolelta.','Ensin risteyksen reunaan saapuva kuljettaja saa mennä ensin.'],
    correct:0, explanation:'Hälytysääntä ja sinivaloja käyttävälle ajoneuvolle annetaan esteetön kulku siitä riippumatta, kummalta puolelta se tulee.',
  },
  {
    ...drive, kind:'text', id:'halytys-suunta', section:'4 ja 10 §',
    translations:{
      sv:{
        prompt:'Du hör en siren mellan husen men ser inte utryckningsfordonet. Du närmar dig en korsning. Vad gör du först?',
        choices:[
          'Jag utgår från ljudstyrkan och antar att fordonet är bakom mig.',
          'Jag kör ut mitt i korsningen för att få bättre sikt.',
          'Jag saktar ner, kontrollerar speglarna och sidogatorna och håller korsningen fri.',
        ],
        explanation:'Sirenen varnar för ett fordon som närmar sig. Ta dig tid att lokalisera det och bedöma dess väg innan du kör ut där era vägar kan korsas.', driveGoal:driveGoal.sv,
      },
      en:{
        prompt:'You hear a siren between the buildings but cannot see the emergency vehicle. You are approaching a junction. What do you do first?',
        choices:[
          'I assume from the volume that the vehicle is behind me.',
          'I drive into the middle of the junction for a better view.',
          'I slow down, check my mirrors and the side streets, and keep the junction clear.',
        ],
        explanation:'The siren warns you that a vehicle is approaching. Give yourself time to locate it and work out where it is going before you enter a possible crossing path.', driveGoal:driveGoal.en,
      },
    },
    prompt:'Kuulet sireenin talojen välistä, mutta et näe hälytysajoneuvoa. Olet tulossa risteykseen. Mitä teet ensin?',
    choices:['Päätän äänen voimakkuudesta, että ajoneuvo ajaa takanani.','Ajan risteyksen keskelle saadakseni paremman näkyvyyden.','Hidastan, tarkistan peilit ja sivukadut ja pidän risteyksen vapaana.'],
    correct:2, explanation:'Sireeni kertoo lähestyvästä ajoneuvosta. Varaa aikaa suunnan ja ajoreitin selvittämiseen ennen kuin ajat mahdolliselle risteävälle reitille.',
  },
  {
    ...drive, kind:'text', id:'halytys-vihrea', section:'10 ja 184 §',
    translations:{
      sv:{
        prompt:'Du har grönt ljus. På tvärgatan närmar sig en brandbil med blåljus och siren trots att den har rött. Vad gör du?',
        choices:[
          'Jag kör över eftersom det röda ljuset garanterar att brandbilen stannar.',
          'Jag håller korsningen fri och släpper fram brandbilen.',
          'Jag kör fram till kanten av det korsande körfältet på grönt och väntar där.',
        ],
        explanation:'Ett räddningsuppdrag kan kräva att brandbilen passerar rött ljus med särskild försiktighet. Även när du har grönt måste du ge utryckningsfordonet fri passage.', driveGoal:driveGoal.sv,
      },
      en:{
        prompt:'Your light is green. A fire engine on the cross street approaches with blue lights and siren, although its light is red. What do you do?',
        choices:[
          'I cross because the red light guarantees the fire engine will stop.',
          'I keep the junction clear and let the fire engine through.',
          'I use my green light to drive up to the edge of the crossing lane and wait there.',
        ],
        explanation:'A rescue operation may require the fire engine to pass a red light with particular care. You still have to give it a clear path when your own signal is green.', driveGoal:driveGoal.en,
      },
    },
    prompt:'Sinulle palaa vihreä valo. Poikkikadulla lähestyvä paloauto käyttää sinivaloja ja sireeniä, vaikka sen tulosuunnassa palaa punainen. Miten toimit?',
    choices:['Ylitän risteyksen, sillä punainen takaa paloauton pysähtymisen.','Jätän risteyksen vapaaksi ja annan paloauton kulkea.','Ajan vihreällä poikittaisen kaistan reunaan ja odotan siinä.'],
    correct:1, explanation:'Pelastustehtävä voi edellyttää punaisen valon ohittamista erityistä varovaisuutta noudattaen. Oma vihreä valosi ei poista velvollisuutta antaa hälytysajoneuvolle tilaa.',
  },
  {
    ...behind, kind:'text', id:'halytys-suuntamerkki', section:'10 ja 48 §', reading,
    translations:{
      sv:{
        prompt:'En ambulans närmar sig bakifrån under utryckning. Du kan ge den plats genom att säkert svänga höger in på en sidogata. Hur visar du vad du tänker göra?',
        choices:[
          'Jag blinkar höger i god tid.',
          'Jag använder varningsblinkers under hela svängen.',
          'Jag blinkar vänster för att uppmana ambulansen att köra om.',
        ],
        explanation:'Höger körriktningsvisare visar vart du tänker köra. Kontrollera också trafiken till höger innan du svänger.', driveGoal:behindGoal.sv,
      },
      en:{
        prompt:'An ambulance on an emergency call approaches from behind. You can make room by safely turning right into a side street. How do you signal your intention?',
        choices:[
          'I indicate right in good time.',
          'I use the hazard lights throughout the turn.',
          'I indicate left to invite the ambulance to overtake.',
        ],
        explanation:'Your right indicator tells the driver behind where you intend to move. Check for road users on your right before turning.', driveGoal:behindGoal.en,
      },
    },
    prompt:'Ambulanssi lähestyy takaasi hälytysajossa. Voit tehdä sille tilaa kääntymällä turvallisesti oikealle sivutielle. Miten kerrot aikeestasi?',
    choices:['Näytän oikeaa suuntamerkkiä hyvissä ajoin.','Pidän molemmat vilkut päällä koko käännöksen ajan.','Näytän vasenta suuntamerkkiä ohituskehotuksena.'],
    correct:0, explanation:'Oikea suuntamerkki kertoo takana ajavalle, minne olet siirtymässä. Tarkista ennen käännöstä myös oikealla liikkuvat.',
  },
  {
    ...behind, kind:'text', id:'halytys-hatavaroitus', section:'51 §', reading,
    translations:{
      sv:{
        prompt:'Du kör i kö. Ett utryckningsfordon närmar sig bakifrån och kön saktar plötsligt ner. Får du varna för den omedelbara faran med varningsblinkers medan bilen rullar?',
        choices:[
          'Bara om motorn stannar.',
          'Ja, när jag varnar andra trafikanter för en omedelbar fara.',
          'Först när bilen står helt stilla.',
        ],
        explanation:'Även ett fordon i rörelse får använda varningsblinkers för att varna för omedelbar fara. Håll samtidigt tillräckligt avstånd till bilen framför.', driveGoal:behindGoal.sv,
      },
      en:{
        prompt:'You are in a queue. An emergency vehicle approaches from behind and the queue slows suddenly. May you use the hazard lights to warn of immediate danger while your car is still moving?',
        choices:[
          'Only if the engine stalls.',
          'Yes, to warn other road users of immediate danger.',
          'Only once the car has come to a complete stop.',
        ],
        explanation:'A moving car may use its hazard lights to warn of immediate danger. Keep a safe gap to the vehicle ahead as well.', driveGoal:behindGoal.en,
      },
    },
    prompt:'Ajat jonossa. Takaa lähestyy hälytysajoneuvo ja jono hidastuu yllättäen. Saatko varoittaa välittömästä vaarasta hätävilkuilla autosi vielä liikkuessa?',
    choices:['Vain jos moottori sammuu.','Saan, kun varoitan muita tienkäyttäjiä välittömästä vaarasta.','Vasta sitten, kun auto on täysin pysähtynyt.'],
    correct:1, explanation:'Myös liikkuvan auton hätävilkkuja saa käyttää välittömästä vaarasta varoittamiseen. Pidä samalla riittävä väli edellä ajavaan.',
  },
  {
    ...drive, kind:'text', id:'halytys-ryhma', section:'4 ja 10 §',
    translations:{
      sv:{
        prompt:'Du har lämnat plats åt en polisbil med blåljus och siren. Du hör ytterligare en siren från samma håll. När kör du vidare?',
        choices:[
          'Genast efter den första bilen medan luckan är öppen.',
          'Alltid exakt fem sekunder efter den första bilen.',
          'När jag också har kontrollerat var nästa fordon kommer ifrån och kan köra vidare säkert.',
        ],
        explanation:'Flera fordon kan vara på väg till samma uppdrag. Bedöm även nästa fordons färdväg innan du kör ut i trafiken igen.', driveGoal:driveGoal.sv,
      },
      en:{
        prompt:'You have made room for a police car using blue lights and siren. You hear another siren from the same direction. When do you move off again?',
        choices:[
          'Immediately behind the first car while the gap is still open.',
          'Always exactly five seconds after the first car.',
          'Once I have also checked where the next vehicle is coming from and can move off safely.',
        ],
        explanation:'Several vehicles may be responding to the same call. Assess the next vehicle’s path before rejoining traffic.', driveGoal:driveGoal.en,
      },
    },
    prompt:'Olet antanut sinivaloja ja sireeniä käyttävälle poliisiautolle tilaa. Kuulet toisen sireenin samasta suunnasta. Milloin lähdet taas liikkeelle?',
    choices:['Heti ensimmäisen auton perässä, kun väli on vielä vapaa.','Aina tasan viisi sekuntia ensimmäisen auton jälkeen.','Kun olen tarkistanut myös seuraavan ajoneuvon suunnan ja voin lähteä turvallisesti.'],
    correct:2, explanation:'Samalle tehtävälle voi tulla useita ajoneuvoja. Arvioi seuraavankin ajoneuvon reitti ennen kuin siirryt takaisin liikenteeseen.',
  },
  {
    ...behind, kind:'text', id:'halytys-pysahdyspaikka', section:'5 ja 10 §', reading,
    translations:{
      sv:{
        prompt:'I spegeln ser du en ambulans under utryckning. Om du bromsar nu blir bilen stående mitt i en smal underfart. Det finns ledigt utrymme längre fram. Hur lämnar du plats?',
        choices:[
          'Jag anpassar farten och flyttar mig förutsägbart åt sidan där ambulansen har plats att passera.',
          'Jag stannar genast där underfarten är som smalast.',
          'Jag accelererar tills ambulansen inte längre syns i spegeln.',
        ],
        explanation:'Välj en plats där ambulansen kommer fram. En plötslig inbromsning kan utsätta dem bakom för fara, och ett stopp i den smala passagen kan blockera vägen.', driveGoal:behindGoal.sv,
      },
      en:{
        prompt:'You see an ambulance responding to a call in your mirror. Braking now would leave your car in the middle of a narrow underpass. There is clear space ahead. How do you make room?',
        choices:[
          'I adjust my speed and move aside predictably where there is room for the ambulance to pass.',
          'I stop immediately at the narrowest part of the underpass.',
          'I accelerate until I can no longer see the ambulance in the mirror.',
        ],
        explanation:'Choose a place that leaves the ambulance a clear path. Sudden braking can endanger traffic behind, and stopping at the narrow point can block the road.', driveGoal:behindGoal.en,
      },
    },
    prompt:'Näet peilissä hälytysajossa olevan ambulanssin. Jarrutus juuri nyt jättäisi autosi keskelle kapeaa alikulkua. Edessä on vapaata tilaa. Miten teet tilaa?',
    choices:['Sovitan nopeuden ja siirryn ennakoitavasti sivuun kohdassa, jossa ohittamiseen jää tilaa.','Pysähdyn heti alikulun kapeimpaan kohtaan.','Kiihdytän, kunnes ambulanssi ei enää näy peilissä.'],
    correct:0, explanation:'Valitse paikka, jossa ambulanssin reitti jää avoimeksi. Äkillinen jarrutus voi vaarantaa takana tulevat ja pysähtyminen kavennukseen voi tukkia tien.',
  },
  {
    ...drive, kind:'text', id:'halytys-suojatie', section:'3, 10 ja 27 §',
    translations:{
      sv:{
        prompt:'Du håller på att ge plats åt en ambulans under utryckning. Ett barn går över ett övergångsställe på sidogatan. Hur anpassar du din manöver?',
        choices:[
          'Jag styr framför barnet så att ambulansen genast kommer förbi.',
          'Jag låter barnet passera obehindrat och ger ambulansen plats på ett säkert sätt.',
          'Jag tutar och räknar med att barnet stannar.',
        ],
        explanation:'Ta hänsyn till andra trafikanters säkerhet också när du lämnar plats. Håll barnet på övergångsstället i sikte och lämna tillräckligt utrymme.', driveGoal:driveGoal.sv,
      },
      en:{
        prompt:'You are making room for an ambulance on an emergency call. A child is crossing at the pedestrian crossing on the side street. How do you adapt your manoeuvre?',
        choices:[
          'I steer in front of the child so the ambulance can pass immediately.',
          'I give the child a clear path and make room for the ambulance safely.',
          'I sound the horn and assume the child will stop.',
        ],
        explanation:'Take other road users’ safety into account when making room. Keep the child on the crossing in view and leave them space.', driveGoal:driveGoal.en,
      },
    },
    prompt:'Olet tekemässä tilaa hälytysajossa olevalle ambulanssille. Sivukadun suojatietä ylittää lapsi. Miten sovitat väistösi tilanteeseen?',
    choices:['Ohjaan lapsen edestä, jotta ambulanssi pääsee heti ohi.','Jätän lapselle esteettömän kulun ja teen ambulanssille tilaa turvallisesti.','Soitan äänimerkkiä ja oletan lapsen pysähtyvän.'],
    correct:1, explanation:'Muiden tienkäyttäjien turvallisuus on otettava huomioon myös väistössä. Pidä suojatiellä oleva lapsi näkyvissä ja jätä hänelle tilaa.',
  },
]
