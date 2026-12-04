import type { TheoryQuestion } from './theory'
import { inspectionSeeds } from './technical-checks'
import { vehicleActEditions } from './law-reviews'
import course from './practice-course.json'

const technicalId=course.scenarios.technical.id
const inspection={kind:'picture', law:vehicleActEditions.fi, section:'12 §'} as const

// Each seed puts the pictured component and condition first in the practice inspection.
export const inspectionPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    ...inspection, id:'kuva-inspection-tyres-sound', correct:0,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.tyres.sound, description:'Neljä rengasta on esitetty vierekkäin pareittain. Jokaisen sivupinnan ulkoreuna on tasaisen pyöreä.'},
    prompt:'Näyttävätkö kaikkien neljän renkaan sivupinnat kuvassa ehjiltä?',
    explanation:'Yhdenkään sivupinnassa ei näy pullistumaa. Kuva ei kerro renkaiden ilmanpaineita eikä urasyvyyttä.',
    translations:{
      sv:{description:'Fyra däck visas parvis. Sidoväggens ytterkant är jämnt rund på varje däck.',
        prompt:'Ser sidoväggarna hela ut på alla fyra däcken i bilden?',
        explanation:'Ingen av sidoväggarna har en synlig bula. Bilden visar varken lufttrycket eller mönsterdjupet.'},
      en:{description:'Four tyres are shown in pairs. The outer edge of each sidewall forms an even circle.',
        prompt:'Do the sidewalls of all four tyres appear undamaged in the picture?',
        explanation:'None of the sidewalls has a visible bulge. The picture does not show the tyre pressures or tread depths.'},
    },
  },
  {
    ...inspection, id:'kuva-inspection-tyres-fault', correct:1,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.tyres.fault, description:'Oikean eturenkaan ulkoreunassa näkyy paikallinen kohouma yläoikealla. Muiden renkaiden reunat ovat pyöreät.'},
    prompt:'Voiko oikean eturenkaan hyväksyä ajoon tämän sivupinnan perusteella?',
    explanation:'Sivupinnan pullistuma on merkki vauriosta. Vaurioitunut rengas pitää vaihtaa ennen ajoa.',
    translations:{
      sv:{description:'Höger framdäck har en utbuktning upptill till höger. De andra däckens ytterkanter är runda.',
        prompt:'Kan höger framdäck godkännas för körning utifrån sidoväggen på bilden?',
        explanation:'Bulan i sidoväggen tyder på en skada. Låt byta det skadade däcket före körning.'},
      en:{description:'The front right tyre has a raised area on its upper right edge. The other tyres have round outlines.',
        prompt:'Can the front right tyre be approved for driving given the sidewall shown?',
        explanation:'The bulge in the sidewall indicates damage. Have the damaged tyre replaced before driving.'},
    },
  },
  {
    ...inspection, id:'kuva-inspection-lights-sound', correct:1,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.lights.sound, description:'Tallin seinällä on kaksi erillistä kellertävää valokuviota. Auton keulan molemmilla puolilla näkyy valo.'},
    prompt:'Näkyykö seinällä vain yhden lähivalon valokuvio?',
    explanation:'Seinällä erottuu kaksi valokuviota. Molemmat lähivalot syttyivät tässä tarkastuksessa.',
    translations:{
      sv:{description:'Två separata gulaktiga ljusbilder syns på garageväggen. Det lyser på båda sidor av bilens front.',
        prompt:'Syns ljusbilden från bara ett halvljus på väggen?',
        explanation:'Det finns två ljusbilder på väggen. Båda halvljusen tändes vid kontrollen.'},
      en:{description:'Two separate yellowish patches of light appear on the garage wall. Both sides of the front of the car are lit.',
        prompt:'Does the wall show light from only one dipped headlight?',
        explanation:'There are two beam patterns on the wall. Both dipped headlights came on during this check.'},
    },
  },
  {
    ...inspection, id:'kuva-inspection-lights-fault', correct:0,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.lights.fault, description:'Tallin seinällä näkyy yksi valokuvio vasemmalla. Keulan oikeanpuoleinen ajovalo jää tummaksi.'},
    prompt:'Pitääkö oikea lähivalo korjata ennen lähtöä?',
    explanation:'Vain vasen lähivalo syttyi. Pimeä oikea lähivalo vaatii korjauksen ennen ajoa.',
    translations:{
      sv:{description:'En ljusbild syns till vänster på garageväggen. Strålkastaren på höger sida av bilens front är mörk.',
        prompt:'Behöver höger halvljus repareras före körning?',
        explanation:'Bara vänster halvljus tändes. Det släckta högra halvljuset behöver åtgärdas före körning.'},
      en:{description:'A single beam pattern appears on the left of the garage wall. The headlight on the right of the car’s front is dark.',
        prompt:'Does the right dipped headlight need repair before driving?',
        explanation:'Only the left dipped headlight came on. Have the unlit right dipped headlight repaired before driving.'},
    },
  },
  {
    ...inspection, id:'kuva-inspection-coolant-sound', correct:0,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.coolant.sound, description:'Säiliön vaaleanpunaisen nesteen pinta on alemman MIN-viivan yläpuolella ja ylemmän MAX-viivan alapuolella.'},
    prompt:'Onko kylmän, tasaisella seisovan auton jäähdytysnesteen pinta kuvan merkkien välissä?',
    explanation:'Nesteen yläreuna on MIN- ja MAX-viivojen välissä. Taso voidaan lukea säiliön seinämän läpi avaamatta korkkia.',
    translations:{
      sv:{description:'Ytan på den rosa vätskan i behållaren ligger ovanför det nedre MIN-strecket och under det övre MAX-strecket.',
        prompt:'Står kylvätskan mellan markeringarna när bilen står plant med kall motor som här?',
        explanation:'Vätskeytan ligger mellan MIN och MAX. Nivån kan läsas av genom behållarens vägg utan att öppna locket.'},
      en:{description:'The pink liquid in the reservoir reaches above the lower MIN line and below the upper MAX line.',
        prompt:'With the car level and the engine cold, is the coolant between the marks shown?',
        explanation:'The liquid surface lies between MIN and MAX. The level can be read through the reservoir wall without opening the cap.'},
    },
  },
  {
    ...inspection, id:'kuva-inspection-coolant-fault', correct:1,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.coolant.fault, description:'Nestettä näkyy säiliön pohjalla. Vaaleanpunaisen pinnan ja MIN-viivan välissä näkyy tyhjää tilaa.'},
    prompt:'Voiko nestetason hyväksyä vain siksi, että säiliössä näkyy vielä jäähdytysnestettä?',
    explanation:'Pinta jää selvästi MIN-merkin alapuolelle. Selvitä alhaisen tason syy ja korjaa taso auton ohjeen mukaan ennen ajoa.',
    translations:{
      sv:{description:'Det syns vätska i botten av behållaren. Det finns ett tomrum mellan den rosa ytan och MIN-strecket ovanför.',
        prompt:'Kan nivån godkännas bara för att det fortfarande syns kylvätska i behållaren?',
        explanation:'Nivån ligger tydligt under MIN. Ta reda på orsaken och korrigera nivån enligt bilens instruktionsbok före körning.'},
      en:{description:'Liquid is visible at the bottom of the reservoir. There is a gap between the pink surface and the MIN line above it.',
        prompt:'Can you accept the level just because some coolant is still visible?',
        explanation:'The surface is clearly below MIN. Find the cause of the low level and correct it according to the vehicle handbook before driving.'},
    },
  },
  {
    ...inspection, id:'kuva-inspection-oil-sound', correct:1,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.oil.sound, description:'Vasemmalla virtojen ollessa kytkettyinä öljykannu näkyy punaisena. Oikealla moottorin käydessä sama kuvake on tumma.'},
    prompt:'Jääkö öljynpaineen varoitusvalo tässä palamaan käynnistyksen jälkeen?',
    explanation:'Valo syttyy virtojen kytkeytyessä ja sammuu moottorin käynnistyttyä. Vertaa kuvakkeen tilaa juuri näissä kahdessa vaiheessa.',
    translations:{
      sv:{description:'Till vänster lyser oljekannan rött när tändningen är på. Till höger är samma symbol mörk när motorn går.',
        prompt:'Fortsätter oljetryckslampan här att lysa efter motorstarten?',
        explanation:'Lampan tänds när tändningen slås på och slocknar när motorn har startat. Jämför symbolen i de två skedena.'},
      en:{description:'On the left the oil can glows red with the ignition on. On the right the same symbol is dark with the engine running.',
        prompt:'Does the oil pressure warning light stay on after the engine starts here?',
        explanation:'The light comes on with the ignition and goes out once the engine starts. Compare the symbol at those two stages.'},
    },
  },
  {
    ...inspection, id:'kuva-inspection-oil-fault', correct:0,
    scene:{scenarioId:technicalId, inspectionSeed:inspectionSeeds.oil.fault, description:'Öljykannu näkyy punaisena molemmissa kuvissa, sekä virrat kytkettyinä että moottorin käydessä.'},
    prompt:'Pitääkö moottori sammuttaa, kun öljynpaineen varoitusvalo näyttää tältä käynnistyksen jälkeen?',
    explanation:'Valo palaa yhä moottorin käydessä. Sammuta moottori ja selvitä öljynpainehälytyksen syy ennen uutta käynnistystä.',
    translations:{
      sv:{description:'Oljekannan lyser rött i båda bilderna, både med tändningen på och med motorn igång.',
        prompt:'Ska motorn stängas av när oljetryckslampan ser ut så här efter starten?',
        explanation:'Lampan lyser fortfarande medan motorn går. Stäng av motorn och utred orsaken till varningen före nästa start.'},
      en:{description:'The oil can is red in both views, with the ignition on and with the engine running.',
        prompt:'Should you switch off the engine when the oil pressure warning light looks like this after starting?',
        explanation:'The light is still on with the engine running. Switch off the engine and investigate the oil pressure warning before starting it again.'},
    },
  },
]
