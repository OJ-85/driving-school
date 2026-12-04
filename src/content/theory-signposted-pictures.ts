import type { TheoryQuestion } from './theory'

export const signpostedPictures: TheoryQuestion[] = [
  {
    id:'kuva-koivula-signposted-koskela-620', kind:'picture',
    scene:{scenarioId:'koivula-signposted-koskela',description:'Sinisessä taulussa Koskelan ja Rantalan vieressä on suora nuoli. Kumpulan nuoli osoittaa oikealle.'},
    prompt:'Olet matkalla Koskelaan. Jatkatko tämän taulun mukaan seuraavasta risteyksestä suoraan?', correct:0,
    explanation:'Koskelan nimen kohdalla oleva nuoli näyttää reitin seuraavassa risteyksessä. Oikealle erkaneva tie vie Kumpulaan.', section:'81 §',
  },
  {
    id:'kuva-koivula-signposted-koskela-1240', kind:'picture',
    scene:{scenarioId:'koivula-signposted-koskela',description:'Kuljettaja katsoo oikealle Järvitieltä erkanevalle kaksisuuntaiselle sivutielle. Sivutien keskiviiva ja molemmat tienreunat näkyvät.'},
    prompt:'Onko oikealle katsominen tässä risteyksessä tarpeen, vaikka oma reitti jatkuu suoraan?', correct:0,
    explanation:'Tarkista myös sivutieltä lähestyvä liikenne. Määränpään suunta ei ratkaise väistämisvelvollisuutta.', section:'4 ja 24 §',
  },
  {
    id:'kuva-koivula-signposted-koskela-2280', kind:'picture',
    scene:{scenarioId:'koivula-signposted-koskela',description:'Seuraavassa sinisessä taulussa Niemelän nuoli osoittaa suoraan, Koskelan vasemmalle ja Rantalan oikealle.'},
    prompt:'Voitko jatkaa tästäkin risteyksestä suoraan, jos tarkoituksesi on yhä seurata opasteita Koskelaan?', correct:1,
    explanation:'Tämä taulu koskee uutta risteystä. Nyt suora tie vie Niemelään ja Koskelan reitti erkanee vasemmalle.', section:'81 §',
  },
  {
    id:'kuva-koivula-signposted-koskela-2962', kind:'picture',
    scene:{scenarioId:'koivula-signposted-koskela',description:'Järvitien risteys on edessä ja mittaristossa näkyy vasemman suuntamerkin nuoli. Vastaantulijoiden kaista jää keskiviivan toiselle puolelle.'},
    prompt:'Saatko vasenta suuntamerkkiä näyttäessäsi ryhmittyä jo ennen käännöstä kokonaan vastaantulijoiden kaistalle?', correct:1,
    explanation:'Kaksisuuntaisella tiellä vasemmalle kääntyvä ryhmittyy hyvissä ajoin keskiviivan oikealle puolelle. Suuntamerkki kertoo aikeesta muille.', section:'21 ja 48 §',
  },
  {
    id:'kuva-koivula-signposted-koskela-3052', kind:'picture',
    scene:{scenarioId:'koivula-signposted-koskela',description:'Näkymä on kääntynyt vasemmalle. Koskelaan johtavan tien keskiviiva näkyy vielä viistossa ja vasen suuntamerkki on käytössä.'},
    prompt:'Pitääkö vasemman suuntamerkin näkyä vielä kuvan vaiheessa, kun auto on vasta kääntymässä uudelle tielle?', correct:0,
    explanation:'Suuntamerkin on kestettävä kääntymisen ajan, jotta muut näkevät, mihin auto on menossa.', section:'48 §',
  },
  {
    id:'kuva-koivula-signposted-koskela-3260', kind:'picture',
    scene:{scenarioId:'koivula-signposted-koskela',description:'Sijaintitiedossa lukee Koskelantie. Käännöksen jälkeen katkoviiva jää auton vasemmalle puolelle ja ajorata jatkuu edessä.'},
    prompt:'Onko auto kuvan perusteella omalle ajosuunnalle tarkoitetulla puolella Koskelantietä?', correct:0,
    explanation:'Kaksisuuntaisen tien keskiviiva jää vasemmalle. Vasemman käännöksen jälkeen auto jatkaa uuden tien oikealla puoliskolla.', section:'19 ja 22 §',
  },
  {
    id:'kuva-koivula-signposted-rantala-665', kind:'picture',
    scene:{scenarioId:'koivula-signposted-rantala',description:'Oikealla on sininen taulu. Rantalan kohdalla nuoli osoittaa suoraan ja Kumpulan kohdalla oikealle. Oma tie jatkuu taulun ohi.'},
    prompt:'Osoittaako Kumpulan oikealle suuntautuva nuoli paikkaa, jossa Rantalaan ajavan pitää jo näyttää oikeaa vilkkua?', correct:1,
    explanation:'Seuraa oman määränpääsi nuolta. Rantalan reitti jatkuu tästä risteyksestä suoraan. Oikea suuntamerkki antaisi muille väärän käsityksen aikeestasi.', section:'48 ja 81 §',
  },
  {
    id:'kuva-koivula-signposted-rantala-2320', kind:'picture',
    scene:{scenarioId:'koivula-signposted-rantala',description:'Sinisen suunnistustaulun riveillä lukee Niemelä, Koskela ja Rantala. Rantalan kohdalla on oikealle osoittava nuoli.'},
    prompt:'Tarkoittaako Rantalan nuoli, että käännös tehdään heti taulun kohdalta tien pientareen yli?', correct:1,
    explanation:'Suunnistustaulu antaa ennakkotiedon risteyksestä. Valmistaudu käännökseen ja seuraa Rantalan suuntaan johtavaa tietä risteyksessä.', section:'81 §',
  },
  {
    id:'kuva-koivula-signposted-rantala-2908', kind:'picture',
    scene:{scenarioId:'koivula-signposted-rantala',description:'Suoraan jatkuvan Järvitien oikealla puolella aukeaa liittymä. Mittaristossa näkyy oikean suuntamerkin nuoli.'},
    prompt:'Rantalan reitti erkanee tässä oikealle. Onko oikea paikka valmistautua käännökseen ajoradan oikeassa reunassa?', correct:0,
    explanation:'Ryhmittyminen oikealle tehdään hyvissä ajoin. Varmista samalla, että oikealla on tilaa ja kääntyminen on turvallista.', section:'21 §',
  },
  {
    id:'kuva-koivula-signposted-rantala-2988', kind:'picture',
    scene:{scenarioId:'koivula-signposted-rantala',description:'Näkymä kääntyy oikealle Rantalaan johtavalle kaksisuuntaiselle tielle. Oikea suuntamerkki näkyy yhä mittaristossa.'},
    prompt:'Onko tässä oikealle käännyttäessä syytä tehdä niin laaja kaari, että auto käy uuden tien vastaantulijoiden kaistalla?', correct:1,
    explanation:'Ohjaa oikealle kääntyessä mahdollisimman lähelle uuden ajoradan oikeaa reunaa. Näin vastaantulijoille jää heidän oma kaistansa.', section:'22 §',
  },
  {
    id:'kuva-koivula-signposted-rantala-3180', kind:'picture',
    scene:{scenarioId:'koivula-signposted-rantala',description:'Sijaintitiedossa lukee Rantalantie. Auto on suoristunut käännöksen jälkeen. Mittarissa näkyy 17 km/h ja rajoituksena 60 km/h.'},
    prompt:'Velvoittaako Rantalantien 60 km/h:n rajoitus kiihdyttämään heti käännöksen jälkeen tähän nopeuteen?', correct:1,
    explanation:'Rajoitus asettaa enimmäisnopeuden. Kiihdytä vasta, kun ajolinja, näkyvyys ja muut olosuhteet sallivat sen.', section:'5 §',
  },
]
