import { nightAndSnowPictures } from './theory-night-and-snow-pictures'
import { signpostedPictures } from './theory-signposted-pictures'
import { laneAndSurfaceQuestions } from './theory-lane-and-surface-risks'
import { visibilityCrossingQuestions } from './theory-visibility-crossings'
import { obstructedJunctionQuestions } from './theory-obstructed-junctions'
import { urbanLaneQuestions } from './theory-urban-lanes'
import { roadworksQuestions } from './theory-roadworks'
import { emergencyQuestions } from './theory-emergency'
import { signalQuestions } from './theory-signals'
import { junctionQuestions } from './theory-junctions'
import { conditionsQuestions } from './theory-conditions'
import { coursePictures } from './theory-course-pictures'
import { brakingSpeedPictures } from './theory-braking-speed-pictures'
import { skidCoursePictures } from './theory-skid-course-pictures'
import type { AssistSettings } from '../sim/driver-assists'
import type { EntrySpeed } from './braking-surfaces'
import { handlingPictures } from './theory-handling-pictures'
import { manualPictures } from './theory-manual-pictures'
import { ruralDrivingPictures } from './theory-rural-driving-pictures'
import { ruralJunctionQuestions } from './theory-rural-junctions'
import { ruralQuestions } from './theory-rural'
import { inspectionQuestions } from './theory-inspection'
import { publicTransportQuestions } from './theory-public-transport'
import { parkingQuestions } from './theory-parking'
import { examPictures } from './theory-exam-pictures'
import { parkingPictures } from './theory-parking-pictures'
import { trafficDecisionPictures } from './theory-traffic-decision-pictures'
import { publicTransportPictures } from './theory-public-transport-pictures'
import { crossingPictures } from './theory-crossing-pictures'
import { scooterPictures } from './theory-scooter-pictures'
import { sideObservationPictures } from './theory-side-observations'
import { motorwayPictures } from './theory-motorway-pictures'
import { sharedStreetPictures } from './theory-shared-streets'
import { seasonalRoadQuestions } from './theory-seasonal-roads'
import { lawReviewLabel, questionReviewDates, sectionLabel, trafficActEditions } from './law-reviews'
import type { LessonLanguage } from './lesson-translations'
import { lanePictures } from './theory-lane-pictures'
import { roadPictures } from './theory-pictures'

export type TheoryKind = 'text' | 'picture' | 'risk'
export const kindNames = {text:'Monivalinta',picture:'Liikennetilannekuva',risk:'Riskientunnistus'} as const
interface TheorySource {title:string, url:string}

interface BaseQuestion {
  id: string
  prompt: string
  explanation: string
  section: string
  law?: TheorySource
  reading?: TheorySource
  correct: number
}
interface PictureTranslation {
  prompt:string
  description:string
  explanation:string
  comparison?:{primaryLabel:string, referenceLabel:string, referenceDescription:string}
}
interface Scene {
  clip: string
  description: string
}
export type TheoryQuestion = BaseQuestion & (
  {kind:'text', choices: readonly string[], driveId:string, driveGoal:string,
    translations?:Partial<Record<Exclude<LessonLanguage,'fi'>, {prompt:string, choices:readonly string[], explanation:string, driveGoal:string}>>} |
  {kind:'picture', scene:{scenarioId:string, description:string, assists?:AssistSettings, entryKmh?:EntrySpeed}, comparison?:{
    primaryLabel:string, referenceLabel:string, reference:{id:string, description:string}
  }, translations?:Partial<Record<Exclude<LessonLanguage,'fi'>, PictureTranslation>>} |
  {kind:'risk', scene:Scene, choices: readonly string[],
    translations?:Partial<Record<Exclude<LessonLanguage,'fi'>, {prompt:string, description:string, choices:readonly string[], explanation:string}>>}
)

export function localizedTheoryQuestion(question:TheoryQuestion, language:LessonLanguage): {question:TheoryQuestion, language:LessonLanguage} {
  if (language === 'fi') return {question,language}
  if (question.kind === 'text') {
    const translation = question.translations?.[language]
    if (translation) return {question:{...question,...translation},language}
  }
  if (question.kind === 'risk') {
    const text = question.translations?.[language]
    if (text) return {language,question:{...question,prompt:text.prompt,choices:text.choices,explanation:text.explanation,
      scene:{...question.scene,description:text.description}}}
  }
  if (question.kind === 'picture') {
    const text = question.translations?.[language]
    if (text && (!question.comparison || text.comparison)) {
      const pair = question.comparison, labels = text.comparison
      return {language,question:{
        ...question,prompt:text.prompt,explanation:text.explanation,
        scene:{...question.scene,description:text.description},
        comparison:pair && labels ? {
          primaryLabel:labels.primaryLabel,referenceLabel:labels.referenceLabel,
          reference:{id:pair.reference.id,description:labels.referenceDescription},
        } : undefined,
      }}
    }
  }
  return {question,language:'fi'}
}

