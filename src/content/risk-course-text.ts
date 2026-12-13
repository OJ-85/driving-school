import type { LessonLanguage } from './lesson-translations'
import type { AssistRun } from '../sim/driver-assists'
import { brakingSurfaces, driverAssistsSource } from './braking-surfaces'

export function isRiskCourse(task:string) {
  return task==='braking' || task==='avoidance' || task==='corner'
}

export const riskCourseText = {
  fi:{
    conditions:{dry:brakingSurfaces.dry.conditions, wet:brakingSurfaces.wet.conditions, snow:brakingSurfaces.snow.conditions, ice:brakingSurfaces.ice.conditions},
    moments:'Ohjaus ja jarrutus', interventions:'Havainnot ja ajoavustimet',
    steer:'Väistö alkoi', entry:'Kaarteen alku', straight:'Poistumissuora alkoi', contact:'Urakosketus muuttui', finish:'Maaliviiva ylitetty',
    activity:{absActive:'ABS säätää jarrutusta', locked:'Pyörät lukossa', escActive:'Ajonvakautus korjaa luistoa'},
    settings:'Ajoavustimet', abs:'Lukkiutumattomat jarrut (ABS)', esc:'Ajonvakautus (ESC)', source:driverAssistsSource.title,
    heading:'Sama ajo eri asetuksilla',
    note:'Peli toistaa poljin- ja ohjausliikkeesi samalla lumiradalla. Luistokulma kertoo auton keulan ja liikesuunnan suurimman kulmaeron.',
    columns:['Asetukset','Pyörät lukossa','Luistokulma','Tulos'], on:'päällä', off:'pois', own:'oma ajo',
    finished:'Rata suoritettu', cone:'Kartio-osuma', edge:'Osuma reunaan', missed:'Portti jäi väliin',
    timeout:'Aika päättyi', incomplete:'Ajo kesken tallenteen lopussa',
  },
  sv:{
    conditions:{dry:'Sommar · torr väg', wet:'Sommar · våt väg', snow:'Vinter · snötäckt väg', ice:'Vinter · isig väg'},
    moments:'Styrning och inbromsning', interventions:'Observationer och förarstöd',
    steer:'Undanmanövern började', entry:'Kurvans början', straight:'Utfartssträckan började', contact:'Hjulens kontakt med spåren ändrades', finish:'Mållinjen passerad',
    activity:{absActive:'ABS reglerar bromsningen', locked:'Hjulen är låsta', escActive:'ESC motverkar sladd'},
    settings:'Förarstöd', abs:'Låsningsfria bromsar (ABS)', esc:'Antisladdsystem (ESC)', source:'Bosch · ABS och antisladdsystem',
    heading:'Samma körning med olika inställningar',
    note:'Spelet upprepar dina pedalrörelser och styrutslag på samma snöbana. Sladdvinkeln visar den största vinkeln mellan bilens längdriktning och rörelseriktning.',
    columns:['Inställningar','Tid med låsta hjul','Sladdvinkel','Resultat'], on:'på', off:'av', own:'din körning',
    finished:'Banan avklarad', cone:'Kollision med en kon', edge:'Kollision med bankanten', missed:'Missad port',
    timeout:'Tiden gick ut', incomplete:'Körningen pågick när inspelningen tog slut',
  },
  en:{
    conditions:{dry:'Summer · dry road', wet:'Summer · wet road', snow:'Winter · snow-covered road', ice:'Winter · icy road'},
    moments:'Steering and braking', interventions:'Observations and driver assists',
    steer:'Avoidance manoeuvre started', entry:'Bend entry', straight:'Exit straight reached', contact:'Tyre contact with the ruts changed', finish:'Finish line crossed',
    activity:{absActive:'ABS modulating the brakes', locked:'Wheels locked', escActive:'ESC correcting a skid'},
    settings:'Driver assists', abs:'Anti-lock brakes (ABS)', esc:'Electronic stability control (ESC)', source:'Bosch · ABS and stability control',
    heading:'Same drive with different settings',
    note:'The simulator repeats your pedal and steering inputs on the same snowy course. The slip angle shows the greatest difference between the direction the car faced and the direction it travelled.',
    columns:['Settings','Time with wheels locked','Slip angle','Result'], on:'on', off:'off', own:'your drive',
    finished:'Course completed', cone:'Hit a cone', edge:'Hit the edge of the course', missed:'Missed a gate',
    timeout:'Time expired', incomplete:'Still driving when the recording ended',
  },
}

export const assistIndicators=['absActive','locked','escActive'] as const

export function assistActivity(run:AssistRun, language:LessonLanguage) {
  const copy=riskCourseText[language].activity
  return assistIndicators.filter(key=>run[key]).map(key=>copy[key]).join(' · ')
}
