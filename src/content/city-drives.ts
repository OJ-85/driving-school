import type { LessonLanguage } from './lesson-translations'
import type { CityRoute } from './city-route'
import type { CityTraffic } from './city-traffic'
import esplanadit from '../../data/osm/drives/keskusta-esplanadit.json'
import senaatintori from '../../data/osm/drives/keskusta-senaatintori.json'
import etelaranta from '../../data/osm/drives/keskusta-etelaranta.json'
import katajanokka from '../../data/osm/drives/katajanokka-kierros.json'
import pohjoisranta from '../../data/osm/drives/kruununhaka-pohjoisranta.json'
import hietalahti from '../../data/osm/drives/punavuori-hietalahti.json'
import mechelininkatu from '../../data/osm/drives/etu-toolo-mechelininkatu.json'
import mannerheimintie from '../../data/osm/drives/toolonlahti-mannerheimintie.json'
import esplanaditTraffic from '../../data/osm/drives/traffic/keskusta-esplanadit.json'
import senaatintoriTraffic from '../../data/osm/drives/traffic/keskusta-senaatintori.json'
import etelarantaTraffic from '../../data/osm/drives/traffic/keskusta-etelaranta.json'
import katajanokkaTraffic from '../../data/osm/drives/traffic/katajanokka-kierros.json'
import pohjoisrantaTraffic from '../../data/osm/drives/traffic/kruununhaka-pohjoisranta.json'
import hietalahtiTraffic from '../../data/osm/drives/traffic/punavuori-hietalahti.json'
import mechelininkatuTraffic from '../../data/osm/drives/traffic/etu-toolo-mechelininkatu.json'
import mannerheimintieTraffic from '../../data/osm/drives/traffic/toolonlahti-mannerheimintie.json'

// Drives in the imported Helsinki areas. Each route in data/osm/drives is one exercise, and its texts are here.
/** Version 85 recordings have no other traffic. */
export const quietDriveVersion=85 as const
export const cityDriveVersion=86 as const

type Copy=Record<LessonLanguage,{title:string,brief:string}>
interface CityDrive {id:string,route:CityRoute,traffic:CityTraffic,copy:Copy}

