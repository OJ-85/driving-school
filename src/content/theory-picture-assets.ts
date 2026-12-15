import type { LessonLanguage } from './lesson-translations'
import { theoryPictureFile } from './theory-picture-file'

const files = import.meta.glob<string>('../art/theory/*.webp',{eager:true,import:'default',query:'?url'})
export function theoryPictureUrl(id:string, language:LessonLanguage = 'fi') {
  const file = theoryPictureFile(id,language,name => '../art/theory/'+name in files)
  return files['../art/theory/'+file]
}
