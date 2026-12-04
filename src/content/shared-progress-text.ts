export const sharingText = {
  fi: {
    heading: 'Jaa edistyminen opettajalle',
    help: 'Linkin saaja näkee tallennettujen ajojen määrän, osa-alueiden viimeisimmät arvosanat ja toistuvat havainnot. Linkki näyttää tilanteen luontihetkellä. Myöhemmistä ajoista voit luoda uuden linkin.',
    create: 'Luo lukulinkki', preparing: 'Luodaan lukulinkkiä…', label: 'Opettajan lukulinkki', copy: 'Kopioi linkki',
    preview: 'Avaa opettajan näkymä uudessa välilehdessä', ready: 'Lukulinkki on valmis.', copied: 'Linkki kopioitu.',
    manual: 'Kopioi valittu linkki selaimen kopiointitoiminnolla.',
  },
  sv: {
    heading: 'Dela framstegen med läraren',
    help: 'Mottagaren ser antalet sparade körningar, de senaste vitsorden per delområde och återkommande observationer. Länken visar hur det såg ut när den skapades. Du kan skapa en ny länk efter fler körningar.',
    create: 'Skapa läslänk', preparing: 'Skapar läslänken…', label: 'Lärarens läslänk', copy: 'Kopiera länken',
    preview: 'Öppna lärarvyn i en ny flik', ready: 'Läslänken är klar.', copied: 'Länken har kopierats.',
    manual: 'Kopiera den markerade länken med webbläsarens kopieringsfunktion.',
  },
  en: {
    heading: 'Share progress with your instructor',
    help: 'The recipient can see the number of saved drives, recent grades for each assessment area and recurring observations. The link shows your progress when you create it. You can create a new link after more drives.',
    create: 'Create read-only link', preparing: 'Creating link…', label: 'Read-only link for your instructor', copy: 'Copy link',
    preview: 'Open instructor view in a new tab', ready: 'Your link is ready.', copied: 'Link copied.',
    manual: 'Use your browser’s copy command to copy the selected link.',
  },
}

export const sharedReportText = {
  fi: {
    heading: 'Oppilaan edistyminen', view: 'Opettajan näkymä', language: 'Raportin kieli',
    invalid: 'Lukulinkki on puutteellinen tai sitä ei tunnistettu. Pyydä oppilaalta uusi linkki.',
    status: (date:string,n:number) => `Jaettu tilanne ${date}. Tallennettuja ajoja yhteensä ${n}.`,
    grades: 'Arviot osa-alueittain', history: 'Viisi viimeisintä arviota kustakin osa-alueesta, vanhin ensin.',
    columns: ['Osa-alue','Arvosanat (1–5)','Keskiarvo'], none: 'Ei arvioita', observations: 'Toistuvat havainnot',
    oneDrive: 'Toistumisen arviointiin tarvitaan vähintään kaksi ajoa.', window: (n:number) => `Ajoja tarkastelussa · ${n} viimeisintä.`,
    included: 'Mukana enintään viisi useimmin toistunutta havaintoa.', noRepeat: 'Sama havainto ei toistunut eri ajoissa.',
    frequency: (n:number,total:number) => `${n}/${total} ajossa`,
  },
  sv: {
    heading: 'Elevens framsteg', view: 'Lärarvy', language: 'Rapportens språk',
    invalid: 'Länken är ofullständig eller kunde inte läsas. Be eleven om en ny länk.',
    status: (date:string,n:number) => `Sammanställning från ${date}. Sparade körningar · ${n}.`,
    grades: 'Vitsord per delområde', history: 'De fem senaste vitsorden i varje delområde, med det äldsta först.',
    columns: ['Delområde','Vitsord (1–5)','Medeltal'], none: 'Inga vitsord', observations: 'Återkommande observationer',
    oneDrive: 'Det behövs minst två körningar för att kunna se om en observation återkommer.', window: (n:number) => `De ${n} senaste körningarna ingår.`,
    included: 'Här visas upp till fem av de vanligaste återkommande observationerna.', noRepeat: 'Ingen observation återkom i flera körningar.',
    frequency: (n:number,total:number) => `i ${n} av ${total} körningar`,
  },
  en: {
    heading: 'Learner progress', view: 'Instructor view', language: 'Report language',
    invalid: 'This link is incomplete or could not be read. Ask the learner for a new link.',
    status: (date:string,n:number) => `Shared on ${date}. Total saved drives · ${n}.`,
    grades: 'Grades by assessment area', history: 'The five most recent grades for each area, oldest first.',
    columns: ['Assessment area','Grades (1–5)','Average'], none: 'No grades', observations: 'Recurring observations',
    oneDrive: 'At least two drives are needed to identify recurring observations.', window: (n:number) => `Based on the ${n} most recent drives.`,
    included: 'Up to five of the most frequent recurring observations are shown.', noRepeat: 'No observation occurred in more than one drive.',
    frequency: (n:number,total:number) => `in ${n} of ${total} drives`,
  },
}
