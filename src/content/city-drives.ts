import type { LessonLanguage } from './lesson-translations'
import type { CityRoute } from './city-route'
import esplanadit from '../../data/osm/drives/keskusta-esplanadit.json'
import senaatintori from '../../data/osm/drives/keskusta-senaatintori.json'
import etelaranta from '../../data/osm/drives/keskusta-etelaranta.json'

// Drives in the imported Helsinki areas. Each route in data/osm/drives is one exercise, and its texts are here.
export const cityDriveVersion=85 as const

type Copy=Record<LessonLanguage,{title:string,brief:string}>
interface CityDrive {id:string,route:CityRoute,copy:Copy}

const note:Record<LessonLanguage,string>={
  fi:'Muita autoja tai raitiovaunuja ei ole liikkeellä, ja valojen ajoitus on harjoituksen oma.',
  sv:'Inga andra bilar eller spårvagnar rör sig, och ljusens tider hör till övningen.',
  en:'No other cars or trams are moving, and the light timing belongs to the exercise.',
}
function drive(route:unknown,texts:Copy):CityDrive {
  const text=(language:LessonLanguage)=>({title:texts[language].title,brief:texts[language].brief+' '+note[language]})
  return {id:'helsinki-'+(route as CityRoute).id,route:route as CityRoute,copy:{fi:text('fi'),sv:text('sv'),en:text('en')}}
}
const drives=[
  drive(esplanadit,{
    fi:{title:'Esplanadien ympäri',brief:'Aja Eteläesplanadi vasenta kaistaa Etelärantaan ja palaa Pohjoisesplanadia. Noudata liikennevaloja, tarkista peili ja katve ja vilkuta ennen kumpaakin vasemmalle kääntymistä.'},
    sv:{title:'Runt Esplanaderna',brief:'Kör Södra Esplanaden i vänster körfält till Södra kajen och tillbaka längs Norra Esplanaden. Följ trafikljusen, kontrollera spegeln och döda vinkeln och blinka före båda vänstersvängarna.'},
    en:{title:'Around the Esplanades',brief:'Drive along Eteläesplanadi in the left lane to Eteläranta and come back along Pohjoisesplanadi. Follow the lights. Check your mirror and blind spot and signal before both left turns.'},
  }),
  drive(senaatintori,{
    fi:{title:'Senaatintorin ohi',brief:'Aja Snellmaninkatua, käänny oikealle Kirkkokadulle ja vasemmalle Unioninkadulle. Varaudu jalankulkijoihin suojateillä. Tarkista peili ja katve ja vilkuta ennen käännöksiä.'},
    sv:{title:'Förbi Senatstorget',brief:'Kör längs Snellmansgatan, sväng höger in på Kyrkogatan och vänster in på Unionsgatan. Var beredd på fotgängare vid övergångsställena. Kontrollera spegeln och döda vinkeln och blinka före svängarna.'},
    en:{title:'Past Senate Square',brief:'Drive along Snellmaninkatu, turn right into Kirkkokatu and left into Unioninkatu. Expect pedestrians at the crossings. Check your mirror and blind spot and signal before the turns.'},
  }),
  drive(etelaranta,{
    fi:{title:'Eteläsataman rantaa',brief:'Aja Laivasillankatua Etelärantaan. Vasen kaista on alussa vain busseille ja raitiovaunuille, joten pysy sen oikealla puolella. Anna jalankulkijoille tietä suojateillä.'},
    sv:{title:'Längs Södra hamnen',brief:'Kör Skeppsbrogatan till Södra kajen. I början är vänster körfält bara för bussar och spårvagnar, så håll dig till höger om det. Ge fotgängarna företräde vid övergångsställena.'},
    en:{title:'Along the South Harbour',brief:'Drive along Laivasillankatu to Eteläranta. At first the left lane is only for buses and trams, so stay to the right of it. Give way to pedestrians at the crossings.'},
  }),
]
const byId=new Map(drives.map(d=>[d.id,d]))
export const cityDriveIds:readonly string[]=drives.map(d=>d.id)
export const isCityDrive=(id:string)=>byId.has(id)

export function cityRoute(id:string):CityRoute {
  const found=byId.get(id)
  if (!found) throw Error('Tuntematon Helsingin ajoreitti.')
  return found.route
}
export const cityDrivesIn=(area:string)=>drives.filter(d=>d.route.area===area).map(d=>d.id)
/** Titles and briefs by exercise id, for the exercise picker. */
export const cityDriveCopy=Object.fromEntries(drives.map(d=>[d.id,d.copy]))

export const streetIn=(street:{name:string,sv:string},language:LessonLanguage)=>language==='sv' && street.sv || street.name