const note:Record<LessonLanguage,string>={
  fi:'Muu liikenne ja valojen ajoitus ovat harjoituksen omia.',
  sv:'Den övriga trafiken och ljusens tider hör till övningen.',
  en:'The other traffic and the light timing belong to the exercise.',
}
function drive(route:unknown,traffic:unknown,texts:Copy):CityDrive {
  const text=(language:LessonLanguage)=>({title:texts[language].title,brief:texts[language].brief+' '+note[language]})
  return {id:'helsinki-'+(route as CityRoute).id,route:route as CityRoute,traffic:traffic as CityTraffic,copy:{fi:text('fi'),sv:text('sv'),en:text('en')}}
}
const drives=[
  drive(esplanadit,esplanaditTraffic,{
    fi:{title:'Esplanadien ympäri',brief:'Aja Eteläesplanadi vasenta kaistaa Etelärantaan ja palaa Pohjoisesplanadia. Noudata liikennevaloja, tarkista peili ja katve ja vilkuta ennen kumpaakin vasemmalle kääntymistä.'},
    sv:{title:'Runt Esplanaderna',brief:'Kör Södra Esplanaden i vänster körfält till Södra kajen och tillbaka längs Norra Esplanaden. Följ trafikljusen, kontrollera spegeln och döda vinkeln och blinka före båda vänstersvängarna.'},
    en:{title:'Around the Esplanades',brief:'Drive along Eteläesplanadi in the left lane to Eteläranta and come back along Pohjoisesplanadi. Follow the lights. Check your mirror and blind spot and signal before both left turns.'},
  }),
  drive(senaatintori,senaatintoriTraffic,{
    fi:{title:'Senaatintorin ohi',brief:'Aja Snellmaninkatua, käänny oikealle Kirkkokadulle ja vasemmalle Unioninkadulle. Varaudu jalankulkijoihin suojateillä. Tarkista peili ja katve ja vilkuta ennen käännöksiä.'},
    sv:{title:'Förbi Senatstorget',brief:'Kör längs Snellmansgatan, sväng höger in på Kyrkogatan och vänster in på Unionsgatan. Var beredd på fotgängare vid övergångsställena. Kontrollera spegeln och döda vinkeln och blinka före svängarna.'},
    en:{title:'Past Senate Square',brief:'Drive along Snellmaninkatu, turn right into Kirkkokatu and left into Unioninkatu. Expect pedestrians at the crossings. Check your mirror and blind spot and signal before the turns.'},
  }),
  drive(etelaranta,etelarantaTraffic,{
    fi:{title:'Eteläsataman rantaa',brief:'Aja Laivasillankatua Etelärantaan. Vasen kaista on alussa vain busseille ja raitiovaunuille, joten pysy sen oikealla puolella. Anna jalankulkijoille tietä suojateillä.'},
    sv:{title:'Längs Södra hamnen',brief:'Kör Skeppsbrogatan till Södra kajen. I början är vänster körfält bara för bussar och spårvagnar, så håll dig till höger om det. Ge fotgängarna företräde vid övergångsställena.'},
    en:{title:'Along the South Harbour',brief:'Drive along Laivasillankatu to Eteläranta. At first the left lane is only for buses and trams, so stay to the right of it. Give way to pedestrians at the crossings.'},
  }),
  drive(katajanokka,katajanokkaTraffic,{
    fi:{title:'Katajanokan kierros',brief:'Kierrä Katajanokka Kruunuvuorenkadulta Laivastokadun ja Linnankadun kautta Katajanokanrantaan. Käännöksiä on kuusi eikä yhtään liikennevaloa. Tarkista peili ja katve ja vilkuta ennen jokaista käännöstä. Anna jalankulkijoille tietä suojateillä.'},
    sv:{title:'Runt Skatudden',brief:'Kör runt Skatudden från Kronobergsgatan via Maringatan och Slottsgatan till Skatuddstranden. Rutten har sex svängar och inga trafikljus. Kontrollera spegeln och döda vinkeln och blinka före varje sväng. Ge fotgängarna företräde vid övergångsställena.'},
    en:{title:'Around Katajanokka',brief:'Drive around Katajanokka from Kruunuvuorenkatu by Laivastokatu and Linnankatu to Katajanokanranta. There are six turns and no traffic lights. Check your mirror and blind spot and signal before every turn. Give way to pedestrians at the crossings.'},
  }),
  drive(pohjoisranta,pohjoisrantaTraffic,{
    fi:{title:'Kruununhaasta Pohjoisrantaan',brief:'Aja Meritullinkatua, käänny oikealle Liisankadulle ja vasemmalle Pohjoisrantaan. Käänny Pohjoisrantaan vasemmalta kaistalta, ja huomaa, että rajoitus nousee siellä 40:een. Varaudu jalankulkijoihin suojateillä.'},
    sv:{title:'Från Kronohagen till Norra Kajen',brief:'Kör längs Sjötullsgatan, sväng höger in på Elisabetsgatan och vänster in på Norra Kajen. Sväng från vänster körfält och observera att hastighetsgränsen stiger till 40 på kajen. Var beredd på fotgängare vid övergångsställena.'},
    en:{title:'From Kruununhaka to Pohjoisranta',brief:'Drive along Meritullinkatu, turn right into Liisankatu and left into Pohjoisranta. Make the left turn from the left lane, and note that the limit rises to 40 on Pohjoisranta. Expect pedestrians at the crossings.'},
  }),
  drive(hietalahti,hietalahtiTraffic,{
    fi:{title:'Hietalahdesta Punavuoreen',brief:'Aja Telakkakatua Hietalahdenrantaan ja käänny oikealle Bulevardille ja uudelleen oikealle Albertinkadulle. Bulevardilla raitiokiskot kulkevat ajokaistalla. Ryhmity oikealle kaistalle ennen käännöksiä ja anna jalankulkijoille tietä suojateillä.'},
    sv:{title:'Från Sandviken till Rödbergen',brief:'Kör längs Docksgatan till Sandvikskajen, sväng höger in på Bulevarden och höger igen in på Albertsgatan. På Bulevarden går spårvägsspåren i körfältet. Placera bilen i höger körfält före svängarna och ge fotgängarna företräde vid övergångsställena.'},
    en:{title:'From Hietalahti to Punavuori',brief:'Drive along Telakkakatu to Hietalahdenranta, turn right into Bulevardi and right again into Albertinkatu. On Bulevardi the tram tracks run in the driving lane. Move to the right lane before the turns and give way to pedestrians at the crossings.'},
  }),
  drive(mechelininkatu,mechelininkatuTraffic,{
    fi:{title:'Mechelininkatu Etu-Töölössä',brief:'Aja Arkadiankatua ja käänny oikealle Mechelininkadulle. Noudata liikennevaloja ja käänny oikealle Eteläiselle Hesperiankadulle. Ryhmity ajoissa oikealle kaistalle ja seuraa vaihtuvia nopeusrajoituksia.'},
    sv:{title:'Mechelingatan i Främre Tölö',brief:'Kör längs Arkadiagatan och sväng höger in på Mechelingatan. Följ trafikljusen och sväng höger in på Södra Hesperiagatan. Placera bilen i höger körfält i god tid och ge akt på hastighetsgränserna, som ändras längs vägen.'},
    en:{title:'Mechelininkatu in Etu-Töölö',brief:'Drive along Arkadiankatu and turn right into Mechelininkatu. Follow the lights and turn right into Eteläinen Hesperiankatu. Move to the right lane in good time and watch for the speed limits, which change along the way.'},
  }),
  drive(mannerheimintie,mannerheimintieTraffic,{
    fi:{title:'Mannerheimintieltä Töölönlahdelle',brief:'Käänny Cygnaeuksenkadulta oikealle Mannerheimintielle. Vaihda sitten vasemmalle kaistalle: tarkista peili ja katve ja vilkuta. Käänny vasemmalle Töölönlahdenkadulle kääntymiskaistalta.'},
    sv:{title:'Från Mannerheimvägen till Tölöviken',brief:'Sväng höger från Cygnaeusgatan in på Mannerheimvägen. Byt sedan till vänster körfält: kontrollera spegeln och döda vinkeln och blinka. Sväng vänster in på Tölöviksgatan från svängfältet.'},
    en:{title:'From Mannerheimintie to Töölönlahti',brief:'Turn right from Cygnaeuksenkatu into Mannerheimintie. Then change to the left lane: check your mirror and blind spot and signal. Turn left into Töölönlahdenkatu from the turning lane.'},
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
export function cityTraffic(id:string):CityTraffic {
  const found=byId.get(id)
  if (!found) throw Error('Tuntematon Helsingin ajoreitti.')
  return found.traffic
}
export const cityDrivesIn=(area:string)=>drives.filter(d=>d.route.area===area).map(d=>d.id)
/** Titles and briefs by exercise id, for the exercise picker. */
export const cityDriveCopy=Object.fromEntries(drives.map(d=>[d.id,d.copy]))

export const streetIn=(street:{name:string,sv:string},language:LessonLanguage)=>language==='sv' && street.sv || street.name

export const cityDriveText={
  fi:{start:'Aja reitti',follow:'Seuraa katua',left:'Käänny vasemmalle',right:'Käänny oikealle',finish:'Saavuit perille',goal:'Maaliin',
    kerb:'Auto poistui ajoradalta',miss:'Reitti jäi kesken',lane:'Käännyit väärältä kaistalta',opposing:'Ajoit vastaantulijoiden kaistalla',
    contact:'Osuma jalankulkijaan',reserved:'Ajoit bussien ja raitiovaunujen kaistalla',reservedTip:'Pysy autoille tarkoitetulla kaistalla koko merkityn osuuden ajan.',waiting:'Jalankulkija suojatiellä',back:'Palaa oikealle, kun se on turvallista',
    leadBraking:'Edellä ajava jarruttaa',leadStopped:'Edellä oleva auto seisoo',tramStopped:'Raitiovaunu seisoo edessä. Odota sen takana',lead:'Pidä väliä edellä ajavaan',
    giveWay:{right:'Väistä oikealta tulevaa',oncoming:'Väistä vastaantulevaa',sign:'Kärkikolmio: väistä risteävää liikennettä',tram:'Anna raitiovaunun mennä ensin'},
    yieldTip:'Hidasta ajoissa ja aja vasta, kun muut pääsevät jatkamaan esteettä.',carTip:'Seuraa muiden autojen liikettä ja jarruvaloja ja jätä tilaa pysähtyä.',
    forced:{right:'Oikealta tullut auto joutui jarruttamaan',oncoming:'Vastaantullut auto joutui jarruttamaan',sign:'Risteävä auto joutui jarruttamaan'},tramContact:'Osuma raitiovaunuun',car:'Auto edellä',tram:'Raitiovaunu edellä',
    laneTip:{left:'Siirry ajoissa vasemmanpuoleiselle ajokaistalle, jolta saa kääntyä vasemmalle.',right:'Siirry ajoissa oikeanpuoleiselle ajokaistalle.'},
    keepLeft:'Pysy vasemmalla kaistalla',keepRight:'Pysy oikealla kaistalla',
    review:'Tarkista uusinnasta liikennevalot, suojatiet, kaistanvalinta ja havainnot ennen käännöksiä.',
    clean:'Ajoit reitin perille',gave:'Annoit jalankulkijoille tietä',others:'Vilkutit ajoissa ja annoit muille tilaa',lights:'Noudatit liikennevaloja',checks:'Tarkistit peilin ja katveen ennen käännöksiä',ahead:'Sovitit nopeuden katuun'},
  sv:{start:'Kör rutten',follow:'Följ gatan',left:'Sväng vänster',right:'Sväng höger',finish:'Du är framme',goal:'Till målet',
    kerb:'Bilen lämnade körbanan',miss:'Rutten blev ofullständig',lane:'Du svängde från fel körfält',opposing:'Du körde i mötande körfält',
    contact:'Kollision med en fotgängare',reserved:'Du körde i körfältet för bussar och spårvagnar',reservedTip:'Håll dig i körfältet för bilar längs hela den markerade sträckan.',waiting:'Fotgängare på övergångsstället',back:'Återgå till höger sida när det är säkert',
    leadBraking:'Fordonet framför bromsar',leadStopped:'Bilen framför står stilla',tramStopped:'Spårvagnen står framför dig. Vänta bakom den',lead:'Håll avstånd till fordonet framför',
    giveWay:{right:'Väj för trafik från höger',oncoming:'Väj för mötande trafik',sign:'Väjningsplikt: väj för korsande trafik',tram:'Låt spårvagnen köra först'},
    yieldTip:'Sakta in i god tid och kör först när de andra kan fortsätta obehindrat.',carTip:'Följ de andra bilarnas rörelser och bromsljus och lämna plats att stanna.',
    forced:{right:'Bilen från höger måste bromsa',oncoming:'Den mötande bilen måste bromsa',sign:'Den korsande bilen måste bromsa'},tramContact:'Kollision med spårvagnen',car:'Bil framför',tram:'Spårvagn framför',
    laneTip:{left:'Byt i god tid till det vänstra körfältet som får svänga vänster.',right:'Byt i god tid till höger körfält.'},
    keepLeft:'Håll dig i vänster körfält',keepRight:'Håll dig i höger körfält',
    review:'Kontrollera trafikljusen, övergångsställena, körfältsvalet och blickarna före svängarna i reprisen.',
    clean:'Du körde rutten till slutet',gave:'Du gav fotgängarna företräde',others:'Du blinkade i tid och gav andra utrymme',lights:'Du följde trafikljusen',checks:'Du kontrollerade spegeln och döda vinkeln före svängarna',ahead:'Du anpassade farten till gatan'},
  en:{start:'Drive the route',follow:'Follow the street',left:'Turn left',right:'Turn right',finish:'You have arrived',goal:'To the finish',
    kerb:'The car left the carriageway',miss:'Route incomplete',lane:'You turned from the wrong lane',opposing:'You drove in the oncoming lane',
    contact:'Collision with a pedestrian',reserved:'You drove in the bus and tram lane',reservedTip:'Stay in the lane for cars for the whole marked stretch.',waiting:'Pedestrian on the crossing',back:'Move back to the right when safe',
    leadBraking:'The vehicle ahead is braking',leadStopped:'The car ahead has stopped',tramStopped:'The tram ahead has stopped. Wait behind it',lead:'Keep your distance from the vehicle ahead',
    giveWay:{right:'Give way to traffic from the right',oncoming:'Give way to oncoming traffic',sign:'Give way sign: let crossing traffic pass',tram:'Let the tram go first'},
    yieldTip:'Slow down in good time and go only when the others can continue freely.',carTip:'Watch how the other cars move and their brake lights, and leave room to stop.',
    forced:{right:'The car from the right had to brake',oncoming:'The oncoming car had to brake',sign:'The crossing car had to brake'},tramContact:'Collision with the tram',car:'Car ahead',tram:'Tram ahead',
    laneTip:{left:'Move in good time to the left lane that may turn left.',right:'Move to the right lane in good time.'},
    keepLeft:'Stay in the left lane',keepRight:'Stay in the right lane',
    review:'Review the lights, crossings, lane choice and your checks before the turns in the replay.',
    clean:'You completed the route',gave:'You gave way to pedestrians',others:'You signalled in time and gave others room',lights:'You followed the traffic lights',checks:'You checked your mirror and blind spot before the turns',ahead:'You matched your speed to the street'},
} as const

export function cityLesson(language:LessonLanguage,id:string) {
  const {route,traffic,copy}=byId.get(id)!, t=cityDriveText[language], {title,brief}=copy[language]
  const first=streetIn(route.lanes[0],language), last=streetIn(route.lanes.at(-1)!,language)
  return {id,title,brief,kind:'Käsittelyharjoitus',area:language==='sv' ? 'Helsingfors' : 'Helsinki',
    place:first+(last===first ? '' : ' → '+last),scene:title,finished:t.finish,collision:t.kerb,review:t.review,other:traffic.actors.some(a=>a.kind==='tram') ?
      {fi:'Autoja, raitiovaunuja ja jalankulkijoita',sv:'Bilar, spårvagnar och fotgängare',en:'Cars, trams and pedestrians'}[language] :
      {fi:'Autoja ja jalankulkijoita',sv:'Bilar och fotgängare',en:'Cars and pedestrians'}[language]}
}
