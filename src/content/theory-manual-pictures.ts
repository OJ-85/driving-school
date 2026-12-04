import type { TheoryQuestion } from './theory'

const secondGear = {
  id:'kuva-course-manual-gear-changes-365',
  description:'Auto etenee kakkosvaihteella 30 km/h. Kierrosluku on 3 470 r/min ja kytkin ylhäällä. Edessä on pitkä suora.',
}

const securedHill = {
  id:'kuva-course-manual-hill-start-5',
  description:'Auto seisoo ylämäen lähtöpaikalla. Seisontajarrun kohdalla on valintamerkki, vaihde on N ja nopeus 0 km/h.',
}

export const manualPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-course-manual-launch-4', kind:'picture', scene:{scenarioId:'course-manual-launch',
      description:'Auto seisoo kartioiden edessä. Vaihdenäytössä lukee N, kytkinpolkimen lukema on 0 % ja nopeus on 0 km/h.'},
    prompt:'Välittyykö moottorin veto tässä asennossa pyörille, jos painat pelkästään kaasua?', correct:1,
    explanation:'N tarkoittaa vapaata. Kun olet tarkistanut lähtötilan, paina kytkin pohjaan ja valitse liikkeellelähtöön sopiva vaihde.', section:'5 §',
  },
  {
    id:'kuva-course-manual-launch-18', kind:'picture', scene:{scenarioId:'course-manual-launch',
      description:'Vaihdenäytössä on 1, kytkinpoljin on 100 % painettuna ja auto seisoo. Sininen ruutu on edessä.'},
    prompt:'Merkitseekö valittu ykkösvaihde, että kytkin välittää jo vetoa pyörille?', correct:1,
    explanation:'Pohjaan painettu kytkin katkaisee vedon. Aloita liikkeellelähtö hallitusti lisäämällä hieman kaasua ja nostamalla kytkintä tuntumaan.', section:'5 §',
  },
  {
    id:'kuva-course-manual-launch-38', kind:'picture', scene:{scenarioId:'course-manual-launch',
      description:'Mittaristossa lukee Moottori sammunut. Ykkösvaihde on valittu, kytkinpoljin on ylhäällä ja nopeus on nolla.'},
    prompt:'Pitääkö sinun varmistaa auton paikallaan pysyminen ennen kuin yrität uutta lähtöä?', correct:0,
    explanation:'Pidä auto jarrulla, paina kytkin pohjaan ja valitse tässä autossa vapaa uudelleenkäynnistystä varten. Tarkista ympäristö uudelleen ennen lähtöä.', section:'5 §',
  },
  {
    id:'kuva-course-manual-launch-64', kind:'picture', scene:{scenarioId:'course-manual-launch',
      description:'Moottori sammunut -ilmoitus näkyy yhä. Vaihde on nyt N, kytkinpoljin 100 % painettuna ja nopeus 0 km/h.'},
    prompt:'Onko moottori käynnistynyt pelkästään siksi, että olet vaihtanut vapaalle ja painanut kytkimen pohjaan?', correct:1,
    explanation:'Näytön ilmoitus kertoo moottorin olevan edelleen sammuksissa. Varmista paikallaan pysyminen ja käytä käynnistintä ennen kuin valitset uudelleen ykkösen.', section:'5 §',
  },
  {
    id:'kuva-course-manual-launch-170', kind:'picture', scene:{scenarioId:'course-manual-launch',
      description:'Kytkinpoljin on osittain painettuna, näytössä 45 %. Ykkönen on valittu ja nopeusmittari näyttää 4 km/h.'},
    prompt:'Onko nopeusmittarin mukaan liikkeellelähtö jo alkanut, vaikka kytkinpoljin ei ole vielä kokonaan ylhäällä?', correct:0,
    explanation:'Auto liikkuu jo. Jatka kytkimen nostoa hallitusti ja seuraa ajolinjaa kartioiden välissä. Polkimen tuntumakohta riippuu autosta.', section:'5 §',
  },
  {
    id:'kuva-course-manual-launch-290', kind:'picture', scene:{scenarioId:'course-manual-launch',
      description:'Sinisen ruudun lähin pää on jäänyt keulan alle. Nopeus on 16 km/h, vaihde 1 ja kytkinpoljin 0 %.'},
    prompt:'Pitäisikö sinun painaa kytkintä jatkuvasti osittain alas, jotta voisit jatkaa kuvan suoraa ykkösvaihteella?', correct:1,
    explanation:'Liikkeellelähdön jälkeen voit pitää kytkimen ylhäällä ja säätää vauhtia kaasulla. Tarpeeton luistattaminen kuluttaa kytkintä.', section:'5 §',
  },
  {
    id:'kuva-course-manual-launch-415', kind:'picture', scene:{scenarioId:'course-manual-launch',
      description:'Keltainen pysäytysruutu on lähellä edessä. Ykkösvaihde on valittu, kytkin on ylhäällä ja nopeus on 18 km/h.'},
    prompt:'Riittäisikö tässä pelkkä kytkinpolkimen painaminen pysäyttämään auton hallitusti ruutuun?', correct:1,
    explanation:'Kytkin irrottaa moottorin vedon. Sovita hidastusmatka ruutuun ja käytä jarrua pysähtymiseen. Paina kytkin pohjaan ennen moottorin sammumista.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-4', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Pitkä ajosuora on edessä. Mittaristossa lukee N, 850 r/min ja 0 km/h.'},
    prompt:'Voiko moottori kuvan perusteella käydä, vaikka auto on paikallaan?', correct:0,
    explanation:'Kierroslukumittari näyttää moottorin pyörimisnopeutta ja nopeusmittari auton liikkumisnopeutta. Vapaalla moottori voi käydä tyhjäkäyntiä auton seistessä.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-110', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Ykkösvaihde on valittu. Mittaristossa näkyvät 2 190 r/min, 5 km/h ja osittain painettu kytkinpoljin, 40 %.'},
    prompt:'Kertooko luku 2 190 tässä auton nopeuden?', correct:1,
    explanation:'Yksikkö r/min tarkoittaa moottorin kierroksia minuutissa. Auton nopeus näkyy erikseen kilometreinä tunnissa, ja osittain kytketty voimansiirto mahdollistaa liikkeellelähdön.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-190', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Suoralla radalla nopeus on 15 km/h. Näytössä ovat ykkönen, 2 830 r/min ja kytkin 0 %.'},
    prompt:'Kun vaihdat seuraavaksi kakkoselle tässä autossa, painatko kytkimen pohjaan ennen uuden vaihteen valintaa?', correct:0,
    explanation:'Kevennä kaasua ja irrota veto kytkimellä. Valitse uusi vaihde ja nosta kytkin hallitusti. Valitse vaihtohetki auton ja ajotilanteen mukaan.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-240', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Vaihdenäyttö on vaihtunut kakkoselle. Kytkin on 100 % painettuna, nopeus on 18 km/h ja kierrosluku 1 660 r/min.'},
    prompt:'Onko vaihto vedon kannalta vielä kesken, kun näytössä on jo 2 mutta kytkin on pohjassa?', correct:0,
    explanation:'Vaihde on valittu, mutta moottori ei vielä vedä pyöriä. Nosta kytkin hallitusti, kun olet valinnut nopeuteen sopivan vaihteen.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-290', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Mittarissa näkyvät 22 km/h, vaihde 2 ja 2 590 r/min. Kytkinpoljin on nyt kokonaan ylhäällä.'},
    prompt:'Näkyykö kuvassa, että kytkin on vapautettu kakkosen valinnan jälkeen?', correct:0,
    explanation:'Polkimen lukema on 0 %. Toisin kuin pohjaan painetulla polkimella ajettaessa, veto voi nyt välittyä valitun vaihteen kautta.', section:'5 §',
  },
  {
    id:secondGear.id, kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:secondGear.description},
    prompt:'Onko kakkosvaihteelle aina määrätty sama vaihtonopeus riippumatta siitä, mitä edessä on?', correct:1,
    explanation:'Kuvassa on tilaa jatkaa kiihdytystä ja valita suurempi vaihde. Esimerkiksi ennen mutkaa voit tarvita hidastusta. Arvioi reitti, tarvittava veto ja moottorin käynti yhdessä.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-460', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Suoralla ajetaan kolmosella 34 km/h kierrosluvulla 2 730 r/min. Kytkinpoljin on ylhäällä.'},
    comparison:{primaryLabel:'Kolmosvaihde',referenceLabel:'Kakkosvaihde',reference:secondGear},
    prompt:'Onko kierrosluku kolmosella pienempi kuin vertailukuvassa kakkosella, vaikka auto kulkee nopeammin?', correct:0,
    explanation:'Kakkosella mittarit näyttävät 30 km/h ja 3 470 r/min. Kolmosen pidempi välitys selittää, miksi moottorin kierrosluku voi laskea auton nopeuden kasvaessa.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-590', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Kartiot rajaavat suoraa, jonka päässä näkyy pysäytysruutu. Mittarissa on kolmonen, 44 km/h ja 3 530 r/min.'},
    prompt:'Kun aiot vaihtaa pienemmälle ennen pysäytysruutua, pitääkö sinun sovittaa ensin nopeus pienemmälle vaihteelle sopivaksi?', correct:0,
    explanation:'Varaa jarrutukselle tilaa ja vähennä nopeutta. Valitse pienempi vaihde vasta, kun se sopii vauhtiin, jotta kytkimen nostaminen ei aiheuta äkillistä nykäystä.', section:'5 §',
  },
  {
    id:'kuva-course-manual-gear-changes-730', kind:'picture', scene:{scenarioId:'course-manual-gear-changes',
      description:'Kartiot näkyvät lähempänä auton edessä. Nopeus on 25 km/h, näytössä kakkonen ja kierrosluku 2 980 r/min. Kytkin on ylhäällä.'},
    prompt:'Voitko päätellä pienemmän vaihteen valinnasta yksin, että ehdit pysähtyä ennen ruudun loppua?', correct:1,
    explanation:'Kakkoselle vaihtaminen ei takaa riittävää pysähtymismatkaa. Arvioi jäljellä oleva tila ja jatka hidastamista jarrulla sen mukaan.', section:'5 §',
  },
  {
    id:securedHill.id, kind:'picture', scene:{scenarioId:'course-manual-hill-start',
      description:securedHill.description},
    prompt:'Pitääkö sinun valmistella mäkilähtö ennen kuin vapautat kuvassa kytketyn seisontajarrun?', correct:0,
    explanation:'Varmista lähtötila, valitse ykkönen kytkin pohjassa ja hae sopiva veto. Pidä auto siihen asti jarrulla paikallaan.', section:'5 §',
  },
  {
    id:'kuva-course-manual-hill-start-120', kind:'picture', scene:{scenarioId:'course-manual-hill-start',
      description:'Samassa ylämäessä vaihde on yhä N, seisontajarrun valintamerkki on hävinnyt ja mittari näyttää 1 km/h. Auto vierii taaksepäin.'},
    comparison:{primaryLabel:'Jarrun vapautuksen jälkeen',referenceLabel:'Mäkilähdön alussa',reference:securedHill},
    prompt:'Pitääkö sinun pysäyttää vierivä auto ennen uutta mäkilähtöyritystä?', correct:0,
    explanation:'Paina käyttöjarrua ja varmista auto paikalleen. Vapaalla moottori ei vedä autoa ylämäkeen. Tarkista tila takana ennen kuin yrität uudelleen.', section:'5 §',
  },
  {
    id:'kuva-course-manual-hill-start-260', kind:'picture', scene:{scenarioId:'course-manual-hill-start',
      description:'Seisontajarru on kytketty. Näytössä on ykkönen, kytkinpoljin on osittain painettuna ja nopeus on 0 km/h.'},
    prompt:'Tarkoittaako nopeusmittarin nolla tässä yksin sitä, että moottori olisi sammunut?', correct:1,
    explanation:'Seisontajarru pitää auton paikallaan lähtöä valmisteltaessa. Tarkista moottorin käynti ja vedon tuntuma ennen jarrun vapauttamista.', section:'5 §',
  },
  {
    id:'kuva-course-manual-hill-start-340', kind:'picture', scene:{scenarioId:'course-manual-hill-start',
      description:'Seisontajarrun valintamerkki on poissa. Autossa on ykkönen, kytkin 25 % ja nopeus 2 km/h. Mäkilähtö etenee nyt ylämäkeen.'},
    prompt:'Kannattaako kytkimen nostoa jatkaa tasaisesti, kun auto on lähtenyt hallitusti nousemaan?', correct:0,
    explanation:'Anna vedon kasvaa hallitusti ja seuraa samalla auton kulkua. Äkillinen kytkimen vapautus voi sammuttaa moottorin pienessä vauhdissa.', section:'5 §',
  },
  {
    id:'kuva-course-manual-hill-start-455', kind:'picture', scene:{scenarioId:'course-manual-hill-start',
      description:'Auto liikkuu ylämäkeen 11 km/h ykkösellä. Kytkinpoljin on ylhäällä ja seisontajarru vapautettuna. Sinisen ruudun reunat näkyvät auton sivuilla.'},
    prompt:'Auttaisiko seisontajarrun jättäminen päälle jatkamaan tätä nousua normaalisti?', correct:1,
    explanation:'Kun auto etenee hallitusti moottorin vedolla, seisontajarru kuuluu vapauttaa. Säädä nopeutta ajamiseen tarkoitetuilla hallintalaitteilla.', section:'5 §',
  },
  {
    id:'kuva-course-manual-hill-start-630', kind:'picture', scene:{scenarioId:'course-manual-hill-start',
      description:'Nousun keltainen tavoiteruutu näkyy edessä. Nopeus on 18 km/h, kytkin on ylhäällä ja ykkönen valittuna.'},
    prompt:'Voiko kuljettaja luottaa pelkkään ylämäkeen ja jättää jarrutuksen suunnittelematta ennen pysäytysruutua?', correct:1,
    explanation:'Mäki voi hidastaa autoa, mutta pysähdyspaikka on kuljettajan hallittava. Sovita jarrutus ruudun etäisyyteen ja varmista, ettei auto pysähdyttyään lähde vierimään.', section:'5 ja 41 §',
  },
  {
    id:'kuva-course-manual-hill-start-950', kind:'picture', scene:{scenarioId:'course-manual-hill-start',
      description:'Auto on pysähtynyt keltaiseen ruutuun mäessä. Mittarissa on 0 km/h, kytkin pohjassa ja ykkönen valittuna. Seisontajarru on merkitty kytketyksi.'},
    prompt:'Onko kuvassa käytössä jarru, joka voi pitää auton paikallaan myös käyttöjarrun vapauttamisen jälkeen?', correct:0,
    explanation:'Valintamerkki kertoo seisontajarrun olevan kytketty. Varmista, että auto pysyy todella paikallaan, ennen kuin poistut siitä.', section:'41 §',
  },
]
