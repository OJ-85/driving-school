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
]
