import type { TheoryQuestion } from './theory'

const night = 'metsatie-night-meeting'
const snow = 'koivula-pedestrian-snowfall'

export const nightAndSnowPictures: TheoryQuestion[] = [
  {
    id:'kuva-metsatie-night-meeting-54', kind:'picture', scene:{scenarioId:night,
      description:'Valaisemattomalla Metsätiellä näkyy 60 km/h:n merkki. Kaukovalot valaisevat tietä ja mittarissa näkyy 43 km/h.'},
    prompt:'Tarkoittaako kuvan 60 km/h:n merkki, että kuljettajan on kiihdytettävä siihen nopeuteen pimeälläkin?', correct:1,
    explanation:'Rajoitus kertoo suurimman sallitun nopeuden. Valitse näkyvyyteen sopiva vauhti, josta pystyt pysähtymään näkyvällä tieosuudella.', section:'5 §',
  },
  {
    id:'kuva-metsatie-night-meeting-286', kind:'picture', scene:{scenarioId:night,
      description:'Vastakkaisella kaistalla erottuu kaksi valopistettä. Oman auton mittaristossa lukee Kaukovalot.'},
    prompt:'Pitääkö kaukovalot vaihtaa lähivaloihin ennen kuin kuvassa lähestyvän auton kuljettaja voi häikäistyä?', correct:0,
    explanation:'Arvioi kohtaamisetäisyyttä valojen lähestyessä. Vaihda lähivaloille ajoissa, jotta oma valokeilasi ei häikäise vastaantulijaa.', section:'49 §',
  },
  {
    id:'kuva-metsatie-night-meeting-370', kind:'picture', scene:{scenarioId:night,
      description:'Mittaristossa lukee Lähivalot ja nopeus on 32 km/h. Oman kaistan kaukaisempi osa jää hämäräksi ja vastaantulijan valot näkyvät edessä.'},
    prompt:'Onko vauhdin vähentäminen perusteltua, kun lähivaloilla näkyvä tieosuus lyhenee näin?', correct:0,
    explanation:'Lähivaloilla tien pinnasta erottuu lyhyempi osuus. Sovita vauhti niin, että ehdit tarvittaessa pysähtyä tällä matkalla.', section:'5 §',
  },
  {
    id:'kuva-metsatie-night-meeting-545', kind:'picture', scene:{scenarioId:night,
      description:'Vastaantulevan auton kirkkaat valot näkyvät lähellä vasemmalla. Oma auto käyttää lähivaloja. Tien oikea reuna erottuu auton edessä.'},
    prompt:'Voitko palauttaa kaukovalot jo nyt, kun vastaantulevan auton keula on melkein kohdallasi?', correct:1,
    explanation:'Kohtaava auto on lähellä valokeilaa. Pidä lähivalot ja hidasta, jos et näe omalle ajolinjallesi riittävän kauas.', section:'5 ja 49 §',
  },
  {
    id:'kuva-metsatie-night-meeting-604', kind:'picture', scene:{scenarioId:night,
      description:'Sinisen auton perä näkyy vasemmassa sivupeilissä. Edessä on valaisematon tie, lähivalot ovat päällä eikä edessä näy muita autoja.'},
    prompt:'Voitko palauttaa kaukovalot näkyvyyden parantamiseksi, kun kohdattu auto näkyy jo takana eikä muu liikenne häikäisty?', correct:0,
    explanation:'Peili kertoo kohdatun auton siirtyneen taakse. Valaisemattomalla tiellä voit pidentää näkymää kaukovaloilla, kun niiden käytön edellytykset täyttyvät.', section:'49 §',
  },
  {
    id:'kuva-metsatie-night-meeting-667', kind:'picture', scene:{scenarioId:night,
      description:'Kaukovalot valaisevat jälleen tien reunoja. Edessä oikealla reunaviivan vieressä erottuu pieni ihmishahmo.'},
    prompt:'Onko oikean reunaviivan vieressä näkyvä hahmo syy seurata myös piennarta, vaikka oma kaista näyttää vapaalta?', correct:0,
    explanation:'Hahmo on jalankulkija. Tarkkaile hänen liikkumistaan jo etäältä ja varaa aikaa turvallisen sivuutustilan järjestämiseen.', section:'4 ja 29 §',
  },
  {
    id:'kuva-metsatie-night-meeting-862', kind:'picture', scene:{scenarioId:night,
      description:'Jalankulkija erottuu selvästi oikealla pientareella kaukovalojen keilassa. Auto lähestyy häntä omalla kaistallaan.'},
    prompt:'Riittääkö kuvan reunaviiva yksin takaamaan, että sivuutusetäisyys jalankulkijaan on turvallinen?', correct:1,
    explanation:'Reunaviiva auttaa hahmottamaan paikkaa. Jätä kävelijälle turvallinen tila ja hidasta tarvittaessa jo ennen sivuutusta.', section:'29 §',
  },
  {
    id:'kuva-metsatie-night-meeting-942', kind:'picture', scene:{scenarioId:night,
      description:'Kuljettaja on aivan oikealla näkyvän jalankulkijan kohdalla. Tumma hahmo näkyy sivussa kaukovalojen kirkkaimman alueen ulkopuolella.'},
    prompt:'Voitko ohjata heti lähemmäs oikeaa reunaa sillä perusteella, ettei jalankulkija enää näy suoraan edessä?', correct:1,
    explanation:'Kävelijä on yhä auton vierellä. Säilytä sivuutustila, kunnes koko ajoneuvo on ohittanut hänet.', section:'29 §',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-48', kind:'picture', scene:{scenarioId:snow,
      description:'Koivukadulla sataa lunta. Näkymä kauemmas on harmaa. Oikealla näkyy suojatiemerkin sininen taulu ja ajoradan raidat peittyvät lumeen.'},
    prompt:'Voitko jättää merkin osoittaman ylityspaikan huomiotta, kun suojatien raidat eivät erotu lumesta?', correct:1,
    explanation:'Suojatiemerkki osoittaa ylityspaikan myös silloin, kun lumi peittää maalauksen. Etsi jalankulkijoita molemmista reunoista.', section:'27 § ja liite 3.5, E1',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-113', kind:'picture', scene:{scenarioId:snow,
      description:'Jalankulkija lähestyy suojatietä oikealta. Mittarissa näkyy 28 km/h, rajoitus on 30 km/h ja tien pinta on luminen.'},
    prompt:'Onko 28 km/h kuvan tilanteessa varmasti sopiva nopeus vain siksi, että se alittaa rajoituksen?', correct:1,
    explanation:'Arvioi, pystytkö pysähtymään ennen suojatietä. Luminen tie ja ylitykseen valmistautuva jalankulkija voivat edellyttää paljon pienempää vauhtia.', section:'5 ja 27 §',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-184', kind:'picture', scene:{scenarioId:snow,
      description:'Takasumuvalon merkkivalo palaa. Kuljettaja näkee edessä suojatiemerkin ja oikealta ylittämään lähtevän jalankulkijan.'},
    prompt:'Auttaako mittaristossa näkyvä takasumuvalo kuljettajaa valaisemaan edessä olevan jalankulkijan?', correct:1,
    explanation:'Takasumuvalo auttaa takaa lähestyvää havaitsemaan autosi huonossa näkyvyydessä. Sovita oma nopeus sen mukaan, mitä näet eteenpäin.', section:'5 ja 49 §',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-257', kind:'picture', scene:{scenarioId:snow,
      description:'Mittarissa näkyy vielä 3 km/h. Jalankulkija on suoraan keulan edessä lumen peittämällä suojatiellä.'},
    prompt:'Pitääkö kuljettajan tässä viedä jarrutus loppuun ja antaa edessä olevan kävelijän jatkaa rauhassa?', correct:0,
    explanation:'Kävelijä on auton ajolinjalla. Edes hidas ryömiminen ei saa pakottaa häntä kiirehtimään tai väistämään autoa.', section:'27 §',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-398', kind:'picture', scene:{scenarioId:snow,
      description:'Auto seisoo ja jalankulkija kävelee sen keulan vasemmalla puolella. Hänen kulkusuuntansa on kohti vastakkaista jalkakäytävää.'},
    prompt:'Saako suojatielle lähteä siten, että kuvan jalankulkija joutuisi keskeyttämään ylityksensä?', correct:1,
    explanation:'Suojatiellä olevalle on annettava esteetön kulku koko ylitykseen. Seuraa hänen etenemistään ja varmista turvallinen väli ennen lähtöä.', section:'27 §',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-576', kind:'picture', scene:{scenarioId:snow,
      description:'Auto seisoo edelleen. Jalankulkija on saavuttamassa kadun vasenta reunaa. Oikealla näkyy suojatiemerkki, ja näkymä sen taakse on lumisateessa harmaa.'},
    prompt:'Pitääkö oikea reuna tarkistaa uudelleen ennen lähtöä, kun ensimmäinen kävelijä on ehtinyt lähes vastakkaiselle jalkakäytävälle?', correct:0,
    explanation:'Odotuksen aikana toinen jalankulkija voi lähestyä ylityspaikkaa. Varmista näkyvyyden sallimalla tavalla, että hänkin saa esteettömän kulun.', section:'27 §',
  },
  {
    id:'kuva-koivula-pedestrian-snowfall-747', kind:'picture', scene:{scenarioId:snow,
      description:'Nopeusmittari näyttää taas 15 km/h. Suoraan edessä ei näy enää jalankulkijaa. Tie katoaa harmaaseen lumisateeseen.'},
    prompt:'Pitääkö kuljettajan sovittaa vauhtinsa lyhyeen näkyvyyteen vielä senkin jälkeen, kun jalankulkija on päässyt jalkakäytävälle?', correct:0,
    explanation:'Ylittäjä on poistunut ajolinjalta, mutta keli ja näkyvyys rajoittavat yhä turvallista vauhtia. Pidä pysähtymismatka näkyvän tieosuuden sisällä.', section:'5 §',
  },
]
