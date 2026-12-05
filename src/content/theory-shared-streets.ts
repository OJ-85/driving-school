import type { TheoryQuestion } from './theory'

const home = 'koivula-living-street'
const walk = 'koivula-pedestrian-street'
const cycle = 'koivula-bicycle-street'

export const sharedStreetPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-pihlajapiha-merkki', kind:'picture', scene:{scenarioId:home,description:'Oikealla on sininen merkki, jossa näkyvät jalankulkija, leikkivä lapsi, auto ja talo. Merkin kohdalla tumma päällyste vaihtuu vaaleaksi.'},
    translations:{
      sv:{prompt:'Börjar här en gårdsgata där du ska anpassa farten till gångtrafiken?',
        description:'På det blå märket till höger syns en fotgängare, ett lekande barn, en bil och ett hus. Vid märket går den mörka beläggningen över i en ljusare.',
        explanation:'Märke E24 anger att en gårdsgata börjar. Ta hänsyn till gående redan från märket. Högsta tillåtna hastighet på en gårdsgata är 20 km/h.'},
      en:{prompt:'Does this sign mark the start of a residential shared street where you must adapt your speed to pedestrians?',
        description:'The blue sign on the right shows a pedestrian, a child playing, a car and a house. The dark road surface changes to a lighter one at the sign.',
        explanation:'Sign E24 marks the start of a residential shared street. Watch for pedestrians from the sign onwards. The maximum speed on a residential shared street is 20 km/h.'},
    },
    prompt:'Alkaako merkin kohdalta pihakatu, jolla sinun on sovitettava ajonopeus jalankulun mukaiseksi?', correct:0,
    explanation:'E24 osoittaa pihakadun alkamisen. Huomioi jalankulkijat heti merkiltä alkaen. Pihakadun enimmäisnopeus on 20 km/h.', section:'43 § ja liite 3.5, E24',
  },
  {
    id:'kuva-pihlajapiha-reuna', kind:'picture', scene:{scenarioId:home,description:'Pihakadun oikeassa reunassa näkyy jalankulkija. Penkit ovat vasemmalla. Kadulla ei näy suojatien raitoja ja auton nopeus on 6 km/h.'},
    translations:{
      sv:{prompt:'Måste fotgängaren till höger leta upp ett övergångsställe för att få korsa gårdsgatan?',
        description:'En fotgängare syns vid gårdsgatans högra kant. Bänkarna står till vänster. Inga övergångsställesmarkeringar syns och bilen kör i 6 km/h.',
        explanation:'Gående får använda hela gårdsgatan. Var beredd på att personen vid kanten kan börja gå över.'},
      en:{prompt:'Must the pedestrian on the right find a pedestrian crossing before crossing this residential shared street?',
        description:'A pedestrian is at the right edge of the residential shared street. The benches are on the left. There are no crossing stripes in view and the car is travelling at 6 km/h.',
        explanation:'Pedestrians may use the whole residential shared street. Be ready for the person at the edge to start walking across.'},
    },
    prompt:'Onko oikeassa reunassa olevan jalankulkijan etsittävä suojatie ennen kuin hän voi ylittää tämän pihakadun?', correct:1,
    explanation:'Pihakadulla jalankulkija saa kulkea kadun kaikilla osilla. Varaudu jo reunassa näkyvän henkilön siirtymiseen kadun poikki.', section:'14 ja 43 §',
  },
  {
    id:'kuva-pihlajapiha-ylitys', kind:'picture', scene:{scenarioId:home,description:'Jalankulkija on vaalean kadun keskiosassa, keulan edessä. Hän on ottamassa askelta vasemmalle. Mittariston rajoitus on 20 km/h ja nopeus 6 km/h.'},
    translations:{
      sv:{prompt:'Får du öka farten till den visade gränsen på 20 km/h om det skulle tvinga fotgängaren att stanna?',
        description:'Fotgängaren är mitt på den ljusa gatan framför bilen och är på väg att ta ett steg åt vänster. På instrumentpanelen visas gränsen 20 km/h och hastigheten 6 km/h.',
        explanation:'Låt fotgängaren gå obehindrat. Personens rörelser avgör hur mycket du behöver sakta in och om du behöver stanna.'},
      en:{prompt:'May you accelerate to the displayed limit of 20 km/h if doing so would force the pedestrian to stop?',
        description:'The pedestrian is in the middle of the light-coloured street in front of the car, about to step to the left. The dashboard shows a 20 km/h limit and a speed of 6 km/h.',
        explanation:'Give the pedestrian an uninterrupted passage. Their movements determine how slowly you need to drive here and whether you need to stop.'},
    },
    prompt:'Saako kuljettaja kiihdyttää kuvan 20 km/h:n enimmäisnopeuteen, jos jalankulkija joutuisi sen takia pysähtymään?', correct:1,
    explanation:'Anna jalankulkijalle esteetön kulku. Hänen liikkeensä määrää, kuinka hitaasti tässä kohdassa on tarpeen ajaa tai onko pysähdyttävä.', section:'43 §',
  },
  {
    id:'kuva-pihlajapiha-vasen', kind:'picture', scene:{scenarioId:home,description:'Jalankulkija näkyy nyt tuulilasin vasemmassa reunassa penkkien puolella. Edessä oleva katu jatkuu vaaleana. Pihakadun päättymismerkkiä ei ole ohitettu.'},
    translations:{
      sv:{prompt:'Ska du fortfarande anpassa farten till gångtrafiken när fotgängaren på bilden har kommit ur din färdväg?',
        description:'Fotgängaren syns nu vid vindrutans vänstra kant, på samma sida som bänkarna. Den ljusa beläggningen fortsätter framåt. Bilen har ännu inte passerat märket för gårdsgatans slut.',
        explanation:'Fotgängaren har gått över, men du är fortfarande på gårdsgatan. Håll också uppsikt över området vid bänkarna och framför husen.'},
      en:{prompt:'Must you still adapt your speed to pedestrians once the person in the picture has moved clear of your path?',
        description:'The pedestrian is now at the left edge of the windscreen, on the side with the benches. The light road surface continues ahead. The car has yet to pass the sign marking the end of the residential shared street.',
        explanation:'This pedestrian has finished crossing. You are still on the residential shared street, so keep watching the areas by the benches and in front of the buildings.'},
    },
    prompt:'Jatkuuko velvollisuus sovittaa nopeus jalankulkuun, vaikka kuvan jalankulkija on jo sivussa ajolinjaltasi?', correct:0,
    explanation:'Yhden jalankulkijan ylitys on päättynyt, mutta ajat edelleen pihakadulla. Seuraa myös penkkien ja rakennusten edustoja.', section:'43 §',
  },
  {
    id:'kuva-kauppakuja-merkki', kind:'picture', scene:{scenarioId:walk,description:'Oikealla, tumman ja vaalean päällysteen rajalla, on sininen kävelykadun merkki. Edessä on taloja ja kadun vasemmalla puolella penkki.'},
    translations:{
      sv:{prompt:'Får du köra förbi märket till din bostad vid gågatan om det saknas annan körbar förbindelse till fastigheten?',
        description:'Det blå märket för gågata står till höger där den mörka beläggningen går över i ljus. Hus syns framför bilen och en bänk står på gatans vänstra sida.',
        explanation:'Du får köra till en sådan fastighet med motorfordon via gågatan. Anpassa farten till gångtrafiken och låt de gående passera obehindrat.'},
      en:{prompt:'May you drive past this sign to reach your home on the pedestrian street if the property has no other access for vehicles?',
        description:'The blue pedestrian street sign is on the right where the dark surface changes to a lighter one. Houses are visible ahead and there is a bench on the left.',
        explanation:'You may use the pedestrian street to reach such a property by motor vehicle. Adapt your speed to pedestrians and let them pass without obstruction.'},
    },
    prompt:'Saatko ajaa merkin ohi kävelykadun varrella olevaan kotipihaasi, jos kiinteistölle ei ole muuta ajokelpoista yhteyttä?', correct:0,
    explanation:'Tällaiselle kiinteistölle saa ajaa moottoriajoneuvolla kävelykadun kautta. Sovita vauhti jalankulkuun ja jätä jalankulkijoille esteetön kulku.', section:'44 § ja liite 3.5, E26',
  },
  {
    id:'kuva-kauppakuja-nopeus', kind:'picture', scene:{scenarioId:walk,description:'Kauppakujan vaalealla katuosuudella oikealla näkyy jalankulkija. Auton nopeusmittarissa lukee 17 km/h ja rajoituksen näytössä 20.'},
    translations:{
      sv:{prompt:'Räcker siffrorna på instrumentpanelen för att avgöra om din fart är lämplig när fotgängaren närmar sig från höger?',
        description:'En fotgängare syns till höger på den ljusa delen av Kauppakuja. Hastighetsmätaren visar 17 km/h och gränsen är 20 km/h.',
        explanation:'Du kör under hastighetsgränsen. Bedöm också fotgängarens riktning och fart och om du hinner stanna innan du når fram till personen.'},
      en:{prompt:'Can the dashboard readings alone tell you whether your speed is appropriate as the pedestrian approaches from the right?',
        description:'A pedestrian is visible on the right on the light-coloured section of Kauppakuja. The speedometer reads 17 km/h and the limit display shows 20.',
        explanation:'You are below the limit. Also assess the pedestrian’s direction and pace, and whether you could stop before reaching them.'},
    },
    prompt:'Voitko päätellä pelkistä mittariston luvuista, että nopeutesi sopii oikealta lähestyvän jalankulkijan kohtaamiseen?', correct:1,
    explanation:'Nopeus on alle enimmäisrajan. Sinun on silti arvioitava jalankulkijan suunta ja vauhti sekä se, ehditkö tarvittaessa pysähtyä ennen häntä.', section:'5 ja 44 §',
  },
  {
    id:'kuva-kauppakuja-edessa', kind:'picture', scene:{scenarioId:walk,description:'Ruskeatakkinen jalankulkija on lähellä, suoraan tuulilasin keskellä. Hän kävelee oikealta vasemmalle. Mittari näyttää edelleen 17 km/h.'},
    translations:{
      sv:{prompt:'Bör du bromsa genast och ge personen framför bilen utrymme att fortsätta?',
        description:'En fotgängare i brun jacka syns på nära håll mitt i vindrutan. Personen går från höger till vänster. Mätaren visar fortfarande 17 km/h.',
        explanation:'Fotgängaren är redan i din färdväg. Bromsa och låt personen gå över. För att närma dig säkert hade du behövt sänka farten tidigare.'},
      en:{prompt:'Should you brake immediately and give the person in front of the car room to keep walking?',
        description:'A pedestrian in a brown jacket is close, in the centre of the windscreen, walking from right to left. The speedometer still reads 17 km/h.',
        explanation:'The pedestrian is already in your path. Brake and let them cross. A safe approach would have required you to slow down earlier.'},
    },
    prompt:'Pitäisikö sinun jarruttaa heti ja antaa keulan edessä olevalle henkilölle tilaa jatkaa?', correct:0,
    explanation:'Jalankulkija on jo ajolinjallasi. Jarruta ja anna hänen ylittää. Turvallinen lähestyminen olisi edellyttänyt vauhdin sovittamista jo aiemmin.', section:'5 ja 44 §',
  },
  {
    id:'kuva-pyorakuja-rajoitus', kind:'picture', scene:{scenarioId:cycle,description:'Sininen pyöräkadun merkki on oikealla ennen punertavaa katuosuutta. Edessä näkyy pyöräilijä ja mittariston nopeusrajoitus on 30 km/h.'},
    translations:{
      sv:{prompt:'Anger det blå märket för cykelgata i sig samma högsta hastighet på 20 km/h som märket för gårdsgata?',
        description:'Det blå märket för cykelgata står till höger före den rödaktiga beläggningen. En cyklist syns framför bilen och instrumentpanelen visar en hastighetsgräns på 30 km/h.',
        explanation:'Märke E28 anger att en cykelgata börjar. På den här gatan gäller en separat angiven gräns på 30 km/h. Anpassa farten till cykeltrafiken.'},
      en:{prompt:'Does the blue bicycle street sign itself set the same 20 km/h maximum as a residential shared street sign?',
        description:'The blue bicycle street sign is on the right before the reddish road surface. A cyclist is visible ahead and the dashboard shows a speed limit of 30 km/h.',
        explanation:'Sign E28 marks the start of a bicycle street. This street has a separately indicated limit of 30 km/h. Adapt your speed to cyclists.'},
    },
    prompt:'Asettaako kuvan sininen pyöräkadun merkki itsessään saman 20 km/h:n enimmäisnopeuden kuin pihakadun merkki?', correct:1,
    explanation:'E28 osoittaa pyöräkadun alkamisen. Tällä kadulla on erikseen osoitettu 30 km/h:n rajoitus. Sovita ajonopeus pyöräilyn mukaiseksi.', section:'45 § ja liite 3.5, E28',
  },
  {
    id:'kuva-pyorakuja-seuranta', kind:'picture', scene:{scenarioId:cycle,description:'Sinipukuinen pyöräilijä ajaa auton edessä punertavalla kadulla. Molemmilla reunoilla kulkee vaalea jalkakäytävä. Mittari näyttää 8 km/h.'},
    translations:{
      sv:{prompt:'Måste cyklisten framför bilen flytta sig till gångbanan vid kanten för att ge dig plats?',
        description:'En blåklädd cyklist kör framför bilen på den rödaktiga gatan. Ljusa gångbanor löper längs båda sidorna. Mätaren visar 8 km/h.',
        explanation:'Cyklisten får använda cykelgatans körbana. Låt cyklisten färdas obehindrat och anpassa din fart till cyklistens rörelser.'},
      en:{prompt:'Must the cyclist ahead move onto the footway at the edge to make room for you?',
        description:'A cyclist dressed in blue is riding ahead of the car on the reddish street. Light-coloured footways run along both sides. The speedometer reads 8 km/h.',
        explanation:'The cyclist may use the carriageway on a bicycle street. Give them an uninterrupted passage and adjust your speed to their movements.'},
    },
    prompt:'Onko edessä ajavan pyöräilijän siirryttävä reunassa näkyvälle jalkakäytävälle antaakseen sinulle tietä?', correct:1,
    explanation:'Pyöräilijä saa käyttää pyöräkadun ajorataa. Autolla ajaessasi annat hänelle esteettömän kulun ja sovitat vauhtisi hänen liikkeisiinsä.', section:'45 §',
  },
  {
    id:'kuva-pyorakuja-pollarit', kind:'picture', scene:{scenarioId:cycle,description:'Pyöräilijä on pollarien rajaamalla katuosuudella edessäsi. Pollarit erottuvat tummina pylväinä vaalean jalkakäytävän reunassa molemmin puolin.'},
    translations:{
      sv:{prompt:'Behöver du lämna utrymme för att cyklisten kan röra sig i sidled vid pollarna?',
        description:'Cyklisten är framför bilen på en sträcka som kantas av pollare. De syns som mörka stolpar längs de ljusa gångbanorna på båda sidor.',
        explanation:'Ge cyklisten utrymme att välja sin färdlinje. Stanna kvar bakom om det inte finns tillräckligt med utrymme i sidled för att passera säkert.'},
      en:{prompt:'Should you leave room for the cyclist to move sideways near the bollards?',
        description:'The cyclist is ahead on the section lined with bollards. The bollards are visible as dark posts along the light-coloured footways on both sides.',
        explanation:'Give the cyclist room to choose their path. Stay behind if there is too little space to pass at a safe distance to the side.'},
    },
    prompt:'Onko tässä syytä varata tilaa myös pyöräilijän mahdolliselle sivuttaisliikkeelle pollarien vieressä?', correct:0,
    explanation:'Anna pyöräilijälle tilaa valita ajolinjansa. Jos sivulle ei jäisi turvallista tilaa, pysy hänen takanaan.', section:'29 ja 45 §',
  },
  {
    id:'kuva-pyorakuja-vali', kind:'picture', scene:{scenarioId:cycle,description:'Auto lähestyy reunapollareita. Pyöräilijä näkyy yhä edessä. Auton nopeus on 3 km/h ja rajoitusnäytössä lukee 30.'},
    translations:{
      sv:{prompt:'Kan den låga farten på bilden vara lämplig för att hålla avståndet till cyklisten framför dig?',
        description:'Bilen närmar sig pollarna längs kanten. Cyklisten syns fortfarande framför bilen. Mätaren visar 3 km/h och hastighetsgränsen är 30 km/h.',
        explanation:'Avståndet ska räcka även om cyklisten saktar in. Hastighetsgränsen kräver inte att du ökar farten till den angivna hastigheten.'},
      en:{prompt:'Can the low speed shown here be appropriate for keeping a gap to the cyclist ahead?',
        description:'The car is approaching the roadside bollards. The cyclist is still visible ahead. The car is travelling at 3 km/h and the limit display shows 30.',
        explanation:'Leave enough room even if the cyclist slows down. The speed limit does not require you to accelerate to the speed shown.'},
    },
    prompt:'Voiko kuvan hidas vauhti olla perusteltu, kun haluat säilyttää välin edellä ajavaan pyöräilijään?', correct:0,
    explanation:'Turvavälin on riitettävä myös pyöräilijän hidastaessa. Nopeusrajoitus ei velvoita kiihdyttämään sen osoittamaan lukemaan.', section:'5, 20 ja 45 §',
  },
]
