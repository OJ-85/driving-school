import type { TheoryQuestion } from './theory'

export const examPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-koivula-signals-red-120', kind:'picture', scene:{scenarioId:'koivula-signals-red',description:'Punainen opastin palaa ennen risteystä. Ajoradan poikki kulkee valkoinen viiva.'},
    prompt:'Saatko ylittää kuvan pysäytysviivan punaisen valon palaessa, jos sivukadun auto pysähtyy?', correct:1,
    explanation:'Punainen valo velvoittaa pysähtymään ennen pysäytysviivaa sivukadun auton toiminnasta riippumatta.', section:'8 § ja liite 2',
  },
  {
    id:'kuva-koivula-signals-amber-110', kind:'picture', scene:{scenarioId:'koivula-signals-amber',description:'Oikealla on vihreä valo. Risteyksessä näkyy sivusuunnassa sininen ajoneuvo.'},
    prompt:'Onko sinun vihreästä valosta huolimatta varmistettava, että ajoreittisi on vapaa?', correct:0,
    explanation:'Vihreä valo sallii ajon. Risteyksessä olevaan ajoneuvoon on silti varauduttava.', section:'3 ja 8 §',
  },
  {
    id:'kuva-koivula-protected-left-110', kind:'picture', scene:{scenarioId:'koivula-protected-left',description:'Vasemmalle osoittava nuolivalo on punainen. Kaistan edessä näkyy pysäytysviiva.'},
    prompt:'Koskeeko kuvan punainen nuolivalo vasemmalle kääntyvää kuljettajaa?', correct:0,
    explanation:'Nuoli ohjaa osoittamansa suunnan liikennettä. Odota ennen pysäytysviivaa, kun vasen nuoli on punainen.', section:'8 § ja liite 2',
  },
  {
    id:'kuva-koivula-rain-yield-125', kind:'picture', scene:{scenarioId:'koivula-rain-yield',description:'Tuulilasissa on sadepisaroita. Risteyksen oikealla puolella on kärkikolmio.'},
    prompt:'Poistaako tuulilasin heikentynyt näkyvyys velvollisuutesi väistää risteävää liikennettä?', correct:1,
    explanation:'Kärkikolmio määrää väistämään. Käytä pyyhkimiä ja sovita lähestyminen siihen, miten hyvin näet risteävän kadun.', section:'5 § ja liite 3.2, B5',
  },
  {
    id:'kuva-koivula-snowbank-yield-145', kind:'picture', scene:{scenarioId:'koivula-snowbank-yield',description:'Luminen ajorata johtaa kärkikolmiolle. Pientareella näkyy lumikasa, eikä väistämisviiva erotu.'},
    prompt:'Pitääkö sinun selvittää lumivallin taakse jäävä liikenne ennen ajolinjojen risteämistä?', correct:0,
    explanation:'Katveessa voi lähestyä ajoneuvo. Etene näkyvyyden mukaan niin, että voit edelleen antaa sille tietä.', section:'5 ja 25 §',
  },
  {
    id:'kuva-koivula-empty-120', kind:'picture', scene:{scenarioId:'koivula-empty',description:'Edessä on merkitsemätön neljän kadun risteys. Kuvassa ei näy lähestyviä autoja.'},
    prompt:'Voitko päätellä tyhjästä risteyksestä, että myös seuraavassa samanlaisessa risteyksessä sinulla on etuajo-oikeus?', correct:1,
    explanation:'Arvioi jokainen risteys erikseen. Tasa-arvoisessa risteyksessä väistät oikealta lähestyvää ajoneuvoa.', section:'24 §',
  },
  {
    id:'kuva-koivula-stop-155', kind:'picture', scene:{scenarioId:'koivula-stop',description:'STOP-merkki ja pysäytysviiva näkyvät edessä. Mittariston nopeuslukema on 36 km/h.'},
    prompt:'Riittääkö tässä vauhdin hidastaminen kävelynopeuteen pysäytysviivalla?', correct:1,
    explanation:'STOP-merkin kohdalla pyörien on pysähdyttävä. Kuvan pysäytysviiva osoittaa pysähtymispaikan.', section:'liite 3.2, B6',
  },
  {
    id:'kuva-koivula-priority-road-100', kind:'picture', scene:{scenarioId:'koivula-priority-road',description:'Edessä aukeaa risteys. Oikealla sivukadulla on sininen auto ja oman ajokaistan nopeusrajoitus on 30 km/h.'},
    prompt:'Osoittaako pelkkä mittaristossa näkyvä nopeusrajoitus, kumman auton kuuluu väistää?', correct:1,
    explanation:'Nopeusrajoitus määrää suurimman sallitun nopeuden. Selvitä ajojärjestys liikenteenohjauksesta ja väistämissäännöistä.', section:'8 ja 24 §',
  },
  {
    id:'kuva-koivula-pedestrian-150', kind:'picture', scene:{scenarioId:'koivula-pedestrian',description:'Jalankulkija on suojatien oikeassa reunassa. Auto lähestyy valkoisia raitoja.'},
    prompt:'Onko lähestymisnopeutesi annettava mahdollisuus pysähtyä ennen kuvan suojatietä?', correct:0,
    explanation:'Suojatietä lähestyttäessä auton on voitava pysähtyä ennen ylityskohtaa. Anna kävelijän ylittää esteettä.', section:'27 §',
  },
  {
    id:'kuva-koivula-pedestrian-fog-90', kind:'picture', scene:{scenarioId:'koivula-pedestrian-fog',description:'Harmaassa sumussa suojatie näkyy heikosti. Lähivalot valaisevat vain osan edessä olevasta tiestä.'},
    prompt:'Voitko valita nopeuden yksinomaan rajoitusmerkin mukaan, kun tien näkyvä osuus lyhenee näin?', correct:1,
    explanation:'Sumussa turvallinen nopeus voi olla rajoitusta pienempi. Pysäyttämiseen tarvittavan matkan on mahduttava näkyvälle tieosuudelle.', section:'5 §',
  },
  {
    id:'kuva-koivula-pedestrian-low-sun-120', kind:'picture', scene:{scenarioId:'koivula-pedestrian-low-sun',description:'Matala aurinko paistaa edestä ja suojatien raidat erottuvat heikosti.'},
    prompt:'Onko tässä syytä hidastaa jo ennen häikäisyn peittämää ylityskohtaa?', correct:0,
    explanation:'Vastavalo heikentää jalankulkijan erottumista. Jätä aikaa havainnointiin ja tarvittaessa pysähtymiseen.', section:'5 ja 27 §',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-125', kind:'picture', scene:{scenarioId:'koivula-pedestrian-snowfall',description:'Lumipeitteisen kadun reunassa on suojatiemerkki. Jalankulkija lähestyy ylityskohtaa.'},
    prompt:'Tunnistatko suojatien liikennemerkistä myös silloin, kun lumi peittää raidat?', correct:0,
    explanation:'Suojatie voidaan osoittaa liikennemerkillä. Maalauksen peittyminen ei poista merkillä osoitettua suojatietä.', section:'2 ja 27 §',
  },
  {
    id:'kuva-koivula-pedestrian-cold-start-6', kind:'picture', scene:{scenarioId:'koivula-pedestrian-cold-start',description:'Auto seisoo ja tuulilasi on läpeensä huurussa. Ajoradan reunoja on vaikea erottaa.'},
    prompt:'Voitko lähteä kuvan autolla liikkeelle pelkästään sivupeilien näkymän perusteella?', correct:1,
    explanation:'Varmista ennen liikkeellelähtöä riittävä näkyvyys ajosuuntaan. Suuntaa lämmin puhallus lasille ja odota näkymän kirkastumista.', section:'3 ja 5 §',
  },
  {
    id:'kuva-koivula-stopped-at-crossing-130', kind:'picture', scene:{scenarioId:'koivula-stopped-at-crossing',description:'Oikealla kaistalla seisoo pakettiauto suojatien edessä. Auton oikealta puolelta tuleva jalankulkija voi jäädä piiloon.'},
    prompt:'Voiko pakettiauto tässä peittää kävelijän, vaikka omalla kaistallasi ei vielä näy ketään?', correct:0,
    explanation:'Pakettiauton kori peittää näkymän suojatien oikeaan päähän. Pysähdy ennen auton ohittamista ja tarkista ylityskohta.', section:'27 §',
  },
  {
    id:'kuva-koivula-pedestrian-night-150', kind:'picture', scene:{scenarioId:'koivula-pedestrian-night',description:'Suojatiellä on pimeää. Kävelijä erottuu oikeassa reunassa ja kadulla on valaisimia.'},
    prompt:'Poistaako kuvassa näkyvä katuvalaistus tarpeen varautua pysähtymään suojatien eteen?', correct:1,
    explanation:'Katuvalot auttavat havaitsemaan kävelijän. Velvollisuus antaa hänelle esteetön kulku koskee myös valaistua suojatietä.', section:'27 §',
  },
  {
    id:'kuva-koivula-departure-50', kind:'picture', scene:{scenarioId:'koivula-departure',description:'Auto on kadun oikeassa reunassa pysäköintitaskussa. Peileistä näkyy takana jatkuvaa katua.'},
    prompt:'Pitääkö sinun tarkistaa myös vasen katve ennen kuin lähdet tästä taskusta ajokaistalle?', correct:0,
    explanation:'Tien reunasta lähtevä varmistaa, että liikkeellelähtö onnistuu turvallisesti. Peilin ulkopuolelle voi jäädä lähestyvä ajoneuvo.', section:'35 §',
  },
  {
    id:'kuva-koivula-lane-change-left-70', kind:'picture', scene:{scenarioId:'koivula-lane-change-left',description:'Ajat monikaistaisella kadulla. Oikealla on 40 km/h -merkki.'},
    prompt:'Saako kaistanvaihdon valmistelussa ylittää kuvan 40 km/h -rajoituksen paremman välin tavoittamiseksi?', correct:1,
    explanation:'Suurin sallittu nopeus koskee myös kaistanvaihtoa. Valitse liikenteestä turvallinen väli.', section:'5 § ja liite 3.3, C32',
  },
  {
    id:'kuva-koivula-lane-change-right-110', kind:'picture', scene:{scenarioId:'koivula-lane-change-right',description:'Oikealla on samaan suuntaan jatkuva ajokaista. Kaistojen välissä on katkoviiva.'},
    prompt:'Pitääkö sinun näyttää suuntamerkkiä siirtyessäsi kuvan oikeanpuoleiselle kaistalle?', correct:0,
    explanation:'Kaistanvaihdosta ilmoitetaan suuntamerkillä hyvissä ajoin. Tarkista myös peili ja katve ennen sivuttaissiirtymää.', section:'35 ja 48 §',
  },
  {
    id:'kuva-koivula-bus-arrival-95', kind:'picture', scene:{scenarioId:'koivula-bus-arrival',description:'Linja-auto on edellä oikealla lähellä pysäkkimerkkiä. Lähestyt sitä samalla kadulla.'},
    prompt:'Pitääkö sinun jättää tilaa siltä varalta, että kuvan linja-auto hidastaa pysäkille?', correct:0,
    explanation:'Etäisyyden tulee riittää peräänajon välttämiseen. Pysäkkiä lähestyvän bussin hidastumiseen on varauduttava.', section:'20 §',
  },
  {
    id:'kuva-koivula-bus-departure-150', kind:'picture', scene:{scenarioId:'koivula-bus-departure',description:'Bussi on oikealla pysäkin kohdalla. Mittaristossa näkyvä rajoitus on 40 km/h.'},
    prompt:'Jos kuvan pysäkiltä lähtevä bussi näyttää suuntamerkkiä, saatko kiihdyttämällä sulkea sen välin?', correct:1,
    explanation:'Enintään 60 km/h -rajoituksella pysäkiltä lähtevälle, suuntamerkkiä näyttävälle linja-autolle on annettava esteetön kulku samalla tai viereisellä ajokaistalla lähestyttäessä.', section:'26 §',
  },
  {
    id:'kuva-koivula-rural-right-75', kind:'picture', scene:{scenarioId:'koivula-rural-right',description:'Olet sivutiellä kärkikolmion takana. Maantie kulkee kuvan poikki ja olet kääntymässä oikealle.'},
    translations:{
      sv:{prompt:'Måste du väja för trafiken som kommer från vänster på landsvägen även när du svänger höger?',
        description:'Du är på en sidoväg vid ett väjningspliktsmärke. Landsvägen går tvärs över bilden och du ska svänga höger.',
        explanation:'Väjningspliktsmärket betyder att du ska väja för fordon på den korsande vägen. Sväng höger när luckan är tillräcklig.'},
      en:{prompt:'Must you give way to traffic coming from the left on the main road even when you are turning right?',
        description:'You are on a side road at a give-way sign. The main road runs across the picture and you are about to turn right.',
        explanation:'The give-way sign requires you to give way to vehicles on the crossing road. Turn right when there is a sufficient gap.'},
    },
    prompt:'Onko sinun väistettävä vasemmalta tulevaa maantieliikennettä myös oikealle kääntyessäsi?', correct:0,
    explanation:'Kärkikolmio velvoittaa väistämään risteävän tien ajoneuvoja. Liity oikealle vasta, kun väli riittää.', section:'liite 3.2, B5',
  },
  {
    id:'kuva-koivula-rural-left-80', kind:'picture', scene:{scenarioId:'koivula-rural-left',description:'Lähestyt maantietä kolmiorivillä merkityltä sivutieltä. Aiot kääntyä vasemmalle.'},
    translations:{
      sv:{prompt:'Räcker det att kontrollera trafiken från vänster när du ska svänga vänster här?',
        description:'Du närmar dig landsvägen från en sidoväg med en rad väjningstrianglar. Du tänker svänga vänster.',
        explanation:'Du korsar det närmaste körfältet och svänger in i det bortre. Kontrollera att det finns en tillräcklig lucka åt båda hållen.'},
      en:{prompt:'When turning left here, is it enough to check only for cars approaching from the left?',
        description:'You approach the main road from a side road marked with a row of give-way triangles. You intend to turn left.',
        explanation:'You cross the near lane and join the far lane. Check that there is a sufficient gap in both directions.'},
    },
    prompt:'Riittääkö tässä vasemmalle kääntyessäsi vain vasemmalta lähestyvien autojen tarkistus?', correct:1,
    explanation:'Käännös ylittää lähimmän kaistan ja liittyy kauemmalle kaistalle. Tarkista riittävä väli kummastakin suunnasta.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-koivula-overtaking-meet-100', kind:'picture', scene:{scenarioId:'koivula-overtaking-meet',description:'Maantien keskellä kulkee kaksi yhtenäistä viivaa. Edellä näkyy samaan suuntaan ajava auto.'},
    translations:{
      sv:{prompt:'Får du korsa den dubbla spärrlinjen på bilden för en vanlig omkörning?',
        description:'Två heldragna linjer löper längs landsvägens mitt. En bil kör framför dig i samma riktning.',
        explanation:'Du får inte korsa en spärrlinje på din sida som skiljer körriktningarna åt för en vanlig omkörning. Anpassa farten till bilen framför dig.'},
      en:{prompt:'May you cross the double solid line shown here for an ordinary overtake?',
        description:'Two solid lines run down the middle of the road. A car is travelling ahead of you in the same direction.',
        explanation:'For an ordinary overtake, you must stay on your side of a solid line separating opposing traffic. Match your speed to the vehicle ahead.'},
    },
    prompt:'Saatko ylittää kuvan kaksoissulkuviivan tavallista ohitusta varten?', correct:1,
    explanation:'Ajoneuvon puolella olevaa ajosuuntia erottavaa sulkuviivaa ei saa ylittää tavallista ohitusta varten. Sovita nopeus edellä ajavan mukaan.', section:'8 § ja tiemerkintä K3',
  },
  {
    id:'kuva-koivula-overtaking-pass-140', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',description:'Suoralla maantiellä keskiviiva on katkoviiva. Edellä kulkee auto.'},
    translations:{
      sv:{prompt:'Måste du också bedöma hur lång fri sträcka du behöver för omkörningen innan du korsar mittlinjen?',
        description:'Mittlinjen på den raka landsvägen är streckad. En bil kör framför dig.',
        explanation:'En streckad linje räcker inte för att en omkörning ska vara säker. Kontrollera sikten, den fria sträckan och att du kan återvända till din sida.'},
      en:{prompt:'Must you also judge how much clear road you need to overtake before crossing this centre line?',
        description:'A broken centre line runs along the straight road. A car is travelling ahead of you.',
        explanation:'A broken line alone does not make an overtake safe. Check your view, the clear distance ahead and whether you can return to your side safely.'},
    },
    prompt:'Onko sinun arvioitava myös ohitukseen tarvittava vapaa matka ennen kuvan keskiviivan ylittämistä?', correct:0,
    explanation:'Katkoviiva ei yksin tee ohituksesta turvallista. Varmista näkyvyys, vapaa tila ja mahdollisuus palata omalle puolelle.', section:'32 §',
  },
  {
    id:'kuva-koivula-roundabout-first-82', kind:'picture', scene:{scenarioId:'koivula-roundabout-first',description:'Olet liittymässä pieneen liikenneympyrään. Vasemmalta lähestyy auto kiertotilassa. Tavoitteesi on ensimmäinen poistumistie.'},
    translations:{
      sv:{prompt:'Ska du blinka höger i god tid när du ska ta den första avfarten?',
        description:'Du är på väg in i en liten cirkulationsplats. En bil närmar sig från vänster inne i cirkulationsplatsen. Du ska ta den första avfarten.',
        explanation:'Visa med blinkersen i god tid att du ska köra ut. Den första avfarten kommer direkt efter infarten.'},
      en:{prompt:'Should you signal right in good time when you intend to take the first exit?',
        description:'You are approaching a small roundabout. A circulating car is approaching from the left. You intend to take the first exit.',
        explanation:'Signal in good time before leaving. The first exit comes up immediately after you enter.'},
    },
    prompt:'Pitääkö ensimmäisestä poistumisesta ilmoittaa oikealla vilkulla riittävän aikaisin?', correct:0,
    explanation:'Näytä suuntamerkki hyvissä ajoin ennen poistumista. Ensimmäinen poistumistie tulee kohdalle heti liittymisen jälkeen.', section:'48 §',
  },
  {
    id:'kuva-koivula-roundabout-third-135', kind:'picture', scene:{scenarioId:'koivula-roundabout-third',description:'Sininen auto on liikenneympyrässä hyvin lähellä tulosuuntasi väistämisviivaa. Aiot jatkaa kolmanteen liittymään.'},
    translations:{
      sv:{prompt:'Får du köra in direkt framför bilen i cirkulationsplatsen för att du ska ta den tredje avfarten?',
        description:'En blå bil i cirkulationsplatsen är mycket nära väjningslinjen vid din infart. Du tänker ta den tredje avfarten.',
        explanation:'Din färdväg ändrar inte väjningsplikten vid infarten. Låt bilen i cirkulationsplatsen fortsätta obehindrat.'},
      en:{prompt:'Does taking the third exit allow you to enter directly in front of the circulating car?',
        description:'A blue car on the roundabout is very close to the give-way line at your entry. You intend to take the third exit.',
        explanation:'Your choice of exit does not change your duty to give way on entry. Let the circulating car continue unhindered.'},
    },
    prompt:'Antaako kolmas poistumistie sinulle luvan liittyä suoraan kuvassa kiertävän auton eteen?', correct:1,
    explanation:'Oma reittisi ei muuta väistämisvelvollisuutta liittyessä. Jätä kiertävälle ajoneuvolle esteetön kulku.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-koivula-cycle-turn-117', kind:'picture', scene:{scenarioId:'koivula-cycle-turn',description:'Oikealle haarautuvan kadun poikki jatkuu punertava pyörätie. Olet lähestymässä käännöstä.'},
    prompt:'Onko oikealle kääntyessäsi tarkistettava myös samaan suuntaan kulkeva pyöräliikenne?', correct:0,
    explanation:'Pyöräilijä voi lähestyä oikealta takaa. Kääntyvä väistää risteävää tietä ylittävää pyöräilijää.', section:'24 §',
  },
  {
    id:'kuva-koivula-left-turn-96', kind:'picture', scene:{scenarioId:'koivula-left-turn',description:'Vastaantuleva auto näkyy edessä ja aiot kääntyä vasemmalle sivukadulle.'},
    prompt:'Voitko kääntyä vastaantulijan eteen sillä perusteella, että olet jo ryhmittynyt keskiviivan viereen?', correct:1,
    explanation:'Ryhmittyminen valmistaa käännöstä. Ennen vastaantulevan kaistan ylitystä on annettava tilaa vastaantulevalle liikenteelle.', section:'24 §',
  },
  {
    id:'kuva-koivula-parking-square-65', kind:'picture', scene:{scenarioId:'koivula-parking-square',description:'Kauppakadun oikealla puolella on merkittyjä pysäköintiruutuja ja P-merkki.'},
    prompt:'Saako auton jättää kuvassa olevaan merkittyyn pysäköintiruutuun niin, että osa autosta jää ruudun ulkopuolelle?', correct:1,
    explanation:'Valitse riittävän suuri paikka ja pysäköi ajoneuvo kokonaan merkittyyn ruutuun.', section:'38 §',
  },
  {
    id:'kuva-koivula-parking-parallel-89', kind:'picture', scene:{scenarioId:'koivula-parking-parallel',description:'Oikealla on kadun suuntainen pysäköintipaikka. Oikeassa peilissä näkyy toinen ajoneuvo.'},
    prompt:'Onko sinun varmistettava vapaa tila myös takana, jos peruutat tähän paikkaan?', correct:0,
    explanation:'Peruuttaminen edellyttää varmistumista siitä, että liike onnistuu vaaratta ja muita tarpeettomasti estämättä.', section:'34 §',
  },
  {
    id:'kuva-koivula-narrow-priority-115', kind:'picture', scene:{scenarioId:'koivula-narrow-priority',description:'Pysäköity punainen auto kaventaa ajotilaa kadun oikeassa reunassa.'},
    prompt:'Tarvitsetko sivusuunnassa tilaa myös pysäköidyn auton puolella, kun sivuutat sen?', correct:0,
    explanation:'Sovita nopeus ja ajolinja niin, että pysäköidyn ajoneuvon sivuuttaminen onnistuu turvallisesti.', section:'3 ja 5 §',
  },
  {
    id:'kuva-koivula-narrow-yield-100', kind:'picture', scene:{scenarioId:'koivula-narrow-yield',description:'Kadun oikeassa reunassa on pysäköity auto. Samalla puolella näkyy pyöreä väistämisvelvollisuutta kohtaamistilanteessa osoittava merkki.'},
    prompt:'Saako kuvan kohtaamismerkin ohittaa vastaantulijaa pakottaen, jos oma auto ehtii ensin kavennuksen alkuun?', correct:1,
    explanation:'B4 osoittaa väistämisvelvollisuuden kohdattaessa. Odota ennen kavennusta, jos vastaantulijan kanssa ei mahdu kohtaamaan turvallisesti.', section:'liite 3.2, B4',
  },
  {
    id:'kuva-koivula-school-zone-145', kind:'picture', scene:{scenarioId:'koivula-school-zone',description:'Ajat koulurakennuksen vierellä. Nopeusnäyttö on 43 km/h ja mittariston rajoitus 40 km/h.'},
    prompt:'Onko kuvan nopeus jo rajoituksen yläpuolella ennen seuraavaa liikennemerkkiä?', correct:0,
    explanation:'Kuvan auton nopeus ylittää voimassa olevan 40 km/h rajoituksen. Tarkkaile lisäksi koulun reunalla liikkuvia lapsia.', section:'5 § ja liite 3.3, C32',
  },
  {
    id:'kuva-koivula-pedestrian-dusk-92', kind:'picture', scene:{scenarioId:'koivula-pedestrian-dusk',description:'Hämärällä kadulla näkyvät lähivalojen keilat. Edempänä on suojatie ja kävelijä sen oikeassa reunassa.'},
    prompt:'Voitko olettaa kävelijän väistävän autoasi, koska lähivalosi näkyvät hänelle?', correct:1,
    explanation:'Ajovalot auttavat havaitsemaan auton. Kuljettajan on silti annettava esteetön kulku suojatiellä olevalle tai sille valmistautuvalle jalankulkijalle.', section:'27 §',
  },
  {
    id:'kuva-koivula-right-90', kind:'picture', scene:{scenarioId:'koivula-right',description:'Edessä on sivukatuja asuinalueella. Risteyksessä ei näy väistämisvelvollisuuden osoittavaa merkkiä tai liikennevaloa.'},
    prompt:'Velvoittaako tasa-arvoinen risteys sinua väistämään myös oikealta lähestyvää polkupyörää, joka ajaa sivukadun ajoradalla?', correct:0,
    explanation:'Polkupyörä on ajoneuvo. Kun muuta väistämisperustetta ei ole, oikealta lähestyvää ajoneuvoa väistetään.', section:'24 §',
  },
]
