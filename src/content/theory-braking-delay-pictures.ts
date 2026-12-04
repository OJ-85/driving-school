import type { TheoryQuestion } from './theory'
import { stoppingDistanceSource } from './braking-surfaces'

// Instrument readings from the four 50 km/h runs in the braking-delay capture batch.
function frame(id:string, surface:'dry'|'ice', speed:number, before:number, after:number) {
  const decimalComma = (m:number) => m.toFixed(1).replace('.',',')
  const track = surface === 'dry'
    ? ['Kuivalla kartioradalla','På den torra konbanan','On the dry track between cones']
    : ['Jäisellä kartioradalla','På den isiga konbanan','On the icy track between cones']
  return {
    id, scenarioId:'course-braking-'+surface,
    description:`${track[0]} nopeusmittari näyttää ${speed} km/h. Ennen jarrua ${decimalComma(before)} m, jarrun alusta ${decimalComma(after)} m.`,
    sv:`${track[1]} visar hastighetsmätaren ${speed} km/h. Före bromsning ${decimalComma(before)} m, sedan bromsstart ${decimalComma(after)} m.`,
    en:`${track[2]}, the speedometer reads ${speed} km/h. The displays show ${before.toFixed(1)} m before braking and ${after.toFixed(1)} m since brake onset.`,
  }
}

const dryEarlyCoast = frame('kuva-course-braking-dry-delay-30-coast','dry',49,6.9,0)
const dryEarlyBrake = frame('kuva-course-braking-dry-delay-30-brake','dry',35,6.9,5.9)
const dryEarlyStop = frame('kuva-course-braking-dry-delay-30-stop','dry',0,6.9,11.2)
const dryLateCoast = frame('kuva-course-braking-dry-delay-90-coast','dry',48,20.3,0)
const dryLateBrake = frame('kuva-course-braking-dry-delay-90-brake','dry',34,20.3,5.7)
const dryLateStop = frame('kuva-course-braking-dry-delay-90-stop','dry',0,20.3,10.5)
const iceEarlyCoast = frame('kuva-course-braking-ice-delay-30-coast','ice',49,6.9,0)
const iceEarlyBrake = frame('kuva-course-braking-ice-delay-30-brake','ice',47,6.9,6.7)
const iceEarlyStop = frame('kuva-course-braking-ice-delay-30-stop','ice',0,6.9,62.8)
const iceLateCoast = frame('kuva-course-braking-ice-delay-90-coast','ice',48,20.3,0)
const iceLateBrake = frame('kuva-course-braking-ice-delay-90-brake','ice',45,20.3,6.4)
const iceLateStop = frame('kuva-course-braking-ice-delay-90-stop','ice',0,20.3,58.8)

