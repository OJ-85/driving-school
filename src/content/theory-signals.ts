import type { TheoryQuestion } from './theory'

const red = {driveId:'koivula-signals-red', driveGoal:'Seuraa oman suunnan opastinta ja pysäytä auto ennen viivaa.'}
const green = {driveId:'koivula-signals-red', driveGoal:'Tarkista risteyksen vapautuminen, kun oma valo vaihtuu vihreäksi.'}
const amber = {driveId:'koivula-signals-amber', driveGoal:'Arvioi pysähtymistila sillä hetkellä, kun vihreä valo vaihtuu keltaiseksi.'}
const arrow = {driveId:'koivula-protected-left', driveGoal:'Tunnista vasemman käännöksen nuoli ja ajoita merkinanto sekä käännös.'}
const left = {driveId:'koivula-left-turn', driveGoal:'Arvioi vastaantulevien liikettä ennen vasenta käännöstä.'}
const cycle = {driveId:'koivula-cycle-turn', driveGoal:'Tarkista oikea katve ja anna suoraan ajavan pyöräilijän edetä ennen käännöstä.'}
const yieldJunction = {driveId:'koivula-yield', driveGoal:'Ratkaise ajovuoro kärkikolmion ja risteävän liikenteen perusteella.'}
const controller = {driveId:'koivula-roadworks-controller', driveGoal:'Erota liikenteenohjaajan pysäytysmerkki hänen antamastaan ajoluvasta.'}

const redGoal = {sv:'Följ signalen för din färdriktning och stanna före linjen.', en:'Follow the signal for your approach and stop before the line.'}
const greenGoal = {sv:'Kontrollera att korsningen är fri när din signal slår om till grönt.', en:'Check that the junction is clear when your light turns green.'}
const amberGoal = {sv:'Bedöm utrymmet för att stanna när grönt slår om till gult.', en:'Judge the space available to stop when green changes to amber.'}
const arrowGoal = {sv:'Identifiera vänsterpilen och välj när du ska blinka och svänga.', en:'Identify the left arrow and time your indication and turn.'}
const leftGoal = {sv:'Bedöm den mötande trafiken innan du svänger vänster.', en:'Assess the oncoming traffic before turning left.'}
const cycleGoal = {sv:'Kontrollera den döda vinkeln till höger och låt cyklisten fortsätta rakt fram innan du svänger.', en:'Check your right blind spot and let the cyclist continue straight ahead before you turn.'}
const yieldJunctionGoal = {sv:'Avgör körordningen med hjälp av väjningstriangeln och den korsande trafiken.', en:'Use the give-way sign and the crossing traffic to decide when to go.'}
const controllerGoal = {sv:'Skilj trafikdirigerarens stopptecken från tecknet att köra.', en:'Distinguish the traffic controller’s stop signal from permission to proceed.'}

