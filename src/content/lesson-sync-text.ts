export const lessonSyncText = {
  fi:{
    title:'Oppituntien ja riskiklippien synkronointi', help:'Luo tili tai käytä toisen laitteesi tilikoodia. Synkronointi yhdistää suoritettujen oppituntitehtävien merkinnät, ohitetut tunnit ja ajoissa havaitut riskiklipit. Ajohistoria, uusinnat ja teoriatiedot säilyvät laitteella.',
    secret:'Tallenna tilikoodi itsellesi. Koodilla voi lukea ja muuttaa tilin tietoja sekä poistaa tilin. Syötä koodi uudelleen sivun lataamisen jälkeen.',
    code:'Tilikoodi', create:'Luo synkronointitili', merge:'Synkronoi edistyminen', remove:'Poista synkronointitili…', show:'Näytä koodi', hide:'Piilota koodi',
    created:'Tili luotu. Tallenna koodi ja valitse Synkronoi edistyminen.', done:(lessons:number,clips:number)=>`Synkronoitu. Oppituntimerkintöjä ${lessons}, suoritettuja riskiklippejä ${clips}.`,
    lessonsOnly:(n:number)=>`Oppituntimerkintöjä synkronoitu ${n}. Palvelin tukee vain oppitunteja.`,
    confirm:'Poistetaanko synkronointitili ja sen oppitunti- ja riskiklippimerkinnät palvelimelta? Laitteille tallennetut merkinnät säilyvät.', deleted:'Synkronointitili poistettu.',
    invalid:'Tarkista tilikoodi. Tiliä ei löytynyt.', failed:'Synkronointi epäonnistui. Tarkista yhteys ja yritä uudelleen.', local:'Palvelin vastaanotti merkinnät, mutta tallennus tälle laitteelle epäonnistui. Yritä synkronointia uudelleen.',
  },
  sv:{
    title:'Synkronisera lektioner och riskklipp', help:'Skapa ett konto eller använd kontokoden från din andra enhet. Synkroniseringen slår ihop avklarade lektionsuppgifter, överhoppade lektioner och riskklipp där du upptäckt faran i tid. Körhistorik, repriser och teoridata sparas på enheten.',
    secret:'Spara kontokoden för eget bruk. Den som har koden kan läsa och ändra kontots uppgifter och radera kontot. Ange koden igen när sidan har laddats om.',
    code:'Kontokod', create:'Skapa synkroniseringskonto', merge:'Synkronisera framsteg', remove:'Radera synkroniseringskontot…', show:'Visa kod', hide:'Dölj kod',
    created:'Kontot har skapats. Spara koden och välj Synkronisera framsteg.', done:(lessons:number,clips:number)=>`Synkroniserat. Lektionsmarkeringar ${lessons}, avklarade riskklipp ${clips}.`,
    lessonsOnly:(n:number)=>`Synkroniserade lektionsmarkeringar ${n}. Servern stöder endast lektioner.`,
    confirm:'Radera synkroniseringskontot och dess lektions- och riskklippsmarkeringar från servern? Markeringar på enheterna sparas.', deleted:'Synkroniseringskontot har raderats.',
    invalid:'Kontrollera kontokoden. Kontot hittades inte.', failed:'Synkroniseringen misslyckades. Kontrollera anslutningen och försök igen.', local:'Servern tog emot markeringarna, men de kunde inte sparas på enheten. Försök synkronisera igen.',
  },
  en:{
    title:'Sync lessons and hazard clips', help:'Create an account or enter the account code from your other device. Sync merges completed lesson tasks, skipped lessons and clips where you spotted the hazard in time. Driving history, replays and theory records stay on each device.',
    secret:'Save your account code privately. Anyone with the code can read or change the account and delete it. Enter it again after reloading the page.',
    code:'Account code', create:'Create sync account', merge:'Sync progress', remove:'Delete sync account…', show:'Show code', hide:'Hide code',
    created:'Account created. Save your code and select Sync progress.', done:(lessons:number,clips:number)=>`Lesson marks synced: ${lessons}. Completed hazard clips synced: ${clips}.`,
    lessonsOnly:(n:number)=>`Lesson marks synced: ${n}. This server supports lessons only.`,
    confirm:'Delete the sync account and its lesson and hazard clip progress from the server? Progress saved on each device will be kept.', deleted:'Sync account deleted.',
    invalid:'Check the account code. The account could not be found.', failed:'Could not sync. Check your connection and try again.', local:'The server received your progress, but this device could not save it. Try syncing again.',
  },
} as const
