import type { TheoryQuestion } from './theory'
import { stoppingDistanceSource } from './braking-surfaces'

const slowDryApproach = {
  id:'kuva-course-braking-dry-20-coast',
  description:'Kuivan radan valkoiset mittaviivat ja oranssit kartiot jatkuvat ajolinjan molemmin puolin. Nopeus on 18 km/h. Ennen jarrua 5,3 m, jarrun alusta 0,0 m.',
}

const slowDryBraking = {
  id:'kuva-course-braking-dry-20-brake',
  description:'Lähellä keulaa on poikittaisia vaaleita mittaviivoja. Nopeus on 5 km/h. Ennen jarrua 5,3 m, jarrun alusta 1,7 m.',
}

const slowDryStop = {
  id:'kuva-course-braking-dry-20-stop',
  description:'Auto seisoo kuivalla radalla kartioiden välissä. Nopeus on 0 km/h. Ennen jarrua 5,3 m, jarrun alusta 1,7 m.',
}

const fastDryBraking = {
  id:'kuva-course-braking-dry-50-brake',
  description:'Edessä on kartioitu suora, ja osa mittaviivoista on jo jäänyt peileihin. Nopeus on 35 km/h. Ennen jarrua 13,7 m, jarrun alusta 5,8 m.',
}

const fastWetBraking = {
  id:'kuva-course-braking-wet-50-brake',
  description:'Märkä ajolinja jatkuu edessä. Mittaviivoja ja kartioita näkyy myös taustapeilissä. Nopeus on 39 km/h. Ennen jarrua 13,7 m, jarrun alusta 6,1 m.',
}

const fastWetStop = {
  id:'kuva-course-braking-wet-50-stop',
  description:'Auto on pysähtynyt märällä asfaltilla. Mittaus alkaa radan lähtökohdasta. Nopeus on 0 km/h. Ennen jarrua 13,7 m, jarrun alusta 15,9 m.',
}

