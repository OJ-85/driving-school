import type { TheoryQuestion } from './theory'

const slush='koivula-pedestrian-slush', leaves='koivula-pedestrian-leaves', gravel='soratie-kelirikko'

export const seasonalRoadQuestions: TheoryQuestion[] = [
  {
    id:'kuva-sohjo-lahestyminen',kind:'picture',scene:{scenarioId:slush,description:'Tummalla asfaltilla näkyy kolme vaaleaa pitkittäistä sohjokaistaa. Niiden takana näkyvät suojatien raidat ja oikealla jalankulkija. Nopeus on 22 km/h.'},
    prompt:'Kannattaako jarruttamiseen varata tilaa jo ennen vaaleita sohjokaistoja?',correct:0,
    explanation:'Sohjo voi heikentää pitoa juuri ennen suojatietä. Ajoissa aloitettu hidastus jättää tilaa pysähtyä, jos jalankulkija lähtee ylittämään.',section:'5 ja 27 §',
  },
  {
    id:'kuva-sohjo-reuna',kind:'picture',scene:{scenarioId:slush,description:'Sohjo ulottuu auton eteen. Kävelijä on suojatien oikeassa päässä ja suuntaa vasemmalle. Nopeusmittari näyttää 15 km/h.'},
    prompt:'Saako näillä näkymin jatkaa 15 km/h pysähtymättä, jos kävelijä joutuisi sen takia keskeyttämään ylityksen?',correct:1,
    explanation:'Suojatielle astuneelle on annettava esteetön kulku. Tarkkaile hänen liikettään ja jatka hidastamista niin pitkälle kuin ylitys vaatii.',section:'27 §',
  },
  {
    id:'kuva-sohjo-pysahdys',kind:'picture',scene:{scenarioId:slush,description:'Nopeus on nolla. Sohjoiset urat jatkuvat auton edestä suojatielle. Jalankulkija näkyy keskellä tuulilasia valkoisten raitojen kohdalla.'},
    prompt:'Voitko lähteä liikkeelle heti, vaikka kiihdyttäminen pakottaisi suojatiellä kävelevän väistämään?',correct:1,
    explanation:'Auto on jo pysähtynyt. Anna kävelijän edetä niin pitkälle, että voit lähteä liikkeelle hänen kulkuaan häiritsemättä.',section:'27 §',
  },
  {
    id:'kuva-lehdet-ilta',kind:'picture',scene:{scenarioId:leaves,description:'Hämärässä katuvalot palavat ja lähivalot osuvat asfalttiin. Edessä erottuu ruskea lehtikerros. Sen takana oikealla näkyy sininen suojatien merkki.'},
    prompt:'Riittääkö valaistu katu perusteeksi pitää sama lähestymisnopeus kuin kuivalla, lehdettömällä tiellä?',correct:1,
    explanation:'Valaistus auttaa havaitsemaan ylityspaikan. Märkä lehtikerros voi silti heikentää pitoa ja hämärä vaikeuttaa kävelijän erottamista.',section:'5 ja 27 §',
  },
  {
    id:'kuva-lehdet-jarrutus',kind:'picture',scene:{scenarioId:leaves,description:'Ruskeita lehtiä näkyy lähivaloissa auton edessä. Kävelijä ja suojatie näkyvät lähestymissuunnassa. Nopeusmittari näyttää 34 km/h ja rajoitusnäyttö 30.'},
    prompt:'Onko 30 km/h:n rajoitus tässä nopeus, johon hidastaminen yksin riittää turvaamaan jalankulkijan ylityksen?',correct:1,
    explanation:'Nopeus on jo rajoituksen yläpuolella. Jarrutusta on jatkettava niin, että auto voi pysähtyä ennen suojatietä ja kävelijä pääsee esteettä yli.',section:'5 ja 27 §',
  },
  {
    id:'kuva-lehdet-ajolinja',kind:'picture',scene:{scenarioId:leaves,description:'Jalankulkija näkyy lähellä, tuulilasin keskiosassa valaistuilla suojatien raidoilla. Auton nopeus on 24 km/h.'},
    prompt:'Osoittaako kävelijän sijainti keulan edessä, että kuljettajan olisi pitänyt hidastaa tätä ylitystä varten aikaisemmin?',correct:0,
    explanation:'Kävelijä on jo auton kulkureitillä ja autolla on yhä vauhtia. Aikaisempi hidastus olisi antanut tilaa pysähtyä ennen raitoja.',section:'5 ja 27 §',
  },
  {
    id:'kuva-soratie-kelirikko-7',kind:'picture',scene:{scenarioId:gravel,description:'Päällystämättömän tien oikealla puolella on keltainen, punareunainen kolmiomerkki, jonka sisällä on kaksi mustaa kohoumaa. Rajoitusnäyttö on 50.'},
    prompt:'Varoittaako kuvan kolmiomerkki tien epätasaisuudesta?',correct:0,
    explanation:'A9 varoittaa epätasaisesta tiestä. Tähystä pintaa eteenpäin, jotta ehdit sovittaa ajolinjan ja nopeuden ennen vauriota.',section:'5 § ja liite 3.1, A9',
  },
  {
    id:'kuva-soratie-kelirikko-1130',kind:'picture',scene:{scenarioId:gravel,description:'Merkitsemättömän soratien oikeassa ajourassa on pitkä, tumma painuma. Sen vasemmalla puolella näkyy vaaleampaa tienpintaa. Mittari näyttää 32 km/h.'},
    prompt:'Voitko harkita ajouran kiertämistä, jos kantavaa pintaa on riittävästi omalla tienpuoliskollasi ja liike on turvallinen?',correct:0,
    explanation:'Arvioi ensin sivutila ja muu liikenne. Jos tilaa ei riitä kiertämiseen turvallisesti, hidasta ajoissa ja pidä ajolinja hallittuna.',section:'3, 5 ja 19 §',
  },
  {
    id:'kuva-soratie-kelirikko-1603',kind:'picture',scene:{scenarioId:gravel,description:'Auton edessä soratiessä näkyy tumma, pyöreähkö painanne, jossa on vettä. Sen ympärillä sora on vaaleampaa. Auton nopeus on 31 km/h.'},
    prompt:'Voitko veden pinnan perusteella varmistua painanteen syvyydestä ennen kuin ajat siihen?',correct:1,
    explanation:'Vesi peittää pohjan. Valitse vauhti jo ennen painannetta sen mukaan, mitä pystyt näkemään ja millä nopeudella auto pysyy hallinnassa.',section:'5 §',
  },
  {
    id:'riski-sohjoreuna',kind:'risk',scene:{clip:'koivukatu-sohjoreuna',description:'Kuljettaja hidastaa ennen sohjokerrosta. Jalankulkija siirtyy oikealta jalkakäytävältä suojatielle. Auto pysähtyy ja kävelijä jatkaa vasemmalle.'},
    prompt:'Miksi kevätsohjoa lähestyvä kuljettaja aloittaa jarrutuksen jo tummalla asfaltilla?',correct:1,
    choices:['Jotta auton voisi kiihdyttää kävelijän edestä ennen raitoja.','Jotta vauhti ehtii laskea ennen heikomman pidon kohtaa ja kävelijälle jää tilaa ylittää.','Koska suojatien merkki määrää pysähtymään aina ennen sohjoa.'],
    explanation:'Sohjo on auton ja suojatien välissä. Ajoissa hidastaneella kuljettajalla oli aikaa pysähtyä, kun kävelijä astui suojatielle.',section:'5 ja 27 §',
  },
  {
    id:'riski-lehtijarrutus',kind:'risk',scene:{clip:'koivukatu-lehtijarrutus',description:'Jalankulkija kävelee suojatielle oikealta. Kuljettaja jarruttaa vasta syksyn lehtikerroksella. Auto lähestyy yhä jalankulkijan tullessa keulan eteen, ja ajo päättyy osumaan.'},
    prompt:'Mikä aiempi ratkaisu olisi antanut kuljettajalle enemmän tilaa estää kuvan syysillan osuman?',correct:2,
    choices:['Jarrutuksen siirtäminen lehtikerroksen jälkeiselle asfaltille.','Vauhdin pitäminen ennallaan, kunnes kävelijä on suoraan keulan edessä.','Nopeuden alentaminen ennen märkiä lehtiä, kun suojatie ja kävelijä näkyivät edessä.'],
    explanation:'Kuljettaja aloitti jarrutuksen vasta lehtikerroksella. Vaikka auto hidastui, se ei ehtinyt pysähtyä ennen kävelijän kulkureittiä.',section:'5 ja 27 §',
  },
]
