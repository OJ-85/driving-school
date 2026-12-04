import type { TheoryQuestion } from './theory'

const winter = 'koivula-snowbank-yield'
const stop = 'koivula-stop'
const yieldSection = '25 § ja liite 3.2, B5'
const stopSection = 'liite 3.2, B6'

export const obstructedJunctionQuestions: TheoryQuestion[] = [
  {
    id:'riski-lumivallin-ohi', kind:'risk', scene:{clip:'koivukatu-lumivallin-ohi',
      description:'Kuljettaja katsoo vasemmalle. Ensimmäisellä kerralla lumivalli peittää sivukadun. Toisella kerralla vallin takaa näkyy sininen auto, joka ajaa risteykseen.'},
    translations:{
      sv:{prompt:'Varför behövde föraren kontrollera sidogatan till vänster från en annan plats innan bilen körde in i korsningen?',
        description:'Föraren tittar åt vänster. Första gången skymmer en snövall sidogatan. Andra gången syns en blå bil komma fram bakom vallen och köra in i korsningen.',
        choices:['Från den första platsen var bilen som närmade sig dold bakom vallen.', 'Vid ett väjningspliktsmärke måste man alltid stanna två gånger.', 'Den korsande bilen får köra först endast om den syns båda gångerna.'],
        explanation:'Vallen skymde en del av sidogatan. När föraren tittade från närmare håll syntes bilen som föraren vid väjningspliktsmärket skulle väja för.'},
      en:{prompt:'Why did the driver need to check the left side street from a new position before entering the junction?',
        description:'The driver looks left. On the first look a snowbank blocks the side street. On the second a blue car appears from behind the bank and enters the junction.',
        choices:['From the first position the approaching car was hidden behind the bank.', 'A give-way sign always requires two stops.', 'Crossing traffic can go first only if it is visible on both checks.'],
        explanation:'The snowbank hid part of the side street. Looking again from closer up revealed the car to which the driver at the give-way sign had to yield.'},
    },
    prompt:'Miksi kuljettajan oli tarkistettava vasen sivukatu uudesta kohdasta ennen risteykseen ajoa?',
    choices:['Ensimmäisestä kohdasta lähestyvä auto jäi vallin taakse.','Kärkikolmion kohdalla pitää aina pysähtyä kahdesti.','Risteävä auto saa ajaa ensin vain, jos se näkyy molemmilla kerroilla.'], correct:0,
    explanation:'Valli esti näkemästä osaa sivukadusta. Lähempää tehty havainto paljasti auton, jolle kolmion takaa tulevan oli annettava tietä.', section:yieldSection,
  },
  {
    id:'riski-stopin-jalkeen', kind:'risk', scene:{clip:'koivukatu-stopin-jalkeen',
      description:'Kuljettaja pysähtyy STOP-viivalle. Sininen auto jatkaa oikealle, punainen lähestyy oikealta ja kulkee pysähtyneen auton edestä.'},
    translations:{
      sv:{prompt:'Vilken fara skulle uppstå om föraren körde när den blå bilens bakände hade passerat färdvägen?',
        description:'Föraren stannar vid stopplinjen. En blå bil fortsätter åt höger och en röd bil närmar sig från höger och passerar framför den stillastående bilen.',
        choices:['Den blå bilen skulle behöva väja för en bil som svänger höger.', 'Den röda bilens färdväg från höger skulle korsa den egna bilens.', 'Bilen bakom skulle behöva stanna samtidigt vid linjen.'],
        explanation:'Det obligatoriska stoppet är gjort, men väjningsplikten gäller fortfarande. Kontrollera även den andra riktningen och låt den röda bilen passera.'},
      en:{prompt:'What danger would arise if the driver moved off once the blue car’s rear cleared their path?',
        description:'The driver stops at the stop line. A blue car continues to the right, and a red car approaches from the right and passes in front of the stationary car.',
        choices:['The blue car would have to yield to a car turning right.', 'The red car approaching from the right would cross the driver’s path.', 'The driver behind would have to stop at the line at the same time.'],
        explanation:'The required stop has been made, but the duty to give way continues. Check the other approach too and let the red car pass.'},
    },
    prompt:'Mikä vaara syntyisi, jos kuljettaja lähtisi sinisen auton perän ohitettua hänen ajolinjansa?',
    choices:['Sininen auto joutuisi väistämään oikealle kääntyvää autoa.','Oikealta tulevan punaisen auton ajolinja risteäisi oman auton kanssa.','Takana ajavan pitäisi pysähtyä samaan aikaan viivalle.'], correct:1,
    explanation:'Pakollinen pysähdys on tehty, mutta väistämisvelvollisuus jatkuu. Tarkista myös toinen lähestymissuunta ja anna punaisen auton ohittaa.', section:stopSection,
  },
  {
    id:'kuva-lumivalli-ensikatse', kind:'picture', scene:{scenarioId:winter,description:'Kuljettaja katsoo vasemmalle 13 km/h:n nopeudessa. Lumivalli peittää osan sivukadusta. Autoja ei näy vallin yli.'},
    prompt:'Riittääkö kuvan näkymä varmistamaan, että vasemmalta tuleva tie on vapaa?', correct:1,
    explanation:'Lähestyvä auto voi olla vallin takana. Etene niin hitaasti, että voit tarkistaa sivukadun vallin ohi ja antaa tarvittaessa tietä.', section:yieldSection,
  },
  {
    id:'kuva-lumivalli-uusi-katse', kind:'picture', scene:{scenarioId:winter,description:'Vasemmalle katsottaessa lumivallin pään takaa näkyy sivukatua. Sininen auto lähestyy risteystä. Oma nopeus on 8 km/h.'},
    prompt:'Pitääkö kolmion takaa tulevan kuljettajan antaa kuvassa näkyvän sinisen auton jatkaa esteettä?', correct:0,
    explanation:'Sininen auto lähestyy risteävää tietä pitkin. Varaudu pysähtymään ennen sen ajolinjaa.', section:yieldSection,
  },
  {
    id:'kuva-stop-oikealta', kind:'picture', scene:{scenarioId:stop,description:'Pysähtyneen auton oikeasta ikkunasta näkyy STOP-merkki. Sininen auto loittonee oikealle ja punainen auto lähestyy vastakkaista kaistaa.'},
    prompt:'Riittääkö sinisen auton loittoneminen osoittamaan, että voit nyt jatkaa suoraan risteyksen yli?', correct:1,
    explanation:'Autot kulkevat eri suuntiin. Sinisen auton ohitus vapauttaa vain sen oman ajolinjan. Varmista, että myös punainen auto voi jatkaa esteettä.', section:stopSection,
  },
  {
    id:'kuva-stop-ajolinjalla', kind:'picture', scene:{scenarioId:stop,description:'Punainen auto kulkee poikittain tuulilasin keskellä. Oma auto on pysähdyksissä valkoisen pysäytysviivan kohdalla.'},
    prompt:'Onko tässä odotettava, että punainen auto vapauttaa edessäsi olevan ajolinjan?', correct:0,
    explanation:'Punainen auto on juuri ylittämässä ajolinjaasi. Anna sen ohittaa ja tarkista vapaa väli ennen liikkeellelähtöä.', section:stopSection,
  },
]