export const signalQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...red, id:'liikennevalo-viiva', section:'74 § ja liite 2, kohta 1',
    translations:{
      sv:{
        prompt:'Ljuset är rött. Stopplinjen ligger några meter före huvudsignalen. Var väntar du?',
        choices:['I höjd med huvudsignalen så att jag ser den korsande trafiken.', 'Med bilens front före stopplinjen.', 'Bortom linjen så länge framhjulen är utanför korsningen.'],
        explanation:'Vid rött ljus gäller också stopplinjen. Håll hela bilen före linjen även om signalen står längre fram.', driveGoal:redGoal.sv,
      },
      en:{
        prompt:'The light is red. The stop line is a few metres before the main signal. Where do you wait?',
        choices:['Level with the main signal so I can see crossing traffic.', 'With the front of the car behind the stop line.', 'Beyond the line, as long as my front wheels are outside the junction.'],
        explanation:'The stop line is binding at a red light. Keep the whole car behind it even when the signal is farther ahead.', driveGoal:redGoal.en,
      },
    },
    prompt:'Punainen valo palaa. Pysäytysviiva on muutaman metrin ennen pääopastinta. Mihin asti ajat odottamaan?',
    choices:[
      'Pääopastimen kohdalle, jotta näen poikittaisen liikenteen.',
      'Pysähdyn niin, että auton keula jää ennen viivaa.',
      'Viivan yli, kunhan etupyörät eivät vielä ole risteyksessä.',
    ],
    correct:1, explanation:'Punaisella myös pysäytysviiva on sitova. Jätä koko auto viivan taakse, vaikka opastin olisi kauempana.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-viivaton', section:'74 § ja liite 2, kohta 1',
    translations:{
      sv:{
        prompt:'Du närmar dig rött ljus där det saknas stopplinje. Huvudsignalen för din färdriktning står till höger före korsningen. Var stannar du?',
        choices:['Före huvudsignalen.', 'Strax efter huvudsignalen.', 'Mitt i korsningen om den korsande vägen verkar tom.'],
        explanation:'Rött ljus förbjuder dig att passera huvudsignalen även när det saknas en målad linje. Stanna innan du når signalen.', driveGoal:redGoal.sv,
      },
      en:{
        prompt:'You approach a red light where there is no stop line. The main signal for your approach stands on the right before the junction. Where do you stop?',
        choices:['Before the main signal.', 'Just past the main signal.', 'In the middle of the junction if the crossing road looks empty.'],
        explanation:'A red light prohibits passing the main signal even without a painted line. Stop on the approach side of the signal.', driveGoal:redGoal.en,
      },
    },
    prompt:'Lähestyt punaista valoa paikassa, jossa ei ole pysäytysviivaa. Oikealla ennen risteystä on oman tulosuuntasi pääopastin. Minne pysähdyt?',
    choices:[
      'Ennen pääopastinta.',
      'Heti pääopastimen jälkeen.',
      'Risteyksen keskelle, jos poikittainen tie näyttää tyhjältä.',
    ],
    correct:0, explanation:'Ilman maalattua viivaakin punainen kieltää pääopastimen sivuuttamisen. Valitse pysähtymispaikka sen tulopuolelta.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-punakeltainen', section:'74 § ja liite 2, kohta 1',
    translations:{
      sv:{
        prompt:'Du väntar vid stopplinjen. Gult tänds tillsammans med rött och bilen framför börjar köra. När får du passera linjen?',
        choices:['Så snart bilen framför rör sig.', 'Så snart gult tänds tillsammans med rött.', 'När min signal blir grön och vägen är fri.'],
        explanation:'Rött och gult tillsammans visar att grönt ljus snart följer. Gör dig redo att köra och kontrollera korsningen medan du är kvar före linjen.', driveGoal:redGoal.sv,
      },
      en:{
        prompt:'You are waiting at the stop line. Amber comes on alongside red and the car ahead moves off. When may you cross the line?',
        choices:['As soon as the car ahead moves.', 'As soon as amber lights up alongside red.', 'When my signal turns green and the way is clear.'],
        explanation:'Red and amber together mean green is about to follow. Get ready to move and check the junction while still behind the line.', driveGoal:redGoal.en,
      },
    },
    prompt:'Odotat pysäytysviivalla. Punaisen rinnalle syttyy keltainen ja edellä oleva auto lähtee. Milloin saat ylittää viivan?',
    choices:[
      'Heti kun edellä oleva auto liikkuu.',
      'Heti kun keltainen syttyy punaisen rinnalle.',
      'Vasta kun oma valo vaihtuu vihreäksi ja tie on vapaa.',
    ],
    correct:2, explanation:'Punaisen ja keltaisen yhdistelmä ennakoi vihreää. Valmistaudu lähtöön ja tarkista tilanne viivan takaa.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-oikealle', section:'74 § ja liite 2, kohdat 1 ja 4',
    translations:{
      sv:{
        prompt:'Du ska svänga höger. Din signal är röd, det finns ingen separat grön pil och övergångsstället är tomt. Vad gör du?',
        choices:['Stannar, kontrollerar vägen och svänger mot rött.', 'Väntar före linjen tills min signal tillåter mig att köra.', 'Svänger utan att stanna om jag blinkar i god tid.'],
        explanation:'Det röda ljuset gäller här också högersvängen. Ett tomt övergångsställe eller fri sikt längs den korsande vägen ger dig inte lov att passera linjen.', driveGoal:redGoal.sv,
      },
      en:{
        prompt:'You want to turn right. Your light is red, there is no separate green arrow and the pedestrian crossing is empty. What do you do?',
        choices:['Stop, check the road and turn on red.', 'Wait behind the line until my signal allows me to go.', 'Turn without stopping if I signal early.'],
        explanation:'The red light also applies to the right turn here. An empty crossing or a clear view of the side road does not give you permission to cross the line.', driveGoal:redGoal.en,
      },
    },
    prompt:'Aiot kääntyä oikealle. Oma opastimesi näyttää punaista, erillistä vihreää nuolta ei ole ja suojatie on tyhjä. Mitä teet?',
    choices:[
      'Pysähdyn, tarkistan tien ja käännyn punaisella.',
      'Odotan viivan takana omaa ajolupaa.',
      'Käännyn pysähtymättä, jos vilkutan hyvissä ajoin.',
    ],
    correct:1, explanation:'Punainen koskee tässä myös oikealle kääntyvää. Tyhjä suojatie tai näkyvyys risteävälle tielle ei anna lupaa ylittää viivaa.',
  },
  {
    kind:'text', ...red, id:'liikennevalo-kaistakohtainen', section:'74 §',
    translations:{
      sv:{
        prompt:'Varje körfält har en egen signal ovanför sig. Signalen över ditt körfält är röd och den över körfältet bredvid är grön. Vilken följer du?',
        choices:['Det röda ljuset över mitt körfält.', 'Det gröna ljuset längst till höger eftersom det är närmare vägkanten.', 'Den signal som slog om först om det är lite trafik.'],
        explanation:'En körfältssignal av det här slaget gäller trafiken i körfältet under den. Att fordon i körfältet bredvid börjar köra ändrar inte vad din signal visar.', driveGoal:redGoal.sv,
      },
      en:{
        prompt:'Each lane has its own overhead signal. Yours is red and the signal over the next lane is green. Which do you follow?',
        choices:['The red light above my lane.', 'The rightmost green light because it is closer to the edge of the road.', 'Whichever changed first if traffic is light.'],
        explanation:'Each overhead lane signal applies to the lane below it. Drivers moving off in the next lane do not change what your signal means.', driveGoal:redGoal.en,
      },
    },
    prompt:'Jokaisen kaistan yläpuolella on oma opastin. Sinun kaistallasi palaa punainen ja viereisen kaistan yläpuolella vihreä. Kumpaa seuraat?',
    choices:[
      'Oman kaistani yläpuolella olevaa punaista.',
      'Oikeanpuoleisinta vihreää, koska se sijaitsee lähempänä tien reunaa.',
      'Ensin vaihtunutta valoa, jos liikenne on vähäistä.',
    ],
    correct:0, explanation:'Kaistoittain sijoitettu opastin koskee juuri sen alla ajavaa. Viereisen kaistan liikkeellelähtö ei muuta omaa valoasi.',
  },
  {
    kind:'text', ...green, id:'liikennevalo-jono', section:'28 ja 74 § sekä liite 2, kohta 2',
    translations:{
      sv:{
        prompt:'Ljuset är grönt men kön bortom korsningen skulle lämna din bil i vägen för korsande trafik. Vad gör du?',
        choices:['Kör fram till kön för att hinna med på grönt.', 'Kör ut i mitten och slår på varningsblinkers om kön stannar.', 'Väntar före korsningen tills jag kan passera utan att blockera den korsande vägen.'],
        explanation:'Grönt ljus tillåter dig att passera signalen. Du behöver ändå bedöma var din bil får plats om kön stannar igen.', driveGoal:greenGoal.sv,
      },
      en:{
        prompt:'The light is green, but a queue beyond the junction would leave your car blocking crossing traffic. What do you do?',
        choices:['Join the queue so I get through on this green light.', 'Drive into the middle and switch on the hazard lights if the queue stops.', 'Wait before the junction until I can cross without blocking the other road.'],
        explanation:'Green allows you to pass the signal. You still need to check where your car will fit if the queue stops again.', driveGoal:greenGoal.en,
      },
    },
    prompt:'Vihreä palaa, mutta risteyksen takana seisova jono jättäisi autosi keskelle poikittaisen liikenteen ajolinjaa. Miten toimit?',
    choices:[
      'Ajan jonon perään, jotta ehdin mukaan tähän vihreään.',
      'Ajan keskelle ja kytken hätävilkut, jos jono pysähtyy.',
      'Odotan ennen risteystä, kunnes pääsen ylittämään sen tukkimatta poikittaista tietä.',
    ],
    correct:2, explanation:'Vihreä sallii opastimen ohittamisen. Kuljettajan on silti arvioitava, mihin auto mahtuu, jos jono pysähtyy uudelleen.',
  },
  {
    kind:'text', ...green, id:'liikennevalo-jalankulkija', section:'27 ja 74 § sekä liite 2, kohta 2',
    translations:{
      sv:{
        prompt:'Din signal slår om till grönt. En gående som började gå på grönt är fortfarande på övergångsstället framför dig. Hur gör du när du ska köra iväg?',
        choices:['Låter den gående fortsätta obehindrat.', 'Kör genast eftersom den gåendes signal inte längre är grön.', 'Kör först om den gående är på bortre halvan av övergångsstället.'],
        explanation:'Ljusväxlingen avbryter inte en påbörjad passage. Vänta så att den gående kan fortsätta utan att behöva ändra riktning eller fart för din bil.', driveGoal:greenGoal.sv,
      },
      en:{
        prompt:'Your light turns green. A pedestrian who started crossing on green is still on the crossing ahead. How do you move off?',
        choices:['Let the pedestrian finish crossing unhindered.', 'Go immediately because the pedestrian\'s green light has ended.', 'Go first if the pedestrian is on the far half of the crossing.'],
        explanation:'The change of light does not end a crossing already in progress. Wait so the pedestrian can continue without changing course or pace because of your car.', driveGoal:greenGoal.en,
      },
    },
    prompt:'Valosi vaihtuu vihreäksi. Kävelijä, joka lähti omalla vihreällään, on yhä edessäsi suojatiellä. Miten toimit lähtiessäsi liikkeelle?',
    choices:[
      'Annan kävelijän jatkaa ylitystään esteettä.',
      'Lähden heti, sillä jalankulkijan vihreä on jo päättynyt.',
      'Ajan ensin, jos kävelijä on suojatien jälkimmäisellä puoliskolla.',
    ],
    correct:0, explanation:'Valon vaihtuminen ei keskeytä aloitettua ylitystä. Odota niin, että jalankulkija voi edetä muuttamatta kulkuaan autosi vuoksi.',
  },
  {
    kind:'text', ...left, id:'liikennevalo-vastaan', section:'24 ja 74 § sekä liite 2, kohta 2',
    translations:{
      sv:{
        prompt:'Du ska svänga vänster vid ett vanligt runt grönt ljus. En mötande bil ska rakt fram. När svänger du?',
        choices:['Genast eftersom grönt garanterar fri väg genom svängen.', 'När jag har låtit den mötande bilen passera och det finns en säker lucka.', 'Först om jag började blinka innan den mötande bilen kom fram.'],
        explanation:'Motstående färdriktningar kan ha runt grönt ljus samtidigt. När du svänger vänster ska du väja för mötande trafik som fortsätter rakt fram.', driveGoal:leftGoal.sv,
      },
      en:{
        prompt:'You are turning left on an ordinary round green light. An oncoming car is going straight ahead. When do you turn?',
        choices:['Immediately, because green guarantees a clear turning path.', 'After giving way to the oncoming car, when there is a safe gap.', 'First, if I signalled before the oncoming car arrived.'],
        explanation:'Opposing approaches can have round green lights at the same time. When turning left, give way to oncoming traffic going straight ahead.', driveGoal:leftGoal.en,
      },
    },
    prompt:'Käännyt vasemmalle tavallisella pyöreällä vihreällä. Vastaan tulee suoraan jatkava auto. Miten ajoitat käännöksen?',
    choices:[
      'Käännyn heti, koska vihreä takaa vapaan kääntymisreitin.',
      'Annan vastaantulijan mennä ja käännyn turvalliseen väliin.',
      'Käännyn ensin, jos oma vilkkuni ehti päälle ennen vastaantulijan saapumista.',
    ],
    correct:1, explanation:'Pyöreä vihreä voi palaa samanaikaisesti vastakkaisiin suuntiin. Vasemmalle kääntyessä väistät suoraan jatkavaa vastaantulijaa.',
  },
  {
    kind:'text', ...cycle, id:'liikennevalo-risteava', section:'24 ja 74 § sekä liite 2, kohta 2',
    translations:{
      sv:{
        prompt:'Du ska svänga höger vid runt grönt ljus. En cyklist som har kört bredvid dig på höger sida fortsätter rakt över sidogatan på grönt. Vad gör du?',
        choices:['Ökar farten för att komma före cyklisten eftersom cyklisten måste korsa körbanan.', 'Kör först om cyklisten ännu inte har nått min främre sidoruta.', 'Kontrollerar höger sida och låter cyklisten passera innan jag svänger.'],
        explanation:'Din sväng korsar cyklistens färdväg. Även vid grönt ljus ska du som svänger väja för cyklisten som korsar vägen du svänger in på.', driveGoal:cycleGoal.sv,
      },
      en:{
        prompt:'You are turning right on a round green light. A cyclist who was riding alongside on your right continues straight across the side street on green. What do you do?',
        choices:['Accelerate past the cyclist because they have to cross the carriageway.', 'Go first if the cyclist has not yet reached my front side window.', 'Check my right side and let the cyclist cross before I turn.'],
        explanation:'Your turn crosses the cyclist\'s path. Green does not remove your duty to give way to a cyclist crossing the road you are turning into.', driveGoal:cycleGoal.en,
      },
    },
    prompt:'Käännyt oikealle pyöreällä vihreällä. Oikealla rinnallasi ajanut pyöräilijä jatkaa suoraan risteävän kadun yli omalla vihreällään. Mitä teet?',
    choices:[
      'Kiihdytän pyöräilijän edestä, koska hänen on ylitettävä ajorata.',
      'Ajan ensin, jos pyöräilijä ei ole vielä kohdallani etuikkunan vieressä.',
      'Tarkistan oikean sivun ja annan pyöräilijän ylittää ennen käännöstäni.',
    ],
    correct:2, explanation:'Kääntyvän ajolinja leikkaa pyöräilijän reitin. Vihreä ei poista kääntyvän velvollisuutta väistää risteävää tietä ylittävää pyöräilijää.',
  },
  {
    kind:'text', ...amber, id:'liikennevalo-pysaytys', section:'74 § ja liite 2, kohta 3',
    translations:{
      sv:{
        prompt:'Grönt slår om till gult i god tid före stopplinjen. Du kan stanna säkert utan att hindra övrig trafik. Vad gör du?',
        choices:['Kör vidare om jag tror att jag hinner fram till linjen före rött.', 'Stannar före linjen.', 'Kör vidare om ingen är bakom mig.'],
        explanation:'Fast gult ljus innebär att du ska stanna när du vid ljusväxlingen kan göra det utan fara eller hinder. Det avgörande är om du kan stanna säkert.', driveGoal:amberGoal.sv,
      },
      en:{
        prompt:'Green changes to amber well before you reach the stop line. You can stop safely without obstructing other traffic. What do you do?',
        choices:['Continue if I think I can reach the line before red.', 'Stop before the line.', 'Continue if there is nobody behind me.'],
        explanation:'A steady amber light requires you to stop when you can do so safely and without causing an obstruction as the light changes. The decision does not depend on whether you could beat the red.', driveGoal:amberGoal.en,
      },
    },
    prompt:'Vihreä vaihtuu keltaiseksi hyvissä ajoin ennen pysäytysviivaa. Voit pysäyttää auton turvallisesti ja muuta liikennettä haittaamatta. Mitä teet?',
    choices:[
      'Jatkan, jos arvelen ehtiväni viivalle ennen punaista.',
      'Pysähdyn ennen viivaa.',
      'Jatkan, jos takanani ei ole ketään.',
    ],
    correct:1, explanation:'Yksin palava kiinteä keltainen velvoittaa pysähtymään, kun se on valon vaihtuessa turvallisesti mahdollista. Laskelma siitä, ehtisitkö punaisen alta, ei ratkaise tilannetta.',
  },
  {
    kind:'text', ...amber, id:'liikennevalo-lahella', section:'74 § ja liite 2, kohta 3',
    translations:{
      sv:{
        prompt:'Grönt slår om till gult så nära linjen att du inte längre kan stanna utan fara eller hinder. Det finns plats efter korsningen. Vad gör du?',
        choices:['Fortsätter kontrollerat genom korsningen och håller uppsikt över övrig trafik.', 'Stannar bortom linjen i vägen för korsande trafik.', 'Backar bakom linjen så snart jag kommit in i korsningen.'],
        explanation:'I det här läget får du passera linjen och signalen på gult. Utgå från var bilen befinner sig och om du kan stanna säkert när ljuset växlar.', driveGoal:amberGoal.sv,
      },
      en:{
        prompt:'Green changes to amber so close to the line that you can no longer stop without danger or obstruction. There is room beyond the junction. What do you do?',
        choices:['Continue through under control and watch other traffic.', 'Stop beyond the line in the path of crossing traffic.', 'Reverse behind the line as soon as I enter the junction.'],
        explanation:'In these circumstances you may pass the line and signal on amber. Judge your position and whether a safe stop is possible at the moment the light changes.', driveGoal:amberGoal.en,
      },
    },
    prompt:'Valo vaihtuu vihreästä keltaiseksi niin lähellä viivaa, ettet voi enää pysäyttää autoa vaaratta ja haitatta. Risteyksessä on tilaa. Miten toimit?',
    choices:[
      'Jatkan hallitusti risteyksen läpi ja tarkkailen muuta liikennettä.',
      'Pysäytän auton viivan yli poikittaisen liikenteen eteen.',
      'Peruutan viivan taakse heti risteykseen päästyäni.',
    ],
    correct:0, explanation:'Keltaisella saa tällöin sivuuttaa viivan ja opastimen. Ratkaisun peruste on auton sijainti ja turvallinen pysähtymismahdollisuus valon vaihtuessa.',
  },
  {
    kind:'text', ...amber, id:'liikennevalo-kiihdytys', section:'5 ja 74 § sekä liite 2, kohta 3',
    translations:{
      sv:{
        prompt:'Du ser grönt slå om till gult på så långt håll att du kan stanna. Om du ökar farten kommer du snart inte att hinna stanna. Hur bedömer du situationen?',
        choices:['Jag bedömer stoppmöjligheten först när jag är framme vid linjen.', 'Jag ökar farten så länge jag håller hastighetsbegränsningen.', 'Jag bedömer läget när ljuset växlar och använder den sträcka som då finns för att stanna.'],
        explanation:'Att öka farten efter ljusväxlingen ändrar inte att du kunde ha stannat säkert när ljuset växlade. Börja sakta in i tid.', driveGoal:amberGoal.sv,
      },
      en:{
        prompt:'You see green change to amber far enough away to stop. If you accelerate, you will soon be unable to stop in time. When do you judge the available space?',
        choices:['Only when I am right at the line.', 'I accelerate as long as I stay within the speed limit.', 'When the light changes. I use the space available then to stop.'],
        explanation:'Speeding up afterwards cannot undo the fact that a safe stop was possible when the light changed. Start slowing down in time.', driveGoal:amberGoal.en,
      },
    },
    prompt:'Näet vihreän vaihtuvan keltaiseksi niin kaukaa, että voit pysähtyä. Jos kiihdytät, pysähtyminen ei kohta enää onnistu. Miten arvioit tilanteen?',
    choices:[
      'Arvioin pysähtymistä vasta, kun olen aivan viivalla.',
      'Kiihdytän, jos nopeusrajoitus ei vielä ylity.',
      'Arvioin tilanteen valon vaihtuessa ja käytän siinä olevaa pysähtymistilaa.',
    ],
    correct:2, explanation:'Myöhempi kiihdytys ei tee turvallisesta pysähtymisestä alun perin mahdotonta. Aloita hidastaminen ajoissa.',
  },
  {
    kind:'text', ...arrow, id:'liikennevalo-nuolensuunta', section:'74 § ja liite 2, kohta 4',
    translations:{
      sv:{
        prompt:'Huvudsignalen för din färdriktning är röd. En separat signal visar en grön pil åt vänster. Vilken riktning gäller pilen?',
        choices:['Också rakt fram om ingen svänger vänster.', 'Vänster i pilens riktning.', 'Alla riktningar om jag stannar först.'],
        explanation:'Pilen gäller bara den riktning den visar. Trafik i andra riktningar måste invänta sin egen körsignal.', driveGoal:arrowGoal.sv,
      },
      en:{
        prompt:'The main light for your approach is red. A separate signal shows a green left arrow. Which movement does the arrow allow?',
        choices:['Going straight as well, if nobody is turning left.', 'Turning left in the direction of the arrow.', 'Going in any direction if I stop first.'],
        explanation:'The arrow applies only to the direction it shows. Traffic going in other directions must wait for its own signal.', driveGoal:arrowGoal.en,
      },
    },
    prompt:'Oman tulosuuntasi yleisopastin on punainen ja erillisessä opastimessa palaa vihreä nuoli vasemmalle. Mihin nuoli antaa ajoluvan?',
    choices:[
      'Myös suoraan ajoon, jos vasemmalla ei näy kääntyjiä.',
      'Vasemmalle nuolen osoittamaan suuntaan.',
      'Kaikkiin suuntiin, jos pysähdyn ensin.',
    ],
    correct:1, explanation:'Nuoli koskee vain kuvaamaansa ajosuuntaa. Muiden suuntien liikenne odottaa omaa ajolupaansa.',
  },
  {
    kind:'text', ...arrow, id:'liikennevalo-punainen-nuoli', section:'74 § ja liite 2, kohdat 1 ja 4',
    translations:{
      sv:{
        prompt:'Du står i körfältet för vänstersväng. Vänsterpilen är röd men kön som ska rakt fram börjar köra. Vad gör du?',
        choices:['Väntar före linjen och följer signalen för vänstersväng.', 'Följer med kön som kör rakt fram och svänger bredvid den.', 'Svänger genast om jag inte ser något mötande fordon.'],
        explanation:'Olika färdriktningar kan få grönt vid olika tidpunkter. Den röda pilen gäller även om det inte kommer någon mötande trafik.', driveGoal:arrowGoal.sv,
      },
      en:{
        prompt:'You are in the left-turn lane. Your left arrow is red, but the queue going straight ahead moves off. What do you do?',
        choices:['Wait behind the line and follow the left-turn signal.', 'Follow the queue going straight and turn from alongside it.', 'Turn immediately if I see no oncoming vehicle.'],
        explanation:'Different movements may be released at different times. A red arrow still applies even when no traffic is coming the other way.', driveGoal:arrowGoal.en,
      },
    },
    prompt:'Olet vasemmalle kääntyvien kaistalla. Vasemman käännöksen nuolivalo on punainen, mutta suoraan menevä jono lähtee liikkeelle. Miten toimit?',
    choices:[
      'Pysyn viivan takana ja seuraan vasemman käännöksen opastinta.',
      'Seuraan suoraan menevää jonoa ja käännyn sen rinnalta.',
      'Käännyn heti, jos en näe vastaantulijaa.',
    ],
    correct:0, explanation:'Eri liikesuunnille voidaan antaa ajolupa eri aikaan. Vastaantulijoiden puuttuminen ei kumoa punaisen nuolen kieltoa.',
  },
  {
    kind:'text', ...arrow, id:'liikennevalo-vilkku', section:'48 ja 74 § sekä liite 2, kohta 4',
    translations:{
      sv:{
        prompt:'Pilen för vänstersväng slår om till grönt. Behöver du använda körriktningsvisaren när du svänger?',
        choices:['Bara om trafiken rakt fram också har grönt.', 'Bara om jag svänger över mer än ett körfält.', 'Ja. Jag blinkar vänster i god tid och under hela svängen.'],
        explanation:'Pilsignalen reglerar trafiken. Din körriktningsvisare berättar för andra vad du tänker göra och visar att du svänger.', driveGoal:arrowGoal.sv,
      },
      en:{
        prompt:'The arrow for your left-turn lane turns green. Do you need to use your indicator?',
        choices:['Only if traffic going straight also has green.', 'Only if I turn across more than one lane.', 'Yes. I indicate left in good time and throughout the turn.'],
        explanation:'The arrow controls traffic. Your indicator tells other road users about your intention and the movement you are making.', driveGoal:arrowGoal.en,
      },
    },
    prompt:'Vasemmalle kääntyvien oma nuolivalo vaihtuu vihreäksi. Tarvitseeko sinun näyttää suuntamerkkiä käännöksessä?',
    choices:[
      'Vain jos suoraan ajavilla on samaan aikaan vihreä.',
      'Vain jos käännyn useamman kuin yhden kaistan yli.',
      'Kyllä. Näytän vasenta vilkkua hyvissä ajoin ja käännöksen ajan.',
    ],
    correct:2, explanation:'Nuolivalo ohjaa liikennettä. Auton suuntamerkki kertoo muille sinun aikomuksestasi ja liikkeestäsi.',
  },
  {
    kind:'text', ...yieldJunction, id:'liikennevalo-vilkkuva', section:'8 ja 74 § sekä liite 2, kohta 7 ja liite 3.2, B5',
    translations:{
      sv:{
        prompt:'Signalerna blinkar gult. Du har en väjningstriangel och en bil närmar sig från vänster på den korsande vägen. Vad gör du?',
        choices:['Är särskilt försiktig och väjer för bilen från vänster enligt märket.', 'Kör först eftersom det blinkande ljuset upphäver väjningstriangeln.', 'Väntar på grönt även om signalerna fortsätter blinka gult.'],
        explanation:'Blinkande gult uppmanar till särskild försiktighet. Här avgör väjningstriangeln körordningen också i förhållande till trafik från vänster.', driveGoal:yieldJunctionGoal.sv,
      },
      en:{
        prompt:'The lights are flashing amber. You face a give-way sign and a car is approaching from the left on the crossing road. What do you do?',
        choices:['Take particular care and give way to the car from the left as the sign requires.', 'Go first because the flashing light overrides the sign.', 'Wait for green even if the lights keep flashing amber.'],
        explanation:'Flashing amber calls for particular care. Here the give-way sign determines priority, including for traffic coming from the left.', driveGoal:yieldJunctionGoal.en,
      },
    },
    prompt:'Risteyksen opastimet vilkkuvat keltaista. Sinun tulosuunnassasi on kärkikolmio. Risteävää tietä lähestyy auto vasemmalta. Miten ajat?',
    choices:[
      'Varon erityisesti ja annan vasemmalta tulevan jatkaa kolmion mukaisesti.',
      'Jatkan ensin, koska vilkkuva valo syrjäyttää kärkikolmion.',
      'Odotan vihreää, vaikka valot jäisivät vilkkumaan keltaista.',
    ],
    correct:0, explanation:'Vilkkuva keltainen kehottaa erityiseen varovaisuuteen. Ajovuoro määräytyy tässä väistämismerkin perusteella, myös vasemmalta tulevan suhteen.',
  },
  {
    kind:'text', ...controller, id:'liikennevalo-ohjaajan-merkki', section:'8 ja 65 §',
    translations:{
      sv:{
        prompt:'Du har grönt ljus i korsningen men en trafikdirigerare ger dig stopptecken. Vad gör du?',
        choices:['Följer det gröna ljuset tills trafikdirigeraren spärrar vägen med en bom.', 'Stannar enligt trafikdirigerarens tecken.', 'Fortsätter långsamt om fordonet framför fortsätter.'],
        explanation:'Trafikdirigerarens tecken till dig har företräde. Vänta tills du får tecken att fortsätta.', driveGoal:controllerGoal.sv,
      },
      en:{
        prompt:'The junction light is green for you, but a traffic controller signals you to stop. What do you do?',
        choices:['Follow the green light until the controller puts up a barrier.', 'Stop as directed by the controller.', 'Continue slowly if the vehicle ahead continues.'],
        explanation:'The controller\'s signal to you takes precedence. Wait for the controller to allow you to proceed.', driveGoal:controllerGoal.en,
      },
    },
    prompt:'Risteyksen valot näyttävät sinulle vihreää. Liikenteenohjaaja näyttää sinulle pysäytysmerkkiä. Minkä mukaan toimit?',
    choices:[
      'Seuraan vihreää, kunnes ohjaaja sulkee tien puomilla.',
      'Pysähdyn ohjaajan merkin mukaisesti.',
      'Jatkan hitaasti, jos edellä menevä jatkaa.',
    ],
    correct:1, explanation:'Ohjaajan sinulle antama merkki on ensisijainen. Odota hänen lupaansa jatkaa.',
  },
  {
    kind:'text', ...yieldJunction, id:'liikennevalo-pimeat-valot', section:'8 ja 74 § sekä liite 3.2, B5',
    translations:{
      sv:{
        prompt:'Alla trafikljus är släckta. Du har en väjningstriangel. Hur avgör du vem som ska köra först?',
        choices:['Följer ordningen från den senaste gröna fasen.', 'Släpper bara fram dem som kommer från höger.', 'Följer väjningstriangeln och kontrollerar trafiken från båda hållen.'],
        explanation:'När ljusen inte dirigerar trafiken avgör vägmärken och trafikregler körordningen. Väjningstriangeln innebär att du ska väja för trafiken på den korsande vägen.', driveGoal:yieldJunctionGoal.sv,
      },
      en:{
        prompt:'All traffic lights are out. You face a give-way sign. How do you decide who goes first?',
        choices:['Follow the order of the last green phase.', 'Give way only to traffic from the right.', 'Obey the give-way sign and check traffic from both directions.'],
        explanation:'When the lights are not directing traffic, use the signs and traffic rules to determine priority. The give-way sign requires you to yield to traffic on the crossing road.', driveGoal:yieldJunctionGoal.en,
      },
    },
    prompt:'Kaikki liikennevalot ovat pimeinä. Tulosuunnassasi on kärkikolmio. Miten ratkaiset ajovuoron?',
    choices:[
      'Noudatan edellisen vihreän vuoron mukaista järjestystä.',
      'Päästän vain oikealta tulevat ennen minua.',
      'Noudatan kärkikolmiota ja tarkistan liikenteen molemmista suunnista.',
    ],
    correct:2, explanation:'Kun valot eivät ohjaa, ratkaise ajovuoro merkkien ja liikennesääntöjen mukaan. Kärkikolmio velvoittaa väistämään risteävän tien liikennettä.',
  },
]
