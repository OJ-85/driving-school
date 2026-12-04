import type { TheoryQuestion } from './theory'

const scenarioId = 'koivula-scooter-turn'
const mirror = {
  id:'kuva-koivula-scooter-turn-140',
  description:'Pyörätien jatkeen valkoiset katkoviivat näkyvät sivukadun suulla. Oikean sivupeilin reunassa näkyvät lautailijan jalat ja lauta. Mittarissa on 16 km/h.',
}
const crossing = {
  id:'kuva-koivula-scooter-turn-250',
  description:'Oranssitakkinen lautailija ajaa sivukadun yli katkoviivojen välissä. Oikea vilkku on valittuna ja auto on pysähdyksissä.',
}

export const scooterPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-koivula-scooter-turn-5', kind:'picture', scene:{scenarioId,
      description:'Ajokaistan nuoli osoittaa oikealle. Korostetussa oikeassa sivupeilissä näkyy sähköpotkulautailija punertavalla pyörätiellä.'},
    prompt:'Risteääkö kaistanuolen osoittama ajoreittisi peilissä näkyvän lautailijan reitin kanssa, jos hän jatkaa suoraan?',
    correct:0, explanation:'Oikea käännös vie auton pyörätien jatkeen poikki. Seuraa lautailijan etenemistä jo ennen sivukadun suuta.', section:'24 ja 52 §',
  },
  {
    id:'kuva-koivula-scooter-turn-20', kind:'picture', scene:{scenarioId,
      description:'Oikean olan yli näkyy ihminen seisomassa liikkuvan sähköpotkulaudan päällä. Hän ajaa pyörätietä auton vierellä kohti samaa liittymää.'},
    prompt:'Pitääkö sinun kääntyvänä kuljettajana antaa tämän lautailijan ylittää sivukatu, vaikka hän ajaa laudan päällä?',
    correct:0, explanation:'Harjoituksen sähköpotkulauta on kevyt sähköajoneuvo. Sen kuljettaja noudattaa pyöräilijän sääntöjä. Oikealle kääntyvä auto väistää sivukatua ylittävää lautailijaa.', section:'24 ja 52 §',
  },
  {
    id:'kuva-koivula-scooter-turn-50', kind:'picture', scene:{scenarioId,
      description:'Oikean sivuikkunan näkymässä on pensasaita ja pyörätie. Lautailijasta ja hänen laudastaan näkyy osa ikkunan oikeassa reunassa. Auto liikkuu 20 km/h.'},
    prompt:'Voitko tästä sivuikkunan näkymästä päätellä, että lautailija on jo jäänyt autosi taakse?',
    correct:1, explanation:'Lautailija näkyy yhä aivan auton vieressä. Ikkunan reuna katkaisee näkymän. Seuraa hänen sijaintiaan ennen kuin käännät pyörätien yli.', section:'4 ja 24 §',
  },
  {
    id:mirror.id, kind:'picture', scene:{scenarioId,description:mirror.description},
    prompt:'Onko tässä vielä syytä hidastaa, vaikka jatkeen keskellä ei näy ketään?',
    correct:0, explanation:'Oikea peili näyttää jatketta lähestyvän lautailijan. Hidasta ajoissa, jotta voit antaa hänen kulkea ennen käännöstäsi.', section:'24 ja 25 §',
  },
  {
    id:'kuva-koivula-scooter-turn-186', kind:'picture', scene:{scenarioId,
      description:'Auto on pysähtynyt ennen oikeaa käännöstä. Oikeassa peilissä näkyy tyhjä pyörätie. Myös katkoviivojen väli edessä näyttää tyhjältä.'},
    comparison:{primaryLabel:'Pysähdyksissä',referenceLabel:'Lähestyttäessä',reference:mirror},
    prompt:'Varmistaako näiden kahden kuvan ero, että lautailija on ehtinyt jo koko sivukadun yli?',
    correct:1, explanation:'Ensimmäisessä ajovaiheessa lautailija näkyi peilissä. Myöhempi kuva ei näytä häntä jatkeen toisella puolella. Tarkista auton oikea sivu ja katve ennen kääntymistä.', section:'4 ja 24 §',
  },
  {
    id:'kuva-koivula-scooter-turn-223', kind:'picture', scene:{scenarioId,
      description:'Lautailija tulee tuulilasin oikeasta reunasta pyörätien jatkeelle. Oikealle osoittava vilkun ilmaisin näkyy kojelaudassa. Nopeus on nolla.'},
    prompt:'Antaako näyttämäsi oikea suuntamerkki sinulle tässä vuoron ajaa lautailijan edestä?',
    correct:1, explanation:'Vilkku kertoo kääntymisaikeesta. Pidä auto ennen jatketta, jotta suoraan ajava lautailija saa ylittää sivukadun esteettä.', section:'24, 48 ja 52 §',
  },
  {
    id:crossing.id, kind:'picture', scene:{scenarioId,description:crossing.description},
    prompt:'Voitko lähteä kääntymään, jos lautailija joutuisi sen vuoksi jarruttamaan keskellä jatketta?',
    correct:1, explanation:'Lautailija on autosi tulevalla ajolinjalla. Odota niin, että hän voi jatkaa sivukadun yli muuttamatta nopeuttaan autosi vuoksi.', section:'24 ja 52 §',
  },
  {
    id:'kuva-koivula-scooter-turn-283', kind:'picture', scene:{scenarioId,
      description:'Lautailija lähestyy sivukadun vastareunaa. Laudan takapyörä näkyy vielä asfaltilla katkoviivojen välissä. Auto seisoo Koivukadulla.'},
    prompt:'Näkyykö kuvassa, että myös laudan takapyörä on jo sivukadun jälkeisellä punertavalla pyörätiellä?',
    correct:1, explanation:'Takapyörä on vielä jatkeella. Seuraa koko laudan etenemistä ja jätä lautailijalle tilaa saattaa ylitys loppuun.', section:'24 ja 52 §',
  },
  {
    id:'kuva-koivula-scooter-turn-335', kind:'picture', scene:{scenarioId,
      description:'Lautailija jatkaa punertavaa pyörätietä sivukadun toisella puolella. Katkoviivojen väli hänen takanaan on vapaa ja oma nopeus on nolla.'},
    comparison:{primaryLabel:'Ylityksen jälkeen',referenceLabel:'Keskellä jatketta',reference:crossing},
    prompt:'Osoittaako lautailijan paikka näissä kuvissa, että juuri hän on nyt ohittanut kääntymisreittisi?',
    correct:0, explanation:'Aiemmassa kuvassa lauta oli sivukadulla, myöhemmässä jo sen toisella puolella. Tarkista vielä jatkeen molemmat suunnat ennen liikkeellelähtöä.', section:'4 ja 24 §',
  },
  {
    id:'kuva-koivula-scooter-turn-456', kind:'picture', scene:{scenarioId,
      description:'Keula suuntautuu oikealle kohti jatkeen katkoviivoja. Lautailija näkyy kauempana pyörätiellä. Oikea vilkku on valittuna ja nopeus on 13 km/h.'},
    prompt:'Kuuluuko oikean vilkun vielä olla käytössä tässä käännöksen vaiheessa?',
    correct:0, explanation:'Auto on vasta kääntymässä sivukadulle. Näytä suuntamerkkiä kääntymisen ajan, jotta myös muut risteykseen tulijat näkevät aikeesi.', section:'48 §',
  },
  {
    id:'kuva-koivula-scooter-turn-481', kind:'picture', scene:{scenarioId,
      description:'Sijaintinäytössä lukee Lehmustie. Jatkeen viivat kulkevat vinosti tuulilasin edessä, lautailija jatkaa vasemmalla, ja mittarissa näkyvät 16 km/h ja rajoitus 40.'},
    prompt:'Kannattaako sinun kiihdyttää heti näytön 40 kilometriin tunnissa, kun auto on vielä kääntymässä jatkeen yli?',
    correct:1, explanation:'Rajoitus kertoo suurimman sallitun nopeuden. Valitse käännöksessä vauhti, jolla pystyt seuraamaan jatketta ja hallitsemaan auton ajolinjan.', section:'5 ja 9 §',
  },
]
