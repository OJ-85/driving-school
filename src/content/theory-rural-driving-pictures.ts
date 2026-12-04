import type { TheoryQuestion } from './theory'
import ruralTour from './rural-tour.json'

const villageApproach = {
  id:'kuva-harjuntie-ennakoiva-1960',
  description:'Oikealla edessä on 40 km/h -merkki. Mittari näyttää 37 km/h, ja mittariston rajoitustieto on vielä 60.',
}

const alongside = {
  id:'kuva-koivula-overtaking-pass-980',
  description:'Sinisen auton kylki täyttää oikean reunan. Katkoviiva erottaa rinnakkain kulkevat ajoneuvot.',
}

const returning = {
  id:'kuva-koivula-overtaking-pass-1470',
  description:'Kojelaudassa on oikea suuntamerkki. Katkoviiva on vielä auton oikealla puolella. Etunäkymässä ei ole ajoneuvoa.',
}

const firstMeeting = {
  id:'kuva-koivula-overtaking-meet-225',
  description:'Punainen auto kohtaa sinut vasemmalla heti kaksoissulkuviivan toisella puolella. Sininen auto jatkaa edessä oikealla.',
}

const slowing = {
  id:'kuva-peltotie-sudden-stop-300',
  description:'Mittari näyttää 23 km/h. Sininen auto on edessä omalla kaistalla, ja punainen auto lähestyy sulkuviivan toisella puolella.',
}

