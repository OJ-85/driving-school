import { streetName, type kallioTurnBans } from './kallio-route-drive'
import type { LessonLanguage } from './lesson-translations'
import { signName } from './sign-name'

export const turnBanRule={
  severity:'vakava virhe',area:'Liikennetilanteiden ennakointi ja hallinta',
  section:'8 § ja liite 3.3, C18',lawCheckedOn:'2026-12-12',
}
export const turnBanCueDistance=28
export const turnBanText={
  fi:{title:'Käännyit vasemmalle kiellosta huolimatta',tip:'Merkki C18 kieltää vasemmalle kääntymisen tässä risteyksessä. Seuraa reittiä ja käänny oikealle Siltasaarenkadulle.'},
  sv:{title:'Du svängde vänster trots förbudet',tip:'Märke C18 förbjuder vänstersväng i den här korsningen. Följ rutten och sväng höger in på Broholmsgatan.'},
  en:{title:'You made a prohibited left turn',tip:'Sign C18 prohibits a left turn at this junction. Follow the route and turn right onto Siltasaarenkatu.'},
}
export function turnBanLabel(ban:typeof kallioTurnBans[number],language:LessonLanguage) {
  return ban.code+' · '+signName(ban.code,language)+' · '+streetName(ban.from,language)+' → '+streetName(ban.to,language)
}
