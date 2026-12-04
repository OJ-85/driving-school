import type { TheoryQuestion } from './theory'

const home = 'koivula-living-street'
const walk = 'koivula-pedestrian-street'
const cycle = 'koivula-bicycle-street'

export const sharedStreetPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-pihlajapiha-merkki', kind:'picture', scene:{scenarioId:home,description:'Oikealla on sininen merkki, jossa näkyvät jalankulkija, leikkivä lapsi, auto ja talo. Merkin kohdalla tumma päällyste vaihtuu vaaleaksi.'},
    prompt:'Alkaako merkin kohdalta pihakatu, jolla sinun on sovitettava ajonopeus jalankulun mukaiseksi?', correct:0,
    explanation:'E24 osoittaa pihakadun alkamisen. Huomioi jalankulkijat heti merkiltä alkaen. Pihakadun enimmäisnopeus on 20 km/h.', section:'43 § ja liite 3.5, E24',
  },
  {
    id:'kuva-pihlajapiha-reuna', kind:'picture', scene:{scenarioId:home,description:'Pihakadun oikeassa reunassa näkyy jalankulkija. Penkit ovat vasemmalla. Kadulla ei näy suojatien raitoja ja auton nopeus on 6 km/h.'},
    prompt:'Onko oikeassa reunassa olevan jalankulkijan etsittävä suojatie ennen kuin hän voi ylittää tämän pihakadun?', correct:1,
    explanation:'Pihakadulla jalankulkija saa kulkea kadun kaikilla osilla. Varaudu jo reunassa näkyvän henkilön siirtymiseen kadun poikki.', section:'14 ja 43 §',
  },
  {
    id:'kuva-pihlajapiha-ylitys', kind:'picture', scene:{scenarioId:home,description:'Jalankulkija on vaalean kadun keskiosassa, keulan edessä. Hän on ottamassa askelta vasemmalle. Mittariston rajoitus on 20 km/h ja nopeus 6 km/h.'},
    prompt:'Saako kuljettaja kiihdyttää kuvan 20 km/h:n enimmäisnopeuteen, jos jalankulkija joutuisi sen takia pysähtymään?', correct:1,
    explanation:'Anna jalankulkijalle esteetön kulku. Hänen liikkeensä määrää, kuinka hitaasti tässä kohdassa on tarpeen ajaa tai onko pysähdyttävä.', section:'43 §',
  },
  {
    id:'kuva-pihlajapiha-vasen', kind:'picture', scene:{scenarioId:home,description:'Jalankulkija näkyy nyt tuulilasin vasemmassa reunassa penkkien puolella. Edessä oleva katu jatkuu vaaleana. Pihakadun päättymismerkkiä ei ole ohitettu.'},
    prompt:'Jatkuuko velvollisuus sovittaa nopeus jalankulkuun, vaikka kuvan jalankulkija on jo sivussa ajolinjaltasi?', correct:0,
    explanation:'Yhden jalankulkijan ylitys on päättynyt, mutta ajat edelleen pihakadulla. Seuraa myös penkkien ja rakennusten edustoja.', section:'43 §',
  },
  {
    id:'kuva-kauppakuja-merkki', kind:'picture', scene:{scenarioId:walk,description:'Oikealla, tumman ja vaalean päällysteen rajalla, on sininen kävelykadun merkki. Edessä on taloja ja kadun vasemmalla puolella penkki.'},
    prompt:'Saatko ajaa merkin ohi kävelykadun varrella olevaan kotipihaasi, jos kiinteistölle ei ole muuta ajokelpoista yhteyttä?', correct:0,
    explanation:'Tällaiselle kiinteistölle saa ajaa moottoriajoneuvolla kävelykadun kautta. Sovita vauhti jalankulkuun ja jätä jalankulkijoille esteetön kulku.', section:'44 § ja liite 3.5, E26',
  },
  {
    id:'kuva-kauppakuja-nopeus', kind:'picture', scene:{scenarioId:walk,description:'Kauppakujan vaalealla katuosuudella oikealla näkyy jalankulkija. Auton nopeusmittarissa lukee 17 km/h ja rajoituksen näytössä 20.'},
    prompt:'Voitko päätellä pelkistä mittariston luvuista, että nopeutesi sopii oikealta lähestyvän jalankulkijan kohtaamiseen?', correct:1,
    explanation:'Nopeus on alle enimmäisrajan. Sinun on silti arvioitava jalankulkijan suunta ja vauhti sekä se, ehditkö tarvittaessa pysähtyä ennen häntä.', section:'5 ja 44 §',
  },
  {
    id:'kuva-kauppakuja-edessa', kind:'picture', scene:{scenarioId:walk,description:'Ruskeatakkinen jalankulkija on lähellä, suoraan tuulilasin keskellä. Hän kävelee oikealta vasemmalle. Mittari näyttää edelleen 17 km/h.'},
    prompt:'Pitäisikö sinun jarruttaa heti ja antaa keulan edessä olevalle henkilölle tilaa jatkaa?', correct:0,
    explanation:'Jalankulkija on jo ajolinjallasi. Jarruta ja anna hänen ylittää. Turvallinen lähestyminen olisi edellyttänyt vauhdin sovittamista jo aiemmin.', section:'5 ja 44 §',
  },
  {
    id:'kuva-pyorakuja-rajoitus', kind:'picture', scene:{scenarioId:cycle,description:'Sininen pyöräkadun merkki on oikealla ennen punertavaa katuosuutta. Edessä näkyy pyöräilijä ja mittariston nopeusrajoitus on 30 km/h.'},
    prompt:'Asettaako kuvan sininen pyöräkadun merkki itsessään saman 20 km/h:n enimmäisnopeuden kuin pihakadun merkki?', correct:1,
    explanation:'E28 osoittaa pyöräkadun alkamisen. Tällä kadulla on erikseen osoitettu 30 km/h:n rajoitus. Sovita ajonopeus pyöräilyn mukaiseksi.', section:'45 § ja liite 3.5, E28',
  },
  {
    id:'kuva-pyorakuja-seuranta', kind:'picture', scene:{scenarioId:cycle,description:'Sinipukuinen pyöräilijä ajaa auton edessä punertavalla kadulla. Molemmilla reunoilla kulkee vaalea jalkakäytävä. Mittari näyttää 8 km/h.'},
    prompt:'Onko edessä ajavan pyöräilijän siirryttävä reunassa näkyvälle jalkakäytävälle antaakseen sinulle tietä?', correct:1,
    explanation:'Pyöräilijä saa käyttää pyöräkadun ajorataa. Autolla ajaessasi annat hänelle esteettömän kulun ja sovitat vauhtisi hänen liikkeisiinsä.', section:'45 §',
  },
  {
    id:'kuva-pyorakuja-pollarit', kind:'picture', scene:{scenarioId:cycle,description:'Pyöräilijä on pollarien rajaamalla katuosuudella edessäsi. Pollarit erottuvat tummina pylväinä vaalean jalkakäytävän reunassa molemmin puolin.'},
    prompt:'Onko tässä syytä varata tilaa myös pyöräilijän mahdolliselle sivuttaisliikkeelle pollarien vieressä?', correct:0,
    explanation:'Anna pyöräilijälle tilaa valita ajolinjansa. Jos sivulle ei jäisi turvallista tilaa, pysy hänen takanaan.', section:'29 ja 45 §',
  },
  {
    id:'kuva-pyorakuja-vali', kind:'picture', scene:{scenarioId:cycle,description:'Auto lähestyy reunapollareita. Pyöräilijä näkyy yhä edessä. Auton nopeus on 3 km/h ja rajoitusnäytössä lukee 30.'},
    prompt:'Voiko kuvan hidas vauhti olla perusteltu, kun haluat säilyttää välin edellä ajavaan pyöräilijään?', correct:0,
    explanation:'Turvavälin on riitettävä myös pyöräilijän hidastaessa. Nopeusrajoitus ei velvoita kiihdyttämään sen osoittamaan lukemaan.', section:'5, 20 ja 45 §',
  },
]
