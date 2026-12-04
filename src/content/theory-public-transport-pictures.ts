import type { TheoryQuestion } from './theory'

export const publicTransportPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-torikatu-ennen-pysakkia', kind:'picture', scene:{scenarioId:'koivula-bus-arrival',description:'Edellä on vihreä linja-auto. Sen oikeassa takakulmassa palaa oranssi valo. Oikealla näkyvät pysäkkikatos ja 40 km/h:n merkki.'},
    prompt:'Ennakoiko bussin oikea suuntamerkki tässä siirtymistä kohti pysäkkiä?', correct:0,
    explanation:'Pysäkki on bussin oikealla puolella. Varaudu siihen, että bussi hidastaa jo ajokaistalla ennen siirtymistä pysäkille.', section:'4 ja 20 §',
  },
  {
    id:'kuva-torikatu-bussin-pera', kind:'picture', scene:{scenarioId:'koivula-bus-arrival',description:'Bussi on vinossa oikealle kohti katosta. Sen perä on yhä pysäkkisyvennystä rajaavan katkoviivan vasemmalla puolella. Oma nopeus on 16 km/h.'},
    prompt:'Onko ajokaista jo kokonaan vapaa bussin takana, kun sen keula on kaartanut pysäkille?', correct:1,
    explanation:'Bussin takaosa vie vielä tilaa ajokaistalta. Pidä väli sellaisena, että pystyt tarvittaessa pysähtymään bussin taakse.', section:'20 §',
  },
  {
    id:'kuva-torikatu-pysakkisyvennys', kind:'picture', scene:{scenarioId:'koivula-bus-arrival',description:'Bussi on katoksen vieressä ja sen oikeassa takakulmassa palaa oranssi valo. Oman auton nopeus on 13 km/h. Pysäkkisyvennys on katkoviivan oikealla puolella.'},
    prompt:'Kannattaako henkilöautolla seurata bussin perässä katkoviivan oikealle puolelle, kun aiot jatkaa suoraan Torikatua?', correct:1,
    explanation:'Oma ajokaistasi jatkuu suoraan pysäkkisyvennyksen vasemmalla puolella. Seuraa bussin sijaintia ja jatka kaistallasi turvallisella etäisyydellä.', section:'19 ja 20 §',
  },
  {
    id:'kuva-torikatu-pysakilla', kind:'picture', scene:{scenarioId:'koivula-bus-departure',description:'Vihreä bussi on katoksen kohdalla katkoviivan oikealla puolella. Vasemmassa takakulmassa ei näy palavaa oranssia valoa. Oma nopeus on 34 km/h.'},
    prompt:'Kannattaako lähestyessä seurata erityisesti bussin vasenta takakulmaa mahdollisen lähtömerkin havaitsemiseksi?', correct:0,
    explanation:'Vasen suuntamerkki kertoo bussin aikovan lähteä pysäkiltä. Tällä 40 km/h:n tiellä pysäkkiä lähestyvän kuljettajan on silloin annettava bussille tilaa.', section:'4 ja 26 §',
  },
  {
    id:'kuva-torikatu-lahtomerkki', kind:'picture', scene:{scenarioId:'koivula-bus-departure',description:'Pysäkillä olevan bussin vasemmassa takakulmassa palaa oranssi valo. Mittariston rajoitus on 40 km/h ja oma nopeus 33 km/h.'},
    prompt:'Alkaako velvollisuus antaa bussille tilaa vasta, kun sen vasen pyörä ylittää katkoviivan?', correct:1,
    explanation:'Tässä suuntamerkki ilmoittaa lähtöaikeesta jo pysäkillä. Hidasta ajoissa, jotta bussi pääsee pysäkiltä kaistalle.', section:'26 §',
  },
  {
    id:'kuva-torikatu-kaistalle', kind:'picture', scene:{scenarioId:'koivula-bus-departure',description:'Suuri osa bussin kyljestä näkyy oikealla. Vasen vilkku palaa, bussi on vinossa kohti ajokaistaa ja oma nopeus on 0 km/h.'},
    prompt:'Antaako paikallaan odottaminen tässä bussille tilaa siirtyä pysäkiltä ajokaistalle?', correct:0,
    explanation:'Bussin kaistalle siirtyminen on vielä kesken. Odottamalla pidät sen tarvitseman tilan vapaana.', section:'26 §',
  },
  {
    id:'kuva-torikatu-bussin-jaljessa', kind:'picture', scene:{scenarioId:'koivula-bus-departure',description:'Bussin etuosa on katoksen ohi ja sen perä on vielä pysäkin kohdalla. Oman auton mittari näyttää nollaa ja bussin vasen vilkku näkyy.'},
    prompt:'Kun lähdet uudelleen liikkeelle, pitääkö sinun jättää kaistalle liittyvän bussin taakse myös turvaväli?', correct:0,
    explanation:'Anna bussin ensin liittyä turvallisesti. Sovita sitten nopeutesi edessä ajavan bussin vauhtiin niin, että ehdit pysähtyä sen hidastaessa.', section:'20 ja 26 §',
  },
  {
    id:'kuva-lehmustie-kiskojen-suunta', kind:'picture', scene:{scenarioId:'koivula-tram-crossing',description:'Poikittaiset kiskot ja niiden yläpuolinen ajojohto näkyvät risteyksessä. Vasemmassa reunassa näkyy osa vihreästä raitiovaunusta. Oma nopeus on 29 km/h.'},
    prompt:'Onko tässä varauduttava pysähtymään ennen kiskoja, vaikka raitiovaunu ei vielä peitä omaa kaistaa?', correct:0,
    explanation:'Vaunu lähestyy vasemmalta. Valitse lähestymisnopeus niin, että saat auton pysähtymään turvalliselle etäisyydelle radasta.', section:'11 §',
  },
  {
    id:'kuva-lehmustie-vaunu-lahestyy', kind:'picture', scene:{scenarioId:'koivula-tram-crossing',description:'Auto seisoo ennen poikittaisia kiskoja. Raitiovaunun keula lähestyy kadun vasemmasta reunasta. Oma kaista näkyy vielä sen edessä.'},
    prompt:'Saatko ylittää kiskot nyt, jos uskot ehtiväsi vaunun keulan edestä?', correct:1,
    explanation:'Vaunu on jo lähestymässä ylityskohtaa. Odota ennen kiskoja ja anna sille esteetön kulku.', section:'11 §',
  },
  {
    id:'kuva-lehmustie-vaunu-ajolinjalla', kind:'picture', scene:{scenarioId:'koivula-tram-crossing',description:'Vihreän raitiovaunun kylki, ikkunat ja ovet ovat poikittain tuulilasin edessä. Mittari näyttää 0 km/h.'},
    prompt:'Voitko siirtää auton etuosan kiskoille odottamaan vaunun viimeisen osan ohitusta?', correct:1,
    explanation:'Vaunu ylittää risteystä ja tarvitsee radan ympärillä tilaa koko pituudeltaan. Pidä auto turvallisen etäällä kiskoista.', section:'11 §',
  },
  {
    id:'kuva-lehmustie-vaunun-pera', kind:'picture', scene:{scenarioId:'koivula-tram-crossing',description:'Raitiovaunun keula on jo kadonnut näkyvistä oikealle. Sen takaosa ulottuu vielä oman ajokaistan eteen. Auto on pysähdyksissä.'},
    prompt:'Pitääkö vaunun takaosan sijainti tarkistaa ennen lähtöä, vaikka sen keula on jo ylittänyt oman kaistasi?', correct:0,
    explanation:'Pitkän vaunun eri osat ohittavat saman kohdan eri aikaan. Varmista koko vaunun poistuminen ylityskohdasta ja tarkista rata molempiin suuntiin.', section:'11 §',
  },
  {
    id:'kuva-ratatie-vasen-nakyma', kind:'picture', scene:{scenarioId:'koivula-railway-train',description:'Kuljettaja katsoo vasemmalle. Sivulta näkyy puita ja kiskot pellon laidassa. Junaa ei näy tässä suunnassa. Mittari näyttää 60 km/h.'},
    prompt:'Riittääkö tämä vasemman sivuikkunan näkymä osoittamaan, että tasoristeyksen voi ylittää?', correct:1,
    explanation:'Kuva kertoo vain vasemmasta radan suunnasta. Tarkista myös oikea suunta ja pidä nopeus sellaisena, että voit pysähtyä ennen kiskoja.', section:'11 §',
  },
  {
    id:'kuva-ratatie-oikea-nakyma', kind:'picture', scene:{scenarioId:'koivula-railway-train',description:'Oikeasta sivuikkunasta näkyy vaalea vihreäraitainen juna pellon laidassa. Mittaristossa sekä rajoitus että ajonopeus ovat 60 km/h.'},
    prompt:'Pitääkö nopeutta vähentää nyt, vaikka ajat rajoituksen mukaista nopeutta?', correct:0,
    explanation:'Oikealta lähestyvä juna edellyttää pysähtymistä turvalliselle etäisyydelle radasta. Pelkkä rajoituksen noudattaminen ei varmista riittävää pysähtymistilaa.', section:'5 ja 11 §',
  },
  {
    id:'kuva-ratatie-jarrutus', kind:'picture', scene:{scenarioId:'koivula-railway-train',description:'Katse on oikealle junan suuntaan. Vaunut näkyvät peltomaisemassa ja oma nopeus on 49 km/h, kun rajoitus on 60 km/h.'},
    prompt:'Riittääkö hidastaminen 49 km/h:iin, jos auto jatkaa sillä nopeudella tasoristeykseen lähestyvän junan eteen?', correct:1,
    explanation:'Alempi nopeus lyhentää pysähtymismatkaa, mutta lähestyvän junan eteen ei saa ajaa. Jatka jarrutusta, jotta auto jää ennen rataa.', section:'11 §',
  },
  {
    id:'kuva-ratatie-ennen-kiskoja', kind:'picture', scene:{scenarioId:'koivula-railway-train',description:'Katse on eteenpäin. Junan kylki näkyy poikittain ajoradan edessä, oikealla on tasoristeyksen vinoristi ja oma nopeus on 20 km/h.'},
    prompt:'Pitääkö jarrutusta jatkaa tässä, vaikka radan toisella puolella näkyvä tie on tyhjä?', correct:0,
    explanation:'Juna käyttää jo ylityskohtaa. Tien vapaa jatko ei muuta tilannetta kiskoilla. Pysähdy turvalliselle etäisyydelle ja odota junan ohitusta.', section:'11 §',
  },
]