export const brakingDelayPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:dryEarlyCoast.id, kind:'picture', scene:{scenarioId:dryEarlyCoast.scenarioId,entryKmh:50,description:dryEarlyCoast.description},
    prompt:'Tarkoittaako jarrumatkamittarin nolla, että auto on yhä harjoituksen lähtökohdassa?', correct:1,
    explanation:'Auto on ehtinyt kulkea kuivalla radalla 6,9 m jo ennen jarrutusta. Nolla kuuluu jarrun painamisesta alkavaan mittaukseen.', section:'5 §', reading:stoppingDistanceSource,
    translations:{
      sv:{description:dryEarlyCoast.sv, prompt:'Betyder nollan på bromssträckemätaren att bilen fortfarande står vid startpunkten?',
        explanation:'Bilen har redan rullat 6,9 m på den torra banan före inbromsningen. Nollan gäller sträckan som börjar mätas när bromsen trycks ned.',
      },
      en:{description:dryEarlyCoast.en, prompt:'Does zero on the braking-distance display mean the car is still at the starting point?',
        explanation:'The car has already travelled 6.9 m on the dry track before braking. The zero belongs to the measurement that starts when the brake is applied.',
      },
    },
  },
  {
    id:dryEarlyBrake.id, kind:'picture', scene:{scenarioId:dryEarlyBrake.scenarioId,entryKmh:50,description:dryEarlyBrake.description},
    prompt:'Onko kuvan 5,9 m se matka, joka autolta vielä kuluu pysähtymiseen?', correct:1,
    explanation:'Ensimmäisessä näkymässä jarrun alusta kertynyt matka on jo 5,9 m. Aiemmassa näkymässä se oli nolla. Nopeutta on yhä 35 km/h, joten jarrutus jatkuu.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jarrutus käynnissä',referenceLabel:'Ennen jarrua',reference:dryEarlyCoast},
    translations:{
      sv:{description:dryEarlyBrake.sv, prompt:'Är de 5,9 metrarna på bilden den sträcka bilen ännu behöver för att stanna?',
        explanation:'I den första bilden har bilen redan färdats 5,9 m sedan bromsningen började. På den tidigare bilden var sträckan noll. Farten är fortfarande 35 km/h och inbromsningen fortsätter.',
        comparison:{primaryLabel:'Under inbromsningen',referenceLabel:'Före inbromsningen',referenceDescription:dryEarlyCoast.sv},
      },
      en:{description:dryEarlyBrake.en, prompt:'Is the 5.9 m on the display the distance the car still needs to stop?',
        explanation:'In the first view the car has already travelled 5.9 m under braking. In the earlier view that reading was zero. The car is still moving at 35 km/h and braking continues.',
        comparison:{primaryLabel:'Under braking',referenceLabel:'Before braking',referenceDescription:dryEarlyCoast.en},
      },
    },
  },
  {
    id:dryEarlyStop.id, kind:'picture', scene:{scenarioId:dryEarlyStop.scenarioId,entryKmh:50,description:dryEarlyStop.description},
    prompt:'Pysähtyikö auto tässä kuivan radan ajossa 20 metrin kuluessa lähtökohdasta?', correct:0,
    explanation:'Ennen jarrua kului 6,9 m ja jarrutuksessa 11,2 m. Auto pysähtyi noin 18,1 metrin kohdalle, joten tässä ajossa 20 m riitti.', section:'5 §', reading:stoppingDistanceSource,
    translations:{
      sv:{description:dryEarlyStop.sv, prompt:'Stannade bilen inom 20 meter från startpunkten i den här körningen på torr bana?',
        explanation:'Bilen rullade 6,9 m före inbromsningen och 11,2 m under den. Den stannade cirka 18,1 m från starten, så 20 m räckte i den här körningen.',
      },
      en:{description:dryEarlyStop.en, prompt:'In this run on the dry track, did the car stop within 20 metres of the starting point?',
        explanation:'The car covered 6.9 m before braking and 11.2 m under braking. It stopped about 18.1 m from the start, within 20 m on this run.',
      },
    },
  },
  {
    id:dryLateCoast.id, kind:'picture', scene:{scenarioId:dryLateCoast.scenarioId,entryKmh:50,description:dryLateCoast.description},
    prompt:'Kun kuljettaja odotti sekunnin pidempään ennen jarrutusta, etenikö auto kuivalla radalla yli 10 metriä lisää jo ennen jarrua?', correct:0,
    explanation:'Molempien ajojen lähtönopeudeksi valittiin 50 km/h. Ennen jarrua kuljetut matkat ovat 20,3 m ja 6,9 m. Lisäsekunnissa kului noin 13,4 m.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jarru 1,5 s kohdalla',referenceLabel:'Jarru 0,5 s kohdalla',reference:dryEarlyCoast},
    translations:{
      sv:{description:dryLateCoast.sv, prompt:'När föraren väntade en sekund längre med att bromsa, hann bilen då över 10 meter längre redan före inbromsningen på torr bana?',
        explanation:'Båda körningarna startade vid inställningen 50 km/h. Sträckorna före bromsen är 20,3 m och 6,9 m. Under den extra sekunden hann bilen cirka 13,4 m.',
        comparison:{primaryLabel:'Broms efter 1,5 s',referenceLabel:'Broms efter 0,5 s',referenceDescription:dryEarlyCoast.sv},
      },
      en:{description:dryLateCoast.en, prompt:'When the driver waited one extra second to brake, did the car cover over 10 extra metres on the dry track before braking even started?',
        explanation:'Both runs used the 50 km/h starting setting. The distances before braking are 20.3 m and 6.9 m. The extra second accounted for about 13.4 m.',
        comparison:{primaryLabel:'Brake after 1.5 s',referenceLabel:'Brake after 0.5 s',referenceDescription:dryEarlyCoast.en},
      },
    },
  },
  {
    id:dryLateBrake.id, kind:'picture', scene:{scenarioId:dryLateBrake.scenarioId,entryKmh:50,description:dryLateBrake.description},
    prompt:'Onko auto jo ohittanut 25 metrin kohdan lähtöpisteestä, vaikka jarrutus on vasta käynnissä?', correct:0,
    explanation:'Ennen jarrua kului 20,3 m ja sen jälkeen tähän hetkeen 5,7 m. Yhteensä matkaa on noin 26 m, ja nopeutta on vielä 34 km/h.', section:'5 §', reading:stoppingDistanceSource,
    translations:{
      sv:{description:dryLateBrake.sv, prompt:'Har bilen redan passerat 25 meter från starten trots att den fortfarande bromsar?',
        explanation:'Bilen rullade 20,3 m före inbromsningen och har sedan färdats 5,7 m till. Det blir cirka 26 m sammanlagt, och bilen håller fortfarande 34 km/h.',
      },
      en:{description:dryLateBrake.en, prompt:'Has the car already passed the 25-metre point from the start while it is still braking?',
        explanation:'It covered 20.3 m before braking and another 5.7 m by this point. That adds up to about 26 m, with the car still travelling at 34 km/h.',
      },
    },
  },
  {
    id:dryLateStop.id, kind:'picture', scene:{scenarioId:dryLateStop.scenarioId,entryKmh:50,description:dryLateStop.description},
    prompt:'Pysähtyikö myöhemmin jarruttanut auto lähemmäs lähtökohtaa, koska sen varsinainen jarrutusmatka oli lyhyempi?', correct:1,
    explanation:'Myöhemmässä jarrutuksessa kokonaismatka oli 20,3 + 10,5 eli 30,8 m. Aikaisemmassa se oli 6,9 + 11,2 eli 18,1 m. Ennen jarrua kuljettu osuus ratkaisi eron.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jarru 1,5 s kohdalla',referenceLabel:'Jarru 0,5 s kohdalla',reference:dryEarlyStop},
    translations:{
      sv:{description:dryLateStop.sv, prompt:'Stannade bilen som bromsade senare närmare startpunkten eftersom själva bromssträckan var kortare?',
        explanation:'Med den senare bromsningen blev hela sträckan 20,3 + 10,5, alltså 30,8 m. Med den tidigare blev den 6,9 + 11,2, alltså 18,1 m. Sträckan före bromsen avgjorde skillnaden.',
        comparison:{primaryLabel:'Broms efter 1,5 s',referenceLabel:'Broms efter 0,5 s',referenceDescription:dryEarlyStop.sv},
      },
      en:{description:dryLateStop.en, prompt:'Did the car that braked later stop closer to the start because its actual braking distance was shorter?',
        explanation:'The later stop took 20.3 + 10.5, or 30.8 m in total. The earlier stop took 6.9 + 11.2, or 18.1 m. The extra distance before braking outweighed the shorter braking distance.',
        comparison:{primaryLabel:'Brake after 1.5 s',referenceLabel:'Brake after 0.5 s',referenceDescription:dryEarlyStop.en},
      },
    },
  },
  {
    id:iceEarlyCoast.id, kind:'picture', scene:{scenarioId:iceEarlyCoast.scenarioId,entryKmh:50,description:iceEarlyCoast.description},
    prompt:'Voiko näiden kahden kuvan perusteella päätellä, että myös jarrutusmatka tulee olemaan jäällä ja asfaltilla sama?', correct:1,
    explanation:'Molemmissa kuvissa auto on edennyt 6,9 m ennen jarrua eikä jarrutus ole alkanut. Jään ja asfaltin eroa jarrutuksessa ei vielä näe näistä lukemista.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jäärata',referenceLabel:'Kuiva asfaltti',reference:dryEarlyCoast},
    translations:{
      sv:{description:iceEarlyCoast.sv, prompt:'Visar de här två bilderna att även bromssträckan kommer att bli lika lång på is och på asfalt?',
        explanation:'På båda bilderna har bilen rullat 6,9 m före bromsen och inbromsningen har ännu inte börjat. Mätvärdena visar därför ännu inte hur underlaget påverkar bromsningen.',
        comparison:{primaryLabel:'Isbana',referenceLabel:'Torr asfalt',referenceDescription:dryEarlyCoast.sv},
      },
      en:{description:iceEarlyCoast.en, prompt:'Do these two pictures establish that the braking distance will also be the same on ice and asphalt?',
        explanation:'In both pictures the car has travelled 6.9 m before braking and braking has yet to start. These readings cannot yet show how the surfaces affect braking.',
        comparison:{primaryLabel:'Icy track',referenceLabel:'Dry asphalt',referenceDescription:dryEarlyCoast.en},
      },
    },
  },
  {
    id:iceEarlyBrake.id, kind:'picture', scene:{scenarioId:iceEarlyBrake.scenarioId,entryKmh:50,description:iceEarlyBrake.description},
    prompt:'Onko jäällä vauhtia jäljellä yli 10 km/h enemmän kuin kuivalla, kun jarrua on painettu molemmissa puoli sekuntia?', correct:0,
    explanation:'Jäällä nopeutta on yhä 47 km/h ja kuivalla 35 km/h. Ero on 12 km/h. Heikompi pito näkyy jo ennen pysähdystä.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jäärata',referenceLabel:'Kuiva asfaltti',reference:dryEarlyBrake},
    translations:{
      sv:{description:iceEarlyBrake.sv, prompt:'Är farten över 10 km/h högre på is än på torr asfalt efter en halv sekunds bromsning i båda körningarna?',
        explanation:'På is är farten fortfarande 47 km/h och på torr asfalt 35 km/h. Skillnaden är 12 km/h. Det sämre greppet märks redan innan bilen stannar.',
        comparison:{primaryLabel:'Isbana',referenceLabel:'Torr asfalt',referenceDescription:dryEarlyBrake.sv},
      },
      en:{description:iceEarlyBrake.en, prompt:'After half a second on the brake in both runs, is the car on ice still moving more than 10 km/h faster than the one on dry asphalt?',
        explanation:'The car on ice is still travelling at 47 km/h and the car on dry asphalt at 35 km/h. The 12 km/h difference shows the effect of grip well before either car stops.',
        comparison:{primaryLabel:'Icy track',referenceLabel:'Dry asphalt',referenceDescription:dryEarlyBrake.en},
      },
    },
  },
  {
    id:iceEarlyStop.id, kind:'picture', scene:{scenarioId:iceEarlyStop.scenarioId,entryKmh:50,description:iceEarlyStop.description},
    prompt:'Olisiko 65 metriä vapaata rataa lähtökohdasta riittänyt tähän pysähdykseen jäällä?', correct:1,
    explanation:'Pelkkä jarrutus vei 62,8 m. Kun mukaan lasketaan 6,9 m ennen jarrua, koko ajo vei noin 69,7 m.', section:'5 §', reading:stoppingDistanceSource,
    translations:{
      sv:{description:iceEarlyStop.sv, prompt:'Hade 65 meter fri bana från startpunkten räckt för det här stoppet på is?',
        explanation:'Själva bromssträckan var 62,8 m. Med de 6,9 m som bilen rullade före bromsen behövdes totalt cirka 69,7 m.',
      },
      en:{description:iceEarlyStop.en, prompt:'Would 65 metres of clear track from the start have been enough for this stop on ice?',
        explanation:'Braking alone took 62.8 m. Adding the 6.9 m travelled before braking gives a total of about 69.7 m.',
      },
    },
  },
  {
    id:iceLateCoast.id, kind:'picture', scene:{scenarioId:iceLateCoast.scenarioId,entryKmh:50,description:iceLateCoast.description},
    prompt:'Onko ennen jarrua kulunut jo sama noin 20 metrin matka kummallakin pinnalla, kun kuljettaja on odottanut puolitoista sekuntia?', correct:0,
    explanation:'Ennen jarrua kumpikin mittari näyttää 20,3 m. Kummassakin ajossa tilaa on jo kulunut, vaikka varsinainen jarrutusmatka on vielä nolla.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jäärata',referenceLabel:'Kuiva asfaltti',reference:dryLateCoast},
    translations:{
      sv:{description:iceLateCoast.sv, prompt:'Har bilen redan rullat ungefär 20 meter på båda underlagen när föraren har väntat en och en halv sekund med att bromsa?',
        explanation:'Båda mätarna visar 20,3 m före bromsen. Bilen har redan använt en del av det fria utrymmet trots att bromssträckan ännu är noll.',
        comparison:{primaryLabel:'Isbana',referenceLabel:'Torr asfalt',referenceDescription:dryLateCoast.sv},
      },
      en:{description:iceLateCoast.en, prompt:'After the driver waits a second and a half to brake, has the car already covered the same roughly 20 metres on both surfaces?',
        explanation:'Both displays show 20.3 m before braking. The car has already used up that much clear track in each run, even though the braking distance is still zero.',
        comparison:{primaryLabel:'Icy track',referenceLabel:'Dry asphalt',referenceDescription:dryLateCoast.en},
      },
    },
  },
  {
    id:iceLateBrake.id, kind:'picture', scene:{scenarioId:iceLateBrake.scenarioId,entryKmh:50,description:iceLateBrake.description},
    prompt:'Kertooko ennen jarrua -lukeman pysyminen 20,3 metrissä, että auto on pysynyt samassa paikassa kuvien välillä?', correct:1,
    explanation:'Jarrun painaminen päätti ensimmäisen mittauksen. Toinen lukema on kasvanut nollasta 6,4 metriin ja nopeutta on yhä 45 km/h.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jarrutus käynnissä',referenceLabel:'Ennen jarrua',reference:iceLateCoast},
    translations:{
      sv:{description:iceLateBrake.sv, prompt:'Betyder den oförändrade sträckan på 20,3 m före bromsen att bilen har stått stilla mellan bilderna?',
        explanation:'När föraren tryckte på bromsen slutade den första mätaren räkna. Den andra har stigit från noll till 6,4 m och farten är fortfarande 45 km/h.',
        comparison:{primaryLabel:'Under inbromsningen',referenceLabel:'Före inbromsningen',referenceDescription:iceLateCoast.sv},
      },
      en:{description:iceLateBrake.en, prompt:'Does the unchanged 20.3 m before-braking reading mean the car stayed in the same place between the two pictures?',
        explanation:'Pressing the brake ended the first measurement. The second reading has risen from zero to 6.4 m and the car is still moving at 45 km/h.',
        comparison:{primaryLabel:'Under braking',referenceLabel:'Before braking',referenceDescription:iceLateCoast.en},
      },
    },
  },
  {
    id:iceLateStop.id, kind:'picture', scene:{scenarioId:iceLateStop.scenarioId,entryKmh:50,description:iceLateStop.description},
    prompt:'Jos pysähtymiseen olisi ollut tilaa 75 metriä lähtökohdasta, olisiko vain aikaisemmin jarruttanut auto pysähtynyt ajoissa näissä kahdessa jääajossa?', correct:0,
    explanation:'Aikaisempi pysähdys vei noin 69,7 m. Myöhemmässä ajossa 20,3 m ennen jarrua ja 58,8 m jarrutuksessa tekivät yhteensä 79,1 m.', section:'5 §', reading:stoppingDistanceSource,
    comparison:{primaryLabel:'Jarru 1,5 s kohdalla',referenceLabel:'Jarru 0,5 s kohdalla',reference:iceEarlyStop},
    translations:{
      sv:{description:iceLateStop.sv, prompt:'Om det hade funnits 75 meter att stanna på från startpunkten, hade bara den tidigare inbromsningen räckt i de här två körningarna på is?',
        explanation:'Med den tidigare inbromsningen stannade bilen efter cirka 69,7 m. Den senare körningen krävde 20,3 m före bromsen och 58,8 m under bromsningen, totalt 79,1 m.',
        comparison:{primaryLabel:'Broms efter 1,5 s',referenceLabel:'Broms efter 0,5 s',referenceDescription:iceEarlyStop.sv},
      },
      en:{description:iceLateStop.en, prompt:'With 75 metres available from the starting point, would only the earlier of these two braking runs on ice have stopped in time?',
        explanation:'The earlier run ended after about 69.7 m. The later run took 20.3 m before braking and 58.8 m under braking, or 79.1 m in total.',
        comparison:{primaryLabel:'Brake after 1.5 s',referenceLabel:'Brake after 0.5 s',referenceDescription:iceEarlyStop.en},
      },
    },
  },
]
