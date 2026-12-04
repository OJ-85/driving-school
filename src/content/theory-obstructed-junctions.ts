import type { TheoryQuestion } from './theory'

const winter = 'koivula-snowbank-yield'
const stop = 'koivula-stop'
const yieldSection = '25 § ja liite 3.2, B5'
const stopSection = 'liite 3.2, B6'

export const obstructedJunctionQuestions: TheoryQuestion[] = [
  {
    id:'riski-lumivallin-ohi', kind:'risk', scene:{clip:'koivukatu-lumivallin-ohi',
      description:'Kuljettaja katsoo vasemmalle. Ensimmäisellä kerralla lumivalli peittää sivukadun. Toisella kerralla vallin takaa näkyy sininen auto, joka ajaa risteykseen.'},
    prompt:'Miksi kuljettajan oli tarkistettava vasen sivukatu uudesta kohdasta ennen risteykseen ajoa?',
    choices:['Ensimmäisestä kohdasta lähestyvä auto jäi vallin taakse.','Kärkikolmion kohdalla pitää aina pysähtyä kahdesti.','Risteävä auto saa ajaa ensin vain, jos se näkyy molemmilla kerroilla.'], correct:0,
    explanation:'Valli esti näkemästä osaa sivukadusta. Lähempää tehty havainto paljasti auton, jolle kolmion takaa tulevan oli annettava tietä.', section:yieldSection,
  },
  {
    id:'riski-stopin-jalkeen', kind:'risk', scene:{clip:'koivukatu-stopin-jalkeen',
      description:'Kuljettaja pysähtyy STOP-viivalle. Sininen auto jatkaa oikealle, punainen lähestyy oikealta ja kulkee pysähtyneen auton edestä.'},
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