export const brakingSpeedPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:slowDryApproach.id, kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:20,
      description:slowDryApproach.description},
    prompt:'Onko auto ehtinyt kulkea yli viisi metriä jo ennen jarrutuksen alkua?', correct:0,
    explanation:'Lähtönopeus oli 20 km/h. Sekunnin rullauksen aikana vauhti laski hieman, mutta auto eteni silti 5,3 m ennen jarrupolkimen painamista.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:slowDryBraking.id, kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:20,
      description:slowDryBraking.description},
    prompt:'Onko kuvan 1,7 m jo varma lopullinen jarrutusmatka?', correct:1,
    explanation:'Mittarissa on vielä 5 km/h. Jarrutuksen alusta mitattu matka kasvaa täydelliseen pysähdykseen asti. Yhden desimaalin näyttö voi pyöristää läheiset lukemat samoiksi.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:slowDryStop.id, kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:20,
      description:slowDryStop.description},
    prompt:'Onko lähdöstä pysähdykseen kuljettu kuvan lukemien perusteella noin seitsemän metriä?', correct:0,
    explanation:'Ennen jarrua kului 5,3 m ja sen alusta pysähdykseen 1,7 m. Näiden kahden peräkkäisen matkan summa on noin 7,0 m.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-dry-50-coast', kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:50,
      description:'Kuiva suora rata johtaa kaukana näkyvälle talolle. Lähimmät kartiot näkyvät keulan molemmin puolin. Nopeus on 48 km/h. Ennen jarrua 13,7 m, jarrun alusta 0,0 m.'},
    comparison:{primaryLabel:'Lähtö 50 km/h',referenceLabel:'Lähtö 20 km/h',reference:slowDryApproach},
    prompt:'Kuluiko 50 km/h:n lähdössä saman sekunnin aikana yli kaksi kertaa niin paljon matkaa kuin 20 km/h:n lähdössä?', correct:0,
    explanation:'Ennen jarrua kului nopeammassa ajossa 13,7 m ja hitaammassa 5,3 m. Kummassakin kuljettaja odotti sekunnin ennen jarruttamista.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:fastDryBraking.id, kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:50,
      description:fastDryBraking.description},
    prompt:'Pysähtyisikö auto juuri nyt, jos vapaa tila loppuisi kuvan kohdalla?', correct:1,
    explanation:'Auto liikkuu vielä 35 km/h. Jo kuljettu 5,8 m ei ole jäljellä oleva pysähtymisvara. Varaa tilaa jarrutuksen loppuosalle.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-dry-50-stop', kind:'picture', scene:{scenarioId:'course-braking-dry',entryKmh:50,
      description:'Etunäkymässä on kuivan radan seuraava kartiopari. Nopeusmittari näyttää nollaa. Nopeus on 0 km/h. Ennen jarrua 13,7 m, jarrun alusta 10,9 m.'},
    comparison:{primaryLabel:'Lähtö 50 km/h',referenceLabel:'Lähtö 20 km/h',reference:slowDryStop},
    prompt:'Kasvoiko kuivalla radalla jarrutukseen tarvittu matka yli viisinkertaiseksi, kun lähtönopeus nostettiin 20:stä 50 kilometriin tunnissa?', correct:0,
    explanation:'Jarrun alusta kertyi 10,9 m ja hitaassa ajossa 1,7 m. Suurempi nopeus kasvattaa jarrutusmatkaa voimakkaasti samalla pinnalla.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-wet-20-brake', kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:20,
      description:'Tuulilasilla on pisaroita. Märän asfaltin mittaviivat näkyvät kartioiden välissä. Nopeus on 9 km/h. Ennen jarrua 5,3 m, jarrun alusta 2,0 m.'},
    comparison:{primaryLabel:'Märkä asfaltti',referenceLabel:'Kuiva asfaltti',reference:slowDryBraking},
    prompt:'Onko märän radan autolla puolen sekunnin jarrutuksen jälkeen enemmän vauhtia jäljellä kuin kuivan radan autolla?', correct:0,
    explanation:'Märällä autolla on vielä 9 km/h ja kuivalla 5 km/h. Molemmissa lähtönopeus, jarrutuksen ajoitus ja polkimen painallus olivat samat.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-wet-20-stop', kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:20,
      description:'Pisaraisen tuulilasin läpi näkyvät kartiot ja niiden väliset viivat. Auto seisoo. Nopeus on 0 km/h. Ennen jarrua 5,3 m, jarrun alusta 2,5 m.'},
    comparison:{primaryLabel:'Märkä asfaltti',referenceLabel:'Kuiva asfaltti',reference:slowDryStop},
    prompt:'Selittyykö märän radan pidempi pysähtymismatka sillä, että jarru painettiin myöhemmin kuin kuivalla?', correct:1,
    explanation:'Ennen jarrua matka oli kummassakin 5,3 m. Ero syntyi jarrutuksen aikana: märällä kului 2,5 m ja kuivalla 1,7 m.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-wet-50-coast', kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:50,
      description:'Sadepisaroita on koko tuulilasin alueella ja kaukainen rakennus erottuu heikosti. Nopeus on 48 km/h. Ennen jarrua 13,7 m, jarrun alusta 0,0 m.'},
    prompt:'Jos näet vapaata tietä vain kymmenen metriä, riittääkö se tähän kuvan mukaiseen sekunnin odotukseen ja sen jälkeiseen jarrutukseen?', correct:1,
    explanation:'Auto eteni jo 13,7 m ennen jarrua. Sovita nopeus näkyvyyteen niin, että tunnistat esteen ja pystyt pysähtymään vapaalla tieosuudella.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:fastWetBraking.id, kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:50,
      description:fastWetBraking.description},
    prompt:'Kuvaavatko 39 km/h ja 6,1 m eri asioita tämän jarrutuksen aikana?', correct:0,
    explanation:'Nopeusmittari kertoo auton nykyisen vauhdin. Matkanäyttö kertoo, kuinka pitkälle auto on jo edennyt jarrun painamisen jälkeen. Kumpikaan ei yksin kerro jäljellä olevaa jarrutusmatkaa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:fastWetStop.id, kind:'picture', scene:{scenarioId:'course-braking-wet',entryKmh:50,
      description:fastWetStop.description},
    prompt:'Olisiko 25 metriä vapaata tietä riittänyt tähän koko pysähtymiseen lähtökohdasta?', correct:1,
    explanation:'Kuvan mitat ovat 13,7 m ennen jarrua ja 15,9 m jarrun alusta. Yhteensä kului noin 29,6 m, eli enemmän kuin 25 m.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-snow-20-brake', kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:20,
      description:'Lumella näkyy tumma mittaviiva heti keulan edessä. Kartioita on molemmin puolin. Nopeus on 14 km/h. Ennen jarrua 5,3 m, jarrun alusta 2,2 m.'},
    prompt:'Onko jarrun alusta mitattu 2,2 m sama asia kuin matka, joka vielä tarvitaan pysähtymiseen?', correct:1,
    explanation:'Lukema alkaa jarrupolkimen painamisesta ja päättyy kuvan hetkeen. Autolla on vielä 14 km/h vauhtia, joten pysähtyminen vaatii lisää tilaa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-snow-20-stop', kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:20,
      description:'Lumisen radan lähimmät kartiot ovat keulan sivuilla, ja auto on pysähdyksissä. Nopeus on 0 km/h. Ennen jarrua 5,3 m, jarrun alusta 4,6 m.'},
    prompt:'Kuluiko tämän hitaan lumiajon aikana enemmän matkaa ennen jarrua kuin jarrun painamisen jälkeen?', correct:0,
    explanation:'Mittaus jakautuu 5,3 metriin ennen jarrua ja 4,6 metriin jarrun alusta. Havaitsemiseen ja reagoimiseen jäävä tila merkitsee myös hitaassa ajossa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-snow-50-coast', kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:50,
      description:'Lumisella suoralla on tummia etäisyysmerkkejä. Jarrun alusta mitattu matka on vielä nolla. Nopeus on 48 km/h. Ennen jarrua 13,7 m, jarrun alusta 0,0 m.'},
    prompt:'Kertooko kuvan 13,7 m jo, miten voimakkaasti auto hidastuu jarrulla lumella?', correct:1,
    explanation:'Koko lukema on kertynyt ennen jarrua. Jarrutuspitoa voi tässä kokeessa verrata vasta, kun poljin on painettu ja auto alkaa hidastua jarrutuksen vaikutuksesta.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-snow-50-brake', kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:50,
      description:'Auto etenee lumisen radan kartioiden välissä. Nopeusmittari näyttää edelleen yli 40 km/h. Nopeus on 44 km/h. Ennen jarrua 13,7 m, jarrun alusta 6,4 m.'},
    comparison:{primaryLabel:'Lumi',referenceLabel:'Märkä asfaltti',reference:fastWetBraking},
    prompt:'Onko lumiradan auton vauhti suurempi kuin märän asfaltin autolla yhtä pitkän jarrutusajan jälkeen?', correct:0,
    explanation:'Lumella vauhtia on jäljellä 44 km/h ja märällä asfaltilla 39 km/h. Heikompi pito näkyy nopeuserona jo tässä jarrutuksen vaiheessa.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-snow-50-stop', kind:'picture', scene:{scenarioId:'course-braking-snow',entryKmh:50,
      description:'Useita lumiradan kartioita näkyy jo peileissä, ja auto seisoo seuraavien mittaviivojen välissä. Nopeus on 0 km/h. Ennen jarrua 13,7 m, jarrun alusta 30,8 m.'},
    comparison:{primaryLabel:'Lumi',referenceLabel:'Märkä asfaltti',reference:fastWetStop},
    prompt:'Ylittääkö pelkkä jarrutusmatka lumella koko märällä asfaltilla mitatun pysähtymismatkan?', correct:0,
    explanation:'Lumella jarrun painamisesta pysähdykseen kului 30,8 m. Märällä koko matka oli noin 29,6 m, kun myös ennen jarrua kuljettu osuus lasketaan mukaan.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-20-coast', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:20,
      description:'Sinertävällä jääradalla kartiorivi johtaa kohti rakennusta. Mittari näyttää 18 km/h. Nopeus on 18 km/h. Ennen jarrua 5,3 m, jarrun alusta 0,0 m.'},
    prompt:'Osoittaako jääkuvan nolla jarrun alusta, että auton renkaat ovat jo lukkiutuneet?', correct:1,
    explanation:'Jarrua ei ole tässä ajossa vielä painettu. Nolla kertoo mittauksen vaiheesta, eikä se kerro pyörien lukkiutumisesta.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-20-brake', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:20,
      description:'Jään tummat mittaviivat erottuvat auton edessä. Kartiot rajaavat suoraa ajolinjaa. Nopeus on 16 km/h. Ennen jarrua 5,3 m, jarrun alusta 2,4 m.'},
    comparison:{primaryLabel:'Jää',referenceLabel:'Kuiva asfaltti',reference:slowDryBraking},
    prompt:'Onko jääradan auto ehtinyt puolessa sekunnissa lähes pysähdyksiin samalla tavoin kuin kuivan radan auto?', correct:1,
    explanation:'Jäisellä radalla on jäljellä 16 km/h ja kuivalla 5 km/h. Varaudu samalla lähestymisnopeudella pidempään jarrutukseen jäällä.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-20-stop', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:20,
      description:'Auto seisoo jäällä. Kartioita näkyy sekä edessä että peileissä. Nopeus on 0 km/h. Ennen jarrua 5,3 m, jarrun alusta 8,9 m.'},
    prompt:'Riittäisikö tässä jääajossa kymmenen metriä pysähtymiseen, jos matka lasketaan vasta jarrun painamisesta?', correct:0,
    explanation:'Jarrun painamisesta pysähdykseen kului 8,9 m. Koko pysähtymiseen lähtökohdasta kului noin 14,2 m, kun lisätään 5,3 m ennen jarrua.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-50-brake', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:50,
      description:'Jäisen radan mittaviivat jatkuvat pitkälle eteenpäin. Auto liikkuu vielä 46 km/h. Nopeus on 46 km/h. Ennen jarrua 13,7 m, jarrun alusta 6,6 m.'},
    comparison:{primaryLabel:'Jää',referenceLabel:'Kuiva asfaltti',reference:fastDryBraking},
    prompt:'Antaako puolen sekunnin jarrutus jäällä tässä ajossa saman nopeuden laskun kuin kuivalla asfaltilla?', correct:1,
    explanation:'Ennen jarrua kummankin auton nopeus oli noin 48 km/h. Puolen sekunnin kuluttua jäällä on jäljellä 46 km/h ja kuivalla 35 km/h.', section:'5 §', reading:stoppingDistanceSource,
  },
  {
    id:'kuva-course-braking-ice-50-stop', kind:'picture', scene:{scenarioId:'course-braking-ice',entryKmh:50,
      description:'Radan päädyssä oleva talo näkyy nyt lähellä, ja monta kartioparia on jäänyt auton taakse. Nopeus on 0 km/h. Ennen jarrua 13,7 m, jarrun alusta 60,8 m.'},
    prompt:'Olisiko 65 metriä riittänyt tämän auton koko pysähtymiseen, jos kuljettaja olisi havainnut esteen lähdön hetkellä?', correct:1,
    explanation:'Jarrutus yksin vei 60,8 m. Kun siihen lisätään 13,7 m ennen jarrua, koko matka on noin 74,5 m. Tämän harjoituksen oloissa 65 m ei olisi riittänyt.', section:'5 §', reading:stoppingDistanceSource,
  },
]
