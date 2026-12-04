import type { TheoryQuestion } from './theory'

export const trafficDecisionPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-ennakointi-vastakaista', kind:'picture', scene:{scenarioId:'koivula-unsignaled-turn',description:'Sininen auto lähestyy risteystä vastakkaisella kaistalla. Sen keula näkyy edessä vasemmalla, eikä kuvassa näy palavaa suuntavaloa. Oma nopeus on 28 km/h.'},
    prompt:'Voitko päätellä pelkästään suuntavalon puuttumisesta, että sininen auto jatkaa varmasti suoraan?', correct:1,
    explanation:'Seuraa myös auton nopeutta ja keulan suuntaa. Suuntamerkki voi jäädä kuljettajalta näyttämättä ennen käännöstä.', section:'4 ja 48 §',
  },
  {
    id:'kuva-ennakointi-keula-kaantyy', kind:'picture', scene:{scenarioId:'koivula-unsignaled-turn',description:'Sininen auto on kääntynyt viistoon ja sen keula on oman ajolinjan edessä. Mittari näyttää 21 km/h.'},
    prompt:'Onko hidastaminen tässä tarpeen, vaikka sinisen auton olisi vasemmalle kääntyessään pitänyt väistää sinua?', correct:0,
    explanation:'Ajolinjat leikkaavat jo toisensa. Jarruta ja jätä tilaa, jotta toisen kuljettajan virhe ei johda törmäykseen.', section:'4 ja 24 §',
  },
  {
    id:'kuva-ennakointi-kaantyjan-kylki', kind:'picture', scene:{scenarioId:'koivula-unsignaled-turn',description:'Oma auto seisoo risteyksen edessä. Oikeassa reunassa näkyy sivukadulle kääntyneen sinisen auton takaosa. Suoraan jatkuva kaista näkyy sen vasemmalla puolella.'},
    prompt:'Riittääkö lähtöpäätökseen pelkkä havainto sinisen auton keulan poistumisesta omalta kaistalta?', correct:1,
    explanation:'Varmista, että myös auton perä on poissa ajolinjaltasi. Tarkista sitten muu risteys ennen kuin jatkat.', section:'4 ja 5 §',
  },
  {
    id:'kuva-pihlajakatu-este-omalla', kind:'picture', scene:{scenarioId:'koivula-narrow-street',description:'Oma auto seisoo Pihlajakadulla punaisen pysäköidyn auton takana. Sininen auto lähestyy vastakkaisesta suunnasta.'},
    prompt:'Onko tässä sinun odotettava vastaantulijaa, kun pysäköidyn auton sivuuttaminen veisi sinut sen ajolinjalle?', correct:0,
    explanation:'Este on sinun puolellasi katua. Jää sen taakse sellaiseen kohtaan, jossa vastaantulijalle jää riittävästi tilaa.', section:'30 §',
  },
  {
    id:'kuva-pihlajakatu-keula-nakyy', kind:'picture', scene:{scenarioId:'koivula-narrow-street',description:'Sinisen auton keula on tullut punaisen pysäköidyn auton vierelle. Oman auton mittari näyttää nollaa ja autojen väliin jää kapea rako.'},
    prompt:'Voitko lähteä punaisen auton sivuitse sillä perusteella, että sinisen auton keula on jo saavuttanut sen kohdan?', correct:1,
    explanation:'Sininen auto tarvitsee tilaa koko pituudeltaan. Pysy odottamassa, kunnes voit sivuuttaa esteen turvallisella etäisyydellä vastaantulijasta.', section:'30 §',
  },
  {
    id:'kuva-pihlajakatu-vastaantulija-rinnalla', kind:'picture', scene:{scenarioId:'koivula-narrow-street',description:'Sinisen auton kylki ja pyörä täyttävät tuulilasin vasenta reunaa. Pysäköity punainen auto on edelleen suoraan edessä.'},
    prompt:'Onko kääntäminen vasemmalle tässä vielä liian aikaista, vaikka vastaantulijan keula on jo ohittanut sinut?', correct:0,
    explanation:'Vastaantulijan kylki on yhä vieressäsi. Anna sen peränkin ohittaa ja tarkista vapaa tila ennen sivusiirtymää.', section:'30 ja 35 §',
  },
  {
    id:'kuva-lehmustie-ensimmainen-ohittaa', kind:'picture', scene:{scenarioId:'koivula-left-turn',description:'Vasen vilkku palaa ja auto seisoo risteyksessä. Sininen auto ohittaa vasemmalta. Kauempana saman kaistan suunnassa näkyy toinen auto.'},
    prompt:'Voiko vasemmalle käännöksen ajoittaa pelkästään lähimmän sinisen auton ohituksen perusteella?', correct:1,
    explanation:'Edempänä näkyy toinen vastaantulija. Arvioi myös sen etäisyys ja lähestyminen ennen kuin ylität vastakkaisen kaistan.', section:'24 §',
  },
  {
    id:'kuva-lehmustie-sivulle', kind:'picture', scene:{scenarioId:'koivula-left-turn',description:'Kuljettaja katsoo vasemmalle. Sinisen auton kylki on aivan oman auton vieressä. Nopeus on nolla, ja mittariston vasen vilkku palaa.'},
    prompt:'Kertooko tämä sivuikkunan näkymä, että seuraava vastaantulija on turvallisen kaukana?', correct:1,
    explanation:'Sivuikkunasta näet vierellä kulkevan auton. Tarkista myös eteen avautuva vastakkaisen kaistan suunta ennen käännöstä.', section:'4 ja 24 §',
  },
  {
    id:'kuva-lehmustie-toinen-lahestyy', kind:'picture', scene:{scenarioId:'koivula-left-turn',description:'Sininen auto näkyy taustapeilissä oman auton takana. Tuulilasista erottuu vastakkaisella kaistalla toinen, punaruskea auto. Vasen vilkku on päällä.'},
    prompt:'Onko kääntyjän arvioitava kuvassa näkyvän punaruskean auton kulku erikseen?', correct:0,
    explanation:'Ensimmäinen vastaantulija on jo ohittanut. Seuraavan auton on voitava jatkaa ilman, että käännöksesi pakottaa sen muuttamaan nopeutta tai ajolinjaa vaarallisesti tai haitallisesti.', section:'24 ja 25 §',
  },
  {
    id:'kuva-siltatie-pysayta', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Siltatiellä liikenteenohjaaja näyttää pyöreää pysäytysmerkkiä omaan suuntaan. Sininen auto lähestyy vasemmalla työmaan suunnasta. Oma nopeus on nolla.'},
    prompt:'Saatko lähteä kiertämään työmaan esteitä heti, kun arvioit sinisen auton mahtuvan ohitsesi?', correct:1,
    explanation:'Ohjaajan pysäytysmerkki koskee sinua. Odota hänen lupaansa myös silloin, kun omasta mielestäsi tiellä on riittävästi tilaa.', section:'8 ja 65 §',
  },
  {
    id:'kuva-siltatie-vastaantulija', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Tie näyttää tuulilasin kautta tyhjältä ja ohittanut sininen auto näkyy vasemmassa sivupeilissä. Ohjaajan pyöreä pysäytysmerkki on yhä näkyvissä edessä oikealla.'},
    prompt:'Onko syytä pysyä pysähtyneenä, vaikka työmaalta tullut auto näkyy jo peilissä?', correct:0,
    explanation:'Vastaantulijan poistuminen ei päätä ohjaajan antamaa pysäytystä. Seuraa ohjaajaa ja lähde vasta omalle suunnallesi annetulla luvalla.', section:'8 ja 65 §',
  },
  {
    id:'kuva-siltatie-ohjaaja-sivussa', kind:'picture', scene:{scenarioId:'koivula-roadworks-controller',description:'Työmaan ohjaaja seisoo sivummalla. Sininen auto näkyy taustapeilissä ja edessä on yhä puna-keltaisia esteitä. Oma auto seisoo.'},
    prompt:'Kun ohjaaja on antanut ajoluvan, pitääkö sinun vielä tarkistaa esteiden väliin jäävä ajolinja ennen liikkeellelähtöä?', correct:0,
    explanation:'Lupa kertoo, milloin oma suuntasi voi lähteä. Työmaan rajaukset määräävät käytettävissä olevan tilan, joten valitse vapaa linja ja sovita nopeus siihen.', section:'5 ja 8 §',
  },
  {
    id:'kuva-koivukatu-ennen-valonvaihtoa', kind:'picture', scene:{scenarioId:'koivula-signals-amber',description:'Oman suunnan opastimissa palaa vihreä valo. Valkoinen pysäytysviiva on vielä edempänä ja mittari näyttää 23 km/h.'},
    prompt:'Edellyttääkö kuvassa näkyvä vihreä valo kiihdyttämistä, jotta ehtisit varmasti viivan yli?', correct:1,
    explanation:'Vihreä sallii etenemisen. Jatka sopivalla nopeudella, seuraa opastinta ja varaudu tilanteen muuttumiseen lähestymisen aikana.', section:'5 ja 74 § sekä liite 2, kohta 2',
  },
  {
    id:'kuva-koivukatu-keltainen-viiva', kind:'picture', scene:{scenarioId:'koivula-signals-amber',description:'Oman suunnan pääopastimessa palaa keltainen valo. Pysäytysviiva on edessä, oikealla sivukadulla on sininen auto ja oma nopeus on 22 km/h.'},
    prompt:'Jos voit pysähtyä ennen kuvassa näkyvää viivaa vaaratta ja haitatta, pitääkö sinun pysähtyä keltaiseen valoon?', correct:0,
    explanation:'Kiinteä keltainen velvoittaa pysähtymään. Viivan saa ylittää valon vaihtuessa vain, jos auto on jo niin lähellä, ettei turvallinen ja haitaton pysäyttäminen enää onnistu.', section:'74 § ja liite 2, kohta 3',
  },
  {
    id:'kuva-koivukatu-viivan-taakse', kind:'picture', scene:{scenarioId:'koivula-signals-amber',description:'Oma auto on pysähdyksissä valkoisen pysäytysviivan takana. Oikeanpuoleisessa pääopastimessa palaa punainen ja sivukadun sininen auto näkyy edessä oikealla.'},
    prompt:'Saatko hivuttaa auton viivan yli punaisella, jos sivukadun sininen auto pysyy paikallaan?', correct:1,
    explanation:'Punaisen valon aikana pysäytysviiva pitää jättää ylittämättä. Sivukadun auton paikallaan pysyminen ei anna ajolupaa.', section:'74 § ja liite 2, kohta 1',
  },
]
