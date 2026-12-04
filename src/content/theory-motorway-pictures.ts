import type { TheoryQuestion } from './theory'

export const motorwayPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-rantavayla-koivula-90', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Oikealla on punareunainen pyöreä 100-merkki. Mittari näyttää 52 km/h. Vasemmassa sivupeilissä näkyy lähestyvä punainen auto.'},
    prompt:'Velvoittaako tienvarren 100-merkki nostamaan nopeuden heti sataan, vaikka vasta etsit sopivaa liittymisväliä?', correct:1,
    explanation:'Merkki osoittaa suurimman sallitun nopeuden. Sovita liittymisnopeus muun liikenteen liikkeeseen niin, että pääset vapaaseen väliin turvallisesti.', section:'5 ja 59 § sekä liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-koivula-220', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Olet kiihdytyskaistalla. Punainen auto on vasemmalla moottoritien kaistalla vain vähän edelläsi.'},
    prompt:'Onko sinun annettava punaisen auton jatkaa esteettä, kun valitset liittymisvälin?', correct:0,
    explanation:'Moottoritielle liittyvä väistää siellä ajavia. Anna auton edetä ja arvioi myös sen takaa lähestyvä liikenne ennen kaistanvaihtoa.', section:'59 §',
  },
  {
    id:'kuva-rantavayla-koivula-366', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Katse on vasemman olan yli. Vaalea auto näkyy kuljettajan sivulla moottoritien puolella.'},
    prompt:'Voitko aloittaa siirtymisen vasemmalle pelkästään sillä perusteella, että tie edessäsi oli vapaa?', correct:1,
    explanation:'Olan yli näkyvä auto kertoo sivulla kulkevasta liikenteestä. Varmista koko sivusiirtymään tarvittava tila ja seuraa myös autojen nopeuseroa.', section:'35 ja 59 §',
  },
  {
    id:'kuva-rantavayla-koivula-395', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Edessä punainen auto jatkaa moottoritiellä. Olet vielä kiihdytyskaistalla, ja mittariston suuntamerkin vieressä lukee Vasen.'},
    prompt:'Ilmoittaako kuvassa valittu suuntamerkki muille, että aiot siirtyä kiihdytyskaistalta moottoritielle?', correct:0,
    explanation:'Liittymisessä siirryt vasemmalle. Näytä suuntamerkki ennen siirtymistä ja pidä se toiminnassa liikkeen ajan.', section:'48 §',
  },
  {
    id:'kuva-rantavayla-koivula-560', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Auto on siirtymässä vasemmalle kiihdytyskaistalta. Mittaristossa palaa vasen vilkku ja viereisellä kaistalla edessä on vaalea auto.'},
    prompt:'Onko vasen suuntamerkki pidettävä toiminnassa myös sivusiirtymän aikana?', correct:0,
    explanation:'Suuntamerkin kuuluu kertoa liikkeestä sen koko keston ajan. Lopeta merkin näyttäminen, kun sivusuuntainen siirtyminen on valmis.', section:'48 §',
  },
  {
    id:'kuva-rantavayla-koivula-990', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Oikealla edessä on vihreä Koivula-opaste, jonka nuoli osoittaa yläviistoon oikealle. Moottoritien ajokaistat jatkuvat eteenpäin.'},
    prompt:'Ohjaako opaste Koivulaan oikealle erkanevan liittymän kautta?', correct:0,
    explanation:'Nimi ja nuoli kertovat tavoitellun poistumissuunnan. Valmistaudu oikealla ja siirry hidastuskaistalle sen avauduttua.', section:'59 §',
  },
  {
    id:'kuva-rantavayla-koivula-1201', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Oikea sivupeili on suurennettu. Siinä näkyvät reunaviiva ja piennar. Mittari näyttää 83 km/h.'},
    prompt:'Riittääkö kuvan tyhjä oikea sivupeili yksin varmistamaan, että voit siirtyä hidastuskaistalle?', correct:1,
    explanation:'Peilin ulkopuolelle voi jäädä ajoneuvo. Varmista tila myös oikealla sivulla ja katveessa ennen siirtymistä.', section:'35 §',
  },
  {
    id:'kuva-rantavayla-koivula-1350', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Moottoritien oikealle puolelle on avautunut katkoviivalla erotettu kaista. Mittaristossa lukee Oikea ja tavoitteena on Koivulan liittymä.'},
    prompt:'Kannattaako vapaan hidastuskaistan käyttöä lykätä sen loppuun, jotta voit poistua viime hetkellä?', correct:1,
    explanation:'Siirry hidastuskaistalle mahdollisimman aikaisin, kun olet varmistanut vapaan tilan. Näin sinulle jää tilaa sovittaa nopeus rampille.', section:'59 §',
  },
  {
    id:'kuva-rantavayla-koivula-1940', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Olet oikealle haarautuvalla rampilla. Rampin ja suoraan jatkuvan ajoradan väliin avautuu nurmikaistale.'},
    prompt:'Saatko peruuttaa liittymän haarautumiskohtaan, jos huomaat valinneesi väärän rampin?', correct:1,
    explanation:'Moottoritiellä peruuttaminen on kielletty. Jatka valitsemaasi ramppia ja etsi uusi reitti seuraavasta turvallisesta paikasta.', section:'59 ja 60 §',
  },
  {
    id:'kuva-rantavayla-koivula-2130', kind:'picture', scene:{scenarioId:'rantavayla-koivula',description:'Ramppi on erillään päätiestä. Mittariston rajoitus on 60 ja oma nopeus 56 km/h.'},
    prompt:'Ylittääkö auton nopeus tässä kohdassa rampin voimassa olevan rajoituksen?', correct:1,
    explanation:'Mittarin 56 km/h alittaa 60 km/h:n rajoituksen. Valitse nopeus edelleen näkyvyyden ja rampin muodon mukaan.', section:'5 § ja liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-kesa-120-343', kind:'picture', scene:{scenarioId:'rantavayla-kesa-120',description:'Suurennettu vasen sivupeili näyttää tietä takanasi. Tuulilasin läpi näkyy vaalea auto vasemmalla hieman edempänä. Olet kiihdytyskaistalla.'},
    prompt:'Pitääkö vasemmalla etuviistossa näkyvä auto ottaa huomioon, vaikka sitä ei näy suurennetussa peilissä?', correct:0,
    explanation:'Peili näyttää vain osan liikenteestä. Yhdistä eteen, sivulle ja taakse tehdyt havainnot, kun valitset turvallisen liittymisvälin.', section:'35 ja 59 §',
  },
  {
    id:'kuva-rantavayla-kesa-120-700', kind:'picture', scene:{scenarioId:'rantavayla-kesa-120',description:'Ajosuuntasi oikea kaista on edessä vapaa. Sininen auto kulkee keskikaiteen toisella puolella. Oikealla on päättymässä kiihdytyskaista.'},
    prompt:'Edellyttääkö keskikaiteen takana näkyvän auton kohtaaminen siirtymistä omalta kaistaltasi vasemmalle?', correct:1,
    explanation:'Sininen auto kulkee toisella ajoradalla. Jatka oman ajosuuntasi oikeanpuoleisinta vapaata ajokaistaa, kun reitti tai muu liikenne ei vaadi vaihtamaan.', section:'61 §',
  },
  {
    id:'kuva-rantavayla-kesa-120-1136', kind:'picture', scene:{scenarioId:'rantavayla-kesa-120',description:'Katse on oikean olan yli ennen poistumista. Näkymässä on piennar, ja mittaristossa suuntamerkin vieressä lukee yhä Vasen.'},
    prompt:'Kertooko kuvassa valittu suuntamerkki oikein aikeesta siirtyä oikealle hidastuskaistalle?', correct:1,
    explanation:'Oikean katveen tarkistaminen ei vaihda suuntamerkkiä. Näytä oikeaa vilkkua hyvissä ajoin ennen siirtymistä.', section:'48 §',
  },
  {
    id:'kuva-rantavayla-kesa-120-1320', kind:'picture', scene:{scenarioId:'rantavayla-kesa-120',description:'Olet hidastuskaistalla Koivulan rampille. Mittari näyttää 95 km/h, päätiellä käytetty rajoitus on 120 ja oikealla edessä on liittymäopaste.'},
    prompt:'Voitko jo tässä alentaa nopeuttasi rampille sopivaksi, vaikka mittaristossa näkyy vielä 120?', correct:0,
    explanation:'Hidastuskaista antaa tilaa vauhdin vähentämiseen erillään läpiajoliikenteestä. Sovita nopeus edessä olevaan ramppiin ennen alemman rajoituksen alkua.', section:'5 ja 59 §',
  },
  {
    id:'kuva-rantavayla-kesa-120-1450', kind:'picture', scene:{scenarioId:'rantavayla-kesa-120',description:'Olet Koivulan poistumiskaistalla. Oikealla on Koivula-opaste, edessä ramppi ja vasemmalla suoraan jatkuva päätie. Nopeus on 56 km/h.'},
    prompt:'Saatko tässä pysähtyä poistumiskaistalle pelkästään tarkistamaan navigaattorista, onko Koivula oikea liittymä?', correct:1,
    explanation:'Vapaaehtoinen reitin tarkistaminen ei ole peruste pysäyttää moottoritien ajokaistalle. Jatka ramppia ja pysäytä tarvittaessa sallitussa paikassa.', section:'37 ja 59 §',
  },
  {
    id:'kuva-rantavayla-kesa-120-1790', kind:'picture', scene:{scenarioId:'rantavayla-kesa-120',description:'Erillisellä rampilla on aivan edessä oikealla pyöreä 60-merkki. Mittaristossa näkyy vielä rajoitus 120 ja nopeus 56 km/h.'},
    prompt:'Onko nopeutesi oltava enintään 60 km/h jo tienvarren merkin kohdalla?', correct:0,
    explanation:'Alempi rajoitus alkaa merkin kohdalta. Kuvan 56 km/h on sen mukainen jo ennen merkkiä.', section:'9 § ja liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-talvi-40', kind:'picture', scene:{scenarioId:'rantavayla-talvi',description:'Tien reunat ovat lumiset, mutta asfaltti on paljas. Oikealla on 100 km/h:n merkki, mittariston rajoitus on 100 ja nopeus 53 km/h.'},
    prompt:'Saatko käyttää tällä tiellä kesäajosta tuttua 120 km/h:n rajoitusta, kun ajorata näyttää kuivalta?', correct:1,
    explanation:'Noudata tämän ajon 100 km/h:n merkkiä. Paljas asfaltti ei muuta merkittyä rajoitusta. Sovita ajonopeus myös liikenteeseen ja keliin.', section:'5 ja 8 § sekä liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-talvi-620', kind:'picture', scene:{scenarioId:'rantavayla-talvi',description:'Vasemmalla etuviistossa on vaalea auto ja omalla kaistalla kauempana toinen auto. Mittariston rajoitus on 100 ja nopeus 81 km/h.'},
    prompt:'Voitko pitää 100 km/h:ta kiihdytyksen tavoitteena riippumatta siitä, miten väli edessä ajavaan autoon muuttuu?', correct:1,
    explanation:'Rajoitus asettaa ylärajan. Seuraa omalla kaistallasi edellä ajavaa ja sovita nopeus niin, että väli riittää myös sen hidastaessa.', section:'20 § ja liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-talvi-936', kind:'picture', scene:{scenarioId:'rantavayla-talvi',description:'Oikealla edessä oleva vaihtuva merkki näyttää 80 km/h. Mittariston rajoitus on vielä 100 ja auton nopeus 76 km/h.'},
    prompt:'Voiko tienvarsimerkissä näkyä jo seuraava rajoitus, vaikka mittaristossa näkyy vielä nykyisen tieosuuden 100 km/h?', correct:0,
    explanation:'Auto on vielä ennen 80-merkkiä. Uusi rajoitus alkaa merkin kohdalta. Kuvan 76 km/h alittaa tulevan rajoituksen jo lähestyttäessä.', section:'8 § ja liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-talvi-1018', kind:'picture', scene:{scenarioId:'rantavayla-talvi',description:'Koivulan opaste ja oikealle osoittava nuoli näkyvät tien reunassa. Vaihtuvan merkin tausta näkyy peilissä. Mittariston rajoitus on 80 ja nopeus 76 km/h.'},
    prompt:'Palauttaako Koivulan opaste aikaisemman 100 km/h:n rajoituksen tähän kohtaan?', correct:1,
    explanation:'Koivulan nimi ja nuoli kertovat määränpään suunnan. Ohitettu 80 km/h:n nopeusrajoitus on edelleen voimassa.', section:'8 § ja liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-talvi-1770', kind:'picture', scene:{scenarioId:'rantavayla-talvi',description:'Auto ajaa oikeanpuoleisella hidastuskaistalla. Koivulan nuoli näkyy edessä. Mittariston rajoitus on 80, oma nopeus on 56 km/h ja oikea vilkku palaa.'},
    prompt:'Onko hidastuskaistalla perusteltua vähentää nopeutta jo ennen rampin alempaa rajoitusta?', correct:0,
    explanation:'Hidastuskaista antaa tilaa sovittaa vauhti rampille erillään suoraan jatkavasta liikenteestä. Voimassa oleva 80 km/h on enimmäisnopeus.', section:'5 ja 59 § sekä liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-talvi-2130', kind:'picture', scene:{scenarioId:'rantavayla-talvi',description:'Lumikaistale erottaa rampin vasemmalle jäävästä päätieltä. Rampin oikealla puolella on 60 km/h:n merkki. Mittariston rajoitus on vielä 80.'},
    prompt:'Osoittaako oikealla näkyvä 60 km/h:n merkki rajoituksen tälle erilliselle rampille?', correct:0,
    explanation:'Merkki on rampin reunassa ja koskee tällä rampilla etenevää liikennettä. Päätie jatkuu lumisen erotusalueen toisella puolella.', section:'8 § ja liite 3.3, C32',
  },
  {
    id:'kuva-rantavayla-talvi-2230', kind:'picture', scene:{scenarioId:'rantavayla-talvi',description:'Auto on erillisellä rampilla. Nopeusrajoitusmerkin harmaa tausta näkyy peilissä. Mittaristossa lukevat 60 ja 56 km/h.'},
    prompt:'Saatko palata päätien 80 km/h:n nopeuteen, kun ramppi näyttää nyt suoralta ja vapaalta?', correct:1,
    explanation:'Rampilla ohitettu 60 km/h:n merkki on edelleen voimassa. Mittarin 56 km/h on sen alapuolella. Suora tie ja vapaa näkymä eivät nosta rajoitusta.', section:'8 § ja liite 3.3, C32',
  },
]