export function theoryCitation(question: TheoryQuestion, language:LessonLanguage = 'fi'): TheorySource {
  const law = question.law ?? trafficActEditions[language]
  const checked = questionReviewDates.get(question.id)
  return {title:law.title + ', ' + sectionLabel(question.section,language) + (checked ? ' · '+lawReviewLabel(checked,language) : ''), url:law.url}
}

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
  ...signalQuestions,
  ...emergencyQuestions,
  ...roadworksQuestions,
  ...urbanLaneQuestions,
  ...conditionsQuestions,
  ...ruralQuestions,
  ...ruralJunctionQuestions,
  ...parkingQuestions,
  ...publicTransportQuestions,
  ...inspectionQuestions,
  {id:'jarvitie-kiertotie',kind:'text',prompt:'Olet matkalla Koskelaan. Tuttua reittiä sulkee työmaa. Keltaisessa opasteessa lukee mustalla Koskela ja nuoli osoittaa oikealle. Miten jatkat?',
    driveId:'koivula-detour-koskela',driveGoal:'Etsi Koskelan opaste jokaisessa liittymässä ja palaa Järvitielle sillan jälkeen.',
    choices:['Jään odottamaan, kunnes tavallinen reitti avataan.','Seuraan Koskelan tilapäistä opastusta ja näytän suuntamerkin ennen käännöstä.','Ohitan aidan, jos työmaalla ei näy työntekijöitä.'],correct:1,
    explanation:'Opastusmerkin keltainen pohja ja musta teksti osoittavat kiertotien tai tilapäisen liikennejärjestelyn. Määränpää ja nuoli kertovat, mitä suuntaa seuraat.',section:'48 § ja liite 3.6'},
  {id:'siltatie-pysaytysmerkki',kind:'text',prompt:'Työmaan viimeinen vastaantulija on jo ohittanut sinut. Liikenteenohjaaja pitää yhä pyöreää C1-merkkiä suunnassasi. Milloin lähdet?',
    driveId:'koivula-roadworks-controller',driveGoal:'Vertaa vastaantulijan poistumista ja ohjaajan antamaa ajolupaa.',
    choices:['Heti viimeisen auton ohitettua ohjaajan.','Kun ohjaaja antaa ajoluvan ja reitti on turvallinen.','Kun olen pysynyt paikallani kolme sekuntia.'],correct:1,
    explanation:'Liikenteenohjaajan pysäytysmerkkiä on noudatettava. Vastaantulijoiden loppuminen ei vielä ole ohjaajan antama ajolupa.',section:'8 ja 65 §'},
  {id:'siltatie-rajoitus',kind:'text',prompt:'Olet sivuuttanut kaivannon ja palannut omalle kaistalle. Työmaan 30 km/h:n rajoitus on voimassa, ja 50 km/h:n merkki näkyy edessä. Missä suurempi rajoitus alkaa?',
    driveId:'koivula-roadworks-controller',driveGoal:'Seuraa tilapäisen rajoituksen vaihtumista työalueen jälkeen.',
    choices:['Heti kaivannon päätyttyä.','Siinä kohdassa, jossa 50 km/h:n merkki tulee näkyviin.','50 km/h:n merkin kohdalta.'],correct:2,
    explanation:'Uusi nopeusrajoitus alkaa merkin kohdalta. Työn päättyminen näkökentässä ei muuta rajoitusta.',section:'9 § ja liite 3.3, C32'},
  {id:'ratatie-juna',kind:'text',prompt:'Puomittomalla radalla näkyy lähestyvä juna. Arvelet ehtiväsi sen edestä. Miten toimit?',
    driveId:'koivula-railway-train',driveGoal:'Pysähdy ennen rataa ja tarkista ylityspaikka uudelleen junan ohitettua tien.',
    choices:['Ylitän radan, jos juna on vielä sivussa ajoradalta.','Odotan ennen rataa ja varmistan junan jälkeen, että ylitys on turvallinen.','Kiihdytän ylitykseen ja seuraan junaa sivupeilistä.'],correct:1,
    explanation:'Lähestyvälle tai tasoristeystä ylittävälle junalle on annettava esteetön kulku. Odota siihen asti, että koko juna on ohittanut tien.',section:'11 §'},
  {id:'ratatie-tila',kind:'text',prompt:'Tasoristeyksen jälkeen seisoo autojono. Junaa ei näy, mutta autosi perä jäisi kiskoille. Missä odotat?',
    driveId:'koivula-railway-clear',driveGoal:'Varmista ennen ylitystä, että koko autolle on tilaa radan toisella puolella.',
    choices:['Ajan kiinni jonoon ja seuraan tilannetta peileistä.','Pysähdyn etupyörät ensimmäiselle kiskolle.','Jään ennen rataa, kunnes pääsen ajamaan koko tasoristeyksen yli.'],correct:2,
    explanation:'Radan yli on päästävä viivyttelemättä. Jonon taakse pitää jäädä riittävästi tilaa koko autolle radan ulkopuolella.',section:'11 §'},
  {id:'asemakatu-yksisuuntainen',kind:'text',prompt:'Asemakadulla näet sinisen suorakulmaisen E14.1-merkin, jossa valkoinen nuoli osoittaa eteenpäin. Mitä se kertoo viereisestä kaistasta?',
    driveId:'koivula-lane-change-left',driveGoal:'Tarkkaile vasenta kaistaa peilistä ja katveesta ennen kuin vaihdat sille.',
    choices:['Kaista on varattu vain oikealle kääntyville.','Myös sillä voi lähestyä auto takaa samassa ajosuunnassa.','Kaista on tarkoitettu vastaantuleville autoille.'],correct:1,
    explanation:'Merkki osoittaa yksisuuntaisen tien. Kaistanvaihtajan on tarkistettava myös takaa lähestyvä liikenne ja varmistettava, että siirtyminen on turvallista.',section:'35 § ja liite 3.5, E14'},
  {id:'asemakatu-bussikaista',kind:'text',prompt:'Jatkat tavallisella henkilöautolla suoraan. Oikean kaistan yläpuolella alkaa E9.1-merkillä osoitettu linja-autokaista. Miten toimit, kun vasemmalla lähestyy toinen auto?',
    driveId:'koivula-bus-lane',driveGoal:'Tarkkaile nopeampaa autoa ja ajoita siirtyminen vasemmalle ennen linja-autokaistaa.',
    choices:['Jään oikealle kaistalle, jos bussia ei näy.','Sovitan nopeuteni ja siirryn turvalliseen väliin ennen merkkiä.','Vilkutan ja siirryn heti vasemmalle lähestyvän auton eteen.'],correct:1,
    explanation:'Kaistan varaus on voimassa myös bussin poissa ollessa. Kaistanvaihtajan on varmistettava, että siirtyminen on turvallista.',section:'35 § ja liite 3.5, E9'},
  {id:'asemakatu-bussikaista-paattyy',kind:'text',prompt:'Olet henkilöautolla vasemmalla kaistalla. Oikean kaistan yläpuolella on bussin kuva, jonka yli kulkee punainen vinoviiva. Mitä se kertoo oikean kaistan käytöstä?',
    driveId:'koivula-bus-lane',driveGoal:'Vertaa linja-autokaistan alkavaa ja päättyvää osuutta yläpuolisten merkkien perusteella.',
    choices:['Vain oikealle kääntyvät autot saavat käyttää kaistaa tästä alkaen.','Suoraan ajavan on heti vaihdettava oikealle.','Linja-autokaista päättyy, ja kaistaa voi jälleen käyttää tavalliseen ajoon.'],correct:2,
    explanation:'E10.1 päättää merkityn linja-autokaistan. Ennen mahdollista kaistanvaihtoa tarkistetaan peilit, katve ja väli.',section:'35 § ja liite 3.5, E10'},
  ...roadPictures,
  ...sharedStreetPictures,
  ...seasonalRoadQuestions,
  ...lanePictures,
  ...coursePictures,
  ...brakingSpeedPictures,
  ...skidCoursePictures,
  ...handlingPictures,
  ...manualPictures,
  ...ruralDrivingPictures,
  ...motorwayPictures,
  ...sideObservationPictures,
  ...crossingPictures,
  ...scooterPictures,
  ...publicTransportPictures,
  ...trafficDecisionPictures,
  ...parkingPictures,
  ...examPictures,
  {id:'kuva-koulu',kind:'picture',scene:{scenarioId:'koivula-school-zone',description:'Päiväsaikaan tien oikealla puolella on lapsia lähellä ajoradan reunaa.'},
    prompt:'Pitääkö sinun noudattaa erityistä varovaisuutta jo tässä kohdassa?',correct:0,
    explanation:'Lapsia lähestyessä on noudatettava erityistä varovaisuutta. Jätä aikaa myös yllättävään liikkeeseen.',section:'29 §'},
  {id:'kuva-risteys',kind:'picture',scene:{scenarioId:'koivula-right',description:'Näkymä kuljettajan oikealle tasa-arvoisessa risteyksessä. Sininen auto lähestyy sivukadulta.'},
    prompt:'Saatko tässä tasa-arvoisessa risteyksessä ajaa ensin, jos oikealta tuleva auto joutuisi vuoksesi jarruttamaan?',correct:1,
    explanation:'Ajolinjat risteävät ja toinen auto tulee oikealta. Anna sille tietä ja osoita väistäminen ajoissa hidastamalla tai pysähtymällä.',section:'24 ja 25 §'},
  {id:'kuva-piennar',kind:'picture',scene:{scenarioId:'metsatie-night-meeting',description:'Pimeän maantien oikealla pientareella näkyy jalankulkija ajovalojen valossa.'},
    prompt:'Onko jalankulkijalle jätettävä turvallinen sivuttaisetäisyys myös hänen kulkiessaan pientareella?',correct:0,
    explanation:'Ajoneuvon kuljettajan on annettava jalankulkijalle turvallinen tila tiellä. Valitse nopeus ja ajolinja sen mukaan.',section:'5 ja 29 §'},
  {id:'riski-taskusta-liikkeelle',kind:'risk',scene:{clip:'koivukatu-taskusta',description:'Pysäköintitaskussa oleva kuljettaja tarkistaa peilin ja vasemman katveen sekä näyttää vilkkua. Auto lähtee liikkeelle. Toisella vilkaisulla takaviistossa näkyvä auto on paljon lähempänä. Autot osuvat yhteen.'},
    prompt:'Mitä kahden vasemmalle tehdyn havainnon ero kertoo taskusta lähtevälle kuljettajalle?',
    choices:['Takaa tuleva antaa tilaa, koska sen keula näkyy sivuikkunassa.','Kuljettaja ehtii liittyä aina, kun edessä ei näy pysäköityjä autoja.','Takaa tuleva saavuttaa auton nopeasti. Kuljettajan olisi pitänyt odottaa sen ohitusta taskussa.'],correct:2,
    explanation:'Käytä peräkkäisiä havaintoja välin muutoksen arviointiin. Tien reunasta saa lähteä vain, kun sivusiirtymä on turvallinen eikä tarpeettomasti haittaa muuta liikennettä.',section:'35 §'},
  {id:'riski-pyora-ovella',kind:'risk',scene:{clip:'rata-pyora-ovella',description:'Auto on pysäköity. Vasemman olan yli näkyy takaa lähestyvä pyöräilijä, joka ajaa läheltä kuljettajan oven ohi. Kuljettaja pitää oven kiinni ja poistuu vasta pyörän jatkettua eteenpäin.'},
    prompt:'Milloin kuljettaja voi avata oven sivuikkunassa näkyvän pyöräilijän ohittaessa?',
    choices:['Kun pyöräilijä on sivuuttanut oven kokonaan ja varmistun, että avaamiseen on tilaa.','Heti kun pyörän eturengas ehtii oven kohdalle.','Heti kun moottori on sammutettu ja seisontajarru on kytketty.'],correct:0,
    explanation:'Avoin ovi veisi tilaa pyöräilijän ajolinjalta. Varmista ennen avaamista, että oven koko liikerata on vapaa myös muista ohittajista.',section:'41 §'},
  {id:'riski-rantavayla-rinnalla',kind:'risk',scene:{clip:'rantavayla-rinnalla',description:'Kuljettaja seuraa liikennettä kiihdytyskaistalta. Vasemmassa sivuikkunassa näkyy auto, joka etenee rinnalta edelle. Kuljettaja tarkistaa peilin ja katveen uudelleen ennen siirtymistä sen taakse.'},
    prompt:'Miksi kuljettaja tarkistaa liittymisvälin uudelleen ohittaneen auton takaa?',
    choices:['Ohittaneen auton takana oleva tila voi sulkeutua toisen auton lähestyessä.','Ohittaneen auton perä määrää kohdan, jossa kiihdytyskaistalta täytyy siirtyä pois.','Vasen suuntamerkki velvoittaa seuraavan auton hidastamaan.'],correct:0,
    explanation:'Seuraa myös välin takareunaa. Sovita nopeus ja valitse väli, jossa moottoritiellä ajavat voivat jatkaa esteettä.',section:'35 ja 59 §'},
  {id:'riski-rantavayla-sulkeutuva',kind:'risk',scene:{clip:'rantavayla-sulkeutuva-vali',description:'Kiihdytyskaistalla ajava näyttää suuntamerkkiä vasemmalle. Vasemman olan yli näkyy nopeasti lähestyvä auto. Kuljettaja ohjaa sen kaistalle. Toinen auto joutuu jarruttamaan ja ajoneuvot osuvat yhteen.'},
    prompt:'Mikä teki kaistanvaihdosta vaarallisen, vaikka kuljettaja tarkisti peilin ja katveen?',
    choices:['Moottoritiellä oli 120 km/h rajoitus, joten liittyjän olisi pitänyt ensin saavuttaa täsmälleen tuo nopeus.','Takaa tuleva saavutti liittyjää niin nopeasti, ettei kaistanvaihtoon jäänyt turvallista väliä.','Kuljettajan olisi pitänyt sammuttaa vilkku ennen kaistaviivan ylitystä.'],correct:1,
    explanation:'Pelkkä havainto ei riitä. Arvioi, miten väli muuttuu sivusiirtymän aikana, ja anna nopeasti lähestyvän auton ohittaa, jos et voi liittyä turvallisesti.',section:'35 ja 59 §'},
  {id:'riski-pihlajapiha-askel',kind:'risk',scene:{clip:'pihlajapiha-askel',description:'Oikeassa reunassa seissyt jalankulkija lähtee ylittämään pihakadun päällystettyä osaa. Kuljettaja lähestyy hitaasti. Jalankulkija pääsee vasemmalle puolelle ennen auton saapumista.'},
    prompt:'Mitä jalankulkijan ensimmäinen askel tässä tilanteessa kertoo kuljettajalle?',
    choices:['Jalankulkija on jäämässä odottamaan auton ohitusta.','Jalankulkijan reitti johtaa auton eteen, joten kuljettajan on jätettävä hänelle aikaa ja tilaa ylittää.','Jalankulkija on poistunut pihakadulta.'],correct:1,
    explanation:'Jalankulkija kääntyi oikeasta reunasta kadun poikki. Alhainen lähestymisnopeus antoi hänelle tilaa jatkaa keskeytyksettä.',section:'43 §'},
  {id:'riski-kauppakuja-ajolinja',kind:'risk',scene:{clip:'kauppakuja-ajolinja',description:'Kävelykadulla nopeusmittari näyttää noin 17 km/h. Oikealta lähtevä jalankulkija kävelee suoraan keulan eteen. Auto jatkaa samaa vauhtia ja osuu jalankulkijaan.'},
    prompt:'Miksi Kauppakujan ajo päättyi osumaan, vaikka nopeus jäi alle 20 km/h?',
    choices:['Jalankulkija sai ylittää kadun vain suojatien kohdalla.','Vaaran aiheutti yksinomaan se, että autolla oli tarkoitus mennä kotipihaan.','Kuljettaja jatkoi entisellä nopeudella, vaikka jalankulkijan reitti kulki keulan edestä.'],correct:2,
    explanation:'Enimmäisnopeutta hitaampikin vauhti voi olla liian suuri. Kuljettajan tuli sovittaa nopeus jalankulkuun ja antaa kävelijän ylittää esteettä.',section:'44 §'},
  {id:'riski-pyorakuja-pollarit',kind:'risk',scene:{clip:'pyorakuja-pollarit',description:'Pyöräilijä ajaa auton edellä punertavalla kadulla. Reunapollarien kohdalla pyörän eteneminen hidastuu. Kuljettaja keventää kaasua ja pysyy pyörän takana.'},
    prompt:'Miten edellä olevan pyöräilijän hidastumiseen kannattaa vastata tässä kohdassa?',
    choices:['Kevennän kaasua ja seuraan pyöräilijän vauhtia niin, että väli riittää myös uuteen hidastumiseen.','Pidän nopeuden ennallaan, kunnes puskurini on takarenkaan kohdalla.','Kiihdytän pyörän viereen ennen seuraavaa pollaria.'],correct:0,
    explanation:'Pyöräilijän nopeus muuttui kesken katuosuuden. Valmiiksi jätetty väli auttaa sovittamaan oman nopeuden ilman äkillistä jarrutusta tai ahdasta ohitusta.',section:'20 ja 45 §'},
  {id:'riski-asemakatu-ambulanssi',kind:'risk',scene:{clip:'asemakatu-ohittava-ambulanssi',description:'Sireeni kuuluu takaa. Kuljettaja antaa oikealla ajavan sinisen auton edetä ja siirtyy sen taakse. Vasemmalle katsoessa keltaisen ambulanssin kylki on aivan oman auton vieressä. Lopuksi ambulanssin perä näkyy edessä vasemmalla.'},
    prompt:'Miksi kuljettaja pitää ajolinjansa oikealla vielä silloin, kun ambulanssin ohjaamo on jo ehtinyt edelle?',
    choices:['Ambulanssin takaosa tarvitsee vielä tilaa ohituksen loppuun.','Sininen auto on vaihtamassa vasemmalle heti ambulanssin perään.','Sireenin kuuluessa jokaisen auton on pysähdyttävä juuri siihen, missä se on.'],correct:0,
    explanation:'Vasemman sivuikkunan täyttävä kylki kertoo, että ajoneuvot ovat edelleen rinnakkain. Tasainen ajolinja antaa koko ambulanssin ohittaa esteettä.',section:'10 ja 35 §'},
  {id:'riski-asemakatu-vetoketju',kind:'risk',scene:{clip:'asemakatu-vetoketju',description:'Oikealla on kaistojen yhdistymisen merkki. Sininen auto etenee vasemmalta edelle. Kuljettaja näkee vasemman olan yli punaisen auton takaviistossa ja siirtyy autojen väliin. Yhdistyneellä kaistalla sininen näkyy edessä ja punainen peilissä.'},
    prompt:'Mitä kuljettaja tarkistaa vasemman olan yli ennen jonojen yhdistymistä?',
    choices:['Onko edellä ajavan sinisen auton jarruvalo syttynyt.','Onko oikean reunan yhdistymismerkki jo ohitettu.','Jääkö vasemmalta takaa tulevaan punaiseen autoon turvallinen väli sivuttaissiirtymän ajaksi.'],correct:2,
    explanation:'Sininen auto rajasi välin edestä ja punainen takaa. Kuljettaja tarkisti molemmat ennen siirtymistä seuraavaksi yhteiselle kaistalle.',section:'20 ja 35 § sekä liite 3.5, E30'},
  {id:'riski-puistoympyra-tulo',kind:'risk',scene:{clip:'puistoympyra-tulo',description:'Kuljettaja hidastaa ennen väistämisviivaa. Sininen auto kiertää vasemmalta suoraan tulokohdan eteen. Kuljettaja jää odottamaan ja lähtee liikkeelle auton sivuutettua tulokohdan.'},
    prompt:'Miksi kuljettaja antaa sinisen auton jatkaa, vaikka sen keula on jo ylittänyt hänen ajolinjansa?',
    choices:['Paikaltaan saa lähteä vasta, kun sininen auto on poistunut koko ympyrästä.','Sinisen auton kylki ja perä tarvitsevat vielä tilaa kulkea tulokohdan ohi.','Kolmanteen haaraan menevän on annettava ensimmäiseen haaraan meneville aina etusija myös takanaan.'],correct:1,
    explanation:'Ajolinjan pitää vapautua koko auton mitalta. Kun auto on sivuuttanut tulokohdan, kuljettaja voi arvioida jäljelle jäävän välin ja liittyä turvallisesti.',section:'25 § ja liite 3.2, B5'},
  {id:'riski-ohitus-tila',kind:'risk',scene:{clip:'peltotie-ohitusvali',description:'Kuljettaja seuraa hitaampaa autoa katkoviivalla merkityllä tiellä. Hän ohjaa vasemmalle, vaikka vastakkaista kaistaa lähestyy auto. Vastaantulija ja oma auto kohtaavat aivan keskiviivan tuntumassa.'},
    prompt:'Miksi kuljettajan olisi pitänyt jättää ohitus aloittamatta katkoviivasta huolimatta?',
    choices:['Edellä ajavan täytyy ensin siirtyä pientareelle.','Vastaantulija tarvitsee kaistaansa ennen kuin ohituksen voisi päättää turvallisesti.','Katkoviivan saa ylittää vasta, kun edellä ajavan jarruvalot syttyvät.'],correct:1,
    explanation:'Kuljettajan pitää arvioida myös rinnalla ajamiseen ja paluuseen tarvittava tila. Tässä vastaantulija joutui jarruttamaan kuljettajan siirtyessä vasemmalle.',section:'31 ja 32 §'},
  {id:'riski-ohitus-kohtaamiset',kind:'risk',scene:{clip:'peltotie-perakkaiset',description:'Kuljettaja pysyy edellä ajavan takana. Ensimmäinen vastaantulija sivuuttaa auton vasemmalta. Katseen palatessa eteen toinen vastaantulija lähestyy samaa kaistaa. Ajosuuntia erottaa kaksoissulkuviiva.'},
    prompt:'Mitä ensimmäisen vastaantulijan jälkeen näkyvä tilanne edellyttää kuljettajalta?',
    choices:['Kuljettaja voi aloittaa ohituksen, jos seuraava vastaantulija hidastaa.','Kuljettajan pitää ajaa kiinni edellä ajavan perään, jotta toinen auto mahtuu kohtaamaan.','Kuljettaja säilyttää turvavälin ja kohtaa toisenkin auton sulkuviivan oikealla puolella.'],correct:2,
    explanation:'Ensimmäisen auton sivuutus ei vapauta vastaantulijoiden kaistaa. Sulkuviiva pysyy voimassa myös kohtaamisten välissä.',section:'20 ja 30 § sekä liite 4.1, K3'},
  {id:'riski-peltotie-viesti',kind:'risk',scene:{clip:'peltotie-puhelin',description:'Puhelimeen saapuu viesti kesken maantieajon. Kuljettaja jättää sen lukematta ja katsoo edelleen edessä kulkevaa autoa. Hieman myöhemmin sen jarruvalot syttyvät.'},
    prompt:'Mitä kuljettaja pystyi seuraamaan keskeytyksettä jättäessään puhelinviestin odottamaan?',
    choices:['Viestin lähettäjän sijaintia.','Edellä ajavan nopeuden muutosta ja jäljellä olevaa pysähtymistilaa.','Viestin sisältöä ilman näyttöön katsomista.'],correct:1,
    explanation:'Edellä ajava aloitti jarrutuksen pian ilmoituksen jälkeen. Kuljettaja näki valot ja pystyi sovittamaan oman jarrutuksensa väliin.',section:'20 ja 98 §'},
  {id:'riski-peltotie-kortti',kind:'risk',scene:{clip:'peltotie-kutsukortti',description:'Kuljettaja kääntyy lukemaan matkustajan korttia ja näkee pellon auton oikealla puolella. Kun hän palauttaa katseen eteen, edellä ajavan jarrutus on jo alkanut.'},
    prompt:'Mikä muutos liikenteessä jäi kuljettajalta korttia lukiessa näkemättä?',
    choices:['Edellä ajava oli aloittanut jarrutuksen.','Edellä ajava oli siirtynyt vastaantulijoiden kaistalle.','Kuljettajan eteen oli ilmestynyt tasoristeys.'],correct:0,
    explanation:'Edellä ajava hidasti sillä aikaa, kun kuljettaja katsoi oikealle. Katseen palatessa jarrutukseen käytettävää aikaa oli jo kulunut.',section:'4 ja 20 §'},
  {id:'riski-peltotie-vireys',kind:'risk',scene:{clip:'peltotie-vireys',description:'Kuljettaja huomaa toistuvan haukottelun ja raskaat silmäluomet. Oikealla on levähdysalue. Kuljettaja näyttää vilkkua, siirtyy alueelle ja pysäköi.'},
    prompt:'Miksi kuljettaja käyttää levähdysaluetta, vaikka tie jatkuu suorana ja näkyvyys on hyvä?',
    choices:['Levähdysalueen merkki velvoittaa jokaisen kuljettajan pysähtymään.','Suora tie itsessään kieltää ajamisen ilman taukoa.','Oireet kertovat kuljettajan omasta vireydestä, joka on ajon edellytys myös hyvällä tiellä.'],correct:2,
    explanation:'Päätös perustuu omaan ajokuntoon. Levähdysalue tarjoaa mahdollisuuden keskeyttää ajo turvallisesti ja levätä.',section:'17 §'},
  {id:'riski-ambulanssin-pera',kind:'risk',scene:{clip:'koivukatu-ambulanssi',description:'Kuljettaja hidastaa ja pysähtyy ennen risteystä. Sireeni kuuluu ja keltainen ambulanssi ajaa sinivalot vilkkuen vasemmalta oikealle. Sen keula ohittaa auton ajolinjan ennen perää.'},
    prompt:'Ambulanssin keula on jo ohittanut ajolinjasi. Miksi jäät vielä odottamaan ennen risteystä?',
    choices:['Ambulanssin takaosa tarvitsee vielä tilaa, ja myös muu risteävä liikenne on tarkistettava.','Kaikkien risteyksessä olevien on odotettava sireenin täydellistä vaimenemista.','Hälytysajoneuvon jälkeen saa lähteä vasta toisen kuljettajan äänimerkistä.'],correct:0,
    explanation:'Anna koko hälytysajoneuvon kulkea esteettä. Tarkista molemmat suunnat myös sen jälkeen, jotta havaitset mahdollisen toisen ajoneuvon.',section:'4 ja 10 §'},
  {id:'riski-hirvi-pientareella',kind:'risk',scene:{clip:'metsatie-hirvi-1',description:'Hämärässä hirvi seisoo aluksi oikean pientareen puolella. Se lähtee vasemmalle kohti ajokaistaa. Kuljettaja jarruttaa ja pysähtyy ennen hirven ylityspaikkaa.'},
    translations:{
      sv:{prompt:'Varför påverkar älgen på den högra vägrenen ditt val av hastighet redan innan den tar sitt första steg?',
        description:'I skymningen står en älg på den högra vägrenen. Den börjar röra sig åt vänster mot körfältet. Föraren bromsar och stannar före den plats där älgen korsar vägen.',
        choices:['En älg väjer alltid för en bil som närmar sig.', 'Djuret kan hinna ut i din färdväg innan bilen hinner stanna.', 'I skymningen gäller alltid samma sänkta hastighetsbegränsning längs hela vägen.'],
        explanation:'Ett djur kan plötsligt ändra riktning. Sakta in i god tid så att du hinner följa djurets rörelser och har utrymme att stanna säkert.'},
      en:{prompt:'Why does a moose on the right verge affect your choice of speed even before it takes its first step?',
        description:'At dusk a moose stands on the right verge. It starts moving left towards the lane. The driver brakes and stops before the spot where the moose crosses.',
        choices:['A moose always gives way to an approaching car.', 'The animal may enter your path before the car can stop.', 'At dusk the same reduced speed limit always applies along the entire road.'],
        explanation:'An animal can change direction suddenly. Slow down early enough to leave time to see what it does and space to stop safely.'},
    },
    prompt:'Miksi oikealla pientareella näkyvä hirvi vaikuttaa nopeuden valintaan jo ennen ensimmäistä askelta?',
    choices:['Hirvi antaa aina tilaa lähestyvälle autolle.','Eläin voi siirtyä ajolinjalle nopeammin kuin auto ehtii pysähtyä.','Hämärällä koko tieosuudella on aina sama alennettu nopeusrajoitus.'],correct:1,
    explanation:'Eläimen kulkusuunta voi muuttua äkisti. Hidasta ajoissa, jotta havaintoon ja turvalliseen pysäyttämiseen jää tilaa.',section:'5 §'},
  {id:'riski-peura-keskiviiva',kind:'risk',scene:{clip:'metsatie-peura',description:'Peura liikkuu vasemmalta pientareelta tien yli. Auton pysähtyessä peura on vasta keskiviivan tuntumassa ja jatkaa oikealle auton eteen.'},
    translations:{
      sv:{prompt:'Varför väntar föraren fortfarande när hjorten når mittlinjen från vänster?',
        description:'En hjort korsar vägen från vänster vägren. När bilen stannar är hjorten vid mittlinjen och fortsätter åt höger framför bilen.',
        choices:['Hjorten är på väg in i förarens eget körfält.', 'När hjorten passerar mittlinjen är bilens färdväg redan fri.', 'Man måste alltid växla mellan hel- och halvljus när ett djur passerar mittlinjen.'],
        explanation:'Även när det vänstra körfältet är fritt kan hjorten vara i din färdväg. Följ djurets rörelser och kontrollera att vägen framför bilen är fri innan du kör vidare.'},
      en:{prompt:'Why does the driver keep waiting when the deer reaches the centre line from the left?',
        description:'A deer crosses from the left verge. When the car stops, the deer is only at the centre line and keeps moving to the right in front of the car.',
        choices:['The deer is about to enter the driver’s own lane.', 'Once the deer crosses the centre line the driver’s path is clear.', 'You must always switch your headlights when an animal crosses the centre line.'],
        explanation:'The other lane may be clear while the deer is still in your path. Follow its movement and check that the way ahead is clear before moving off.'},
    },
    prompt:'Miksi kuljettaja odottaa edelleen, kun peura saavuttaa keskiviivan vasemmalta?',
    choices:['Peura on siirtymässä juuri auton omalle kaistalle.','Keskiviivan ylitys osoittaa, että auton ajolinja on jo vapaa.','Kaukovaloja täytyy vaihtaa aina eläimen ylittäessä keskiviivan.'],correct:0,
    explanation:'Vasemman kaistan vapautuminen ei vapauta omaa ajolinjaa. Seuraa peuran liikettä ja varmista ennen lähtöä, että reitti on vapaa.',section:'5 §'},
  {id:'riski-poro-kaistalla',kind:'risk',scene:{clip:'metsatie-poro',description:'Poro seisoo auton edessä oikealla ajokaistalla. Auto hidastaa jo ennen kuin poro ottaa ensimmäisen askeleensa vasemmalle. Kuljettaja pysähtyy ja antaa porolle tilaa.'},
    translations:{
      sv:{prompt:'Varför finns det skäl att börja bromsa innan renen rör sig?',
        description:'En ren står i det högra körfältet framför bilen. Bilen saktar in redan innan renen tar sitt första steg åt vänster. Föraren stannar och ger djuret utrymme.',
        choices:['Huvudets läge visar säkert att renen genast går undan.', 'Det behövs alltid mindre utrymme för att passera ett djur som rör sig än ett som står stilla.', 'Det finns redan ett synligt hinder i körfältet som du måste kunna stanna före.'],
        explanation:'Du kan inte veta när renen går undan eller åt vilket håll den går. Sakta in för att kunna stanna och kontrollera att vägen är fri innan du fortsätter.'},
      en:{prompt:'Why start braking before the reindeer moves?',
        description:'A reindeer stands in the right lane ahead. The car slows before the reindeer takes its first step to the left. The driver stops and gives it room.',
        choices:['The position of its head guarantees it will move away immediately.', 'Passing a moving animal always takes less space than passing a stationary one.', 'There is already a visible obstacle in the lane and you need to be able to stop before reaching it.'],
        explanation:'You cannot tell when the reindeer will move away or which way it will go. Slow down to stop and check the available space before continuing.'},
    },
    prompt:'Mikä perustelee jarrutuksen aloittamisen ennen kuin poro liikkuu?',
    choices:['Poro osoittaa päänsä asennolla varmasti poistuvansa heti.','Liikkuvan eläimen ohittamiseen tarvitaan aina vähemmän tilaa kuin seisovan.','Ajokaistalla on jo näkyvä este, jonka eteen on pystyttävä pysähtymään.'],correct:2,
    explanation:'Kuljettaja ei voi tietää, milloin poro väistyy tai mihin suuntaan se lähtee. Hidasta pysähtymistä varten ja tarkista vapaa tila ennen jatkamista.',section:'5 §'},
  {id:'riski-valonvaihdos',kind:'risk',scene:{clip:'koivukatu-keltainen',description:'Oman suunnan opastin näyttää vihreää. Auton lähestyessä viivaa vihreä sammuu ja keltainen syttyy. Kuljettaja jarruttaa ja auto pysähtyy ennen viivaa.'},
    prompt:'Miksi kuljettaja päättää tässä ajossa jarruttaa jo keltaisen palaessa?',
    choices:['Valon vaihtuessa autolla on vielä riittävästi tilaa pysähtyä turvallisesti.','Keltainen edellyttää pysähtymistä keskelle risteystä, jos viiva on jo ohitettu.','Keltaisella saa ajaa viivalle vasta poikittaisen suunnan vihreän sytyttyä.'],correct:0,
    explanation:'Ratkaisevaa on pysähtymismahdollisuus silloin, kun vihreä vaihtuu keltaiseksi. Tässä kuljettaja ehtii pysähtyä vaaratta ja haitatta ennen viivaa.',section:'74 § ja liite 2, kohta 3'},
  {id:'riski-pihlajakatu-kavennus',kind:'risk',scene:{clip:'pihlajakatu-kavennus',description:'Pysäköidyt autot vievät osan omasta kaistasta. Sininen auto lähestyy vastakkaisella kaistalla ja tulee lähimmän pysäköidyn auton kohdalle. Kuljettaja jää odottamaan oman kaistansa puolelle.'},
    prompt:'Miksi kuljettaja jää pysäköityjen autojen taakse vastaantulijan lähestyessä?',
    choices:['Vastaantulijan pitää ensin näyttää oikeaa vilkkua.','Autorivin ohittamiseen tarvittava tila on vastaantulijan käytössä.','Pysäköidyn autorivin sivuuttaminen on tällä kadulla kokonaan kielletty.'],correct:1,
    explanation:'Este on omalla puolellasi. Kun autot eivät mahdu kohtaamaan turvallisesti, anna vastaantulijan edetä ja arvioi vapaa tila uudelleen.',section:'30 §'},
  {id:'riski-siltatie-ajolupa',kind:'risk',scene:{clip:'siltatie-ajolupa',description:'Työmaan ohjaaja pitää pysäytysmerkkiä kuljettajaa kohti. Sininen auto ajaa vasenta kaistaa ohi. Vasta sen jälkeen ohjaaja siirtyy sivuun, kääntää merkin ja viittoo kädellään.'},
    prompt:'Milloin voit valmistautua ajamaan työmaan avoimelle kaistalle ohjaajan ohi?',
    choices:['Heti, kun vastaantulijan keula ohittaa ohjaajan.','Heti, kun näet vastaantulijan sivupeilissä.','Kun ohjaaja antaa ajoluvan ja olet varmistanut vapaan tilan.'],correct:2,
    explanation:'Auton ohitus ja ohjaajan antama ajolupa ovat eri hetkiä. Noudata pysäytysmerkkiä ajolupaan asti ja tarkista sen jälkeen, että voit siirtyä turvallisesti.',section:'8, 35 ja 65 §'},
  {id:'riski-pysakille',kind:'risk',scene:{clip:'torikatu-pysakille',description:'Linja-auto näyttää oikeaa vilkkua. Sen keula kääntyy pysäkkisyvennykseen, mutta perä on yhä ajokaistalla. Takana ajava auto hidastaa.'},
    prompt:'Miksi pidät väliä bussiin vielä sen keulan kääntyessä pysäkille?',
    choices:['Pysäkkimerkin kohdalla on aina pysäytettävä henkilöauto.','Hidastuvan bussin perä on yhä ajolinjallani.','Oikea vilkku kertoo, että bussi palaa heti eteeni.'],correct:1,
    explanation:'Pitkän bussin keula ehtii syvennykseen ennen takaosaa. Sovita nopeus edellä ajavan liikkeeseen ja jätä itsellesi jarrutustilaa.',section:'20 §'},
  {id:'riski-pysakilta',kind:'risk',scene:{clip:'torikatu-pysakilta',description:'Pysäkillä seisovan bussin vasen vilkku syttyy. Auto lähestyy takaa 40 km/h rajoitusalueella, hidastaa ja bussi alkaa siirtyä kaistalle.'},
    prompt:'Mitä pysäkillä seisovan bussin vasen vilkku edellyttää tässä lähestyvältä kuljettajalta?',
    choices:['Hidastan ajoissa ja annan bussin lähteä kaistalleni.','Jatkan samaa nopeutta, kunnes bussin pyörät ylittävät kaistan reunan.','Ohitan bussin ennen lähtöä, koska olen jo ajokaistalla.'],correct:0,
    explanation:'Tällä 40 km/h tiellä pysäkkiä lähestyvän on väistettävä lähtöaikeensa vilkulla osoittavaa bussia. Ajoissa aloitettu hidastus tekee tilaa sen lähdölle.',section:'25 ja 26 §'},
  {id:'riski-juna-oikealta',kind:'risk',scene:{clip:'ratatie-oikealta',description:'Puomittoman tasoristeyksen vasemmalla puolella rata näyttää vapaalta. Katse kääntyy oikealle, mistä juna lähestyy tietä.'},
    prompt:'Miksi kuljettaja jarruttaa katsottuaan radan suuntaan oikealle?',
    choices:['Juna lähestyy ylityspaikkaa, joten auton on jäätävä ennen rataa.','Vinoristi velvoittaa aina pysähtymään merkin kohdalle.','Kuljettajan on odotettava puomin nousua.'],correct:0,
    explanation:'Myös puomittomalla radalla junalle kuuluu esteetön kulku. Tarkista molemmat suunnat sellaisella nopeudella, että voit pysähtyä ennen rataa.',section:'11 §'},
  {id:'riski-junan-pera',kind:'risk',scene:{clip:'ratatie-vaunut',description:'Auto odottaa kiskojen edessä. Junan etuosa ohittaa tien oikean reunan. Vaunujen ikkunat kulkevat edelleen suoraan auton edestä.'},
    prompt:'Junan keula on ohittanut ajoradan. Mikä vaara näkyy yhä suoraan edessä?',
    choices:['Varoituspuomi on alkanut laskeutua.','Seuraava auto on pysähtynyt radan toiselle puolelle.','Junan vaunut kulkevat vielä auton ajolinjan poikki.'],correct:2,
    explanation:'Odota, kunnes koko juna on ohittanut tien. Tarkista sen jälkeen radan suunnat ja varmista, että myös radan takana on tilaa autolle.',section:'11 §'},
  {id:'riski-kiskot',kind:'risk',scene:{clip:'lehmustie-kiskot',description:'Auto pysähtyy ennen kiskoja. Vasemmalta tulevan raitiovaunun etuosa ylittää auton kaistan ja vaunun takaosa seuraa perässä.'},
    prompt:'Vaunun etuosa on juuri ohittanut oman kaistasi. Mitä tarkistat ennen kuin lähdet ylittämään kiskoja?',
    choices:['Onko raitiovaunun etuovi jo pysäkkimerkin kohdalla?','Onko vaunun kuljettaja katsonut suuntaani?','Onko myös vaunun takaosa poistunut ajolinjaltani ja reitti muuten vapaa?'],correct:2,
    explanation:'Raitiovaunulle annetaan tässä esteetön kulku. Keulan ohitettua kaistan pitkä vaunu kulkee vielä auton edestä.',section:'11 §'},
  {id:'riski-iltasuojatie',kind:'risk',scene:{clip:'suojatie-ilta-1',description:'Hämärässä jalankulkija kävelee oikealta suojatietä kohti ja astuu raidoille. Auto hidastaa ennen suojatietä.'},
    prompt:'Miksi kuljettaja aloittaa jarrutuksen jo jalankulkijan lähestyessä suojatietä?',
    choices:['Jotta jalankulkija ehtii ylittää tien esteettä.','Koska suojatien eteen on aina pysähdyttävä.','Jotta jalankulkija ehtii pysähtyä ja päästää auton ensin.'],correct:0,
    explanation:'Jalankulkija on selvästi valmistautumassa ylitykseen. Hidastamalla ajoissa kuljettaja pystyy tarvittaessa pysähtymään ennen suojatietä.',section:'27 §'},
  {id:'riski-pakettiauto',kind:'risk',scene:{clip:'suojatie-pakettiauto-1',description:'Oikealla kaistalla seisoo pakettiauto aivan suojatien edessä. Sen keulan takaa tulee esiin kävelevä jalankulkija. Oma auto pysähtyy viereiselle kaistalle.'},
    prompt:'Mikä näkyvyyttä rajoittava seikka edellyttää tässä pysähtymistä jo ennen jalankulkijan havaitsemista?',
    choices:['Vasemmalla jalkakäytävällä on liikennemerkki.','Viereisellä kaistalla on suojatien eteen pysähtynyt pakettiauto.','Vastaantulevan auton ajovalot häikäisevät.'],correct:1,
    explanation:'Pakettiauto voi peittää suojatielle astuvan jalankulkijan. Tässä autojen väliin ei jää vapaata kaistaa eikä suojakoroketta, joten pakettiauton rinnalle on pysähdyttävä ennen ohittamista.',section:'27 §'},
  {id:'riski-pyoratien-jatke',kind:'risk',scene:{clip:'lehmustie-oikea-1',description:'Oikea vilkku palaa. Auto pysähtyy ennen käännöstä. Oikealle katsottaessa pyöräilijä ajaa auton viereltä eteenpäin liittymää kohti.'},
    prompt:'Kenen kulku vaarantuisi, jos kuljettaja kääntyisi heti sivuikkunasta tehdyn havainnon jälkeen?',
    choices:['Vasemmalle kääntyvän vastaantulijan.','Takana olevalta pysäkiltä lähtevän bussin.','Pyörätietä suoraan jatkavan pyöräilijän.'],correct:2,
    explanation:'Pyöräilijä jatkaa suoraan samaan suuntaan ja ylittää sivukadun, jolle auto kääntyisi. Kääntyvän kuljettajan on väistettävä häntä.',section:'24 §'},
  {id:'riski-toinen-vastaantulija',kind:'risk',scene:{clip:'lehmustie-vasen-1',description:'Auto odottaa vasen vilkku päällä. Ensimmäinen vastaantulija sivuuttaa auton. Katse palaa eteen ja seuraava vastaantulija lähestyy samaa risteystä.'},
    prompt:'Mitä on tarkistettava ensimmäisen vastaantulijan ohitettua, ennen kuin aloitat vasemman käännöksen?',
    choices:['Ehdinkö ylittää myös seuraavan vastaantulijan ajolinjan turvallisesti?','Onko ensimmäinen vastaantulija ehtinyt kadun päähän?','Antaako oma vilkku minulle nyt etuajo-oikeuden?'],correct:0,
    explanation:'Vasemmalle kääntyvä väistää vastaantulevaa liikennettä. Arvioi seuraavankin auton etäisyys ja lähestymisnopeus ennen sen ajolinjan ylittämistä.',section:'24 §'},
  {id:'riski-juokseva-lapsi',kind:'risk',scene:{clip:'koivukatu-juokseva-lapsi',description:'Lapsi seisoo jalkakäytävällä suojatien lähellä, lähtee äkisti juoksemaan ja ylittää auton ajolinjan. Auto jarruttaa ennen suojatietä.'},
    prompt:'Miksi nopeutta kannattaa sovittaa jo lapsen seistessä suojatien vieressä?',
    choices:['Lapsi saattaa lähteä äkisti ylitykseen, ja kuljettajan on pystyttävä pysähtymään ennen suojatietä.','Paikallaan seisovan lapsen vuoksi on aina odotettava koko kadun tyhjenemistä.','Suojatien kohdalla nopeusrajoitus laskee automaattisesti kävelyvauhtiin.'],correct:0,
    explanation:'Lasta lähestyttäessä tarvitaan erityistä varovaisuutta. Kun lähestyt suojatietä nopeudella, josta ehdit pysähtyä, voit antaa ylitykseen lähtevälle lapselle tilaa.',section:'27 ja 29 §'},
  {id:'riski-vilkuton',kind:'risk',scene:{clip:'koivukatu-vilkuton',description:'Vastaantulija lähestyy risteystä ilman vilkkua. Sen keula kääntyy kohti sivukatua ja auto ylittää ajolinjasi.'},
    prompt:'Miten toimit, kun vastaantulija alkaa kaartaa ajolinjallesi ilman vilkkua?',
    choices:['Jatkan samaa vauhtia ja odotan suuntamerkkiä.','Hidastan ja varaudun pysähtymään ennen ajolinjojen kohtaamista.','Kiihdytän ehtiäkseni risteyksen läpi ensin.'],correct:1,
    explanation:'Vasemmalle kääntyvän kuuluu näyttää suuntamerkki ja väistää vastaantulijaa. Auton liikkeestä voit silti havaita vaaran ja ehkäistä törmäyksen.',section:'4, 24 ja 48 §'},
  {id:'riski-akkijarrutus',kind:'risk',scene:{clip:'peltotie-jarrutus-1',description:'Sininen auto ajaa edellä samaa kaistaa. Sen jarruvalot syttyvät ja se hidastaa pysähdyksiin. Oma auto jarruttaa ja jää sen taakse.'},
    prompt:'Miksi edellä ajavan jarruvalojen syttyminen vaatii tässä oman nopeuden arviointia heti?',
    choices:['Jarruvalot kertovat edellä ajavan siirtyvän toiselle kaistalle.','Autojen väli voi lyhentyä nopeasti, jos edellä ajava pysähtyy.','Tasaisella tiellä molempien autojen jarrutusmatka on aina sama.'],correct:1,
    explanation:'Riittävä etäisyys jättää aikaa havaita hidastuminen ja pysäyttää oma auto turvallisesti. Sovita nopeus edellä ajavan liikkeeseen.',section:'20 §'},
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
  ...obstructedJunctionQuestions,
  ...visibilityCrossingQuestions,
  ...laneAndSurfaceQuestions,
  ...signpostedPictures,
  ...nightAndSnowPictures,
]
