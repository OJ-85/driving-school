import type { LessonLanguage } from './lesson-translations'

export function theoryPictureFile(id:string, language:LessonLanguage, exists:(name:string)=>boolean) {
  const translated = id+'-'+language+'.webp'
  return exists(translated) ? translated : id+'.webp'
}
