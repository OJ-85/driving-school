import names from './traffic-signs.json'

export type SignId = keyof typeof names
export const signNames = names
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
