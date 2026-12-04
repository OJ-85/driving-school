import type { TheoryQuestion } from './theory'
import { stoppingDistanceSource } from './braking-surfaces'

const dryReference = {
  id:'kuva-course-braking-dry-60',
  description:'Kuivalla radalla kartioita näkyy ajolinjan molemmin puolin. Mittarin lukema on pudonnut 30:stä 9 kilometriin tunnissa.',
}
const snowReference = {
  id:'kuva-course-braking-snow-60',
  description:'Lumisella radalla on tummia etäisyysmerkkejä ja oransseja kartioita. Nopeusmittari näyttää 23 km/h.',
}

export const coursePictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-course-braking-dry-5', kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:30,
      description:'Kuivalla asfaltilla näkyy kartioportti ja valkoisia etäisyysmerkkejä. Mittari näyttää 30 km/h. Jarrutusta ei ole vielä aloitettu.'},
    prompt:'Kuluuko kuvassa näkyvällä nopeudella noin kahdeksan metriä jo yhden sekunnin aikana ennen jarrutuksen alkamista?', correct:0,
    explanation:'Nopeus 30 km/h on noin 8,3 metriä sekunnissa. Tämä matka kuluu jo ennen kuin jarru alkaa hidastaa autoa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:dryReference.id, kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:30,
      description:dryReference.description},
    prompt:'Onko auton koko pysähtymismatka jo mitattavissa, kun mittarissa näkyy kuvan lukema?', correct:1,
    explanation:'Auto etenee vielä 9 km/h. Pysähtymismatka ulottuu vaaran havaitsemisesta auton täydelliseen pysähtymiseen.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-dry-65', kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:30,
      description:'Kuivan radan valkoinen etäisyysmerkki on lähellä keulaa. Mittari näyttää 6 km/h. Jarrutus alkoi jo ennen tätä merkkiä.'},
    prompt:'Jos mittaat jäljellä olevan matkan tästä valkoisesta merkistä pysähdyspaikkaan, saatko koko jarrutusmatkan?', correct:1,
    explanation:'Jarrutusmatka alkaa kohdasta, jossa jarrutus alkoi. Tästä merkistä mitattu matka kattaa vain jarrutuksen loppuosan.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-wet-12', kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:30,
      description:'Tuulilasilla on pisaroita. Kartioportti on edessä, mittarissa on 30 km/h ja näytössä lukee Pyyhkimet pois.'},
    prompt:'Kannattaako pyyhkimet ottaa käyttöön jo ennen kuin pisarat peittävät seuraavan kartioportin näkyvistä?', correct:0,
    explanation:'Pidä näkymä eteen avoimena, jotta havaitset kohteen ja ehdit reagoida. Sovita myös vauhti siihen, miten pitkälle näet.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-wet-60', kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:30,
      description:'Märällä radalla näkyy sadepisaroita, kartioita ja valkoisia etäisyysmerkkejä. Nopeusmittari näyttää 16 km/h.'},
    comparison:{primaryLabel:'Märkä asfaltti',referenceLabel:'Kuiva asfaltti',reference:dryReference},
    prompt:'Autot aloittivat jarrutuksen samasta nopeudesta. Kumpaakin on jarrutettu yhtä kauan. Onko märän radan autolla enemmän vauhtia jäljellä?', correct:0,
    explanation:'Märällä radalla mittari näyttää 16 km/h ja kuivalla 9 km/h. Tässä harjoituksessa märän asfaltin heikompi pito hidastaa vauhtia vähemmän samassa ajassa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-wet-82', kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:30,
      description:'Sadetta näkyy yhä tuulilasilla. Mittarissa on 8 km/h ja lähin kartiopari on auton edessä.'},
    prompt:'Jos sade estäisi näkemästä kartioita tätä kauemmas, riittäisikö pelkkä alle 30 km/h:n mittarilukema osoittamaan, että nopeus on turvallinen?', correct:1,
    explanation:'Turvallinen nopeus riippuu myös näkyvästä vapaasta matkasta ja pidosta. Varmista, että pystyt pysähtymään näkemälläsi matkalla.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-snow-17', kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:30,
      description:'Vaalealla lumipinnalla on tummia etäisyysmerkkejä. Ensimmäiset kartiot näkyvät keulan molemmin puolin, ja mittarissa on 30 km/h.'},
    prompt:'Jos siirrät jarrutuksen alkua yhdellä etäisyysmerkillä eteenpäin ja pidät muun ajon samana, siirtyykö myös pysähdyspaikka eteenpäin?', correct:0,
    explanation:'Ennen jarrua ajettu lisämatka ei häviä, vaikka painaisit sen jälkeen jarrua samalla tavalla. Aloita hidastaminen ajoissa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:snowReference.id, kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:30,
      description:snowReference.description},
    prompt:'Jos nostaisit lähtönopeuden kaksinkertaiseksi, riittäisikö kaksinkertainen jarrutusmatka tämän radan tasaisen hidastuvuuden mallissa?', correct:1,
    explanation:'Samalla hidastuvuudella jarrutusmatka kasvaa nopeuden neliössä. Lähtönopeuden kaksinkertaistaminen nelinkertaistaa jarrutusmatkan. Ennen jarrua kuljettu matka arvioidaan erikseen.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-snow-136', kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:30,
      description:'Lähimmät kartiot ovat jääneet peileihin, ja uusia etäisyysmerkkejä näkyy edessä lumessa. Auto liikkuu vielä 9 km/h.'},
    prompt:'Voitko käyttää ohitettuja viivoja ja lopullista pysähdyspaikkaa vertaillessasi kahta saman radan jarrutusta?', correct:0,
    explanation:'Kirjaa myös lähtönopeus ja jarrutuksen aloituskohta. Silloin mittamerkkien avulla voi erottaa, muuttuiko itse jarrutusmatka vai aloititko jarrutuksen eri kohdassa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-18', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:30,
      description:'Jäisellä radalla on tumma mittaviiva kummallakin puolella ajolinjaa. Kartioita näkyy edessä, ja nopeus on 30 km/h.'},
    prompt:'Pitäisikö sinun varata tällä pinnalla enemmän tilaa pysähtymiseen kuin samalla nopeudella kuivalla asfaltilla?', correct:0,
    explanation:'Jäällä renkaiden ja tien välinen pito on pienempi. Valitse riittävän pieni lähtönopeus ja jätä tilaa jarrutusta varten.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-60', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:30,
      description:'Sinertävällä jääradalla kartioiden välistä kulkeva ajolinja on suora. Nopeusmittarissa on 26 km/h.'},
    comparison:{primaryLabel:'Jää',referenceLabel:'Lumi',reference:snowReference},
    prompt:'Lähtönopeus, jarrutuksen aloituskohta ja jarrutusaika ovat samat. Osoittavatko mittarit, että auto on hidastunut jäällä enemmän kuin lumella?', correct:1,
    explanation:'Jäällä on jäljellä 26 km/h ja lumella 23 km/h. Samasta lähtönopeudesta jääradan auto on siis hidastunut vähemmän.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-227', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:30,
      description:'Useita jääradan kartioita näkyy jo taustapeilissä. Edessä ovat seuraavat mittaviivat ja radan pääty. Nopeutta on jäljellä 11 km/h.'},
    prompt:'Voiko peiliin jääneiden kartioiden määrä yksin osoittaa, että edessä oleva tila riittää pysähtymiseen?', correct:1,
    explanation:'Arvioi jäljellä olevaa tilaa, nykyistä nopeutta ja pitoa yhdessä. Jo kuljettu matka ei kerro, paljonko tilaa vielä tarvitset.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-avoidance-snow-14', kind:'picture', scene:{scenarioId:'course-avoidance-snow',
      description:'Suora luminen harjoitusrata avautuu edessä. Kartiorivi näkyy kaukana. Mittarissa on 30 km/h.'},
    prompt:'Kannattaako vapaa väistöreitti etsiä jo nyt, kun kartiorivi on vielä kaukana?', correct:0,
    explanation:'Etsi kulkureitti esteen sivulta ja katso myös, mihin voit palata. Aikainen havainto jättää tilaa vauhdin ja ajolinjan sovittamiseen.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-snow-124', kind:'picture', scene:{scenarioId:'course-avoidance-snow',
      description:'Kartiorivi on lähestynyt. Rivin oikealla puolella on kahden kartion rajaama aukko. Mittarissa on 27 km/h.'},
    prompt:'Onko oikeanpuoleisessa aukossa olevan vapaan tilan seuraamisesta enemmän apua väistöön kuin katseen lukitsemisesta lähimpään kartioon?', correct:0,
    explanation:'Suuntaa katse sinne, minne haluat auton kulkevan. Sovita ohjaus ja nopeus niin, että myös auton sivuille jää tilaa kartioihin.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-snow-206', kind:'picture', scene:{scenarioId:'course-avoidance-snow',
      description:'Kartiorivi jää vasemmalle. Edessä olevan portin reunat näkyvät mustan poikkiviivan päissä. Auto liikkuu lumella 24 km/h.'},
    prompt:'Onko väistö valmis heti, kun keula osuu portin kohdalle?', correct:1,
    explanation:'Ohjaa koko auto esteen ohi. Varmista tila myös auton takaosalle ja suunnittele paluu seuraavaa porttia kohti.', section:'5 §',
  },
  {
    id:'kuva-course-avoidance-snow-270', kind:'picture', scene:{scenarioId:'course-avoidance-snow',
      description:'Edessä näkyy kaksi kartiota ja niiden välinen poikkiviiva. Ensimmäinen kartiorivi ei enää ole ajolinjalla. Mittarissa näkyy 23 km/h.'},
    prompt:'Onko seuraava tehtävä vakauttaa ajolinja viimeisten kartioiden väliin?', correct:0,
    explanation:'Palaa väistön jälkeen hallitusti portin osoittamalle ajolinjalle. Liian suuri vastaliike voi viedä auton reitin toiselle puolelle.', section:'5 §',
  },
  {
    id:'kuva-course-corner-snow-10', kind:'picture', scene:{scenarioId:'course-corner-snow',
      description:'Lumisen radan kaksi tummaa reunaviivaa kulkevat ensin suoraan ja kaartuvat edessä oikealle. Mittari näyttää 29 km/h.'},
    prompt:'Kannattaako tähän kaarteeseen tarvittava hidastus aloittaa jo suoralla osuudella?', correct:0,
    explanation:'Sovita tulonopeus kaarteen jyrkkyyteen ja pitoon ennen kääntämistä. Silloin renkaiden pitoa jää myös ohjaamiseen.', section:'5 §',
  },
  {
    id:'kuva-course-corner-snow-122', kind:'picture', scene:{scenarioId:'course-corner-snow',
      description:'Nopeus on laskenut 9 kilometriin tunnissa. Oikealle kaartuva rata näkyy edessä, ja auto on vielä reunaviivojen välisellä suoralla.'},
    prompt:'Riittääkö mittarin pieni lukema yksin osoittamaan, että auto seuraa tulevaa kaarretta?', correct:1,
    explanation:'Nopeuden alentaminen auttaa, mutta kulkusuunta määräytyy myös ohjauksesta ja pidosta. Seuraa reunaviivoja ja suuntaa katse kaarteen läpi.', section:'5 §',
  },
  {
    id:'kuva-course-corner-snow-335', kind:'picture', scene:{scenarioId:'course-corner-snow',
      description:'Molemmat tummat reunaviivat kaartuvat oikealle taloa kohti. Taustapeilissä näkyy suora rata auton takana. Nopeus on 8 km/h.'},
    prompt:'Auttaako molempien reunaviivojen kaaren seuraaminen arvioimaan, pysyykö koko auto radalla?', correct:0,
    explanation:'Katso eteenpäin kaarteeseen ja seuraa myös sivuvaraa. Sisäreunan oikaiseminen voi viedä osan autosta viivan yli.', section:'5 §',
  },
]
