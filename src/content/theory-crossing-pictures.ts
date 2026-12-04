import type { TheoryQuestion } from './theory'

export const crossingPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-koulukatu-merkit', kind:'picture', scene:{scenarioId:'koivula-school-zone',description:'Koulun kohdalla näkyy lapsista varoittava kolmio. Sen jälkeen oikealla on 30 km/h:n merkki. Mittari näyttää 41 km/h.'},
    prompt:'Pitääkö nopeutta vähentää jo ennen edessä olevaa 30 km/h:n merkkiä, jotta rajoitus täyttyy merkin kohdalla?', correct:0,
    explanation:'Rajoitus alkaa merkistä. Aloita hidastaminen niin ajoissa, että nopeus on merkille saavuttaessa enintään 30 km/h. Koulun kohdalla seuraa myös tien reunoja.', section:'8 § ja liite 3.3, C32',
  },
  {
    id:'kuva-koulukatu-lasten-suunta', kind:'picture', scene:{scenarioId:'koivula-school-zone',description:'Koulurakennuksen aidan päässä näkyy lapsia lähellä jalkakäytävän reunaa. Mittariston rajoitus on 30 km/h ja nopeus 43 km/h.'},
    prompt:'Riittääkö tässä, että jatkat nykyisellä nopeudella ja alat hidastaa vasta lapsen astuessa tielle?', correct:1,
    explanation:'Ajat jo yli rajoituksen. Vähennä nopeutta ja seuraa lasten liikkeitä, jotta ehdit reagoida, jos joku lähtee ajoradalle.', section:'5 ja 29 § sekä liite 3.3, C32',
  },
  {
    id:'kuva-koulukatu-etaisyys', kind:'picture', scene:{scenarioId:'koivula-school-zone',description:'Koulu näkyy jo peilissä. Edessä oikealla on 40 km/h:n merkki, mittariston rajoitus on vielä 30 ja nopeus 43 km/h.'},
    prompt:'Saatko käyttää edessä näkyvää suurempaa rajoitusta jo tässä kohdassa?', correct:1,
    explanation:'Uusi rajoitus alkaa vasta merkin kohdalla. Nykyinen 43 km/h ylittää sekä voimassa olevan 30 km/h:n että edessä näkyvän 40 km/h:n rajoituksen.', section:'8 § ja liite 3.3, C32',
  },
  {
    id:'kuva-juokseva-lapsi-reuna', kind:'picture', scene:{scenarioId:'koivula-running-child',description:'Suojatien raidat näkyvät edessä. Oikealla suojatiemerkin lähellä on lapsi. Mittari näyttää 28 km/h ja rajoitus on 30 km/h.'},
    prompt:'Onko oikean reunan lasta seurattava erityisen tarkasti jo nyt, vaikka ajat alle nopeusrajoituksen?', correct:0,
    explanation:'Lasta lähestyessä tarvitaan erityistä varovaisuutta. Valitse nopeus hänen mahdollisen liikkeensä mukaan niin, että ehdit pysähtyä ennen suojatietä.', section:'27 ja 29 §',
  },
  {
    id:'kuva-juokseva-lapsi-askeleet', kind:'picture', scene:{scenarioId:'koivula-running-child',description:'Lapsi ottaa pitkää askelta oikealta kohti suojatien reunaa. Oma auto lähestyy raitoja 31 km/h:n nopeudella.'},
    prompt:'Voitko siirtää jarrutusta siihen asti, että lapsi astuu ensimmäiselle valkoiselle raidalle?', correct:1,
    explanation:'Lapsi on jo suuntaamassa ylitykseen. Anna myös suojatielle valmistautuvalle jalankulkijalle esteetön kulku ja aloita hidastaminen ajoissa.', section:'27 ja 29 §',
  },
  {
    id:'kuva-juokseva-lapsi-ajolinja', kind:'picture', scene:{scenarioId:'koivula-running-child',description:'Nopeusmittari näyttää nollaa. Lapsi on suojatiellä auton edessä vasemmalla, askel kesken.'},
    prompt:'Onko pysähdyksissä pysyminen tässä perusteltua, vaikka lapsi on jo edennyt tuulilasin keskikohdan vasemmalle puolelle?', correct:0,
    explanation:'Tuulilasin keskikohta ei kerro turvallisen välin syntymisestä. Odota, että lapsi voi jatkaa esteettä ja ajolinjalle jää turvallisesti tilaa.', section:'27 ja 29 §',
  },
  {
    id:'kuva-iltasuojatie-valot', kind:'picture', scene:{scenarioId:'koivula-pedestrian-dusk',description:'Taivas on hämärä ja ajovalot valaisevat asfalttia. Kävelijä erottuu oikealla suojatien päässä. Mittari näyttää 23 km/h.'},
    prompt:'Voitko arvioida suojatien vapaaksi pelkästään sen perusteella, että ajovalojen kirkkaimmassa kohdassa ei näy ketään?', correct:1,
    explanation:'Kuvan kävelijä on valokeilojen sivulla. Seuraa myös suojatien päitä ja varaudu pysähtymään ennen raitoja.', section:'5 ja 27 §',
  },
  {
    id:'kuva-iltasuojatie-jarrutus', kind:'picture', scene:{scenarioId:'koivula-pedestrian-dusk',description:'Hämärässä kävelijä on astumassa oikealta suojatielle. Ajovalojen keilat näkyvät hänen edessään ja auto liikkuu 19 km/h.'},
    prompt:'Onko hidastamista jatkettava, jos nykyvauhdilla ehtisit kävelijän eteen kesken ylityksen?', correct:0,
    explanation:'Sovita lähestyminen kävelijän etenemiseen. Hänelle on jäätävä esteetön kulku koko auton ajolinjan yli.', section:'27 §',
  },
  {
    id:'kuva-iltasuojatie-ylittaja', kind:'picture', scene:{scenarioId:'koivula-pedestrian-dusk',description:'Auto seisoo hämärässä ja kävelijä näkyy suojatiellä aivan kuvan keskellä. Ajovalot valaisevat kaistaa hänen edessään.'},
    prompt:'Onko lähtöön jo riittävästi tilaa vain siksi, että näet jalankulkijan nyt selvästi?', correct:1,
    explanation:'Näkyvyys on parantunut, mutta jalankulkija on edelleen auton edessä. Lähde vasta, kun voit jatkaa turvallisesti hänen kulkuaan häiritsemättä.', section:'27 §',
  },
  {
    id:'kuva-pakettiauto-nakoeste', kind:'picture', scene:{scenarioId:'koivula-stopped-at-crossing',description:'Sininen pakettiauto seisoo oikealla kaistalla suojatien edessä. Oma auto lähestyy viereistä kaistaa 29 km/h. Kaistojen välissä on katkoviiva.'},
    prompt:'Velvoittaako pysähtynyt pakettiauto pysäyttämään ennen sen ohittamista jo silloin, kun jalankulkijaa ei vielä erota?', correct:0,
    explanation:'Autojen välissä ei ole suojakoroketta eikä vapaata ajokaistaa. Suojatien eteen pysähtyneen pakettiauton ohittaminen edellyttää tässä pysähtymistä.', section:'27 §',
  },
  {
    id:'kuva-pakettiauto-keula', kind:'picture', scene:{scenarioId:'koivula-stopped-at-crossing',description:'Pakettiauton kylki näkyy oikeassa reunassa. Sen etupuolelta tulee esiin kävelijä aivan suojatien vieressä. Mittari näyttää 26 km/h.'},
    prompt:'Riittääkö nyt pakettiauton ohittamiseen pelkkä hidastaminen, koska näet jo kävelijän?', correct:1,
    explanation:'Näköesteen takaa ilmestyvä jalankulkija tarvitsee tilaa. Viereiselle kaistalle suojatien eteen pysähtynyttä autoa ei tässä saa ohittaa pysähtymättä.', section:'27 §',
  },
  {
    id:'kuva-pakettiauto-pysahdys', kind:'picture', scene:{scenarioId:'koivula-stopped-at-crossing',description:'Mittari näyttää 0 km/h. Sininen pakettiauto näkyy oikeassa sivupeilissä ja jalankulkija ylittää suojatietä auton edessä oikealla.'},
    prompt:'Pitääkö kävelijän antaa jatkaa esteettä vielä sen jälkeenkin, kun olet jo pysäyttänyt auton?', correct:0,
    explanation:'Pysähdys antaa mahdollisuuden nähdä suojatielle. Seuraa myös näkyviin tullutta jalankulkijaa ja jätä hänelle tilaa ylittää ajolinjasi.', section:'27 §',
  },
  {
    id:'kuva-lehmustie-rinnakkain', kind:'picture', scene:{scenarioId:'koivula-cycle-turn',description:'Näkymä on oikeasta sivuikkunasta. Pyöräilijän etupyörä on sivukadun puolella ja takapyörä punertavan pyörätien reunassa. Auto seisoo oikea vilkku päällä.'},
    prompt:'Onko oikealle kääntyvän kuljettajan annettava sivuikkunassa näkyvän pyöräilijän jatkaa sivukadun yli?', correct:0,
    explanation:'Pyöräilijä jatkaa suoraan ja ylittää tien, jolle olet kääntymässä. Odota ennen pyörätien jatketta ja seuraa pyöräilijän etenemistä.', section:'24 §',
  },
  {
    id:'kuva-lehmustie-sivuikkuna', kind:'picture', scene:{scenarioId:'koivula-cycle-turn',description:'Oikean sivuikkunan vasemmassa reunassa näkyy osa pyöräilijästä ja polkupyörästä sivukadun ylityksessä. Oikea vilkku palaa. Nopeus on nolla.'},
    prompt:'Osoittaako pyöräilijän siirtyminen sivuikkunan reunaan yksin, että voit jo aloittaa käännöksen?', correct:1,
    explanation:'Pyöräilijän paikka ikkunassa muuttuu ylityksen aikana. Varmista hänen todellinen sijaintinsa ja koko pyörän tarvitsema tila ennen liikkeellelähtöä.', section:'24 ja 29 §',
  },
  {
    id:'kuva-lehmustie-risteava', kind:'picture', scene:{scenarioId:'koivula-cycle-turn',description:'Katse on jälleen eteenpäin. Pyöräilijä jatkaa jo sivukadun toisella puolella punertavalla pyörätiellä. Oma auto seisoo yhä vilkku oikealle.'},
    prompt:'Näkyykö kuvassa, että tämä pyöräilijä on jo ylittänyt oikealle haarautuvan sivukadun?', correct:0,
    explanation:'Pyörän molemmat renkaat ovat ylityskohdan takana jatkuvalla pyörätiellä. Tarkista ennen käännöstä vielä muut pyörätien ja risteyksen käyttäjät.', section:'24 §',
  },
]
