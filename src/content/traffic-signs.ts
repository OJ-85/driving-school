import names from './traffic-signs.json'
import translations from './traffic-sign-translations.json'
import type { LessonLanguage } from './lesson-translations'

export type SignId = keyof typeof names
export type TranslatedSignGroup<Group extends keyof typeof signGroups> = Record<
  Extract<SignId, `${Group}${string}`>,
  Record<Exclude<LessonLanguage, 'fi'>, readonly [alt: string, explanation: string]>
>
export const signNames = names
export { signName } from './sign-name'
function normalise(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}
const searchIndex = (Object.keys(names) as SignId[]).map(id => ({
  id, code: id.toLowerCase().split('_')[0],
  words: normalise([id, names[id], translations[id].sv, translations[id].en].join(' ')),
  numbers: new Set(names[id].match(/\d+/g)),
}))
export function findSigns(group: string, query: string) {
  const tokens = normalise(query.trim()).replace(/\b([a-i])\s+(?=\d)/g, '$1').split(/\s+/).filter(Boolean)
  return searchIndex.filter(({id, code, words, numbers}) => id.startsWith(group) &&
    tokens.every(token => {
      // H12 includes H12.1 and H12.10, but H12.1 is a single sign.
      if (/^[a-i]\d+(?:\.\d+)?$/.test(token)) return code === token || code.startsWith(token+'.')
      return /^\d+$/.test(token) ? numbers.has(token) : words.includes(token)
    })).map(entry => entry.id)
}
export const signGroups = {
  A:'Varoitusmerkit', B:'Etuajo-oikeus- ja väistämismerkit', C:'Kielto- ja rajoitusmerkit',
  D:'Määräysmerkit', E:'Sääntömerkit', F:'Opastusmerkit', G:'Palvelukohteiden opastusmerkit', H:'Lisäkilvet',
  I:'Muut liikenteenohjaukseen tarkoitetut merkit',
} as const
const files = import.meta.glob<string>('../art/signs/*.{svg,webp}', {eager:true,import:'default',query:'?url'})
export function signUrl(id: SignId) {
  const path = '../art/signs/'+id
  return files[path+'.svg'] ?? files[path+'.webp']
}
export const speedSigns: Partial<Record<number,SignId>> = {20:'C32_2',30:'C32_3',40:'C32_4',50:'C32_5',60:'C32',70:'C32_6',80:'C32_7',100:'C32_8',120:'C32_9'}
