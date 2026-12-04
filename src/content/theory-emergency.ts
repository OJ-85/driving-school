import type { TheoryQuestion } from './theory'

const drive = {
  driveId:'koivula-emergency-crossing',
  driveGoal:'Paikanna ambulanssi ja anna sen ylittää Koivukatu joutumatta jarruttamaan.',
}
const behind = {
  driveId:'koivula-emergency-behind',
  driveGoal:'Paikanna takaa tuleva ambulanssi peilistä ja tee sille tilaa turvallisella kaistanvaihdolla.',
}
const reading = {
  title:'Liikenneturva · Hälytysajoneuvon kohtaaminen',
  url:'https://www.liikenneturva.fi/ajankohtaista/hatavilkun-kaytto/',
}

export const emergencyQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    ...drive, kind:'text', id:'halytys-vasemmalta', section:'10 §',
    prompt:'Lähestyt tasa-arvoista risteystä. Vasemmalta tulee ambulanssi sinivalot ja sireeni päällä. Kumpi odottaa?',
    choices:['Minä odotan niin, että ambulanssi pääsee esteettä läpi.','Ambulanssi odottaa, koska tulen sen oikealta puolelta.','Ensin risteyksen reunaan saapuva kuljettaja saa mennä ensin.'],
    correct:0, explanation:'Hälytysääntä ja sinivaloja käyttävälle ajoneuvolle annetaan esteetön kulku siitä riippumatta, kummalta puolelta se tulee.',
  },
  {
    ...drive, kind:'text', id:'halytys-suunta', section:'4 ja 10 §',
    prompt:'Kuulet sireenin talojen välistä, mutta et näe hälytysajoneuvoa. Olet tulossa risteykseen. Mitä teet ensin?',
    choices:['Päätän äänen voimakkuudesta, että ajoneuvo ajaa takanani.','Ajan risteyksen keskelle saadakseni paremman näkyvyyden.','Hidastan, tarkistan peilit ja sivukadut ja pidän risteyksen vapaana.'],
    correct:2, explanation:'Sireeni kertoo lähestyvästä ajoneuvosta. Varaa aikaa suunnan ja ajoreitin selvittämiseen ennen kuin ajat mahdolliselle risteävälle reitille.',
  },
  {
    ...drive, kind:'text', id:'halytys-vihrea', section:'10 ja 184 §',
    prompt:'Sinulle palaa vihreä valo. Poikkikadulla lähestyvä paloauto käyttää sinivaloja ja sireeniä, vaikka sen tulosuunnassa palaa punainen. Miten toimit?',
    choices:['Ylitän risteyksen, sillä punainen takaa paloauton pysähtymisen.','Jätän risteyksen vapaaksi ja annan paloauton kulkea.','Ajan vihreällä poikittaisen kaistan reunaan ja odotan siinä.'],
    correct:1, explanation:'Pelastustehtävä voi edellyttää punaisen valon ohittamista erityistä varovaisuutta noudattaen. Oma vihreä valosi ei poista velvollisuutta antaa hälytysajoneuvolle tilaa.',
  },
  {
    ...behind, kind:'text', id:'halytys-suuntamerkki', section:'10 ja 48 §', reading,
    prompt:'Ambulanssi lähestyy takaasi hälytysajossa. Voit tehdä sille tilaa kääntymällä turvallisesti oikealle sivutielle. Miten kerrot aikeestasi?',
    choices:['Näytän oikeaa suuntamerkkiä hyvissä ajoin.','Pidän molemmat vilkut päällä koko käännöksen ajan.','Näytän vasenta suuntamerkkiä ohituskehotuksena.'],
    correct:0, explanation:'Oikea suuntamerkki kertoo takana ajavalle, minne olet siirtymässä. Tarkista ennen käännöstä myös oikealla liikkuvat.',
  },
  {
    ...behind, kind:'text', id:'halytys-hatavaroitus', section:'51 §', reading,
    prompt:'Ajat jonossa. Takaa lähestyy hälytysajoneuvo ja jono hidastuu yllättäen. Saatko varoittaa välittömästä vaarasta hätävilkuilla autosi vielä liikkuessa?',
    choices:['Vain jos moottori sammuu.','Saan, kun varoitan muita tienkäyttäjiä välittömästä vaarasta.','Vasta sitten, kun auto on täysin pysähtynyt.'],
    correct:1, explanation:'Myös liikkuvan auton hätävilkkuja saa käyttää välittömästä vaarasta varoittamiseen. Pidä samalla riittävä väli edellä ajavaan.',
  },
  {
    ...drive, kind:'text', id:'halytys-ryhma', section:'4 ja 10 §',
    prompt:'Olet antanut sinivaloja ja sireeniä käyttävälle poliisiautolle tilaa. Kuulet toisen sireenin samasta suunnasta. Milloin lähdet taas liikkeelle?',
    choices:['Heti ensimmäisen auton perässä, kun väli on vielä vapaa.','Aina tasan viisi sekuntia ensimmäisen auton jälkeen.','Kun olen tarkistanut myös seuraavan ajoneuvon suunnan ja voin lähteä turvallisesti.'],
    correct:2, explanation:'Samalle tehtävälle voi tulla useita ajoneuvoja. Arvioi seuraavankin ajoneuvon reitti ennen kuin siirryt takaisin liikenteeseen.',
  },
  {
    ...behind, kind:'text', id:'halytys-pysahdyspaikka', section:'5 ja 10 §', reading,
    prompt:'Näet peilissä hälytysajossa olevan ambulanssin. Jarrutus juuri nyt jättäisi autosi keskelle kapeaa alikulkua. Edessä on vapaata tilaa. Miten teet tilaa?',
    choices:['Sovitan nopeuden ja siirryn ennakoitavasti sivuun kohdassa, jossa ohittamiseen jää tilaa.','Pysähdyn heti alikulun kapeimpaan kohtaan.','Kiihdytän, kunnes ambulanssi ei enää näy peilissä.'],
    correct:0, explanation:'Valitse paikka, jossa ambulanssin reitti jää avoimeksi. Äkillinen jarrutus voi vaarantaa takana tulevat ja pysähtyminen kavennukseen voi tukkia tien.',
  },
  {
    ...drive, kind:'text', id:'halytys-suojatie', section:'3, 10 ja 27 §',
    prompt:'Olet tekemässä tilaa hälytysajossa olevalle ambulanssille. Sivukadun suojatietä ylittää lapsi. Miten sovitat väistösi tilanteeseen?',
    choices:['Ohjaan lapsen edestä, jotta ambulanssi pääsee heti ohi.','Jätän lapselle esteettömän kulun ja teen ambulanssille tilaa turvallisesti.','Soitan äänimerkkiä ja oletan lapsen pysähtyvän.'],
    correct:1, explanation:'Muiden tienkäyttäjien turvallisuus on otettava huomioon myös väistössä. Pidä suojatiellä oleva lapsi näkyvissä ja jätä hänelle tilaa.',
  },
]
