import type { TheoryQuestion } from './theory'

export const laneAndSurfaceQuestions: TheoryQuestion[] = [
  {
    id:'riski-oikealta-ohi', kind:'risk', scene:{clip:'asemakatu-oikealta-ohi',
      description:'Oikealla kulkeva sininen auto näkyy ensin sivuikkunasta ja sitten tuulilasin läpi. Kuljettaja antaa välin kasvaa ennen siirtymistä oikealle.'},
    prompt:'Miksi kuljettaja pysyy vielä vasemmalla, kun sinisen auton perä tulee näkyviin edessä?',
    choices:['Oikealle saa siirtyä vasta seuraavassa risteyksessä.','Autojen väliin tarvitaan tilaa myös kaistanvaihdon jälkeen.','Sinisen auton pitää näyttää vilkkua ennen kuin sen taakse voi siirtyä.'], correct:1,
    explanation:'Auto on vasta ohittanut oman auton keulan. Anna välin kasvaa ja tarkista oikea kaista uudelleen ennen sivuttaissiirtymää.', section:'35 §',
  },
  {
    id:'riski-ulkokaistan-auto', kind:'risk', scene:{clip:'asemanaukio-ulkokaistan-auto',
      description:'Kuljettaja katsoo liikenneympyrässä oikeaan peiliin ja olan yli. Ulkokaistalla on sininen auto. Kuljettaja näyttää vilkkua ja aloittaa kaistanvaihdon. Autot osuvat yhteen.'},
    prompt:'Miten kuljettajan olisi pitänyt toimia nähtyään sinisen auton liikenneympyrän ulkokaistalla?',
    choices:['Siirtyä heti, kun oma suuntamerkki näkyy.','Ohjata lähemmäs sinistä autoa, jotta sen kuljettaja hidastaa.','Jatkaa omalla kaistalla ja etsiä turvallinen väli.'], correct:2,
    explanation:'Olan yli katsominen paljastaa ajoneuvon viereisellä kaistalla. Pysy sisäkaistalla ja siirry ulommaksi vasta, kun se onnistuu turvallisesti.', section:'35 §',
  },
  {
    id:'riski-pehmea-ura', kind:'risk', scene:{clip:'soratie-uran-lahestyminen',
      description:'Soratiellä näkyy tumma pitkittäinen ura. Nopeus laskee jo ennen kuin auton oikeat renkaat saavuttavat sen.'},
    prompt:'Mitä hyötyä kuljettajalle on siitä, että nopeus laskee jo uran edessä?',
    choices:['Pehmeään kohtaan voi ajaa tasaisemmin ja rauhallisemmin.','Renkaiden pito on sen jälkeen sama koko tien leveydellä.','Uran syvyyttä ei enää tarvitse tarkkailla.'], correct:0,
    explanation:'Pehmeän kohdan pito voi poiketa muusta tiestä. Kun hidastat ennen sitä, auton hallinta vaatii vähemmän jarrutusta pidon muuttuessa.', section:'5 §',
  },
  {
    id:'riski-saderisteys-vasen', kind:'risk', scene:{clip:'koivukatu-sateessa-vasemmalta',
      description:'Pyyhkimet käyvät. Kuljettaja katsoo ensin oikealle ja sitten vasemmalle. Sininen auto lähestyy vasemmalta. Jarrutus alkaa myöhään ja autot törmäävät.'},
    prompt:'Miksi kuljettajan olisi pitänyt hidastaa jo ennen katseen kääntämistä vasemmalle?',
    choices:['Vasemmalle saa katsoa vain auton seistessä.','Molempien suuntien tarkistamiseen ja väistämiseen tarvitaan aikaa.','Pyyhkimiä saa käyttää vain kävelyvauhdissa.'], correct:1,
    explanation:'Väistämisvelvollisen pitää lähestyä sellaisella nopeudella, että hän ehtii sekä tarkistaa risteävän tien että tarvittaessa pysähtyä ennen sitä.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-oikealta-katve', kind:'picture', scene:{scenarioId:'koivula-lane-change-right',
      description:'Oikean sivuikkunan vieressä on sininen auto. Tiemerkinnät erottavat ajokaistat toisistaan.'},
    prompt:'Voitko aloittaa kaistanvaihdon kohti sivuikkunassa näkyvää autoa?', correct:1,
    explanation:'Viereinen auto on vielä rinnalla. Säilytä oma ajolinjasi, kunnes tilaa on ja olet tarkistanut kaistan uudelleen.', section:'35 §',
  },
  {
    id:'kuva-oikealta-ohittanut', kind:'picture', scene:{scenarioId:'koivula-lane-change-right',
      description:'Sinisen auton takakulma näkyy tuulilasin oikeassa laidassa. Auto on hiukan edellä viereisellä kaistalla.'},
    prompt:'Riittääkö sinisen auton takakulman näkeminen osoittamaan, että turvaväli sen taakse on riittävä?', correct:1,
    explanation:'Takakulman paikka kertoo auton päässeen edelle. Arvioi myös välin pituus, sen muutos ja muu liikenne ennen kaistanvaihtoa.', section:'35 §',
  },
  {
    id:'kuva-oikealta-vaihto', kind:'picture', scene:{scenarioId:'koivula-lane-change-right',
      description:'Sininen auto on kauempana edessä oikealla kaistalla. Mittariston oikean suuntavalon merkkivalo palaa.'},
    prompt:'Pitääkö oikean kaistan liikennettä seurata vielä oman suuntamerkin antamisen jälkeenkin?', correct:0,
    explanation:'Tilanne voi muuttua merkin antamisen jälkeen. Varmista koko siirtymisen ajan, että kaistanvaihto onnistuu turvallisesti.', section:'35 ja 48 §',
  },
  {
    id:'kuva-ulkokaista-peili', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',
      description:'Liikenneympyrä kaartuu vasemmalle. Korostetussa oikeassa sivupeilissä näkyy sininen auto.'},
    prompt:'Antaako peilissä näkyvä sininen auto aiheen tarkistaa myös oikean katveen ennen siirtymistä ulkokaistalle?', correct:0,
    explanation:'Peili näyttää vain osan viereisestä kaistasta. Selvitä myös rinnalla olevan liikenteen sijainti ennen siirtymistä.', section:'35 §',
  },
  {
    id:'kuva-ulkokaista-olkatarkistus', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',
      description:'Kuljettaja katsoo oikean olan yli. Sininen auto näkyy liikenneympyrän viereisellä kaistalla.'},
    prompt:'Onko kuvassa turvallista ohjata suoraan sinisen auton kaistalle?', correct:1,
    explanation:'Vieressä ajavalle on jätettävä tilaa. Jatka omalla kaistallasi, kunnes voit vaihtaa kaistaa vaarantamatta muita.', section:'35 §',
  },
  {
    id:'kuva-ulkokaista-siirtyma', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',
      description:'Kuljettaja katsoo jälleen eteenpäin liikenneympyrässä. Oikeassa peilissä näkyy sininen auto aivan lähellä.'},
    prompt:'Jos ulkokaistalle siirtyminen pakottaisi sinisen auton jarruttamaan voimakkaasti, pitääkö sinun lykätä siirtymistä?', correct:0,
    explanation:'Kaistaa vaihtavan pitää huolehtia siirtymisen turvallisuudesta. Jatka tarvittaessa liikenneympyrässä omalla kaistallasi.', section:'35 §',
  },
  {
    id:'kuva-ura-ennen-jarrua', kind:'picture', scene:{scenarioId:'soratie-kelirikko',
      description:'Soratiellä erottuu tumma ura auton edessä oikealla. Mittarissa näkyy 35 km/h ja rajoitus on 50 km/h.'},
    prompt:'Onko edessä näkyvän uran takia perusteltua hidastaa, vaikka mittarinopeus on alle rajoituksen?', correct:0,
    explanation:'Tien kunto vaikuttaa sopivaan nopeuteen. Sovita vauhti pehmeään kohtaan jo sillä tienosalla, jolla pito on vielä tasaisempi.', section:'5 §',
  },
  {
    id:'kuva-ura-tavoitevauhti', kind:'picture', scene:{scenarioId:'soratie-kelirikko',
      description:'Tumma ura lähestyy soratien oikealla puolella. Nopeusmittari näyttää 20 km/h ja rajoitusmerkki 50 km/h.'},
    prompt:'Osoittaako mittarin lukema, että juuri 20 km/h olisi sopiva nopeus jokaisella kelirikkotiellä?', correct:1,
    explanation:'Tässä ajossa 20 km/h on harjoituksen tavoitevauhti. Sopiva nopeus riippuu muun muassa uran kunnosta, näkyvyydestä ja auton hallittavuudesta.', section:'5 §',
  },
  {
    id:'kuva-ura-oikeat-renkaat', kind:'picture', scene:{scenarioId:'soratie-kelirikko',
      description:'Pitkä tumma ura jatkuu aivan auton eteen oikealle. Vasemman puolen sorapinta näyttää tasaisemmalta ja mittarissa näkyy 16 km/h.'},
    prompt:'Onko tässä syytä välttää äkillistä ohjausliikettä, kun tien pinta on erilainen auton eri puolilla?', correct:0,
    explanation:'Pehmeä ura voi muuttaa auton kulkua. Pidä vauhti maltillisena ja tee tarvittavat ohjausliikkeet rauhallisesti.', section:'5 §',
  },
  {
    id:'kuva-saderisteys-oikea', kind:'picture', scene:{scenarioId:'koivula-rain-yield',
      description:'Kuljettaja katsoo oikealle sateisessa risteyksessä. Kuvassa näkyy sivukadun rakennuksia ja mittarissa 28 km/h.'},
    prompt:'Voiko kuljettaja tämän oikealle suunnatun havainnon perusteella päätellä myös vasemmalta tulevan tien vapaaksi?', correct:1,
    explanation:'Oikealle katsomalla näet vain toisen lähestymissuunnan. Jätä aikaa myös vasemman suunnan tarkistamiseen ennen risteykseen ajoa.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-saderisteys-vasen', kind:'picture', scene:{scenarioId:'koivula-rain-yield',
      description:'Vasemmalle katsottaessa näkyy sininen auto risteävällä tiellä punaisen talon edessä. Mittarissa näkyy 34 km/h.'},
    prompt:'Pitääkö kolmion takaa lähestyvän kuljettajan varautua pysähtymään ennen sinisen auton ajolinjaa?', correct:0,
    explanation:'Sininen auto lähestyy risteävää tietä pitkin. Hidasta riittävän aikaisin, jotta voit antaa sille tietä.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-saderisteys-ajolinja', kind:'picture', scene:{scenarioId:'koivula-rain-yield',
      description:'Pyyhin kulkee tuulilasin poikki, katse on taas eteenpäin ja risteävä tie on edessä. Mittarissa näkyy 25 km/h.'},
    prompt:'Riittääkö pyyhkimen avaama näkymä suoraan eteen varmistamaan, että voit ylittää risteävän tien?', correct:1,
    explanation:'Pyyhin parantaa näkyvyyttä lasin läpi. Ennen ylitystä sinun pitää vielä varmistaa, että voit väistää risteävällä tiellä liikkuvia.', section:'25 § ja liite 3.2, B5',
  },
]
