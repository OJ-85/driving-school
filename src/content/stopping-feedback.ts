import {bayContactPoint} from '../sim/course-collisions'
import type {PracticeState} from '../sim/practice'
import type {LessonLanguage} from './lesson-translations'

const contacts={
  fi:{
    front:'Etuosa',frontLeft:'Vasen etukulma',frontRight:'Oikea etukulma',
    rear:'Takaosa',rearLeft:'Vasen takakulma',rearRight:'Oikea takakulma',left:'Vasen kylki',right:'Oikea kylki',
    forward:'Ajo eteenpäin',back:'Peruutus',
    cone:'Hidasta ennen kartioita. Tarkista, että myös auton kulmille jää tilaa.',
    edge:'Aloita jarrutus aiemmin ja pysähdy ennen radan reunaa.',
  },
  sv:{
    front:'Framparti',frontLeft:'Vänster framhörn',frontRight:'Höger framhörn',
    rear:'Bakparti',rearLeft:'Vänster bakhörn',rearRight:'Höger bakhörn',left:'Vänster sida',right:'Höger sida',
    forward:'Körning framåt',back:'Backning',
    cone:'Sakta in före konerna. Kontrollera att också bilens hörn får plats.',
    edge:'Börja bromsa tidigare och stanna före bankanten.',
  },
  en:{
    front:'Front',frontLeft:'Front left corner',frontRight:'Front right corner',
    rear:'Rear',rearLeft:'Rear left corner',rearRight:'Rear right corner',left:'Left side',right:'Right side',
    forward:'Driving forwards',back:'Reversing',
    cone:'Slow down before the cones. Check that the corners of the car have room to pass.',
    edge:'Brake earlier and stop before the edge of the course.',
  },
}

export function stoppingContact(state:PracticeState,language:LessonLanguage) {
  if(!state.contact || !['stop','reverse','combined'].includes(state.variant)) return
  const hit=bayContactPoint(state,state.contact)
  if(!hit) return
  const text=contacts[language]
  const speed=Math.abs(state.speed)*3.6
  const value=speed>0 && speed<0.1 ? '< '+(0.1).toLocaleString(language) :
    speed.toLocaleString(language,{maximumFractionDigits:1})
  const reading=[text[hit.part],state.speed<0?text.back:text.forward,value+' km/h'].join(' · ')
  const advice=text[state.contact]
  return {point:hit.point,reading,advice,tip:reading+'. '+advice}
}
