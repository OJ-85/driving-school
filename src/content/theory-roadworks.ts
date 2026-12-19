import type { TheoryQuestion } from './theory'

const work = {
  driveId:'koivula-roadworks-controller',
  driveGoal:'Lähesty Siltatien ohjaajaa niin, että ehdit havaita merkin ja pysähtyä. Seuraa ajoluvan jälkeen avointa kaistaa.',
  reading:{title:'Liikenneturva · Tietyömaat haastavat liikennettä',url:'https://www.liikenneturva.fi/ajankohtaista/tietyomaat-haastavat-liikennetta/'},
}
const detour = {
  driveId:'koivula-detour-koskela',
  driveGoal:'Seuraa Koskelan opastusta liittymä kerrallaan. Valmistele käännökset ajoissa ja palaa Järvitielle suljetun sillan jälkeen.',
}

const workGoal = {
  sv:'Närma dig trafikdirigeraren på Siltatie så att du hinner uppfatta tecknet och stanna. Följ det öppna körfältet när du får köra.',
  en:'Approach the controller on Siltatie at a speed that lets you see the signal and stop. Follow the open lane once you are cleared to go.',
}
const detourGoal = {
  sv:'Följ skyltningen mot Koskela en korsning i taget. Förbered svängarna i god tid och återvänd till Järvitie efter den stängda bron.',
  en:'Follow the signs for Koskela one junction at a time. Prepare for each turn early and rejoin Järvitie beyond the closed bridge.',
}