export const ruralDrivingPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-harjuntie-ennakoiva-12', kind:'picture', scene:{scenarioId:'harjuntie-ennakoiva',
      description:'Suora tie kulkee talojen välissä. Edessä ei näy ajoneuvoja. Mittarissa on 51 km/h ja rajoitusnäytössä 60.'},
    prompt:'Onko sinun kiihdytettävä tässä 60 kilometriin tunnissa vain siksi, että tie on vapaa?', correct:1,
    explanation:'60 km/h on enimmäisnopeus. Voit pitää tasaisen, olosuhteisiin sopivan vauhdin ja seurata kylää lähestyessäsi tien reunoja.', section:'5 ja 9 §',
    reading:ruralTour.scenarios.economy.economy.reading,
  },
  {
    id:'kuva-harjuntie-ennakoiva-1470', kind:'picture', scene:{scenarioId:'harjuntie-ennakoiva',
      description:'Tien molemmin puolin näkyy taloja. Oikealla on kaukana pyöreä merkki. Mittari näyttää 41 km/h ja rajoitusnäyttö 60.'},
    prompt:'Kannattaako sinun lukea oikean reunan lähestyvä merkki ennen kuin päätät nostaa vauhtia?', correct:0,
    explanation:'Kaukaa erottuva merkki antaa aikaa valmistautua muutokseen. Pidä vauhti hallinnassa, kunnes näet, mitä merkki osoittaa.', section:'4 ja 5 §',
    reading:ruralTour.scenarios.economy.economy.reading,
  },
  {
    id:villageApproach.id, kind:'picture', scene:{scenarioId:'harjuntie-ennakoiva',
      description:villageApproach.description},
    prompt:'Onko kuvan nopeus jo riittävän alhainen edessä alkavan nopeusrajoituksen kannalta?', correct:0,
    explanation:'Mittarin 37 km/h alittaa uuden 40 km/h rajoituksen. Pidä nopeus sopivana myös merkin kohdalla ja kylän läpi ajaessasi.', section:'9 § ja liite 3.3, C32',
    reading:ruralTour.scenarios.economy.economy.reading,
  },
  {
    id:'kuva-harjuntie-ennakoiva-2020', kind:'picture', scene:{scenarioId:'harjuntie-ennakoiva',
      description:'Sijaintinäytössä lukee Kylätie. Rajoitusnäytössä on 40 ja nopeusmittarissa 38 km/h. Tienvarsimerkki ei enää näy edessä.'},
    comparison:{primaryLabel:'Merkin jälkeen',referenceLabel:'Ennen merkkiä',reference:villageApproach},
    prompt:'Saako Kylätiellä palata 60 kilometriin tunnissa, koska 40-merkki ei enää näy tuulilasin läpi?', correct:1,
    explanation:'Rajoitus alkoi merkin kohdalla ja jatkuu Kylätiellä. Tasainen 38 km/h jää rajoituksen alle.', section:'9 § ja liite 3.3, C32',
    reading:ruralTour.scenarios.economy.economy.reading,
  },
  {
    id:'kuva-koivula-overtaking-pass-275', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:'Punainen auto näkyy vasemmassa sivupeilissä ja taustapeilin vasemmassa reunassa. Sininen auto on edessä omalla kaistalla.'},
    prompt:'Riittääkö punaisen auton näkyminen peileissä yksin varmistamaan, että vasemmalle voi siirtyä?', correct:1,
    explanation:'Tarkista myös vasen katve, takaa lähestyvä liikenne, vapaa osuus edessä ja paluutila. Yksi peilihavainto ei kata koko ohitusta.', section:'32 ja 35 §',
  },
  {
    id:'kuva-koivula-overtaking-pass-325', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:'Mittaristossa näkyy vasen suuntamerkki. Oma auto on vielä katkoviivan oikealla puolella, ja edellä näkyy sininen auto.'},
    prompt:'Kertooko kuvan vasen suuntamerkki muille aikomuksesta siirtyä ohittamaan?', correct:0,
    explanation:'Suuntamerkki ilmoittaa aiotusta sivusiirtymästä. Varmista ennen siirtymistä, että tie on vapaa ja että voit palata turvallisesti.', section:'32, 35 ja 48 §',
  },
  {
    id:'kuva-koivula-overtaking-pass-455', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:'Katkoviiva kulkee oman auton oikealla puolella. Edellä ajava on oikealla kaistalla. Nopeusmittari näyttää 66 ja rajoitusnäyttö 80 km/h.'},
    prompt:'Saako vastaantulijoiden kaistaa käyttäessäsi hetkeksi ylittää kuvan 80 km/h rajoituksen, jotta pääsisit nopeammin takaisin oikealle?', correct:1,
    explanation:'Sama nopeusrajoitus koskee myös ohittavaa autoa. Aloita ohitus vain, jos tila riittää koko ohitukseen sallitulla nopeudella.', section:'9 ja 32 §',
  },
  {
    id:'kuva-koivula-overtaking-pass-850', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:'Oma auto etenee katkoviivan vasemmalla puolella. Sininen auto näkyy yhä edessä oikealla. Mittarissa on 77 km/h.'},
    prompt:'Onko ohitus jo niin pitkällä, että voisit siirtyä takaisin sinisen auton eteen?', correct:1,
    explanation:'Sininen auto näkyy vielä edessä. Palaa sen eteen vasta, kun olet kokonaan ohittanut sen ja väli riittää turvalliseen paluuseen.', section:'33 ja 35 §',
  },
  {
    id:alongside.id, kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:alongside.description},
    prompt:'Pitääkö sinun säilyttää turvallinen sivuttaisväli myös nyt, kun sininen auto on rinnallasi?', correct:0,
    explanation:'Pidä oma ajolinja vakaana ja jätä ohitettavaan turvallinen väli. Oikealle ohjaaminen tässä kohdassa veisi tilaa rinnalla kulkevalta.', section:'33 §',
  },
  {
    id:'kuva-koivula-overtaking-pass-1020', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:'Sininen auto on poistunut tuulilasin oikeasta reunasta. Oma auto kulkee yhä katkoviivan vasemmalla puolella.'},
    comparison:{primaryLabel:'Auto poissa etunäkymästä',referenceLabel:'Auto rinnalla',reference:alongside},
    prompt:'Todistaako auton katoaminen etunäkymästä, että voit jo palata sen eteen?', correct:1,
    explanation:'Ohitettava voi olla vielä katveessa tai lähellä takakulmaa. Tarkista sen sijainti ja riittävä väli peileistä ennen paluuta.', section:'33 ja 35 §',
  },
  {
    id:'kuva-koivula-overtaking-pass-1431', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:'Oikea sivupeili on suurennettu. Sininen auto näkyy siinä pienenä takana. Edessä katkoviiva on edelleen oman auton oikealla puolella.'},
    prompt:'Auttaako suurennetun peilin havainto arvioimaan paluuväliä paremmin kuin pelkkä tyhjä tuulilasinäkymä?', correct:0,
    explanation:'Peilistä näet ohitetun auton sijainnin takana. Varmista myös oikea katve ja välin riittävyys ennen kaistalle palaamista.', section:'33 ja 35 §',
  },
  {
    id:returning.id, kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:returning.description},
    prompt:'Onko oikealle paluu jo valmis pelkästään siksi, että oikea suuntamerkki näkyy mittaristossa?', correct:1,
    explanation:'Merkki kertoo aikomuksesta. Auton sijainti suhteessa katkoviivaan kertoo, että kaistanvaihto on vielä kesken.', section:'35 ja 48 §',
  },
  {
    id:'kuva-koivula-overtaking-pass-1570', kind:'picture', scene:{scenarioId:'koivula-overtaking-pass',
      description:'Katkoviiva jää nyt oman auton vasemmalle puolelle. Mittarissa on 78 km/h ja edessä on vapaa oikea kaista.'},
    comparison:{primaryLabel:'Omalla kaistalla',referenceLabel:'Paluun alussa',reference:returning},
    prompt:'Osoittaako katkoviivan sijainnin muutos, että olet palannut omalle ajokaistallesi?', correct:0,
    explanation:'Ennen paluuta katkoviiva oli oikealla, nyt se on vasemmalla. Jatka oikealla kaistalla ja seuraa myös liikennettä takana.', section:'19 ja 35 §',
  },
  {
    id:'kuva-koivula-overtaking-meet-32', kind:'picture', scene:{scenarioId:'koivula-overtaking-meet',
      description:'Oikealla on 80 km/h -merkki. Ajosuuntien välissä näkyy kaksi yhtenäistä viivaa. Edellä kulkee hitaampi auto.'},
    prompt:'Saako 80 km/h -merkin kohdalla ylittää kaksoissulkuviivan hitaamman auton ohittamiseksi?', correct:1,
    explanation:'Nopeusrajoitus ja sulkuviiva koskevat eri asioita. Pysy viivan oikealla puolella ja sovita vauhti edellä ajavan mukaan.', section:'9 § ja liite 4.1, K3',
  },
  {
    id:firstMeeting.id, kind:'picture', scene:{scenarioId:'koivula-overtaking-meet',
      description:firstMeeting.description},
    prompt:'Pitääkö sinun jättää punaiselle autolle tilaa pitämällä ajolinjasi sulkuviivan oikealla puolella?', correct:0,
    explanation:'Anna vastaan tulevan ajoneuvon kulkea omalla puolellaan. Säilytä samalla väli edellä ajavaan autoon.', section:'20 ja 30 § sekä liite 4.1, K3',
  },
  {
    id:'kuva-koivula-overtaking-meet-250', kind:'picture', scene:{scenarioId:'koivula-overtaking-meet',
      description:'Juuri kohdattu punainen auto näkyy vasemmassa peilissä. Edempänä näkyy toinen ajoneuvo vastakkaisella kaistalla, ja kaksoissulkuviiva jatkuu.'},
    prompt:'Voitko siirtyä sinisen auton ohi nyt, kun punainen auto on jo peilissä?', correct:1,
    explanation:'Kohtaamisen päättyminen ei muuta tiemerkintää. Lisäksi vastakkaisella kaistalla lähestyy toinen ajoneuvo.', section:'32 § ja liite 4.1, K3',
  },
  {
    id:'kuva-koivula-overtaking-meet-420', kind:'picture', scene:{scenarioId:'koivula-overtaking-meet',
      description:'Toinen vastaantulija näkyy edessä vasemmalla ja sininen auto omalla kaistalla. Mittarissa on 45 km/h, rajoitusnäytössä 80.'},
    comparison:{primaryLabel:'Toinen kohtaaminen',referenceLabel:'Ensimmäinen kohtaaminen',reference:firstMeeting},
    prompt:'Voitko pitää edellä ajavan tahdin ja säilyttää välin myös tämän toisen kohtaamisen ajan?', correct:0,
    explanation:'Pidä sellainen väli, että ehdit reagoida edellä ajavan nopeuden muutokseen. Tien enimmäisnopeus ei velvoita kuromaan väliä kiinni.', section:'5, 20 ja 30 §',
  },
  {
    id:'kuva-peltotie-sudden-stop-55', kind:'picture', scene:{scenarioId:'peltotie-sudden-stop',
      description:'Sininen auto kulkee edessä suoralla. Mittari näyttää 49 km/h. Ajosuuntien välissä on kaksoissulkuviiva.'},
    prompt:'Pitääkö sinun jättää siniseen autoon jarrutusvaraa jo ennen kuin sen jarruvalot syttyvät?', correct:0,
    explanation:'Turvaväli antaa aikaa havaita hidastuminen ja pysäyttää oma auto tarvittaessa. Välin pitää riittää ajonopeudessa ja vallitsevalla pidolla.', section:'5 ja 20 §',
  },
  {
    id:slowing.id, kind:'picture', scene:{scenarioId:'peltotie-sudden-stop',
      description:slowing.description},
    prompt:'Olisiko sulkuviivan yli vasemmalle ohjaaminen turvallinen tapa välttää jonon hidastuminen tässä tilanteessa?', correct:1,
    explanation:'Vastaantulija käyttää vasenta kaistaa. Hallitse nopeutta omalla kaistallasi niin, että voit pysähtyä ennen edellä ajavaa.', section:'5, 20 ja 30 § sekä liite 4.1, K3',
  },
  {
    id:'kuva-peltotie-sudden-stop-385', kind:'picture', scene:{scenarioId:'peltotie-sudden-stop',
      description:'Nopeusmittari näyttää nollaa. Siniseen autoon on jäänyt avointa tietä, ja punainen vastaantulija lähestyy omalla kaistallaan.'},
    comparison:{primaryLabel:'Pysähdyksissä',referenceLabel:'Hidastuksen aikana',reference:slowing},
    prompt:'Täytyykö sinun kuroa pysähtyneenä näkyvä väli kiinni ennen kuin punainen vastaantulija saapuu kohdallesi?', correct:1,
    explanation:'Kohtaaminen ei edellytä etenemistä sinisen auton perään. Jätetty väli auttaa myös lähtemään hallitusti, kun liikenne jatkaa matkaa.', section:'5 ja 20 §',
  },
  {
    id:'kuva-peltotie-sudden-stop-545', kind:'picture', scene:{scenarioId:'peltotie-sudden-stop',
      description:'Punainen auto on vasemmalla rinnalla, ja sininen auto näkyy edessä. Mittari näyttää 2 km/h.'},
    prompt:'Voitko lähteä rauhallisesti liikkeelle omalla kaistalla, jos edellä ajava etenee ja väli säilyy?', correct:0,
    explanation:'Sovita lähtö edellä ajavan etenemiseen. Pidä sekä etäisyys siihen että turvallinen tila rinnalla kulkevaan vastaantulijaan.', section:'20 ja 30 §',
  },
  {
    id:'kuva-peltotie-sudden-stop-750', kind:'picture', scene:{scenarioId:'peltotie-sudden-stop',
      description:'Punainen auto on jäänyt taakse. Sininen auto näkyy edelleen omalla kaistalla edessä. Nopeus on noussut 28 kilometriin tunnissa.'},
    prompt:'Onko vastaantulijan sivuuttaminen peruste kiihdyttää suoraan 80 kilometriin tunnissa edellä ajavan tahdista riippumatta?', correct:1,
    explanation:'Seuraa sinisen auton nopeutta ja välin muutosta. Kasvata vauhtia vain sen verran, että ehdit reagoida myös uuteen jarrutukseen.', section:'5 ja 20 §',
  },
]
