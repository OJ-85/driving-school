import { junctionQuestions } from './theory-junctions'
import { conditionsQuestions } from './theory-conditions'
import { roadPictures } from './theory-pictures'

export type TheoryKind = 'text' | 'picture' | 'risk'
export const kindNames = {text:'Monivalinta',picture:'Liikennetilannekuva',risk:'Riskientunnistus'} as const
export const theoryLaw = 'https://www.finlex.fi/fi/lainsaadanto/2018/729'

interface BaseQuestion {
  id: string
  prompt: string
  explanation: string
  section: string
  reading?: {title:string, url:string}
  correct: number
}
interface Scene {
  clip: string
  description: string
}
export type TheoryQuestion = BaseQuestion & (
  {kind:'text', choices: readonly string[], driveId:string, driveGoal:string} |
  {kind:'picture', scene:{scenarioId:string, description:string}} |
  {kind:'risk', scene:Scene, choices: readonly string[]}
)

const school = 'koulukatu-1', junction = 'koivukatu-1', night = 'metsatie-1'
export const theoryBank: TheoryQuestion[] = [
  {id:'turvavali',kind:'text',prompt:'Miten valitset etäisyyden edellä ajavaan autoon?',
    driveId:'course-braking-dry',driveGoal:'Vertaa jarrutusmatkaa kahdella lähtönopeudella. Miten nopeus vaikuttaa tarvitsemaasi turvaväliin?',
    choices:['Jätän tilaa niin, että voin välttää peräänajon myös edellä ajavan jarruttaessa.','Pidän kaikilla nopeuksilla yhden auton mitan välin.','Lyhennän väliä, kun tien pinta jäätyy.'],correct:0,
    explanation:'Riittävä väli antaa aikaa havaita jarrutus ja pysäyttää oma auto. Tarvittava väli kasvaa nopeuden noustessa ja pidon heiketessä.',section:'5 ja 20 §'},
  {id:'sumu',kind:'text',prompt:'Sumu tihenee ja näkyvä tieosuus lyhenee. Miten sovitat nopeutesi?',
    driveId:'metsatie-night-meeting',driveGoal:'Harjoittele näkyvyyden mukaan ajamista pimeässä, kun lähivalot lyhentävät näkyvää tieosuutta.',
    choices:['Pidän nopeusrajoituksen osoittaman nopeuden.','Valitsen nopeuden, josta voin pysähtyä näkyvällä tienosalla.','Seuraan edellä ajavan takavaloja aivan läheltä.'],correct:1,
    explanation:'Kuljettajan on pystyttävä pysäyttämään ajoneuvo näkyvällä tienosalla kaikissa ennalta arvattavissa tilanteissa.',section:'5 §'},
  {id:'suojatie',kind:'text',prompt:'Jalankulkija on astumassa suojatielle. Miten lähestyt?',
    driveId:'koivula-pedestrian',driveGoal:'Lähesty suojatietä niin, että jalankulkija pääsee ylittämään kadun.',
    choices:['Vilkutan valoja, jotta jalankulkija odottaa.','Jatkan samaa vauhtia, kunnes jalankulkija on omalla kaistallani.','Sovitan nopeuden niin, että voin pysähtyä ja antaa esteettömän kulun.'],correct:2,
    explanation:'Suojatielle astumassa olevalle jalankulkijalle on annettava esteetön kulku. Lähestymisnopeuden pitää mahdollistaa pysähtyminen ennen suojatietä.',section:'27 §'},
  ...junctionQuestions,
  ...conditionsQuestions,
  ...roadPictures,
  {id:'kuva-koulu',kind:'picture',scene:{scenarioId:'koivula-school-zone',description:'Päiväsaikaan tien oikealla puolella on lapsia lähellä ajoradan reunaa.'},
    prompt:'Pitääkö sinun noudattaa erityistä varovaisuutta jo tässä kohdassa?',correct:0,
    explanation:'Lapsia lähestyessä on noudatettava erityistä varovaisuutta. Jätä aikaa myös yllättävään liikkeeseen.',section:'29 §'},
  {id:'kuva-risteys',kind:'picture',scene:{scenarioId:'koivula-right',description:'Näkymä kuljettajan oikealle tasa-arvoisessa risteyksessä. Sininen auto lähestyy sivukadulta.'},
    prompt:'Saatko tässä tasa-arvoisessa risteyksessä ajaa ensin, jos oikealta tuleva auto joutuisi vuoksesi jarruttamaan?',correct:1,
    explanation:'Ajolinjat risteävät ja toinen auto tulee oikealta. Anna sille tietä ja osoita väistäminen ajoissa hidastamalla tai pysähtymällä.',section:'24 ja 25 §'},
  {id:'kuva-piennar',kind:'picture',scene:{scenarioId:'metsatie-night-meeting',description:'Pimeän maantien oikealla pientareella näkyy jalankulkija ajovalojen valossa.'},
    prompt:'Onko jalankulkijalle jätettävä turvallinen sivuttaisetäisyys myös hänen kulkiessaan pientareella?',correct:0,
    explanation:'Ajoneuvon kuljettajan on annettava jalankulkijalle turvallinen tila tiellä. Valitse nopeus ja ajolinja sen mukaan.',section:'5 ja 29 §'},
  {id:'riski-koulu',kind:'risk',scene:{clip:school,description:'Koulukadulla auto lähestyy lapsiryhmää. Yksi lapsista liikkuu kohti ajoradan reunaa.'},
    prompt:'Mihin muutokseen sinun pitää varautua tässä ajossa?',
    choices:['Edellä ajava auto kääntyy vasemmalle.','Lapsi voi jatkaa ajoradalle.','Vastakkaiselta kaistalta lähdetään ohittamaan.'],correct:1,
    explanation:'Oikealla liikkuva lapsi saattaa jatkaa tielle. Kevennä kaasua ja varaudu pysähtymään.',section:'29 §'},
  {id:'riski-risteys',kind:'risk',scene:{clip:junction,description:'Kuljettaja tarkastaa tasa-arvoisen risteyksen sivukadut. Oikealta lähestyy sininen auto.'},
    prompt:'Mikä aiheuttaa välittömän törmäysvaaran, jos jatkat samaa vauhtia?',
    choices:['Oikealta tulevan auton ja oman auton ajolinjat kohtaavat.','Takana ajava ohittaa vasemmalta.','Vastaantuleva auto peruuttaa.'],correct:0,
    explanation:'Sininen auto lähestyy oikealta. Hidasta ja päästä se tasa-arvoisen risteyksen yli ensin.',section:'24 §'},
  {id:'riski-piennar',kind:'risk',scene:{clip:night,description:'Valaisemattomalla tiellä vastaan tulee auto. Kohtaamisen jälkeen ajovaloissa erottuu jalankulkija oikealla pientareella.'},
    prompt:'Kuka voi jäädä huomaamatta kohtaamisen aikana?',
    choices:['Pysäkiltä lähtevän linja-auton kuljettaja.','Suojatielle pyöräilevä lapsi.','Oikealla pientareella kulkeva jalankulkija.'],correct:2,
    explanation:'Lähivaloilla näkyvä matka lyhenee. Sovita nopeus näkyvyyteen ja jätä jalankulkijalle turvallinen tila.',section:'5 ja 29 §'},
]
