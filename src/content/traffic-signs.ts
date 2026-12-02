import names from './traffic-signs.json'

export type SignId = keyof typeof names
export const signNames = names
export const signGroups = {
  A:'Varoitusmerkit', B:'Etuajo-oikeus- ja väistämismerkit', C:'Kielto- ja rajoitusmerkit',
  D:'Määräysmerkit', E:'Sääntömerkit', H:'Lisäkilvet',
} as const
const files = import.meta.glob<string>('../art/signs/*.svg', {eager:true,import:'default',query:'?url'})
export function signUrl(id: SignId) { return files['../art/signs/'+id+'.svg'] }
export const speedSigns: Partial<Record<number,SignId>> = {20:'C32_2',30:'C32_3',40:'C32_4',50:'C32_5'}
