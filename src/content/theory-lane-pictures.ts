import type { TheoryQuestion } from './theory'

export const lanePictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-koivula-roadworks-controller-38', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Oikealla on punareunainen kolmio, jossa ihminen kaivaa lapiolla. Kauempana näkyy pyöreä 30-merkki.'},
    prompt:'Varoittaako lähin merkki tiellä tehtävästä työstä?', correct:0,
    explanation:'A11 varoittaa tietyöstä. Varaudu työntekijöihin ja muuttuviin ajolinjoihin. Kauempana näkyvä nopeusrajoitus on oma merkkinsä.', section:'liite 3.1, A11',
  },
  {
    id:'kuva-koivula-roadworks-controller-164', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Oikealla ennen työmaata on pyöreä 30-merkki. Mittari näyttää 28 km/h.'},
    prompt:'Onko nopeutesi oltava 30-merkin kohdalla enintään 30 km/h?', correct:0,
    explanation:'C32 osoittaa suurimman sallitun nopeuden merkin kohdalta alkaen. Kuvan 28 km/h on rajan sisällä. Työmaan olosuhteet voivat vaatia vielä hitaampaa ajoa.', section:'5 § ja liite 3.3, C32',
  },
  {
    id:'kuva-koivula-roadworks-controller-630', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Mittari näyttää nollaa. Ohjaaja pitää punareunaista keltaista kiekkoa kohti kuljettajaa. Sininen auto lähestyy vasenta kaistaa.'},
    prompt:'Saatko lähteä vasemmalle sulkuaidan ohi, jos kytket vilkun nyt?', correct:1,
    explanation:'Ohjaajan näyttämä C1 on pysäytysmerkki. Pysy pysähtyneenä ja jätä viereinen kaista vastaantulijalle.', section:'8 ja 65 §',
  },
  {
    id:'kuva-koivula-roadworks-controller-852', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Sininen auto näkyy jo vasemmassa sivupeilissä. Edessä ohjaaja pitää yhä kiekon keltaista etupuolta näkyvissä.'},
    prompt:'Onko sinun edelleen odotettava, vaikka vastaantulija näkyy jo peilissä?', correct:0,
    explanation:'Ohjaaja pitää pysäytysmerkin edelleen sinun suuntaasi. Odota hänen ajolupaansa myös auton sivuutettua sinut.', section:'8 ja 65 §',
  },
  {
    id:'kuva-koivula-roadworks-controller-958', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Ohjaaja on siirtynyt sivuun ja kiekon harmaa tausta näkyy. Sulkuaita on edessä oikealla kaistalla. Mittaristossa lukee Vasen.'},
    prompt:'Olet saanut ohjaajalta ajoluvan. Osoittaako mittaristossa näkyvä vilkku aiotun sivusiirtymän suuntaan?', correct:0,
    explanation:'Vasen vilkku kertoo muille, että olet siirtymässä vasemmalle suljetun kaistan ohi. Tarkista ennen siirtymistä, että tila on vapaa.', section:'35 ja 48 §',
  },
  {
    id:'kuva-koivula-roadworks-controller-1420', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Oikealla auton vieressä on kartiorivi ja kaivanto. Taustapeilissäkin näkyy kartioita. Sulkuaita on vielä edessä kaivannon päässä.'},
    prompt:'Voitko jo palata oikealle kartioiden välistä?', correct:1,
    explanation:'Kaivanto jatkuu auton rinnalla. Aja avointa kaistaa työalueen loppuun asti. Tarkista tila ja näytä suuntamerkki ennen paluuta oikealle.', section:'3, 35 ja 48 §',
  },
  {
    id:'kuva-koivula-roadworks-controller-1730', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Työmaa näkyy taustapeilissä. Mittariston rajoitus on 30 ja oikealla edessä on 50-merkki.'},
    prompt:'Saatko nostaa nopeuden 45 kilometriin tunnissa jo kuvauspaikassa?', correct:1,
    explanation:'Työmaan ohittaminen ei päätä 30 km/h:n rajoitusta. Suurempi rajoitus alkaa vasta edessä näkyvän 50-merkin kohdalta.', section:'9 § ja liite 3.3, C32',
  },
  {
    id:'kuva-koivula-detour-koskela-228', kind:'picture', scene:{scenarioId:'koivula-detour-koskela',description:'Keltaisessa taulussa lukee mustalla KOSKELA ja nuoli osoittaa oikealle. Edessä näkyy sulkuaita.'},
    prompt:'Ohjaako kuvan opaste Koskelaan menevän kuljettajan tilapäiselle reitille oikealle?', correct:0,
    explanation:'Keltainen pohja ja musta teksti osoittavat tilapäistä liikennejärjestelyä. Koskelan nimen vieressä oleva nuoli ohjaa oikealle.', section:'liite 3.6, F1–F3',
  },
  {
    id:'kuva-koivula-detour-koskela-625', kind:'picture', scene:{scenarioId:'koivula-detour-koskela',description:'Oikealle haarautuu avoin tie. Suoraan jatkuvan tien poikki kulkee punakeltainen aita, jonka vieressä on pyöreä punareunainen keltainen merkki.'},
    prompt:'Saatko jatkaa suoraan kiertämällä aidan pään, jos työmaalla ei näy ketään?', correct:1,
    explanation:'C1 kieltää ajoneuvolla ajon ja aita sulkee ajoradan. Jatka viitoitettua kiertotietä pitkin.', section:'8 § ja liite 3.3, C1',
  },
  {
    id:'kuva-koivula-detour-koskela-1098', kind:'picture', scene:{scenarioId:'koivula-detour-koskela',description:'Myllytiellä keltainen KOSKELA-opaste näyttää vasemmalle. Käännöksessä ylität vastaantulevien ajolinjan.'},
    prompt:'Antaako keltainen suuntanuoli sinulle etuajo-oikeuden vastaan tulevaan autoon nähden?', correct:1,
    explanation:'Opaste kertoo reitin suunnan. Vasemmalle kääntyessäsi väistät vastaantulevaa liikennettä.', section:'24 § ja liite 3.6',
  },
  {
    id:'kuva-koivula-bus-lane-258', kind:'picture', scene:{scenarioId:'koivula-bus-lane',description:'Oikean kaistan yläpuolella näkyy sininen bussimerkki. Sininen auto on viereisellä kaistalla vasemmalla edessä.'},
    prompt:'Riittääkö kuvan sinisen auton seuraaminen tuulilasin läpi, kun aiot vaihtaa vasemmalle ennen bussikaistaa?', correct:1,
    explanation:'Tarkista myös vasen peili ja katve. Sovita vauhtisi väliin, johon voit siirtyä turvallisesti häiritsemättä tarpeettomasti viereisen kaistan liikennettä.', section:'35 § ja liite 3.5, E9',
  },
  {
    id:'kuva-koivula-bus-lane-386', kind:'picture', scene:{scenarioId:'koivula-bus-lane',description:'Sininen bussimerkki on oikean kaistan yläpuolella. Vasen vilkku näkyy mittaristossa, ja edellä ajava auto on vasemmalla kaistalla.'},
    prompt:'Ajat henkilöautolla suoraan. Onko vasen kaista sinulle sallittu ajokaista bussimerkin kohdalla?', correct:0,
    explanation:'Oikean kaistan yläpuolella oleva E9.1 varaa sen linja-autokaistaksi. Tässä suoraan ajava tavallinen henkilöauto voi jatkaa vasenta kaistaa.', section:'liite 3.5, E9',
  },
  {
    id:'kuva-koivula-bus-lane-688', kind:'picture', scene:{scenarioId:'koivula-bus-lane',description:'Oikean kaistan yllä näkyy sininen bussimerkki, jonka poikki kulkee punainen vinoviiva. Auto on vasemmalla kaistalla.'},
    prompt:'Päättyykö oikean kaistan varaus linja-autoille vinoviivallisen merkin kohdalla?', correct:0,
    explanation:'E10.1 osoittaa linja-autokaistan päättymisen. Jos siirryt sen jälkeen oikealle, tarkista tila ja käytä suuntamerkkiä.', section:'35 ja 48 § sekä liite 3.5, E10',
  },
  {
    id:'kuva-koivula-zipper-34', kind:'picture', scene:{scenarioId:'koivula-zipper',description:'Oikean pientareen sinisessä merkissä kaksi punaista nuolenvartta yhdistyy yhdeksi. Vasemmalla näkyy osa viereisestä autosta.'},
    prompt:'Pitääkö jonojen edetä kuvan merkin osoittamassa yhdistymiskohdassa vuorotellen?', correct:0,
    explanation:'E30 osoittaa kahden ajokaistan yhdistymistä. Autot siirtyvät jatkuvalle kaistalle vuorotellen ja sovittavat nopeutensa tähän järjestykseen.', section:'liite 3.5, E30',
  },
  {
    id:'kuva-koivula-zipper-210', kind:'picture', scene:{scenarioId:'koivula-zipper',description:'Sininen auto on heti viereisen kaistan puolella vasemmalla. Myös taaempana näkyy toinen auto peilissä.'},
    prompt:'Voitko kääntää auton nyt suoraan sinisen auton paikalle pelkästään siksi, että kaistat yhdistyvät vuorotellen?', correct:1,
    explanation:'Sininen auto on sivullasi. Sovita vauhtisi niin, että se pääsee edelle ja voit liittyä sen taakse riittävään väliin.', section:'35 § ja liite 3.5, E30',
  },
  {
    id:'kuva-koivula-zipper-387', kind:'picture', scene:{scenarioId:'koivula-zipper',description:'Suoraan edessä näkyy sinisen auton perä. Punainen auto näkyy sekä taustapeilissä että vasemmassa sivupeilissä. Oikea reuna kapenee edempänä.'},
    prompt:'Onko turvallisen liittymisvälin arvioinnissa huomioitava myös peileissä näkyvä punainen auto?', correct:0,
    explanation:'Välissä on oltava tilaa sekä edellä ajavaan että takana tulevaan. Tarkista myös katve, näytä suuntamerkki ja sovita nopeutesi jonoon.', section:'20, 35 ja 48 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-25', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Keskisaareke on auton vasemmalla puolella. Oikealla katkoviiva erottaa oman kaistan ulkokaistasta. Sininen auto näkyy tausta- ja oikeassa sivupeilissä.'},
    prompt:'Voitko ajaa sisäkaistalta oikealla näkyvään poistumishaaraan vaihtamatta kaistaa?', correct:1,
    explanation:'Poistumishaaraan johtava ajolinja ylittää kuvassa kaistaviivan. Varmista ensin, että voit siirtyä ulkokaistalle turvallisesti. Ellei sopivaa väliä ole, jatka kierrosta.', section:'35 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-150', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Edessä oikealla avautuu poistumishaara. Sinisen auton kylki täyttää oikean sivupeilin ulkoreunan, ja omalla oikealla kulkee katkoviiva.'},
    prompt:'Kannattaako sinun ohittaa tämä poistumishaara sisäkaistaa pitkin, jos et voi siirtyä turvallisesti peilissä näkyvän auton eteen?', correct:0,
    explanation:'Pidä oma ajolinjasi ja etsi turvallinen vaihtoväli seuraavaa kierrosta varten. Poistumisen lykkääminen jättää ulkokaistalla ajavalle tilaa.', section:'35 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-360', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Sininen auto näkyy tuulilasin oikeassa reunassa heti katkoviivan toisella puolella. Oikeassa peilissä näkyy tyhjää tietä auton takana.'},
    prompt:'Riittääkö kuvan tyhjä oikea sivupeili osoittamaan, että voit vaihtaa kaistaa nyt?', correct:1,
    explanation:'Sininen auto on jo rinnallasi ja näkyy suoraan oikealla. Arvioi viereisen kaistan tila sekä peileistä että sivulle katsomalla.', section:'35 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-480', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Sinisen auton perä näkyy edessä oikealla ulkokaistalla. Mittariston oikean vilkun nuoli palaa, ja kaistaviiva on vielä oman auton edessä oikealla.'},
    prompt:'Kun siirryt sinisen auton taakse, pitääkö sinun jättää tilaa myös sen mahdolliselle jarrutukselle?', correct:0,
    explanation:'Sovita nopeus ja etäisyys ennen kuin asetut auton taakse. Kaistanvaihdon jälkeenkin sinun on pystyttävä välttämään peräänajo.', section:'20 ja 35 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-600', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Kiertotila jatkuu vasemmalle. Oikealle erkanevan kadun varressa näkyy 40-merkki. Oman auton mittaristossa rajoitus on 30 km/h.'},
    prompt:'Nostaako oikealle erkanevan kadun 40-merkki rajoituksesi 40 kilometriin tunnissa, jos jatkat ympyrässä?', correct:1,
    explanation:'Merkki on sivuhaaralla ja koskee sille ajavaa liikennettä. Kun jatkat kiertotilassa, noudatat siellä voimassa olevaa rajoitusta.', section:'liite 3.3, C32',
  },
  {
    id:'kuva-asemanaukio-two-lane-850', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Valkoinen katkoviiva kaartuu auton vasemmalla puolella. Oma auto on ulkokaistalla, ja seuraavan haaran suu alkaa tulla näkyviin oikealla.'},
    prompt:'Pitääkö sinun näyttää oikeaa vilkkua ennen kuin poistut seuraavasta haarasta, vaikka olet jo ulkokaistalla?', correct:0,
    explanation:'Myös ulkokaistalta poistumisesta annetaan suuntamerkki. Ajoita se niin, että muut voivat tunnistaa, mistä haarasta poistut.', section:'48 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-1050', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Puistotien nimikyltti näkyy oikealla poistumishaaran suulla. Jalkakäytävä jatkuu haaran toisella puolella. Mittaristossa näkyy oikean vilkun nuoli.'},
    prompt:'Jos jalankulkija ylittää Puistotietä haaran suulla, saatko ajaa hänen edelleen siksi, että näytät jo suuntamerkkiä?', correct:1,
    explanation:'Ympyrästä poistuvan kuljettajan on väistettävä tietä ylittävää jalankulkijaa. Tarkista haaran molemmat reunat ennen kuin ajat sen suulle.', section:'24 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-1150', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Auto kääntyy Puistotielle. Edessä näkyy yksi kaista kumpaankin suuntaan, ja oikean vilkun nuoli näkyy mittaristossa.'},
    prompt:'Ohjaatko poistumiskäännöksen lopuksi Puistotien keskiviivan oikealle puolelle?', correct:0,
    explanation:'Puistotiellä on yksi ajokaista suuntaansa. Päätä käännös oman ajosuuntasi kaistalle ja jätä vastakkaisen suunnan kaista vapaaksi.', section:'19 ja 22 §',
  },
  {
    id:'kuva-asemanaukio-two-lane-1240', kind:'picture', scene:{scenarioId:'asemanaukio-two-lane',description:'Paikannimi on vaihtunut Puistotieksi. Auto kulkee suoraan oikealla kaistalla, ympyrä näkyy taustapeilissä ja oikea vilkku on edelleen päällä.'},
    prompt:'Onko oikea vilkku syytä kytkeä pois, kun kuvan poistumiskäännös on valmis ja jatkat suoraan?', correct:0,
    explanation:'Suuntamerkin tulee kestää poistumisen ajan. Jos vilkku jää päälle Puistotiellä, muut voivat tulkita sen uudeksi kääntymisaikeeksi.', section:'48 §',
  },
]
