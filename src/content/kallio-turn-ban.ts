import { streetName, type kallioTurnBans } from './kallio-route-drive'
import type { LessonLanguage } from './lesson-translations'
import { signName } from './sign-name'
import { ruleReviewDates } from './law-reviews'

export const turnBanRule={
  severity:'vakava virhe',area:'Liikennetilanteiden ennakointi ja hallinta',
  section:'8 § ja liite 3.3, C18',lawCheckedOn:ruleReviewDates.get('kallio.turnBan'),
}
export const turnBanCueDistance=28
export const turnBanText={
  fi:{title:'Käännyit vasemmalle kiellosta huolimatta',rule:'Merkki C18 kieltää vasemmalle kääntymisen tässä risteyksessä.',
    straight:'Jatka suoraan Neljättä linjaa.',right:'Seuraa reittiä ja käänny oikealle Siltasaarenkadulle.'},
  sv:{title:'Du svängde vänster trots förbudet',rule:'Märke C18 förbjuder vänstersväng i den här korsningen.',
    straight:'Fortsätt rakt fram på Fjärde Linjen.',right:'Följ rutten och sväng höger in på Broholmsgatan.'},
  en:{title:'You made a prohibited left turn',rule:'Sign C18 prohibits a left turn at this junction.',
    straight:'Continue straight on Neljäs linja.',right:'Follow the route and turn right onto Siltasaarenkatu.'},
}
export function turnBanLabel(ban:typeof kallioTurnBans[number],language:LessonLanguage) {
  return ban.code+' · '+signName(ban.code,language)+' · '+streetName(ban.from,language)+' → '+streetName(ban.to,language)
}