export const roadworksQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...work, id:'tyomaa-ennakkovaroitus', section:'4 ja 5 § sekä liite 3.1, A11',
    translations:{
      sv:{
        prompt:'Du ser ett varningsmärke för vägarbete före ett backkrön. Körfältet är ännu oförändrat där du kör. Vad behöver du vara beredd på redan före krönet?',
        choices:[
          'Ett hinder eller slutet på en kö som fortfarande är skymd.',
          'Att det mötande körfältet från och med märket bara används i min färdriktning.',
          'Att den tidigare hastighetsgränsen upphör vid varningsmärket.',
        ],
        explanation:'Varningen ger dig tid att anpassa körningen. En stillastående kö kan vara skymd bakom krönet redan före själva arbetsplatsen.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'You see a roadworks warning sign before the crest of a hill. Your lane is still unchanged. What should you be ready for before the crest?',
        choices:[
          'An obstruction or the back of a queue that may still be hidden from view.',
          'The opposing lane being reserved for my direction of travel from the sign onwards.',
          'The previous speed limit ending at the warning sign.',
        ],
        explanation:'The warning gives you time to adjust your driving. The crest could hide stationary traffic even before the work area itself.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Näet tietyön varoitusmerkin ennen mäenharjaa. Kaista on kohdallasi vielä ennallaan. Mihin varaudut jo ennen harjaa?',
    choices:[
      'Työstä johtuvaan esteeseen tai jonon päähän, joka voi olla vielä näkymättömissä.',
      'Siihen, että vastakkaista kaistaa käytetään tästä merkistä alkaen vain sinun ajosuuntaasi.',
      'Siihen, että aiempi nopeusrajoitus päättyy varoitusmerkkiin.',
    ],
    correct:0, explanation:'Varoitus antaa aikaa sovittaa ajaminen tulevaan vaarakohtaan. Katveessa voi olla pysähtynyt jono jo ennen varsinaista työaluetta.',
  },
  {
    kind:'text', ...work, id:'tyomaa-iltarajoitus', section:'8 ja 82 § sekä liite 3.3, C32',
    translations:{
      sv:{
        prompt:'Du kör genom ett vägarbete på kvällen. Maskinerna är avstängda, men ett 30-märke står kvar utan någon tilläggsskylt som begränsar tiden. Vilken hastighetsgräns gäller?',
        choices:[
          'Vägens vanliga gräns på 50 km/h så snart den sista maskinen stängs av.',
          'Den skyltade gränsen på 30 km/h även nu.',
          '30 km/h bara om jag ser någon i arbetskläder på körbanan.',
        ],
        explanation:'Ingen tilläggsskylt begränsar tiden. Hastighetsgränsen 30 km/h gäller också på kvällen när maskinerna står stilla.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'You drive through roadworks in the evening. The machinery is switched off, but a 30 km/h sign is still in place with no plate limiting its hours. Which limit applies?',
        choices:[
          'The usual 50 km/h as soon as the last machine shuts down.',
          'The posted 30 km/h limit, even at this time.',
          '30 km/h only if I see a worker on the carriageway.',
        ],
        explanation:'There is no supplementary plate limiting the hours. The 30 km/h limit still applies in the evening when the machinery is idle.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Ajat illalla työmaan läpi. Työkoneet on sammutettu, mutta tien reunassa on edelleen 30 km/h:n merkki ilman voimassaoloa rajaavaa lisäkilpeä. Mitä nopeusrajoitusta noudatat?',
    choices:[
      'Tien tavallista 50 km/h:n rajoitusta heti, kun viimeinen kone sammuu.',
      'Merkin osoittamaa 30 km/h:n rajoitusta myös tähän aikaan.',
      '30 km/h vain, jos näen työvaatteissa olevan henkilön ajoradalla.',
    ],
    correct:1, explanation:'Merkin alla ei ole voimassaoloaikaa rajaavaa lisäkilpeä. Rajoitus on 30 km/h myös illalla, vaikka koneet ovat pysähdyksissä.',
  },
  {
    kind:'text', ...work, id:'tyomaa-polypilvi', section:'5 §',
    translations:{
      sv:{
        prompt:'Gränsen vid ett vägarbete är 30 km/h. Damm skymmer en del av körvägen mellan konerna. Hur väljer du fart?',
        choices:[
          'Jag håller exakt 30 km/h så att de som kör bakom vet min fart.',
          'Jag håller samma fart som bilen framför så länge jag ser bakljusen.',
          'Jag saktar ner så att jag kan stanna på den fria sträcka jag kan se.',
        ],
        explanation:'Sikten kan kräva en betydligt lägre fart än den skyltade. Om du inte längre ser en säker väg framåt behöver du ändra hur du kör.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'The roadworks limit is 30 km/h. Dust hides part of the path between the cones. How do you choose your speed?',
        choices:[
          'I keep to exactly 30 km/h so that drivers behind know my speed.',
          'I match the vehicle ahead as long as I can see its tail lights.',
          'I slow enough to stop within the clear stretch I can see.',
        ],
        explanation:'The visible clear distance may call for a speed well below the limit. If you lose sight of a safe path, you cannot continue as before.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Työmaan rajoitus on 30 km/h. Pöly peittää näkyvistä osan kartioiden välisestä ajourasta. Millä perusteella valitset vauhdin?',
    choices:[
      'Pidän tasan 30 km/h, jotta takana ajavat tietävät nopeuteni.',
      'Säilytän edellä ajavan vauhdin niin kauan kuin näen sen takavalot.',
      'Hidastan niin, että pystyn pysähtymään näkyvällä vapaalla osuudella.',
    ],
    correct:2, explanation:'Näkyvä vapaa matka voi edellyttää huomattavasti rajoitusta pienempää nopeutta. Jos turvallista ajolinjaa ei enää näe, ajoa ei voi jatkaa entiseen tapaan.',
  },
  {
    kind:'text', ...work, id:'tyomaa-kuorma-auton-takana', section:'4 ja 20 §',
    translations:{
      sv:{
        prompt:'En lastbil framför dig skymmer trafikdirigeraren. Vad gör det lättare att upptäcka ett stopptecken och hinna reagera om kön stannar?',
        choices:[
          'Jag ökar avståndet till lastbilen och håller själv uppsikt över dirigerarens tecken.',
          'Jag kör tätt bakom lastbilen för att säkert komma med när den får köra.',
          'Jag kör delvis ut i det mötande körfältet för att se dirigeraren.',
        ],
        explanation:'Avståndet ger dig tid att stanna om lastbilen bromsar. Med en större lucka kan du också få syn på dirigeraren och arbetsområdets gränser tidigare.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'A lorry ahead blocks your view of the traffic controller. What makes it easier to see a stop signal and respond if the queue stops?',
        choices:[
          'I leave a larger gap behind the lorry and watch for the controller’s signal myself.',
          'I stay close to the lorry so we get through on the same turn.',
          'I move partly into the opposing lane to see the controller.',
        ],
        explanation:'A gap gives you time to stop if the lorry brakes. It can also reveal the controller and the edges of the work area earlier.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Edellä ajava kuorma-auto peittää näkymän liikenteenohjaajaan. Mikä parantaa mahdollisuuttasi havaita pysäytysmerkki ja reagoida jonon liikkeisiin?',
    choices:[
      'Kasvatan etäisyyttä kuorma-autoon ja seuraan ohjaajan merkkiä itse.',
      'Siirryn aivan kuorma-auton perään, jotta pääsemme varmasti samalla vuorolla.',
      'Ajan osittain vastaantulijoiden kaistalle nähdäkseni ohjaajan.',
    ],
    correct:0, explanation:'Väli antaa aikaa pysähtyä, jos kuorma-auto jarruttaa. Kauempaa myös ohjaaja ja työalueen rajat voivat tulla näkyviin aikaisemmin.',
  },
  {
    kind:'text', ...work, id:'tyomaa-ajovuoron-vaihto', section:'8 ja 65 § sekä liite 3.3, C1',
    translations:{
      sv:{
        prompt:'Bilarna framför dig fick köra in på arbetsområdet. Innan du når trafikdirigeraren vänder hen stoppmärket mot dig. Vad gör du?',
        choices:[
          'Jag följer den sista bilen om avståndet är mindre än en billängd.',
          'Jag stannar före dirigeraren och väntar tills min riktning får köra igen.',
          'Jag kör fram i höjd med dirigeraren och stannar först vid schaktet.',
        ],
        explanation:'När trafikdirigeraren vänder märket C1 mot dig måste du stanna. Vänta på klartecken för din riktning även om bilen framför fick köra.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'The cars ahead were allowed into the works. Before you reach the controller, they turn the stop sign towards you. What do you do?',
        choices:[
          'I follow the last car if the gap is less than a car length.',
          'I stop before the controller and wait until my direction is allowed through again.',
          'I pull level with the controller and stop only when I reach the excavation.',
        ],
        explanation:'When the controller turns the C1 sign towards you, you must stop. Wait for the signal to proceed in your direction even if the car ahead went through.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Jonon edelliset autot pääsivät työmaalle. Ennen kuin saavut ohjaajan kohdalle, hän kääntää pysäytysmerkin sinua kohti. Miten toimit?',
    choices:[
      'Seuraan viimeistä autoa, jos väli siihen on alle auton mitta.',
      'Pysähdyn ennen ohjaajaa ja odotan oman suuntani seuraavaa ajolupaa.',
      'Ajan ohjaajan rinnalle ja pysähdyn vasta kaivannon kohdalla.',
    ],
    correct:1, explanation:'Kun liikenteenohjaaja kääntää C1-merkin sinua kohti, sinun on pysähdyttävä. Odota oman suuntasi ajolupaa, vaikka edellä ajanut auto pääsi läpi.',
  },
  {
    kind:'text', ...work, id:'tyomaa-ajolupa-este', section:'3, 5 ja 8 §',
    translations:{
      sv:{
        prompt:'Trafikdirigeraren ger dig tecken att köra. En tunna rullar ut från arbetsområdet rakt framför bilen. Vad gör du?',
        choices:[
          'Jag fortsätter eftersom dirigeraren nu ansvarar för min körlinje.',
          'Jag kör genast runt tunnan på den sida där schaktet ligger.',
          'Jag står kvar eller stannar bilen och fortsätter först när vägen är säker.',
        ],
        explanation:'Tecknet ger dig din tur att använda det öppna körfältet. Du måste fortfarande upptäcka hinder och kunna stanna före dem.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'The controller signals you to proceed. A barrel rolls out of the work area directly in front of you. What do you do?',
        choices:[
          'I continue because the controller is now responsible for my path.',
          'I immediately drive around the barrel on the side next to the excavation.',
          'I stay where I am or bring the car to a stop, then proceed once the path is safe.',
        ],
        explanation:'The signal gives you a turn in the open lane. You still need to watch for obstacles and be able to stop before them.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Ohjaaja antaa etenemisluvan. Työalueelta vierii tynnyri suoraan auton eteen. Mitä teet?',
    choices:[
      'Jatkan, koska ajoluvan antaja vastaa nyt ajolinjastani.',
      'Kierrän tynnyrin välittömästi kaivannon puolelta.',
      'Jään paikalleni tai pysäytän auton ja jatkan vasta, kun reitti on turvallinen.',
    ],
    correct:2, explanation:'Ajolupa antaa vuoron käyttää avointa kaistaa. Kuljettajan on silti havaittava esteet ja voitava pysäyttää auto ennen niitä.',
  },
  {
    kind:'text', id:'tyomaa-ohjaamaton-este', section:'30 §', reading:work.reading,
    translations:{
      sv:{
        prompt:'Vid ett annat vägarbete finns varken trafikdirigerare eller märken som visar vem som får köra först. Hindret är i ditt körfält. En bil närmar sig från motsatt håll och ni kan inte mötas säkert bredvid hindret. Vem väntar?',
        choices:[
          'Jag väntar eftersom jag behöver använda en del av den mötande trafikens körfält för att passera hindret.',
          'Den mötande föraren väntar eftersom det körfältet är bredare.',
          'Den förare som upptäckte hindret sist väntar.',
        ],
        explanation:'Den som har hindret på sin sida ska väja för mötande trafik. Vänta på din sida där det finns plats för den mötande bilen att passera.',
        driveGoal:'Passera hindren på Pihlajakatu först när det finns plats för mötande trafik.',
      },
      en:{
        prompt:'At another work site there is no controller or sign assigning priority. An obstruction is in your lane. A car is approaching from the opposite direction and there is no room to pass it safely beside the obstruction. Who waits?',
        choices:[
          'I do, because passing the obstruction would take me onto the other side of the road.',
          'The oncoming driver, because their lane is wider.',
          'Whichever driver noticed the obstruction later.',
        ],
        explanation:'The driver with the obstruction on their side must give way to oncoming traffic. Wait on your own side where the other car has room to pass.',
        driveGoal:'Pass the obstacles on Pihlajakatu only when there is room for the oncoming vehicle.',
      },
    },
    driveId:'koivula-narrow-street', driveGoal:'Aja Pihlajakadulla esteiden ohi vasta sitten, kun vastaantulijalle jää tilaa.',
    prompt:'Toisella työmaalla ei ole ohjaajaa eikä ajovuoroa osoittavia merkkejä. Este on sinun kaistallasi. Vastaantulija lähestyy, eikä sen viereen mahdu turvallisesti. Kumpi odottaa?',
    choices:[
      'Minä, koska esteen kiertäminen vaatisi siirtymistä vastaantulijan puolelle.',
      'Vastaantulija, koska sen oma kaista on leveämpi.',
      'Se kuljettaja, joka huomasi esteen myöhemmin.',
    ],
    correct:0, explanation:'Esteen puolella ajavan on väistettävä vastaantulevaa liikennettä. Odota omalla puolellasi kohdassa, jossa vastaantulijalle jää tilaa edetä.',
  },
  {
    kind:'text', ...work, id:'tyomaa-sivusiirtyma', section:'35 ja 48 §',
    translations:{
      sv:{
        prompt:'Trafikdirigeraren har gett dig lov att använda körfältet till vänster om schaktet. Hur visar du föraren bakom att du tänker flytta dig i sidled?',
        choices:[
          'Jag blinkar åt höger eftersom schaktet ligger till höger.',
          'Jag blinkar åt vänster i god tid och kontrollerar att det finns plats innan jag styr ut.',
          'Jag använder varningsblinkers under hela passagen i stället för vänster körriktningsvisare.',
        ],
        explanation:'Körriktningsvisaren visar hur du tänker förflytta bilen. Kontrollera speglar och döda vinkeln innan du styr ut, även om dirigeraren har gett dig lov att köra.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'The controller has allowed you to use the lane to the left of the excavation. How do you tell the driver behind that you intend to move across?',
        choices:[
          'I indicate right because the excavation will be on my right.',
          'I indicate left in good time and check there is space before steering out.',
          'I use the hazard lights throughout the manoeuvre instead of the left indicator.',
        ],
        explanation:'Your indicator shows the movement you intend to make. Check your mirrors and blind spot before moving across, even with permission to proceed.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Olet saanut ohjaajalta luvan käyttää kaivannon vasemmalla puolella olevaa ajokaistaa. Miten ilmoitat sivusiirtymästä takana ajavalle?',
    choices:[
      'Näytän oikeaa vilkkua, koska kaivanto jää oikealle.',
      'Näytän vasenta suuntamerkkiä hyvissä ajoin ja varmistan vapaan tilan ennen ohjaamista.',
      'Käytän hätävilkkuja koko sivuutuksen ajan vasemman suuntamerkin sijasta.',
    ],
    correct:1, explanation:'Suuntamerkki osoittaa ajoneuvon suunniteltua liikettä. Tarkista peilit ja katve ennen sivusiirtymää, vaikka ohjaaja on jo antanut ajoluvan.',
  },
  {
    kind:'text', ...work, id:'tyomaa-kaivannon-paa', section:'3, 35 ja 48 §',
    translations:{
      sv:{
        prompt:'Bilens front har passerat foten på den sista avspärrningen. En del av foten syns fortfarande bredvid bilen genom högra sidorutan. När går du tillbaka åt höger?',
        choices:[
          'Så snart jag ser foten genom den främre sidorutan.',
          'När vänster framhjul har passerat foten.',
          'När hela bilen har plats att gå tillbaka och jag hinner blinka i god tid.',
        ],
        explanation:'Bilens sida och bakhjul behöver också komma förbi avspärrningen. Kontrollera utrymmet före återgången så att bilens bakre del går fri.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'The front of your car has passed the foot of the last barrier. Its tip is still alongside, visible through the right side window. When do you move back to the right?',
        choices:[
          'As soon as I see the foot through the front side window.',
          'Once my left front wheel has passed the foot.',
          'When the whole car has room to return and I can signal in good time.',
        ],
        explanation:'The side and rear wheels must also clear the barrier. Check the space before moving back so the rear of the car clears it.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Autosi keula on ohittanut viimeisen sulkuaidan jalan. Jalan kärki näkyy vielä oikeassa sivuikkunassa auton rinnalla. Milloin siirryt takaisin oikealle?',
    choices:[
      'Heti, kun näen aidan jalan etusivuikkunasta.',
      'Kun vasen etupyörä on jo sivuuttanut jalan.',
      'Kun koko autolle on paluussa tilaa ja voin näyttää suuntamerkin ajoissa.',
    ],
    correct:2, explanation:'Myös kyljen ja takapyörien on mahduttava aidan ohi. Tarkista vapaa tila ennen paluuta, jotta auton takaosa ei osu esteeseen.',
  },
  {
    kind:'text', ...work, id:'tyomaa-tyontekija', section:'3–5 §',
    translations:{
      sv:{
        prompt:'En arbetare bär ett långt rör längs den smala körvägen. Änden svänger ut nära körfältet. Hur närmar du dig?',
        choices:[
          'Jag saktar ner och lämnar plats både för arbetaren och röret. Jag stannar vid behov.',
          'Jag håller samma fart eftersom arbetarens fötter är bakom konerna.',
          'Jag tutar och kör genast förbi intill röret.',
        ],
        explanation:'Rörets ände kan svänga ut i körfältet när arbetaren vänder sig. Sänk farten i tid så att du kan stanna om utrymmet blir för trångt.',
        driveGoal:workGoal.sv,
      },
      en:{
        prompt:'A worker carries a long pipe beside the narrow traffic lane. The end swings close to the lane. How do you approach?',
        choices:[
          'I slow down and leave room for both the worker and the pipe. I stop if needed.',
          'I maintain speed because the worker’s feet are behind the cones.',
          'I sound the horn and pass close to the pipe immediately.',
        ],
        explanation:'The end of the pipe can swing into your lane as the worker turns. Slow down early so you can stop if there is too little room to pass.',
        driveGoal:workGoal.en,
      },
    },
    prompt:'Työntekijä kantaa pitkää putkea kapean ajouran vierellä. Putken pää heilahtaa lähelle kaistaa. Miten lähestyt?',
    choices:[
      'Hidastan ja jätän tilaa työntekijälle sekä kuormalle. Pysähdyn tarvittaessa.',
      'Pidän nopeuden ennallaan, koska työntekijän jalat ovat kartioiden takana.',
      'Annan äänimerkin ja ajan heti putken vierestä.',
    ],
    correct:0, explanation:'Putken pää voi heilahtaa ajolinjallesi, kun työntekijä kääntyy. Hidasta ajoissa, jotta voit pysähtyä, jos sivutila ei riitä.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-navigaattori', section:'8 § ja liite 3.3, C1',
    translations:{
      sv:{
        prompt:'Navigatorn visar att den snabbaste rutten går över en stängd bro. Ett märke som förbjuder fordonstrafik och en avspärrning står före bron. Var ändrar du din rutt?',
        choices:[
          'Bakom avspärrningen om jag ser ledigt utrymme på bron.',
          'Jag väljer den öppna, skyltade omledningen före avspärrningen och låter navigatorn räkna om rutten.',
          'Vid brofästet om navigatorn fortfarande säger att jag ska fortsätta.',
        ],
        explanation:'Trafikanordningarna på plats visar var du får köra. Navigatorns kartuppgifter kan vara äldre än vägarbetet.',
        driveGoal:detourGoal.sv,
      },
      en:{
        prompt:'Your satnav shows the fastest route across a closed bridge. A sign prohibiting vehicles and a barrier stand before it. Where do you change your route?',
        choices:[
          'Beyond the barrier if I can see clear space on the bridge.',
          'I take the open, signed diversion before the closure and let the satnav recalculate.',
          'At the start of the bridge if the satnav still tells me to continue.',
        ],
        explanation:'The traffic controls on the road determine where you may drive. The satnav’s map data may predate the works.',
        driveGoal:detourGoal.en,
      },
    },
    prompt:'Navigaattori näyttää nopeimmaksi reitiksi suljetun sillan. Tien edessä on ajoneuvolla ajon kieltävä merkki ja sulkuaita. Missä muutat reittisuunnitelmaa?',
    choices:[
      'Aidan takana, jos näen sillalla vapaata tilaa.',
      'Valitsen avoimen, viitoitetun kiertotien jo ennen sulkua ja annan laitteen laskea reitin uudelleen.',
      'Sillan alkupäässä, jos navigaattori edelleen kehottaa jatkamaan.',
    ],
    correct:1, explanation:'Tien päällä annettu liikenteenohjaus ratkaisee, missä saa ajaa. Reittiopastus voi perustua työmaata vanhempaan karttatietoon.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-seuraava-haara', section:'4 ja 48 § sekä liite 3.6',
    translations:{
      sv:{
        prompt:'Du svängde höger vid det första omledningsmärket. Vid nästa korsning är det rakt fram till Louhos och vänster till Koskela. Bilen framför fortsätter rakt fram. Hur kör du mot Koskela?',
        choices:[
          'Jag följer bilen framför eftersom den första pilen gäller för hela omledningen.',
          'Jag stannar mitt i korsningen och ser vart kön tar vägen.',
          'Jag förbereder en vänstersväng enligt pilen mot Koskela och blinkar vänster.',
        ],
        explanation:'En omledning kan byta riktning flera gånger. Läs pilen mot ditt eget mål före varje korsning.',
        driveGoal:detourGoal.sv,
      },
      en:{
        prompt:'You turned right at the first diversion sign. At the next junction Louhos is straight ahead and Koskela is to the left. The car ahead goes straight on. How do you continue to Koskela?',
        choices:[
          'I follow the car ahead because the first diversion arrow applies to the whole route.',
          'I stop in the middle of the junction to see which way the queue goes.',
          'I prepare to turn left as the Koskela arrow shows and indicate left.',
        ],
        explanation:'A diversion may change direction several times. Read the arrow for your destination before each junction.',
        driveGoal:detourGoal.en,
      },
    },
    prompt:'Käännyit ensimmäiseltä kiertotieopasteelta oikealle. Seuraavassa liittymässä Louhos on suoraan ja Koskela vasemmalle. Edellä ajanut auto jatkaa suoraan. Miten jatkat Koskelaan?',
    choices:[
      'Seuraan edellä ajavaa, koska kiertotien ensimmäinen nuoli koskee koko reittiä.',
      'Pysähdyn keskelle liittymää katsomaan, minne jono menee.',
      'Valmistaudun vasempaan käännökseen Koskelan nuolen mukaan ja näytän vasenta vilkkua.',
    ],
    correct:2, explanation:'Kiertotiellä voi olla useita suunnanmuutoksia. Lue oman määränpääsi nuoli ennen jokaista liittymää.',
  },
  {
    kind:'text', id:'kiertotie-oikealta', section:'24 §',
    translations:{
      sv:{
        prompt:'Två vanliga gator möts. Det finns varken väjningsmärken eller trafikljus. Ett gult omledningsmärke visar rakt fram och en bil närmar sig från höger. Vem väjer?',
        choices:[
          'Jag väjer för bilen som närmar sig från höger.',
          'Bilen från höger väjer eftersom min rutt är skyltad.',
          'Den som kör långsammast in mot korsningen väjer.',
        ],
        explanation:'Omledningsmärket anger riktningen. I den här likvärdiga korsningen gäller skyldigheten att väja för trafik från höger.',
        driveGoal:'Upptäck bilen från höger i den likvärdiga korsningen och låt den köra först.',
      },
      en:{
        prompt:'Two ordinary streets meet with no give-way signs or traffic lights. A yellow diversion sign points straight ahead and a car approaches from the right. Who gives way?',
        choices:[
          'I give way to the car approaching from the right.',
          'The car from the right gives way because my route is signposted.',
          'The driver approaching the junction more slowly gives way.',
        ],
        explanation:'The diversion sign gives directions. At this equal-priority junction you must give way to traffic coming from the right.',
        driveGoal:'Spot the car approaching from the right at the equal-priority junction and let it go first.',
      },
    },
    driveId:'koivula-right', driveGoal:'Havaitse oikealta tuleva auto tasa-arvoisessa risteyksessä ja anna sen ajaa ensin.',
    prompt:'Molemmat kadut ovat tavallisia katuja. Risteyksessä ei ole väistämismerkkejä eikä liikennevaloja. Keltainen kiertotieopaste osoittaa suoraan ja oikealta lähestyy auto. Kuka väistää?',
    choices:[
      'Minä väistän oikealta lähestyvää autoa.',
      'Oikealta tuleva väistää, koska reittini on viitoitettu.',
      'Se auto, joka saapuu risteykseen alemmalla nopeudella.',
    ],
    correct:0, explanation:'Kiertotien suuntaa osoittava opaste ei anna etuajo-oikeutta. Tässä tasa-arvoisessa risteyksessä sovelletaan oikealta tulevan väistämistä.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-mennyt-kaannos', section:'3 ja 34 §',
    translations:{
      sv:{
        prompt:'Du upptäcker att du har missat avtaget mot Koskela på omledningen. Det finns trafik bakom och en backning skulle ta dig tillbaka in i korsningen. Hur rättar du till vägvalet?',
        choices:[
          'Jag backar i mitt körfält så länge jag blinkar.',
          'Jag fortsätter till en säker och tillåten plats där jag kan välja en ny rutt eller vända utan att utsätta någon för fara.',
          'Jag gör genast en U-sväng även om de bakom måste väja.',
        ],
        explanation:'Här skulle du backa in i korsningen framför trafiken bakom dig. Fortsätt till en plats där du kan vända säkert utan att i onödan hindra andra.',
        driveGoal:detourGoal.sv,
      },
      en:{
        prompt:'You realise you have missed the turn for Koskela on the diversion. There is traffic behind you, and reversing would take you back into the junction. How do you correct your route?',
        choices:[
          'I reverse in my lane as long as my indicator is on.',
          'I continue to a safe, permitted place where I can choose a new route or turn around without endangering anyone.',
          'I make a U-turn immediately even if the drivers behind have to take avoiding action.',
        ],
        explanation:'Reversing here would take you back into the junction with traffic behind you. Continue to a place where you can turn safely without unnecessarily obstructing others.',
        driveGoal:detourGoal.en,
      },
    },
    prompt:'Huomaat kiertotiellä ohittaneesi Koskelan käännöksen. Takana on liikennettä, ja peruutus veisi takaisin risteykseen. Miten korjaat reitin?',
    choices:[
      'Peruutan omalla kaistalla takaisin niin kauan kuin vilkku on päällä.',
      'Jatkan turvalliseen sallittuun paikkaan, jossa voin valita uuden reitin tai kääntyä vaarantamatta liikennettä.',
      'Teen heti U-käännöksen, vaikka takana tulevat joutuisivat sen vuoksi väistämään.',
    ],
    correct:1, explanation:'Tässä peruuttaisit takaisin risteykseen takana tulevien eteen. Jatka paikkaan, jossa voit kääntää auton turvallisesti haittaamatta tarpeettomasti muita.',
  },
  {
    kind:'text', id:'kiertotie-pyorailija', section:'24 §',
    translations:{
      sv:{
        prompt:'Omledningspilen visar höger. En cyklist på cykelbanan bredvid dig till höger fortsätter rakt fram över vägen som du ska svänga in på. När svänger du?',
        choices:[
          'Jag svänger först eftersom jag måste följa omledningen utan dröjsmål.',
          'Jag svänger framför cyklisten om jag hinner blinka före korsningen.',
          'Jag kontrollerar högersidan och låter cyklisten passera innan jag korsar cyklistens färdlinje.',
        ],
        explanation:'Väjningsplikten när du svänger gäller också på en skyltad omledning. Anpassa svängen till cyklistens rörelse.',
        driveGoal:'Kontrollera cykelbanan till höger och anpassa svängen till cyklisten.',
      },
      en:{
        prompt:'The diversion arrow points right. A cyclist alongside you on the cycle path to your right is continuing straight across the road you are turning into. When do you turn?',
        choices:[
          'I turn first because the temporary route must be followed without delay.',
          'I turn in front of the cyclist if I have time to indicate before the junction.',
          'I check to the right and let the cyclist continue before crossing their path.',
        ],
        explanation:'Your duty to give way when turning also applies on a signed diversion. Time the turn around the cyclist’s movement.',
        driveGoal:'Check the cycle path on the right and time your turn around the cyclist.',
      },
    },
    driveId:'koivula-cycle-turn', driveGoal:'Tarkista pyörätie oikealta ja ajoita käännös pyöräilijän kulun mukaan.',
    prompt:'Kiertotien nuoli kääntyy oikealle. Oikealla rinnallasi pyörätietä ajava pyöräilijä jatkaa suoraan sen tien yli, jolle olet kääntymässä. Miten ajoitat käännöksen?',
    choices:[
      'Käännyn ensin, koska tilapäistä reittiä on seurattava viipymättä.',
      'Käännyn pyöräilijän eteen, jos ehdin käyttää vilkkua ennen risteystä.',
      'Tarkistan oikean puolen ja annan pyöräilijän jatkaa ennen kuin ylitän hänen ajolinjansa.',
    ],
    correct:2, explanation:'Kääntyvän kuljettajan väistämisvelvollisuus koskee myös viitoitettua kiertotietä. Sovita käännös pyöräilijän liikkeeseen.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-nopeus', section:'5 ja 8 § sekä liite 3.3, C32',
    translations:{
      sv:{
        prompt:'I början av Kylätie står ett 40-märke. Nästa vägvisare visar en pil mot Koskela. Framför dig finns en tvär sväng. Hur väljer du fart inför svängen?',
        choices:[
          'Jag saktar ner före svängen så mycket som sikten och körlinjen kräver och håller mig inom gränsen 40 km/h.',
          'Jag håller 40 km/h genom hela svängen eftersom pilen bekräftar att farten är lämplig.',
          'Jag använder den stängda huvudvägens hastighetsgräns eftersom omledningen ersätter den.',
        ],
        explanation:'Vägvisaren anger riktningen. Hastighetsgränsen är den högsta tillåtna farten och en snäv sväng kan kräva betydligt lägre fart.',
        driveGoal:detourGoal.sv,
      },
      en:{
        prompt:'A 40 km/h sign stands at the start of Kylätie. The next direction sign shows an arrow for Koskela. There is a tight turn ahead. How do you choose your speed for the turn?',
        choices:[
          'I slow before the turn as much as visibility and the path require, staying within the 40 km/h limit.',
          'I maintain 40 km/h throughout the turn because the arrow confirms that speed is suitable.',
          'I use the speed limit from the closed main road because the diversion replaces it.',
        ],
        explanation:'The direction sign shows the route. The speed limit is the maximum, and a tight turn may require a much lower speed.',
        driveGoal:detourGoal.en,
      },
    },
    prompt:'Kylätien alussa on 40 km/h:n merkki. Seuraavassa opastetaulussa on Koskelan nimi ja nuoli. Edessä on tiukka käännös. Miten valitset kääntymisnopeuden?',
    choices:[
      'Hidastan jo ennen käännöstä niin paljon kuin näkyvyys ja ajolinja vaativat, 40 km/h:n rajoituksen puitteissa.',
      'Pidän 40 km/h koko käännöksen ajan, koska nuoli vahvistaa nopeuden sopivaksi.',
      'Käytän suljetun päätien nopeutta, koska kiertotie korvaa sen.',
    ],
    correct:0, explanation:'Reittiopaste kertoo suunnan. Nopeusrajoitus on enimmäisnopeus, ja kapeaan käännökseen voi tarvita selvästi pienemmän vauhdin.',
  },
]
