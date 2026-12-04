import type { LessonLanguage } from './lesson-translations'

const files = import.meta.glob<string>('../art/theory/*.webp',{eager:true,import:'default',query:'?url'})
export function theoryPictureUrl(id:string, language:LessonLanguage = 'fi') {
  const path = '../art/theory/'+id
  return files[path+'-'+language+'.webp'] ?? files[path+'.webp']
}
