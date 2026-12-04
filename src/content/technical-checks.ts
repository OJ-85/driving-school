import course from './practice-course.json'

export function isTechnicalInspection(id:string) {
  return id === course.scenarios.technical.id || id === course.scenarios.examInspection.id
}

// The readings describe the simulated car. The examiner assigns one of these four checks.
export const technicalChecks=[
  {name:'Renkaat',instruction:'Tutki kaikkien neljän renkaan sivupinnat.',inspect:'Kierrä auto ja katso renkaat',
    readings:['Kaikkien neljän renkaan sivupinnat ovat ehjät.','Oikean eturenkaan sivupinnassa on selvä pullistuma.'],
    remedy:'Vaihdata vaurioitunut rengas ennen ajoa.'},
  {name:'Ajovalot',instruction:'Kytke lähivalot ja vertaa valokuvioita tallin seinällä.',inspect:'Kytke lähivalot',
    readings:['Seinällä näkyy kaksi lähivalojen valokuviota.','Vain vasen lähivalo muodostaa valokuvion. Oikea ajovalo on pimeä.'],
    remedy:'Korjauta pimeä lähivalo ennen ajoa.'},
  {name:'Jäähdytysneste',instruction:'Auto on tasaisella ja moottori kylmä. Katso säiliön pinta avaamatta korkkia.',inspect:'Katso paisuntasäiliötä',
    readings:['Nestepinta on säiliön MIN- ja MAX-merkkien välissä.','Nestepinta on selvästi säiliön MIN-merkin alapuolella.'],
    remedy:'Selvitä alhaisen nestetason syy ja korjaa taso auton ohjeen mukaan ennen ajoa.'},
  {name:'Öljynpaineen varoitusvalo',instruction:'Seuraa punaista öljykannun valoa moottorin käynnistyessä.',inspect:'Tarkkaile merkkivaloa käynnistyksessä',
    readings:['Punainen öljykannu syttyy virtojen kytkeytyessä ja sammuu moottorin käynnistyttyä.','Punainen öljykannu palaa edelleen moottorin käydessä.'],
    remedy:'Sammuta moottori ja selvitä öljynpainehälytyksen syy ennen uutta käynnistystä.'},
] as const
// Replay seeds that put the specified component and condition first in a practice inspection.
export const inspectionSeeds = {
  tyres:{sound:0,fault:4}, lights:{sound:1,fault:9},
  coolant:{sound:2,fault:18}, oil:{sound:3,fault:35},
} as const
export const inspectionSource='https://www.traficom.fi/files/media/file/Ajokoeohje_1.7.2026.pdf#page=7'
