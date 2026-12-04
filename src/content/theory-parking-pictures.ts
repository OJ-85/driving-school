import type { TheoryQuestion } from './theory'

export const parkingPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-koivula-stop-passenger-130', kind:'picture', scene:{scenarioId:'koivula-stop-passenger',description:'Lähimmässä sinisessä pyöreässä merkissä on punainen vinoristi. Kauempana saman kadun varrella näkyvät yksiviivainen kieltomerkki ja P-merkki.'},
    prompt:'Saatko pysäyttää auton heti lähimmän merkin jälkeen siksi aikaa, että matkustaja nousee pois?', correct:1,
    explanation:'C37 kieltää vapaaehtoisen pysäyttämisen merkin vaikutusalueella tällä puolella tietä. Jatka paikkaan, jossa matkustajan voi jättää turvallisesti.', section:'37 § ja liite 3.3, C37',
  },
  {
    id:'kuva-koivula-stop-passenger-200', kind:'picture', scene:{scenarioId:'koivula-stop-passenger',description:'Oikealla on pyöreä sininen merkki, jonka poikki kulkee yksi punainen vinoviiva. P-merkki on kauempana. Kyydissä oleva matkustaja on valmis poistumaan.'},
    prompt:'Salliiko yksiviivainen merkki lyhyen pysähdyksen sen jälkeen matkustajan välitöntä poistumista varten, jos pysähtyminen on muuten turvallista ja sallittua?', correct:0,
    explanation:'C38 kieltää pysäköinnin. Välitön kyydistä jättäminen on pysäyttämistä, joten tarkista pysähtymisen turvallisuus ja muut mahdolliset rajoitukset.', section:'2 ja 37 § sekä liite 3.3, C38',
  },
  {
    id:'kuva-koivula-park-shopping-260', kind:'picture', scene:{scenarioId:'koivula-park-shopping',description:'Kaupan edustalla on yksiviivainen pysäköintikieltomerkki. P-merkillä osoitettu paikka alkaa vasta kauempana oikealla.'},
    prompt:'Saatko jättää auton kieltomerkin ja P-paikan väliselle osuudelle siksi aikaa, että haet ennakkotilauksen kaupasta?', correct:1,
    explanation:'Kaupassa asiointi on pysäköintiä, vaikka tilaus olisi jo maksettu. Jatka kuvassa näkyvälle sallitulle pysäköintipaikalle.', section:'2 § ja liite 3.3, C38',
  },
  {
    id:'kuva-koivula-park-shopping-396', kind:'picture', scene:{scenarioId:'koivula-park-shopping',description:'Auto lähestyy valkoisella viivalla rajatun kadunvarsipaikan päätä. Oikealla on reunakivi ja jalkakäytävä.'},
    prompt:'Onko auton jäätävä kokonaan ruudun sisään, kun pysäköit tähän merkittyyn kadunvarsipaikkaan?', correct:0,
    explanation:'Tarkista myös auton etu- ja takaosan sijainti. Ajoneuvoa ei saa pysäköidä osittain liikenteenohjauslaitteella osoitetun paikan ulkopuolelle.', section:'38 §',
  },
  {
    id:'kuva-koivula-parking-disc-330', kind:'picture', scene:{scenarioId:'koivula-parking-disc',description:'P-merkin alapuolella on sininen lisäkilpi, jossa näkyvät pysäköintikiekon tunnus ja teksti 30 min. Oikealla alkaa viivoitettu reunapaikka.'},
    prompt:'Riittääkö kuvan paikalla, että palaat autolle alle 30 minuutissa ja jätät pysäköinnin alkamisajan ilmoittamatta?', correct:1,
    explanation:'Ilmoita pysäköinnin alkamisaika, kun pysäköit H19-kilven alueelle ja rajoitus on voimassa edes osan pysäköintiajasta. Kilven 30 minuuttia kertoo sallitun pysäköintiajan.', section:'40 § ja liite 3.8, H19',
  },
  {
    id:'kuva-koivula-parking-crosswalk-302', kind:'picture', scene:{scenarioId:'koivula-parking-crosswalk',description:'Edessä on suojatie, jonka raidat näkyvät ajoradalla. Suunnittelet pysäköiväsi oikeaan reunaan ennen suojatietä.'},
    prompt:'Arvioitko tarvittavan viiden metrin vapaan välin auton etuosasta suojatien lähimpään reunaan?', correct:0,
    explanation:'Ennen suojatietä on jätettävä vähintään viisi metriä vapaaksi. Arvioi väli lähimmästä auton osasta suojatien alkuun.', section:'37 §',
  },
  {
    id:'kuva-koivula-parking-crosswalk-399', kind:'picture', scene:{scenarioId:'koivula-parking-crosswalk',description:'Suojatien raidat ovat aivan edessä ja oikealla näkyy sininen suojatiemerkki. Suojatiellä ei näy jalankulkijaa.'},
    prompt:'Saatko pysähtyä suojatien edeltävälle viiden metrin matkalle jättääksesi matkustajan, kun raidat ovat tyhjät?', correct:1,
    explanation:'Kielto koskee myös lyhyttä vapaaehtoista pysäyttämistä. Vapaa tila auttaa muita havaitsemaan suojatielle tulijat.', section:'37 §',
  },
  {
    id:'kuva-koivula-parking-junction-225', kind:'picture', scene:{scenarioId:'koivula-parking-junction',description:'Vasemmalta liittyy sivukatu. Omalla puolellasi oikealla reunakivi ja kaupan julkisivu jatkuvat yhtenäisinä.'},
    prompt:'Saatko pysäköidä suoraan vasemmalta liittyvän sivukadun suun vastapäätä vain siksi, ettei oikeanpuoleisessa reunakivessä ole katkosta?', correct:1,
    explanation:'Risteysalue ulottuu myös T-risteyksen vastakkaiselle reunalle. Käytä risteävän ajoradan reunojen ajateltuja jatkoja, kun valitset pysäköintipaikkaa.', section:'37 §',
  },
  {
    id:'kuva-koivula-parking-junction-323', kind:'picture', scene:{scenarioId:'koivula-parking-junction',description:'Katse on vasemmalle sivukadun suuntaan. Sen ajoradan molemmat reunat erottuvat jalkakäytävistä. Pysäköintipaikkaa etsitään oman kadun oikeasta reunasta.'},
    prompt:'Käytätkö kuvan sivukadun ajoradan reunan ajateltua jatkoa viiden metrin pysäköintietäisyyden arvioinnissa?', correct:0,
    explanation:'Viiden metrin etäisyys lasketaan risteävän ajoradan lähimmästä reunasta tai sen ajatellusta jatkosta. Rakennuksen kulma ei määritä etäisyyttä.', section:'37 §',
  },
  {
    id:'kuva-koivula-parking-angled-175', kind:'picture', scene:{scenarioId:'koivula-parking-angled',description:'Vapaa vinoruutu avautuu oikealle, ja sen takana on pysäköity sininen auto. Mittariston oikea suuntamerkki on päällä.'},
    prompt:'Kertooko kuvassa valittu suuntamerkki muille aikeesta siirtyä oikealle vinoruutuun?', correct:0,
    explanation:'Oikea vilkku kertoo sivuttaissiirtymästä. Varmista tila peileistä ja sivulta ennen kuin käännät kohti ruutua.', section:'35 ja 48 §',
  },
  {
    id:'kuva-koivula-parking-angled-306', kind:'picture', scene:{scenarioId:'koivula-parking-angled',description:'Sinisellä korostetun vinoruudun viivat ovat edessä ja viereisessä ruudussa on auto. Mittarissa on D ja nopeus 8 km/h.'},
    prompt:'Riittääkö pysäköinnin päätteeksi, että saat oman autosi ruutuun, vaikka samalla estäisit viereistä autoa lähtemästä?', correct:1,
    explanation:'Ruudussa pysymisen lisäksi sinun on jätettävä vieressä olevalle ajoneuvolle mahdollisuus päästä pois. Tarkista auton asento ja sivutila ennen lähtöä.', section:'38 §',
  },
  {
    id:'kuva-koivula-parking-angled-416', kind:'picture', scene:{scenarioId:'koivula-parking-angled',description:'Vinoruudun edessä kulkee jalkakäytävä ja sen vieressä on sininen P-merkki. Mittari näyttää 8 km/h ja auto liikkuu kohti ruudun etureunaa.'},
    prompt:'Antaako P-merkki luvan jättää auton etuosan jalkakäytävän puolelle, jos takapää jäisi muuten ruudun ulkopuolelle?', correct:1,
    explanation:'Pysäköi kokonaan osoitettuun ruutuun ja pidä jalkakäytävä vapaana. Jos auto ei mahdu, valitse toinen paikka.', section:'37 ja 38 §',
  },
  {
    id:'kuva-koivula-parking-parallel-5', kind:'picture', scene:{scenarioId:'koivula-parking-parallel',description:'Mittaristo näyttää R-asentoa ja nopeutta 0 km/h. Etunäkymä on vapaa, mutta oikeassa sivupeilissä näkyy pysäköityjä autoja.'},
    prompt:'Onko ennen liikkeellelähtöä varmistettava tila auton takana ja sivuilla, vaikka tuulilasin läpi näkyvä tie on tyhjä?', correct:0,
    explanation:'Peruutuksen on onnistuttava turvallisesti muita tarpeettomasti häiritsemättä. Tarkista liikesuunta ja tilat, joihin auto kääntyessään ulottuu.', section:'34 §',
  },
  {
    id:'kuva-koivula-parking-parallel-246', kind:'picture', scene:{scenarioId:'koivula-parking-parallel',description:'Auto peruuttaa vinoasennossa 5 km/h. Punainen auto erottuu taustapeilissä ja vasemmassa sivupeilissä. Sen edessä on tilaa rajallisesti.'},
    prompt:'Tuleeko peruutus keskeyttää, jos et enää pysty arvioimaan väliä peileissä näkyvään punaiseen autoon?', correct:0,
    explanation:'Peruuta vain, kun voit varmistaa liikkeen turvallisuuden. Pysähdy tarvittaessa, tarkista väli ja korjaa auton asentoa.', section:'34 §',
  },
  {
    id:'kuva-koivula-parking-parallel-404', kind:'picture', scene:{scenarioId:'koivula-parking-parallel',description:'Sininen auto on tuulilasin edessä, punainen näkyy taustapeilissä. Oma auto liikkuu R-asennossa vielä 4 km/h näiden välissä.'},
    prompt:'Voitko tässä jatkaa peruuttamista pelkästään katsomalla, kuinka paljon tilaa eteesi jää siniseen autoon?', correct:1,
    explanation:'Taakse jäävä väli pienenee peruutettaessa. Tarkista punaisen auton sijainti ja pysähdy ajoissa, jotta kummallekin autolle jää tilaa.', section:'34 ja 38 §',
  },
]
