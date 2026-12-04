import type { TheoryQuestion } from './theory'
import { inspectionSource } from './technical-checks'

const vehicleAct = {title:'Ajoneuvolaki 82/2021', url:'https://www.finlex.fi/fi/lainsaadanto/2021/82'}
const inspection = {title:'Traficom · Ajokoeohje, ajoneuvon valmistelu', url:inspectionSource}
const tyreGuide = {title:'Traficom · Auton kesä- ja talvirenkaat', url:'https://www.traficom.fi/fi/autoilijat/vinkkeja-liikenteeseen/auton-kesa-ja-talvirenkaat'}

const cabin = {driveId:'course-inspection', driveGoal:'Valmistele ohjaamo lähtöön ja tarkista peilit omasta ajoasennostasi.', reading:inspection}
const belt = {...cabin, driveGoal:'Kiinnitä vyö lähtötarkastuksessa ennen ajoa.'}
const condition = {driveId:'course-technical-inspection', driveGoal:'Tee annettu kuntotarkastus ja päätä havaintosi perusteella, voiko autolla lähteä ajoon.', law:vehicleAct, reading:inspection}
const wheel = {...condition, driveGoal:'Kierrä auto rengastehtävässä ja etsi sivupinnoista vaurioita.'}
const light = {...condition, driveGoal:'Vertaa lähivalojen kuvioita seinällä ajovalotehtävässä.'}
const coolant = {...condition, driveGoal:'Lue kylmän auton nestetaso säiliön merkeistä jäähdytysnestetehtävässä.'}
const oil = {...condition, driveGoal:'Seuraa öljynpainevaloa ennen käynnistystä ja sen jälkeen.'}
const tyres = {driveId:wheel.driveId, driveGoal:wheel.driveGoal, reading:tyreGuide}
const pressure = {...tyres, law:vehicleAct}
const wet = {driveId:'course-braking-wet', driveGoal:'Vertaa jarrutusmatkoja märällä radalla eri lähtönopeuksilla.', reading:tyreGuide}

