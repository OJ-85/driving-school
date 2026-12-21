import { theoryEntryText } from './theory-entry-text'
export const theoryPracticeText = {
  fi:{
    reviewTitle:theoryEntryText.fi.review,reviewNow:'Kertaa päivän kysymyksiä',mixed:'Aloita tavallinen teoriaharjoitus',
    noDue:'Ei kerrattavaa juuri nyt',empty:'Väärin vastatut teoriakysymykset tulevat tänne kerrattaviksi seuraavana päivänä.',
    driveUnavailable:'3D-näkymä ei käynnistynyt. Voit jatkaa teoriaa ja kokeilla ajoharjoitusta myöhemmin WebGL 2:ta tukevassa selaimessa.',
    timedClip:'Harjoittele havaintohetkeä tässä klipissä',
    title:theoryEntryText.fi.practice, resume:'Jatka teoriaharjoitusta', review:'Välikertaus', done:'Tämän päivän kysymykset on tehty',
    due:(count:number)=>`Kerrattavissa nyt: ${count} kpl.`, scheduled:(date:string)=>`Seuraava välikertaus ${date}.`, reviewed:'Välikertaus suoritettu.',
    check:'Tarkista vastaus', correct:'Oikein. ', correction:'Oikea vastaus on: ', drive:'Avaa ajoharjoitus', result:'Näytä kierroksen tulos',
    summary:'Kierroksen tulos', retry:'Kertaa väärin vastatut', again:'Uusi kierros', storage:'Edistymistä ei voitu tallentaa tai lukea selaimesta.',
  },
  sv:{
    reviewTitle:theoryEntryText.sv.review,reviewNow:'Repetera dagens frågor',mixed:'Starta en vanlig teoriövning',
    noDue:'Inga frågor att repetera just nu',empty:'Frågor du svarar fel på visas här för repetition nästa dag.',
    driveUnavailable:'3D-vyn kunde inte öppnas. Du kan fortsätta med teorin och prova körövningen senare i en webbläsare med stöd för WebGL 2.',
    timedClip:'Öva på att markera faran i det här klippet',
    title:theoryEntryText.sv.practice, resume:'Fortsätt teoriövningen', review:'Repetition', done:'Du har gjort dagens frågor',
    due:(count:number)=>`Frågor att repetera nu: ${count}.`, scheduled:(date:string)=>`Nästa repetition: ${date}.`, reviewed:'Repetitionen är klar.',
    check:'Kontrollera svaret', correct:'Rätt. ', correction:'Rätt svar är: ', drive:'Öppna körövningen', result:'Visa omgångens resultat',
    summary:'Omgångens resultat', retry:'Öva igen på missade frågor', again:'Ny omgång', storage:'Framstegen kunde inte sparas eller läsas i webbläsaren.',
  },
  en:{
    reviewTitle:theoryEntryText.en.review,reviewNow:'Review due questions',mixed:'Start mixed practice',
    noDue:'No questions due right now',empty:'Questions you answer incorrectly will appear here for review the next day.',
    driveUnavailable:'The 3D view could not start. You can continue with theory and try the drive later in a browser that supports WebGL 2.',
    timedClip:'Practise spotting the hazard in this clip',
    title:theoryEntryText.en.practice, resume:'Resume theory practice', review:'Spaced review', done:'You have completed today’s questions',
    due:(count:number)=>`Questions due for review: ${count}.`, scheduled:(date:string)=>`Next review: ${date}.`, reviewed:'Review complete.',
    check:'Check answer', correct:'Correct. ', correction:'The correct answer is: ', drive:'Open driving exercise', result:'Show round result',
    summary:'Round result', retry:'Retry missed questions', again:'New round', storage:'Progress could not be saved or read in this browser.',
  },
} as const
