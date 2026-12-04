import type { TheoryQuestion } from './theory'

const curb = 'koivula-departure', exit = 'course-safe-exit'
const merge = 'rantavayla-koivula', summer = 'rantavayla-kesa-120'

export const sideObservationPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-tasku-peili', kind:'picture', scene:{scenarioId:curb,description:'Korostetussa vasemmassa sivupeilissä näkyy sininen auto takana ajoradalla. Oma auto seisoo pysäköintitaskussa D-vaihteella, eikä vasen vilkku ole vielä päällä.'},
    prompt:'Pitääkö vasen suuntamerkki antaa ennen kuin alat siirtyä kuvan taskusta ajokaistalle?', correct:0,
    explanation:'Kerro sivusiirtymästä hyvissä ajoin, jotta myös peilissä näkyvä kuljettaja voi ennakoida sen. Varmista vielä, että lähtöön on tilaa.', section:'35 ja 48 §',
  },
  {
    id:'kuva-tasku-katve', kind:'picture', scene:{scenarioId:curb,description:'Vasemman olan yli näkyy sinisen auton keula ajokaistalla. Nopeus on 0 km/h ja vasen vilkku on päällä.'},
    prompt:'Velvoittaako pysäköintitaskussa näyttämäsi vilkku takaa tulevan sinisen auton antamaan sinulle tilaa?', correct:1,
    explanation:'Suuntamerkki kertoo aikeestasi. Taskusta lähtevänä sinun on valittava hetki, jolloin sivusiirtymä ei vaaranna eikä tarpeettomasti haittaa muuta liikennettä.', section:'35 ja 48 §',
  },
  {
    id:'kuva-tasku-sulkeutuva', kind:'picture', scene:{scenarioId:curb,description:'Oma auto liikkuu jo 12 km/h. Vasemman olan yli näkyvä sininen auto on lähellä, ja sen keula näkyy oman auton vasemmassa takaviistossa.'},
    prompt:'Olisiko taskussa odottaminen antanut sinisen auton jatkaa turvallisemmin?', correct:0,
    explanation:'Takaa saapuva auto on sivusiirtymän aikana jo lähellä. Sen ohituksen odottaminen olisi jättänyt sille vapaan ajolinjan.', section:'35 §',
  },
  {
    id:'kuva-ovi-varmistus', kind:'picture', scene:{scenarioId:exit,description:'Auto seisoo harjoitusradalla sinisten viivojen välissä. Mittaristossa näkyvät P ja kytketty seisontajarru. Peileissä näkyy takaa tuleva pyöräilijä.'},
    prompt:'Auttaako kuvassa näkyvä P-asennon ja seisontajarrun yhdistelmä estämään auton vierimisen, kun poistut autosta?', correct:0,
    explanation:'P-asento ja seisontajarru pitävät harjoitusautoa paikallaan. Tarkista erikseen oven viereinen tila, sillä pyöräilijä lähestyy takaa.', section:'41 §',
  },
  {
    id:'kuva-ovi-peili', kind:'picture', scene:{scenarioId:exit,description:'Pysäköidyn auton vasen sivupeili on suurennettu. Peilissä näkyy kypäräpäinen pyöräilijä auton vasemman sivun tuntumassa. Nopeus on nolla.'},
    prompt:'Voitko raottaa kuljettajan ovea merkiksi peilissä näkyvälle pyöräilijälle siitä, että aiot poistua?', correct:1,
    explanation:'Lähelle avattu ovi voi pakottaa pyöräilijän väistämään. Seuraa hänen kulkuaan peilistä ja sivulle katsomalla ja pidä ovi kiinni ohituksen ajan.', section:'41 §',
  },
  {
    id:'kuva-ovi-rinnalla', kind:'picture', scene:{scenarioId:exit,description:'Vasemman sivuikkunan täyttää pyöräilijä. Ohjaustanko ja pyörän runko ovat aivan oven vieressä. Auto on P-asennossa.'},
    prompt:'Tarvitseeko pyöräilijä vielä tilan kuljettajan oven vieressä, vaikka hänen ohjaustankonsa on jo edennyt kuljettajan kohdalle?', correct:0,
    explanation:'Myös pyöräilijä ja pyörän takaosa kulkevat oven avautumisalueen kautta. Anna koko pyörän ohittaa.', section:'41 §',
  },
  {
    id:'kuva-ovi-ohittanut', kind:'picture', scene:{scenarioId:exit,description:'Pyöräilijän selkä ja takarengas näkyvät nyt tuulilasin läpi auton edessä. Vasemmassa sivupeilissä näkyy harjoitusrataa, ja nopeus on 0 km/h.'},
    prompt:'Pitääkö sinun odottaa, että edessä näkyvä pyöräilijä katoaa kokonaan näkyvistä, ennen oven avaamista?', correct:1,
    explanation:'Ratkaisevaa on, että ovi ja autosta poistuminen eivät aiheuta vaaraa tai haittaa. Kun pyöräilijä on sivuuttanut oven, varmista vielä tila ja mahdolliset seuraavat ohittajat.', section:'41 §',
  },
  {
    id:'kuva-kiihdytyskaista-sivuikkuna', kind:'picture', scene:{scenarioId:merge,description:'Vasemmassa sivuikkunassa näkyy punaisen auton koko kylki aivan vieressä. Oma nopeus on 50 km/h. Moottoritien rajoitukseksi näytetään 100 km/h.'},
    prompt:'Voitko aloittaa kaistanvaihdon punaisen auton kohdalle, jos kiihdytät kääntäessäsi rattia vasemmalle?', correct:1,
    explanation:'Rinnakkain olevien autojen väliin ei synny sivutilaa pelkällä kiihdytyksellä. Anna auton edetä ja valitse liittymisväli myös takaa tulevan liikenteen mukaan.', section:'35 ja 59 §',
  },
  {
    id:'kuva-kiihdytyskaista-jaljessa', kind:'picture', scene:{scenarioId:merge,description:'Oma auto ajaa 80 km/h moottoritien oikealla ajokaistalla. Vasen kaista on vaalean auton käytössä ja edessä omalla kaistalla kulkee punainen auto.'},
    prompt:'Pitääkö etäisyys edellä ajavaan punaiseen autoon säilyttää myös liittymisen jälkeisen kiihdytyksen aikana?', correct:0,
    explanation:'Seuraa punaisen auton nopeutta ja jätä tilaa sen mahdolliselle jarrutukselle. Kiihdytys muuttaa väliä, jos saavutat edellä ajavaa.', section:'20 §',
  },
  {
    id:'kuva-kesaliittyma-peili', kind:'picture', scene:{scenarioId:summer,description:'Kiihdytyskaistalla ajavan nopeus on 31 km/h. Vasemmassa sivupeilissä erottuu pieni auto takana, ja rajoitusnäytössä on 120 km/h.'},
    prompt:'Riittääkö takaa tulevan auton pieni koko tässä yhdessä peilikuvassa todisteeksi turvallisesta liittymisvälistä?', correct:1,
    explanation:'Yksi peilikuva näyttää auton sijainnin vain yhdellä hetkellä. Seuraa välin muutosta ja arvioi, ehditkö kaistalle häiritsemättä takaa lähestyvää.', section:'35 ja 59 §',
  },
  {
    id:'kuva-kesaliittyma-katve', kind:'picture', scene:{scenarioId:summer,description:'Vasemman olan yli näkyy auton keula viereisellä ajokaistalla takaviistossa. Keskikaiteen toisella puolella näkyy toinen ajoneuvo. Vasen vilkku on päällä.'},
    prompt:'Onko samalla ajoradalla takaviistossa näkyvä auto otettava huomioon kiihdytyskaistalta siirryttäessä?', correct:0,
    explanation:'Tämän auton ajolinja kulkee liittymiskohdan läpi. Arvioi sen etäisyys ja lähestymisnopeus ennen sivusiirtymää.', section:'35 ja 59 §',
  },
  {
    id:'kuva-kesaliittyma-ajolinja', kind:'picture', scene:{scenarioId:summer,description:'Auto liikkuu vasemmalle kohti viereistä kaistaa. Tuulilasin läpi näkyy vapaata tietä, mutta vasemman sivupeilin reunassa on lähellä auton keula. Mittari näyttää 29 km/h.'},
    prompt:'Tekeekö tuulilasin läpi näkyvä vapaa tie liittymisestä turvallisen, vaikka vasemman peilin reunaan on ilmestynyt lähellä ajava auto?', correct:1,
    explanation:'Vaarallinen väli on tässä takaviistossa. Kuljettajan olisi pitänyt arvioida lähestyvän auton tarvitsema tila ennen kaistanvaihdon aloittamista.', section:'35 ja 59 §',
  },
]
