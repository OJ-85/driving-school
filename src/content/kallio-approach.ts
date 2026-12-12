import block from '../../data/osm/kallio-church-approach-v1.json'
import type { LessonLanguage } from './lesson-translations'

export {block as kallioBlock}
export const kallioId = 'helsinki-kallio-v1-church-approach'
export const approachWidth = 7
export const stopZone = {start:56,end:68}
let length = 0
export const approachSegments = block.centerline.slice(1).map(([x,z],i) => {
  const [fromX,fromZ] = block.centerline[i]
  const size = Math.hypot(x-fromX,z-fromZ)
  const dx = (x-fromX)/size, dz = (z-fromZ)/size
  const segment = {x:fromX,z:fromZ,dx,dz,length:size,start:length,heading:Math.atan2(dx,-dz)}
  length += size
  return segment
})
export function approachPoint(at:number, right:number) {
  const seg = approachSegments.find(s=>at <= s.start+s.length) ?? approachSegments[approachSegments.length-1]
  return {x:seg.x+seg.dx*(at-seg.start)-seg.dz*right,z:seg.z+seg.dz*(at-seg.start)+seg.dx*right,heading:seg.heading}
}
export const approachKerbs = approachSegments.flatMap(s=>[-1,1].map(side=>({
  x:s.x+s.dx*s.length/2-s.dz*side*(approachWidth/2+0.12),
  z:s.z+s.dz*s.length/2+s.dx*side*(approachWidth/2+0.12),
  heading:s.heading,width:0.24,length:s.length+0.25,
})))
export function streetPosition(point:{x:number,z:number}) {
  let distance = Infinity, at = 0, right = 0, heading = 0
  for (const s of approachSegments) {
    const x = point.x-s.x, z = point.z-s.z
    const along = Math.max(0,Math.min(s.length,x*s.dx+z*s.dz))
    const gap = Math.hypot(x-s.dx*along,z-s.dz*along)
    if (gap < distance) {
      distance = gap; at = s.start+along; right = z*s.dx-x*s.dz; heading = s.heading
    }
  }
  return {at,right,heading}
}
export const kallioText = {
  fi:{title:'Pysähdy Kallion kirkon kohdalla',brief:'Aja Itäistä Papinkatua oikealla kaistalla ja pysähdy vihreään harjoitusruutuun. Nopeusrajoitus on 30 km/h.',street:'Itäinen Papinkatu',scene:'Itäinen Papinkatu Kallion kirkon vieressä',goal:'Pysähdy vihreään ruutuun',finish:'Pysähdyit ruutuun',kerb:'Osuma reunakiveen',miss:'Pysähdysruutu jäi saavuttamatta',speed:'Nopeus ylitti 30 km/h',tip:'Seuraa tien reunaa ja hidasta ennen ruutua.',review:'Vertaa auton sijaintia reunakiveen ja pysähdysruutuun.'},
  sv:{title:'Stanna vid Berghälls kyrka',brief:'Kör längs Östra Prästgatan i höger körfält och stanna i den gröna övningsrutan. Hastighetsgränsen är 30 km/h.',street:'Östra Prästgatan',scene:'Östra Prästgatan vid Berghälls kyrka',goal:'Stanna i den gröna rutan',finish:'Du stannade i rutan',kerb:'Kontakt med kantstenen',miss:'Du missade stopprutan',speed:'Hastigheten översteg 30 km/h',tip:'Följ vägkanten och sakta ner före rutan.',review:'Jämför bilens läge med kantstenen och stopprutan.'},
  en:{title:'Stop beside Kallio Church',brief:'Follow the right lane on Itäinen Papinkatu and stop in the green practice bay. The speed limit is 30 km/h.',street:'Itäinen Papinkatu',scene:'Itäinen Papinkatu beside Kallio Church',goal:'Stop in the green bay',finish:'You stopped in the bay',kerb:'Contact with the kerb',miss:'You missed the stopping bay',speed:'Speed exceeded 30 km/h',tip:'Follow the kerb and slow down before the bay.',review:'Compare your car’s position with the kerb and the stopping bay.'},
}
export function kallioLesson(language:LessonLanguage = 'fi') {
  const t = kallioText[language]
  return {...t,id:kallioId,kind:'Käsittelyharjoitus',area:language==='sv' ? 'Helsingfors' : 'Helsinki',place:t.street,finished:t.finish,collision:t.kerb,other:''}
}
