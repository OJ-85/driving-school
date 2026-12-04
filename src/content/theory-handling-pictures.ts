import type { TheoryQuestion } from './theory'
import { inspectionSource } from './technical-checks'

const preparation = {title:'Traficom · Ajokoeohje, ajoneuvon valmistelu',url:inspectionSource}
const lowSeat = {
  id:'kuva-course-inspection-6',
  description:'Pysäköidyn auton edessä on sininen ruutu, jonka molemmilla puolilla näkyy kartioita. Näkymä on matalasta ajoasennosta. Mittarissa näkyvät P ja 0 km/h.',
}
const parkedMirror = {
  id:'kuva-course-reverse-10',
  description:'Korostetussa taustapeilissä näkyy kartioita ja niiden takana sininen ruutu. Auto seisoo keltaisessa ruudussa, vaihde on P ja nopeus nolla.',
}

export const handlingPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:lowSeat.id, kind:'picture', scene:{scenarioId:'course-inspection',
      description:lowSeat.description},
    prompt:'Riittääkö lähimpien kartioiden näkyminen osoittamaan, että istuimen asento sopii juuri sinulle?', correct:1,
    explanation:'Näkemisen lisäksi sinun on yletyttävä polkimiin ja voitava käyttää ohjauspyörää luontevasti. Kokeile hallintalaitteiden ulottuvuutta auton ollessa paikallaan.', section:'3 §', reading:preparation,
  },
  {
    id:'kuva-course-inspection-28', kind:'picture', scene:{scenarioId:'course-inspection',
      description:'Näkymä on samasta paikasta korotetulta istuimelta. Sinisen ruudun lähin reuna näkyy alempana tuulilasissa. Vaihde on P ja nopeus nolla.'},
    comparison:{primaryLabel:'Korotettu istuin',referenceLabel:'Matala istuin',reference:lowSeat},
    prompt:'Kuvien auto seisoo samassa paikassa. Kannattaako peilien näkymät tarkistaa uudelleen istuimen nostamisen jälkeen?', correct:0,
    explanation:'Istuinta nostettaessa silmien paikka muuttuu. Tarkista jokainen peili siitä ajoasennosta, jota käytät lähtiessäsi liikkeelle.', section:'3 §', reading:preparation,
  },
  {
    id:'kuva-course-inspection-58', kind:'picture', scene:{scenarioId:'course-inspection',
      description:'Vasen sivupeili on suurennettu ja rajattu keltaisella. Siinä näkyy radan vasenta reunaa. Pienessä oikeassa sivupeilissä näkyy rakennus.'},
    prompt:'Osoittaako vasemman sivupeilin tyhjä näkymä, ettei kuljettajan oven vieressä voi olla ketään?', correct:1,
    explanation:'Sivupeilin näkökenttä on rajallinen. Tarkista myös peilin ulkopuolelle jäävä alue ennen kuin lähdet liikkeelle tai avaat oven.', section:'3 ja 41 §', reading:preparation,
  },
  {
    id:'kuva-course-inspection-87', kind:'picture', scene:{scenarioId:'course-inspection',
      description:'Korostettuna on tuulilasin yläreunan taustapeili. Rakennus näkyy peilin oikeassa laidassa. Molemmat sivupeilit näkyvät kuvan alareunassa.'},
    prompt:'Korvaako kuvan taustapeilin tarkistus molempien sivupeilien tarkistamisen?', correct:1,
    explanation:'Taustapeilistä tarkistat näkymän auton taakse. Sivupeileillä täydennät näkymää auton kummallekin puolelle. Tarkista ne erikseen omasta ajoasennostasi.', section:'3 §', reading:preparation,
  },
  {
    id:'kuva-course-inspection-117', kind:'picture', scene:{scenarioId:'course-inspection',
      description:'Oikean sivupeilin keltainen kehys erottuu alhaalla oikealla. Peilissä näkyy rakennuksen sivuseinä. Auton edessä näkyvät edelleen kartiot ja sininen ruutu.'},
    prompt:'Onko oikean peilin näkymä tarkistettava uudelleen, jos istuitkin tarkistuksen ajan sivulle kumartuneena?', correct:0,
    explanation:'Istu takaisin normaaliin ajoasentoosi ja tarkista, mitä siitä näet. Sivulle nojautuminen muuttaa peiliin avautuvaa näkökenttää.', section:'3 §', reading:preparation,
  },
  {
    id:'kuva-course-start-stop-13', kind:'picture', scene:{scenarioId:'course-start-stop',
      description:'Mittarissa näkyvät D ja 0 km/h. Edessä on sininen ruutu ja sen takana keltainen ruutu. Kartioita on reitin molemmilla puolilla.'},
    prompt:'Voitko päätellä pelkästä D-asennosta, että auton edusta ja sivut ovat vapaat liikkeellelähtöön?', correct:1,
    explanation:'D kertoo valitun ajosuunnan. Tarkista auton ympäristö ennen jarrun vapauttamista ja lähde vasta, kun reitillä on tilaa.', section:'3 ja 5 §',
  },
  {
    id:'kuva-course-start-stop-143', kind:'picture', scene:{scenarioId:'course-start-stop',
      description:'Sininen ruutu täyttää näkymän alaosan, mutta pysäytystä varten merkitty keltainen ruutu on vielä kauempana. Nopeus on 10 km/h.'},
    prompt:'Pitääkö sinun seurata myös kauempana olevaa keltaista ruutua, kun ajat kartioiden välistä sen suuntaan?', correct:0,
    explanation:'Katse kauemmas auttaa suuntaamaan auton pysäytysruutuun. Seuraa samalla lähimpien kartioiden sivuvaraa ja säädä nopeutta jäljellä olevan matkan mukaan.', section:'5 §',
  },
  {
    id:'kuva-course-start-stop-310', kind:'picture', scene:{scenarioId:'course-start-stop',
      description:'Sinisen ruudun viivoja näkyy auton sivuilla ja peileissä. Keltainen ruutu on yhä kokonaan edessä. Mittarissa on D ja 9 km/h.'},
    prompt:'Onko auto jo tehtävän keltaisessa pysäytysruudussa, kun siniset viivat näkyvät sivupeileissä?', correct:1,
    explanation:'Peileissä näkyvät siniset viivat kuuluvat aikaisempaan ruutuun. Tunnista pysäytysruutu edestä ja arvioi oma sijaintisi sen reunojen mukaan.', section:'5 §',
  },
  {
    id:'kuva-course-start-stop-490', kind:'picture', scene:{scenarioId:'course-start-stop',
      description:'Keltaisen ruudun lähin poikkiviiva on vielä kokonaan edessä. Mittari näyttää 9 km/h, ja sininen ruutu näkyy jo taustapeilissä.'},
    prompt:'Jos pysähdyt ennen edessä olevaa poikkiviivaa, onko koko auto keltaisen ruudun sisällä?', correct:1,
    explanation:'Lähin poikkiviiva on ruudun alkureuna. Etene hallitusti niin pitkälle, että myös auton takaosa mahtuu ruutuun, ja jätä tilaa pysähtyä ennen vastakkaista reunaa.', section:'5 §',
  },
  {
    id:'kuva-course-start-stop-635', kind:'picture', scene:{scenarioId:'course-start-stop',
      description:'Keltaiset sivuviivat kulkevat nyt keulan molemmin puolin. Ruudun keskellä oleva keltainen merkintä on lähellä, ja mittarissa näkyy yhä 9 km/h.'},
    prompt:'Onko nopeusmittarin mukaan vielä jarrutettava, jotta saat auton pysähtymään ruutuun?', correct:0,
    explanation:'Auto liikkuu edelleen, vaikka ruudun viivat ovat jo ympärillä. Annostele jarrua niin, että auto pysähtyy hallitusti kokonaan ruudun sisään.', section:'5 §',
  },
  {
    id:'kuva-course-steering-175', kind:'picture', scene:{scenarioId:'course-steering',
      description:'Kaksi lähintä kartiota muodostavat portin, jonka väliin ajolinja johtaa. Toinen portti ja keltainen ruutu näkyvät kauempana. Nopeus on 9 km/h.'},
    prompt:'Riittääkö, että kuljettajan istuin mahtuu näkyvien kartioiden väliin, kun valitset ajolinjan porttiin?', correct:1,
    explanation:'Jätä tilaa auton koko leveydelle molemmin puolin. Katso kartioiden väliin ja sovita ohjaus niin, että myös kyljet mahtuvat portista.', section:'5 §',
  },
  {
    id:'kuva-course-steering-480', kind:'picture', scene:{scenarioId:'course-steering',
      description:'Edessä on seuraava kartiopari. Keltainen ruutu näkyy sen takana vasemmalla. Aiemman portin kartioita näkyy taustapeilissä.'},
    prompt:'Voitko oikaista suoraan keltaista ruutua kohti ja jättää edessä olevan kartioportin sivuun tässä harjoituksessa?', correct:1,
    explanation:'Tehtävän reitti kulkee vielä edessä olevasta portista. Aja kartioiden välistä ja suunnittele samalla paluu kohti ruutua.', section:'5 §',
  },
  {
    id:'kuva-course-steering-660', kind:'picture', scene:{scenarioId:'course-steering',
      description:'Keltainen ruutu näkyy etuvasemmalla. Sen lähin poikkiviiva on kuvassa vinossa auton kulkusuuntaan nähden. Nopeus on 8 km/h.'},
    prompt:'Kannattaako ruutuun tuloa vielä suoristaa ennen pysähtymistä?', correct:0,
    explanation:'Suuntaa auto ruudun pitkien sivujen mukaisesti pienillä ohjausliikkeillä. Tarkkaile molempia reunoja, jotta koko auto mahtuu ruutuun.', section:'5 §',
  },
  {
    id:'kuva-course-steering-810', kind:'picture', scene:{scenarioId:'course-steering',
      description:'Keltaisen ruudun sivut avautuvat melko tasaisesti auton kummallekin puolelle. Kartioportti näkyy taustapeilissä ja nopeusmittari näyttää 9 km/h.'},
    prompt:'Onko kartioportin jääminen taakse riittävä peruste kiihdyttää, kun ruudun pääty lähestyy?', correct:1,
    explanation:'Harjoitus päättyy pysähtymiseen. Kun portti on takana, varaa jäljellä oleva tila auton suoristamiseen ja jarrutukseen.', section:'5 §',
  },
  {
    id:parkedMirror.id, kind:'picture', scene:{scenarioId:'course-reverse',
      description:parkedMirror.description},
    prompt:'Näkyykö tavoiteruutu tässä tilanteessa taustapeilin kautta auton takana?', correct:0,
    explanation:'Peilin siniset viivat osoittavat peruutuksen kohteen. Tarkista myös auton lähiympäristö ja sivujen katveet ennen suunnan muuttamista.', section:'34 §',
  },
  {
    id:'kuva-course-reverse-36', kind:'picture', scene:{scenarioId:'course-reverse',
      description:'Kuljettaja katsoo oikean olan yli auton seistessä P-asennossa. Lähellä näkyy kartio sekä keltaisen ruudun kulma, kauempana sininen ruutu.'},
    prompt:'Täydentääkö kuvan olkatarkistus taustapeilistä saatua tietoa ennen peruutuksen aloittamista?', correct:0,
    explanation:'Olan yli näet myös takaviistoon auton vierelle. Yhdistä tämä havainto peilien näkymiin ja varmista, että reitti on vapaa.', section:'34 §',
  },
  {
    id:'kuva-course-reverse-65', kind:'picture', scene:{scenarioId:'course-reverse',
      description:'Mittaristossa on R ja 0 km/h. Edessä näkyvät keltaisen ruudun pääty ja rakennus, taustapeilissä sininen ruutu auton takana.'},
    prompt:'Kertooko kuvan R-kirjain, että auto on jo liikkeessä?', correct:1,
    explanation:'R kertoo valitun peruutusvaihteen. Nopeusmittari näyttää vielä nollaa, joten voit varmistaa vapaan tilan ennen liikkeellelähtöä.', section:'34 §',
  },
  {
    id:'kuva-course-reverse-208', kind:'picture', scene:{scenarioId:'course-reverse',
      description:'Mittarissa näkyvät R ja 6 km/h. Keltaisen ruudun pääty ja kaksi kartiota näkyvät tuulilasin läpi auton edessä. Sininen ruutu näkyy taustapeilissä.'},
    prompt:'Olisiko turvallista jatkaa tässä pelkästään tarkkailemalla tuulilasin läpi näkyvää keltaista ruutua?', correct:1,
    explanation:'Auto liikkuu vastakkaiseen suuntaan. Seuraa takana olevaa reittiä ja tarkkaile myös sivuja, jotta voit pysähtyä, jos tila muuttuu.', section:'34 §',
  },
  {
    id:'kuva-course-reverse-405', kind:'picture', scene:{scenarioId:'course-reverse',
      description:'Oikean olan yli näkyy sinisen ruudun kulma ja sen vieressä kartio. Auto peruuttaa 6 km/h. Ruudun kauempi sivu jää osittain kuvan ulkopuolelle.'},
    prompt:'Pitääkö peruutus keskeyttää, jos et enää pysty arvioimaan auton sivun etäisyyttä ruudun vieressä olevaan kartioon?', correct:0,
    explanation:'Pysähdy ja tarkista sijainti uudelleen. Jatka vasta, kun tiedät, että auto mahtuu etenemään taaksepäin osumatta esteeseen.', section:'34 §',
  },
  {
    id:'kuva-course-reverse-572', kind:'picture', scene:{scenarioId:'course-reverse',
      description:'Korostetussa taustapeilissä sinisen ruudun reunat ja kartiot näkyvät lähellä. Tuulilasin läpi näkyy keltainen ruutu. Mittarissa on R ja 5 km/h.'},
    comparison:{primaryLabel:'Peruutuksen aikana',referenceLabel:'Ennen peruutusta',reference:parkedMirror},
    prompt:'Onko auto lähestynyt sinistä ruutua verrattuna kuvaan, jossa se seisoo P-asennossa?', correct:0,
    explanation:'Kohderuutu täyttää nyt suuremman osan samasta taustapeilistä. Seuraa jäljellä olevaa tilaa ja vähennä vauhtia pysäytystä varten.', section:'34 §',
  },
  {
    id:'kuva-course-reverse-705', kind:'picture', scene:{scenarioId:'course-reverse',
      description:'Keltaiseen ruutuun jää etäisyyttä auton edessä. Sinisiä viivoja näkyy sivupeileissä. Mittari näyttää nopeutta 0 km/h, mutta valitsin on edelleen R-asennossa.'},
    prompt:'Voitko jättää tämän auton pelkän peruutusvaihteen varaan sillä perusteella, että mittari näyttää nollaa?', correct:1,
    explanation:'Paikallaan olo ei vielä varmista auton pysymistä paikallaan. Pidä käyttöjarru painettuna, valitse pysäköintiasento ja varmista auto seisontajarrulla ennen poistumista.', section:'41 §',
  },
]
