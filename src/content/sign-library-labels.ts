/** Sign library labels, kept apart from the sign cards so the start screen can name the button without loading them. */
import { signGroups } from './traffic-signs'
export const libraryText = {
  fi: {
    find:'Tunnista merkki nimen perusteella', pickImage:'Mikä merkki vastaa nimeä?', chosen:'Valitsit',
    title:'Liikennemerkit', close:'Sulje', group:'Merkkiryhmä', all:'Kaikki merkit', search:'Hae tunnuksella tai nimellä', empty:'Haulla ei löytynyt merkkejä.',
    start:'Harjoittele merkkejä', choose:'Valitse yksi vastaus', question:'Mitä liikennemerkki tarkoittaa?', guide:'Mitä tämä opastusmerkki kertoo?',
    submit:'Tarkista vastaus', next:'Seuraava merkki', result:'Näytä kierroksen tulos', summary:'Kierroksen tulos', again:'Uusi kierros', repeat:'Kertaa väärin vastatut', back:'Palaa merkkiluetteloon',
    progress:(n:number,total:number) => 'Tunnistettu ' + n + '/' + total + ' merkkiä', counter:'Merkki', correct:'Oikein. ', answer:'Oikea vastaus on ', score:'oikein',
    storage:'Edistymistä ei voitu tallentaa tai lukea selaimesta.', credit:'Merkkikuvat: Väylävirasto · CC0.', annex:'liite', source:'Tieliikennelain liite 3',
    groups:signGroups,
  },
  sv: {
    find:'Hitta märket utifrån namnet', pickImage:'Vilket märke motsvarar namnet?', chosen:'Du valde',
    title:'Vägmärken', close:'Stäng', group:'Märkesgrupp', all:'Alla märken', search:'Sök på kod eller namn', empty:'Inga märken matchar sökningen.',
    start:'Öva på märkena', choose:'Välj ett svar', question:'Vad betyder vägmärket?', guide:'Vad visar informationsmärket?',
    submit:'Kontrollera svaret', next:'Nästa märke', result:'Visa resultatet', summary:'Omgångens resultat', again:'Ny omgång', repeat:'Öva igen på missade märken', back:'Tillbaka till märkeslistan',
    progress:(n:number,total:number) => 'Igenkända märken: ' + n + '/' + total, counter:'Märke', correct:'Rätt. ', answer:'Rätt svar är ', score:'rätt',
    storage:'Framstegen kunde inte sparas eller läsas i webbläsaren.', credit:'Märkesbilder: Trafikledsverket · CC0.', annex:'bilaga', source:'Bilaga 3 till vägtrafiklagen',
    groups:{A:'Varningsmärken', B:'Märken som anger förkörsrätt och väjningsplikt', C:'Förbuds- och begränsningsmärken', D:'Påbudsmärken', E:'Regleringsmärken', F:'Informationsmärken', G:'Informationsmärken för serviceanläggningar', H:'Tilläggsskyltar', I:'Övriga märken avsedda för reglering av trafiken'},
  },
  en: {
    find:'Find the sign by name', pickImage:'Which sign matches this name?', chosen:'You chose',
    title:'Traffic signs', close:'Close', group:'Sign group', all:'All signs', search:'Search by code or name', empty:'No matching signs.',
    start:'Practise these signs', choose:'Choose one answer', question:'What does this traffic sign mean?', guide:'What does this direction sign tell you?',
    submit:'Check answer', next:'Next sign', result:'Show round result', summary:'Round result', again:'New round', repeat:'Retry missed signs', back:'Back to sign list',
    progress:(n:number,total:number) => 'Signs recognised: ' + n + '/' + total, counter:'Sign', correct:'Correct. ', answer:'The correct answer is ', score:'correct',
    storage:'Progress could not be saved or read in this browser.', credit:'Sign images: Finnish Transport Infrastructure Agency · CC0.', annex:'Annex', source:'Road Traffic Act, Annex 3 (in Finnish)',
    groups:{A:'Warning signs', B:'Priority and give-way signs', C:'Prohibitions and restrictions', D:'Mandatory signs', E:'Regulatory signs', F:'Direction signs', G:'Service information signs', H:'Supplementary plates', I:'Other traffic control signs'},
  },
}