export const inspectionQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...cabin, id:'lahto-istuin', section:'3 §',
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
    prompt:'Havaitset työnantajan autossa ennen ajoa turvallisuuteen vaikuttavan vian, jota et voi itse korjata. Kenelle ilmoitat siitä?',
    choices:[
      'Jätän merkinnän ainoastaan omaan ajopäiväkirjaani.',
      'Kerron viasta katsastajalle seuraavassa määräaikaiskatsastuksessa.',
      'Ilmoitan viipymättä työnantajalle ja jätän viallisen auton ajoon ottamatta.',
    ],
    correct:2, explanation:'Työntekijänä ajavan on ilmoitettava työnantajalle havaitsemastaan puutteesta, jota hän ei pysty korjaamaan. Kerro, missä vika on ja mitä havaitsit.',
  },
  {
    kind:'text', ...wheel, id:'lahto-pullistuma', section:'12 §',
    prompt:'Auto läpäisi katsastuksen eilen. Tänään eturenkaassa näkyy uusi pullistuma reunakiveen osumisen jälkeen. Miten toimit?',
    choices:[
      'Jätän auton paikalleen ja järjestän vaurioituneen renkaan vaihdon.',
      'Tarkistan vain urasyvyyden ja jatkan, jos se riittää.',
      'Siirrän vaurioituneen renkaan taka-akselille ja käytän sitä normaalisti.',
    ],
    correct:0, explanation:'Sivupinnan pullistuma viittaa renkaan rakenteen vaurioitumiseen. Aiempi katsastus ei kerro renkaan kunnosta iskun jälkeen.',
  },
  {
    kind:'text', ...wheel, id:'lahto-kierros', section:'12 §',
    prompt:'Olet katsonut kuljettajan puoleiset renkaat. Mitä teet ennen kuin kuittaat kaikkien neljän renkaan sivupinnat tarkastetuiksi?',
    choices:[
      'Päättelen toisen puolen kunnon siitä, että auto seisoo suorassa.',
      'Kierrän myös auton toiselle puolelle ja tarkistan sen renkaat.',
      'Varmistan mittaristosta, ettei rengaspaineen varoitusvalo pala.',
    ],
    correct:1, explanation:'Yksittäisen renkaan kyljen vaurio voi jäädä huomaamatta toiselta puolelta autoa. Painevaroitin ei korvaa renkaiden katsomista.',
  },
  {
    kind:'text', ...light, id:'lahto-valokuvio', section:'12 §',
    prompt:'Tarkistat lähivalot tasaisella alustalla seinää vasten. Vasen valo piirtää kuvion, mutta oikea ajovalo on pimeä. Mitä havainnosta seuraa?',
    choices:[
      'Yksi valokuvio riittää vahvistamaan molempien valojen toiminnan.',
      'Kaukovalojen käyttäminen korvaa vian myös vastaantulijoita kohdattaessa.',
      'Oikean lähivalon vika on korjattava ennen lähtöä.',
    ],
    correct:2, explanation:'Vertaamalla valaisimia havaitset, kumpi valo puuttuu. Korjaa vika ja varmista sen jälkeen molempien lähivalojen toiminta.',
  },
  {
    kind:'text', ...light, id:'lahto-valokatkaisin', section:'12 §',
    prompt:'Auton valokytkin on automaattiasennossa kirkkaalla pihalla. Miten tarkistat juuri lähivalojen toiminnan?',
    choices:[
      'Kytken lähivalot käyttöön ja tarkistan molempien valojen tuottaman kuvion.',
      'Tarkistan ainoastaan, että kojelaudan taustavalo palaa.',
      'Katson vilkkujen toiminnan hätävilkkukytkimellä.',
    ],
    correct:0, explanation:'Päiväajovalot voivat palaa automaattiasennossa. Varmista tarkastusta varten, että olet kytkenyt juuri halutun valotoiminnon.',
  },
  {
    kind:'text', ...coolant, id:'lahto-neste', section:'12 §',
    prompt:'Moottori on kylmä ja auto vaakasuoralla alustalla. Jäähdytysneste näkyy läpikuultavassa säiliössä MIN- ja MAX-viivojen välissä. Mitä havainto kertoo?',
    choices:[
      'Neste pitää aina lisätä säiliön korkkiin asti.',
      'Nestetaso on tarkastushetkellä merkityllä alueella.',
      'Kaikki jäähdytysjärjestelmän osat on nyt todettu ehjiksi.',
    ],
    correct:1, explanation:'Säiliön merkinnöistä voi arvioida nesteen määrää avaamatta korkkia. Pelkkä pinnankorkeus ei paljasta kaikkia järjestelmän vikoja.',
  },
  {
    kind:'text', ...coolant, id:'lahto-kuuma', section:'12 §',
    prompt:'Moottori on kuuma ajon jälkeen ja haluat tarkistaa jäähdytysnesteen tason. Miten toimit tämän auton tarkastusohjeen mukaan?',
    choices:[
      'Avaan kuuman säiliön korkin, jotta paine tasaantuu ennen mittausta.',
      'Lisään kylmää vettä heti täydellä teholla käyvään moottoriin.',
      'Odotan moottorin jäähtymistä ja luen pinnan säiliön kyljestä.',
    ],
    correct:2, explanation:'Kuuman paineistetun säiliön avaaminen voi vapauttaa polttavaa nestettä tai höyryä. Tee vertailukelpoinen tarkistus kylmänä auton ohjeen mukaan.',
  },
  {
    kind:'text', ...coolant, id:'lahto-vuoto', section:'12 §',
    prompt:'Kylmän auton jäähdytysneste on taas alle MIN-viivan, vaikka taso korjattiin eilen. Miten valmistelet lähdön?',
    choices:[
      'Selvitän nestehävikin syyn ja korjautan vian ennen ajoa.',
      'Merkitsen alemman tason säiliöön uutena normaalitasona.',
      'Täytän säiliön yli MAX-viivan, jotta neste riittää pidemmälle.',
    ],
    correct:0, explanation:'Toistuva pinnan lasku viittaa häiriöön, kuten vuotoon. Lisäys ei yksin selvitä, mihin neste katoaa.',
  },
  {
    kind:'text', ...oil, id:'lahto-merkkivalo', section:'12 §',
    prompt:'Harjoitusauton punainen öljykannu syttyy virtoja kytkettäessä ja sammuu heti moottorin käynnistyttyä. Miten tulkitset tämän tapahtumasarjan?',
    choices:[
      'Öljynpainehälytys on edelleen aktiivinen.',
      'Se vastaa tämän auton normaalia käynnistystarkistusta.',
      'Öljynvaihdon määräaika on varmasti ylittynyt.',
    ],
    correct:1, explanation:'Tarkkaile lampun käyttäytymistä myös käynnistymisen jälkeen. Tässä autossa sammuminen kuuluu normaaliin käynnistykseen.',
  },
  {
    kind:'text', ...oil, id:'lahto-oljynpaine', section:'12 §',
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
    prompt:'Kesärenkaiden pääurissa on 1,8 mm. Lähdet rankkasateeseen tielle, jossa on vettä ajourissa. Miten arvioit pitoa?',
    choices:[
      'Lain vähimmäissyvyyden ylitys takaa saman märkäpidon kuin uusilla renkailla.',
      'Vähäinen urasyvyys heikentää veden poistumista. Pienennän nopeutta ja jätän lisää väliä.',
      'Ajourissa ajaminen parantaa aina pitoa, koska vesi viilentää renkaita.',
    ],
    correct:1, explanation:'Kuluneen renkaan kyky syrjäyttää vettä on rajallinen. Sovita nopeus sateeseen, veden määrään ja renkaiden kuntoon.',
  },
]
