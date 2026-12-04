import type { LessonLanguage } from './lesson-translations'

export const hazardPlayerText = {
  fi:{
    title:'Riskiklipit', select:'Valitse liikennetilanne', seek:'Tarkastele klippiä', leave:'Palaa harjoitusvalintaan',
    instructions:'Katso tilannetta kuljettajan paikalta. Ilmoita, kun näet vaaran kehittyvän.', first:'Ensimmäinen painallus tallentuu.',
    complete:'Suoritettu', progress:'Ajoissa havaitut tilanteet', retry:'Harjoittele uudelleen', reload:'Yritä latausta uudelleen',
    start:'Käynnistä klippi', mark:'Havaitsin vaaran', resume:'Jatka klippiä', pause:'Tauko', loading:'Ladataan klippiä…',
    duration:'Kesto', unavailable:'Klipin avaaminen epäonnistui.', playing:'Klippi käynnissä', marked:'Havainto kirjattu', paused:'Klippi tauolla',
    timely:'Havaitsit vaaran ajoissa', early:'Havainto ennen vaaran kehittymistä', earlyCue:'Havainto ennen pyydettyä hetkeä', late:'Havainto tuli myöhään', missed:'Havainto jäi tekemättä',
    cue:'Havaintohetki', onset:'Vaaran alku', response:'Oma havainto', showCue:'Näytä havaintohetki', showOnset:'Näytä vaaran alku', showResponse:'Näytä oma havainto',
    storage:'Edistymistä ei voitu tallentaa tai lukea selaimesta.', canvas:'Riskiklipin ohjaamonäkymä', theoryCanvas:'Teoriakysymyksen liikennetilanne',
  },
  sv:{
    title:'Riskklipp', select:'Välj trafiksituation', seek:'Granska klippet', leave:'Tillbaka till övningarna',
    instructions:'Följ situationen från förarplatsen. Markera när du ser en fara utvecklas.', first:'Den första markeringen sparas.',
    complete:'Genomfört', progress:'Situationer upptäckta i tid', retry:'Öva igen', reload:'Försök ladda igen',
    start:'Starta klippet', mark:'Jag har upptäckt faran', resume:'Fortsätt klippet', pause:'Pausa', loading:'Laddar klippet…',
    duration:'Längd', unavailable:'Klippet kunde inte öppnas.', playing:'Klippet spelas upp', marked:'Observation registrerad', paused:'Klippet är pausat',
    timely:'Du upptäckte faran i tid', early:'Du markerade innan faran utvecklades', earlyCue:'Du markerade före det efterfrågade ögonblicket', late:'Du upptäckte faran för sent', missed:'Ingen observation registrerades',
    cue:'Efterfrågat ögonblick', onset:'Faran uppstår', response:'Din markering', showCue:'Visa det efterfrågade ögonblicket', showOnset:'Visa när faran uppstår', showResponse:'Visa din markering',
    storage:'Framstegen kunde inte sparas eller läsas i webbläsaren.', canvas:'Riskklipp från förarplatsen', theoryCanvas:'Teorifrågans trafiksituation',
  },
  en:{
    title:'Hazard clips', select:'Choose a traffic situation', seek:'Review the clip', leave:'Back to exercises',
    instructions:'Watch from the driver’s seat. Mark the moment you see a hazard developing.', first:'Your first response is recorded.',
    complete:'Completed', progress:'Hazards spotted in time', retry:'Practise again', reload:'Retry loading',
    start:'Start clip', mark:'Hazard spotted', resume:'Resume clip', pause:'Pause', loading:'Loading clip…',
    duration:'Duration', unavailable:'The clip could not be opened.', playing:'Clip playing', marked:'Response recorded', paused:'Clip paused',
    timely:'You spotted the hazard in time', early:'You responded before the hazard developed', earlyCue:'You responded before the requested moment', late:'You spotted the hazard too late', missed:'No response recorded',
    cue:'Requested moment', onset:'Hazard onset', response:'Your response', showCue:'Show requested moment', showOnset:'Show hazard onset', showResponse:'Show your response',
    storage:'Progress could not be saved or read in this browser.', canvas:'Driver’s view in the hazard clip', theoryCanvas:'Traffic situation for the theory question',
  },
} as const

interface ClipTranslation {title:string, cue:string, explanation:string, section:string}

export const hazardClipTranslations:Partial<Record<string,Record<Exclude<LessonLanguage,'fi'>,ClipTranslation>>> = {
  'metsatie-hirvi-1':{
    sv:{title:'Älg på vägrenen på Metsätie', cue:'Håll uppsikt över den högra vägrenen. Markera när älgen börjar röra sig mot körbanan.',
      explanation:'Älgen gick ut på vägen från höger vägren. Föraren bromsade och stannade före den plats där älgen korsade vägen. I skymningen behöver du kunna stanna inom den sträcka du ser.',section:'5 §'},
    en:{title:'Moose on the verge on Metsätie', cue:'Watch the right verge. Mark the moment the moose starts to move towards the carriageway.',
      explanation:'The moose stepped onto the road from the right verge. The driver braked and stopped before the crossing point. At dusk, choose a speed that allows you to stop within the distance you can see.',section:'section 5'},
  },
  'metsatie-peura':{
    sv:{title:'Hjort vid mittlinjen på Metsätie', cue:'Följ hjorten som kommer från vänster. Markera när mitten av djurets kropp når vägens mittlinje.',
      explanation:'Hjorten kom från vänster in på förarens körfält. Föraren hade redan stannat och väntade tills hjorten hade passerat framför bilen.',section:'5 §'},
    en:{title:'Deer crossing the centre line on Metsätie', cue:'Watch the deer approaching from the left. Mark the moment the middle of its body reaches the centre line.',
      explanation:'The deer crossed from the left into the driver’s lane. The driver had already stopped and waited until the deer was clear of the car’s path.',section:'section 5'},
  },
  'metsatie-poro':{
    sv:{title:'Ren börjar gå i körfältet', cue:'En ren står framför dig i ditt körfält. Markera när den börjar gå åt vänster.',
      explanation:'Renen var redan ett hinder i körfältet. Föraren började bromsa innan renen tog sitt första steg och väntade tills den lämnat bilens färdväg.',section:'5 §'},
    en:{title:'Reindeer starting to move in your lane', cue:'A reindeer is standing in your lane ahead. Mark the moment it starts walking to the left.',
      explanation:'The reindeer was already an obstacle in the lane. The driver started braking before it took its first step and waited until it had moved clear of the car’s path.',section:'section 5'},
  },
}