export const cityDriveText={
  fi:{start:'Aja reitti',follow:'Seuraa katua',left:'Käänny vasemmalle',right:'Käänny oikealle',finish:'Saavuit perille',goal:'Maaliin',
    kerb:'Auto poistui ajoradalta',miss:'Reitti jäi kesken',lane:'Käännyit väärältä kaistalta',opposing:'Ajoit vastaantulijoiden kaistalla',
    contact:'Osuma jalankulkijaan',reserved:'Ajoit bussien ja raitiovaunujen kaistalla',reservedTip:'Pysy autoille tarkoitetulla kaistalla koko merkityn osuuden ajan.',waiting:'Jalankulkija suojatiellä',back:'Palaa oikealle, kun se on turvallista',
    laneTip:{left:'Siirry ajoissa vasemmanpuoleiselle ajokaistalle, jolta saa kääntyä vasemmalle.',right:'Siirry ajoissa oikeanpuoleiselle ajokaistalle.'},
    keepLeft:'Pysy vasemmalla kaistalla',keepRight:'Pysy oikealla kaistalla',
    review:'Tarkista uusinnasta liikennevalot, suojatiet, kaistanvalinta ja havainnot ennen käännöksiä.',
    clean:'Ajoit reitin perille',gave:'Annoit jalankulkijoille tietä',others:'Vilkutit ajoissa ja annoit muille tilaa',lights:'Noudatit liikennevaloja',checks:'Tarkistit peilin ja katveen ennen käännöksiä',ahead:'Sovitit nopeuden katuun'},
  sv:{start:'Kör rutten',follow:'Följ gatan',left:'Sväng vänster',right:'Sväng höger',finish:'Du är framme',goal:'Till målet',
    kerb:'Bilen lämnade körbanan',miss:'Rutten blev ofullständig',lane:'Du svängde från fel körfält',opposing:'Du körde i mötande körfält',
    contact:'Kollision med en fotgängare',reserved:'Du körde i körfältet för bussar och spårvagnar',reservedTip:'Håll dig i körfältet för bilar längs hela den markerade sträckan.',waiting:'Fotgängare på övergångsstället',back:'Återgå till höger sida när det är säkert',
    laneTip:{left:'Byt i god tid till det vänstra körfältet som får svänga vänster.',right:'Byt i god tid till höger körfält.'},
    keepLeft:'Håll dig i vänster körfält',keepRight:'Håll dig i höger körfält',
    review:'Kontrollera trafikljusen, övergångsställena, körfältsvalet och blickarna före svängarna i reprisen.',
    clean:'Du körde rutten till slutet',gave:'Du gav fotgängarna företräde',others:'Du blinkade i tid och gav andra utrymme',lights:'Du följde trafikljusen',checks:'Du kontrollerade spegeln och döda vinkeln före svängarna',ahead:'Du anpassade farten till gatan'},
  en:{start:'Drive the route',follow:'Follow the street',left:'Turn left',right:'Turn right',finish:'You have arrived',goal:'To the finish',
    kerb:'The car left the carriageway',miss:'Route incomplete',lane:'You turned from the wrong lane',opposing:'You drove in the oncoming lane',
    contact:'Collision with a pedestrian',reserved:'You drove in the bus and tram lane',reservedTip:'Stay in the lane for cars for the whole marked stretch.',waiting:'Pedestrian on the crossing',back:'Move back to the right when safe',
    laneTip:{left:'Move in good time to the left lane that may turn left.',right:'Move to the right lane in good time.'},
    keepLeft:'Stay in the left lane',keepRight:'Stay in the right lane',
    review:'Review the lights, crossings, lane choice and your checks before the turns in the replay.',
    clean:'You completed the route',gave:'You gave way to pedestrians',others:'You signalled in time and gave others room',lights:'You followed the traffic lights',checks:'You checked your mirror and blind spot before the turns',ahead:'You matched your speed to the street'},
} as const

export function cityLesson(language:LessonLanguage,id:string) {
  const {route,copy}=byId.get(id)!, t=cityDriveText[language], {title,brief}=copy[language]
  const first=streetIn(route.lanes[0],language), last=streetIn(route.lanes.at(-1)!,language)
  return {id,title,brief,kind:'Käsittelyharjoitus',area:language==='sv' ? 'Helsingfors' : 'Helsinki',
    place:first+(last===first ? '' : ' → '+last),scene:title,finished:t.finish,collision:t.kerb,review:t.review,other:route.walkers.length ? {fi:'Jalankulkijoita',sv:'Fotgängare',en:'Pedestrians'}[language] : ''}
}
