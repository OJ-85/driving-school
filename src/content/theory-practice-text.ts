import { theoryEntryText } from './theory-entry-text'
export const theoryPracticeText = {
  fi:{
    timedClip:'Harjoittele havaintohetkeä tässä klipissä',
    title:theoryEntryText.fi.practice, resume:'Jatka teoriaharjoitusta', review:'Välikertaus', done:'Tämän päivän kysymykset on tehty',
    due:(count:number)=>`Kerrattavissa nyt: ${count} kpl.`, scheduled:(date:string)=>`Seuraava välikertaus ${date}.`, reviewed:'Välikertaus suoritettu.',
    check:'Tarkista vastaus', correct:'Oikein. ', correction:'Oikea vastaus on: ', drive:'Avaa ajoharjoitus', result:'Näytä kierroksen tulos',
    summary:'Kierroksen tulos', retry:'Kertaa väärin vastatut', again:'Uusi kierros', storage:'Edistymistä ei voitu tallentaa tai lukea selaimesta.',
  },
  sv:{
    timedClip:'Öva på att markera faran i det här klippet',
    title:theoryEntryText.sv.practice, resume:'Fortsätt teoriövningen', review:'Repetition', done:'Du har gjort dagens frågor',
    due:(count:number)=>`Frågor att repetera nu: ${count}.`, scheduled:(date:string)=>`Nästa repetition: ${date}.`, reviewed:'Repetitionen är klar.',
    check:'Kontrollera svaret', correct:'Rätt. ', correction:'Rätt svar är: ', drive:'Öppna körövningen', result:'Visa omgångens resultat',
    summary:'Omgångens resultat', retry:'Öva igen på missade frågor', again:'Ny omgång', storage:'Framstegen kunde inte sparas eller läsas i webbläsaren.',
  },
  en:{
    timedClip:'Practise spotting the hazard in this clip',
    title:theoryEntryText.en.practice, resume:'Resume theory practice', review:'Spaced review', done:'You have completed today’s questions',
    due:(count:number)=>`Questions due for review: ${count}.`, scheduled:(date:string)=>`Next review: ${date}.`, reviewed:'Review complete.',
    check:'Check answer', correct:'Correct. ', correction:'The correct answer is: ', drive:'Open driving exercise', result:'Show round result',
    summary:'Round result', retry:'Retry missed questions', again:'New round', storage:'Progress could not be saved or read in this browser.',
  },
} as const
