import type { TheoryQuestion } from './theory'

const departure = {driveId:'koivula-bus-departure', driveGoal:'Tarkkaile pysäkillä olevan bussin vilkkua ja tee tilaa sen lähtiessä liikkeelle.'}
const arrival = {driveId:'koivula-bus-arrival', driveGoal:'Seuraa pysäkille kääntyvän bussin perää ja jätä sille riittävästi tilaa.'}
const lane = {driveId:'koivula-bus-lane', driveGoal:'Tunnista bussikaistan alku ja loppu sekä tarkista viereinen liikenne ennen kaistanvaihtoa.'}
const tram = {driveId:'koivula-tram-crossing', driveGoal:'Arvioi raitiovaunun tarvitsema tila ja pidä sen kulkureitti vapaana.'}
const clear = {driveId:'koivula-railway-clear', driveGoal:'Sovita nopeus näkyvyyteen ja tarkista radan molemmat suunnat ennen ylitystä.'}
const train = {driveId:'koivula-railway-train', driveGoal:'Pysähdy turvallisesti ennen rataa ja tarkista ylityspaikka uudelleen junan jälkeen.'}

export const publicTransportQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...departure, id:'joukkoliikenne-kuusikymmenta', section:'26 §',
    prompt:'Tiellä on 60 km/h:n rajoitus. Lähestyt pysäkkiä sen viereisellä kaistalla, kun bussi näyttää vasenta vilkkua lähteäkseen. Mitä teet?',
    choices:[
      'Jatkan ennallaan, sillä velvollisuus väistää päättyy 50 km/h:n rajoitukseen.',
      'Teen bussille tilaa ja pysähdyn tarvittaessa.',
      'Väistän vasta, kun bussin keula on oman kaistani keskellä.',
    ],
    correct:1, explanation:'Myös tasan 60 km/h kuuluu pysäkiltä lähtevän bussin väistämissäännön piiriin. Lähtöaikeen osoittava vilkku antaa aikaa hidastaa.',
  },
  {
    kind:'text', ...departure, id:'joukkoliikenne-rajoitus', section:'4, 26 ja 35 §',
    prompt:'Pysäkki on 80 km/h:n tiellä. Ajat ruuhkan takia 40 km/h, kun bussi vilkuttaa pysäkiltä vasemmalle. Mikä ratkaisee erityisen väistämissäännön soveltumisen?',
    choices:[
      'Bussin nopeus sen lähtiessä liikkeelle.',
      'Oma hetkellinen ajonopeuteni.',
      'Tien nopeusrajoitus. Enintään 60 km/h:n teitä koskeva sääntö ei tässä sovellu.',
    ],
    correct:2, explanation:'Ratkaisevaa on tiellä sallittu nopeus. Bussin on varmistettava siirtymisen turvallisuus, ja sinun on silti varauduttava sen liikkeeseen.',
  },
  {
    kind:'text', ...departure, id:'joukkoliikenne-pyorakaista', section:'26 §',
    prompt:'Pysäkin vieressä kulkee pyöräkaista ja ajat heti sen vasemmalla puolella. Rajoitus on 50 km/h. Bussi vilkuttaa lähteäkseen pysäkiltä. Kenelle annat tilaa?',
    choices:[
      'Pysäkiltä lähtevälle bussille, vaikka pyöräkaista erottaa meidät.',
      'Vain pyöräkaistalla ajaville, sillä bussi ei ole kaistani vieressä.',
      'Bussille ainoastaan silloin, kun pyöräkaistalla on jo pyöräilijä.',
    ],
    correct:0, explanation:'Kun pysäkin vieressä on pyöräkaista, väistämisvelvollisuus ulottuu myös sitä seuraavalle ajokaistalle.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-pera', section:'20 §',
    prompt:'Edellä ajavan bussin keula on jo pysäkkisyvennyksessä. Sen perä on yhä edessäsi ja sen nopeus laskee. Minkä perusteella päätät, milloin voit ajaa bussin ohi?',
    choices:[
      'Voin ajaa ohi heti oikean vilkun syttyessä.',
      'Voin ajaa ohi, kun pysäkkimerkki jää bussin keulan taakse.',
      'Seuraan bussin takaosaa ja odotan, että voin sivuuttaa sen turvalliselta etäisyydeltä.',
    ],
    correct:2, explanation:'Seuraa bussin takaosaa. Pitkä ajoneuvo tarvitsee tilaa käännöksen loppuun asti, ja hidastaminen säilyttää välin.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-koroke', section:'liite 3.5, E6',
    prompt:'Etsit pysäköintipaikkaa. Pysäkkikorokkeen pää ulottuu 15 metrin päähän pysäkkimerkistä. Saatko jättää henkilöauton korokkeen kohdalle siihen päähän?',
    choices:[
      'Saan, koska merkkiin on yli 12 metriä.',
      'En, sillä pysäköintikielto kattaa pysäkkikorokkeen kohdan.',
      'Saan bussien vuorovälin ajaksi.',
    ],
    correct:1, explanation:'Korokkeellisella pysäkillä ratkaisee korokkeen sijainti. Sen kohdalle pysäköity auto vaikeuttaisi bussin pääsyä matkustajien viereen.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-pysakkimerkki', section:'liite 3.5, E6',
    prompt:'Pysäkillä ei ole koroketta eikä pysäkkialuetta rajaavaa tiemerkintää. Suunnittelet pysäköiväsi kymmenen metriä pysäkkimerkin jälkeen. Miten toimit?',
    choices:[
      'Etsin paikan vähintään 12 metrin päästä merkistä ja tarkistan myös muut pysäköintirajoitukset.',
      'Pysäköin, koska ohitin jo pysäkkimerkin.',
      'Pysäköin, koska alueen rajaa ei ole maalattu tiehen.',
    ],
    correct:0, explanation:'Ilman koroketta ja tiemerkintää henkilöauton pysäköintikielto ulottuu alle 12 metrin päähän merkistä sen molemmin puolin.',
  },
  {
    kind:'text', ...arrival, id:'joukkoliikenne-kyydista', section:'liite 3.5, E6',
    prompt:'Haluat jättää matkustajan pysäkkisyvennykseen. Takana tuleva bussi joutuisi vuoksesi jäämään ajokaistalle odottamaan. Missä jätät matkustajan?',
    choices:[
      'Syvennyksessä, kunhan en sammuta moottoria.',
      'Pysäkkimerkin kohdalla, jos matkustaja on jo avannut turvavyönsä.',
      'Toisessa sallitussa paikassa, jossa poistuminen on turvallista.',
    ],
    correct:2, explanation:'Lyhytkin pysähdys pysäkkialueella edellyttää, että bussiliikenne pääsee kulkemaan esteettä.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-ryhmitys', section:'35 § ja liite 3.5, E9',
    prompt:'Aiot kääntyä seuraavasta risteyksestä oikealle. Oikeassa reunassa kulkee linja-autokaista. Saatko käyttää sitä ryhmittymiseen tavallisella henkilöautolla?',
    choices:[
      'Saan, kun varmistan turvallisen kaistanvaihdon ja käytän kaistaa käännökseen ryhmittymiseen.',
      'Saan vain, jos autossani on matkustajia.',
      'En saa ryhmittyä bussikaistalle edes kääntymistä varten.',
    ],
    correct:0, explanation:'Kääntymiseen ryhmittyminen on sallittu kaikille ajoneuvoille. Peilit, katve ja suuntamerkki kuuluvat myös tälle kaistalle siirtymiseen.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-taksi', section:'liite 3.5, E9',
    prompt:'Bussikaistan merkissä on myös teksti TAXI. Mitä lisämerkintä merkitsee, kun ajat yksityisellä henkilöautolla suoraan?',
    choices:[
      'Voin käyttää kaistaa, jos vien maksutta ystävän asemalle.',
      'Myös taksit voivat käyttää kaistaa. Ystävän kuljettaminen ei anna autolleni samaa oikeutta.',
      'Voin käyttää kaistaa niin kauan kuin yhtään taksia ei näy.',
    ],
    correct:1, explanation:'TAXI laajentaa kaistan käyttöoikeuden takseille. Ratkaisevaa ei ole henkilöauton matkustajamäärä tai matkan päämäärä.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-pyora', section:'liite 3.5, E9',
    prompt:'Tarkistat ajoradan oikeassa reunassa kulkevan bussikaistan ennen kääntymistä. Kenen on sallittua ajaa siellä, vaikkei lisäkilpeä ole?',
    choices:[
      'Vain linja-autonkuljettajan.',
      'Kenen tahansa alle 40 km/h ajavan kuljettajan.',
      'Myös pyöräilijän ja mopoilijan.',
    ],
    correct:2, explanation:'Oikean reunan bussikaistaa saavat käyttää myös polkupyörät ja mopot. Tarkista katve ennen kuin siirryt niiden ajolinjalle.',
  },
  {
    kind:'text', ...lane, id:'joukkoliikenne-pysaytys', section:'37 §',
    prompt:'Matkustaja pyytää jättämään hänet liikkeen kohdalle. Ainoa reunakaista on bussikaista, eikä kohdalla ole pysäkkiä. Mikä on sallittu ratkaisu?',
    choices:[
      'Jätän matkustajan seuraavassa paikassa, jossa pysäyttäminen on sallittu.',
      'Pysähdyn bussikaistalle vain oven avaamisen ajaksi.',
      'Pysähdyn bussikaistalle, jos näen peilistä sen olevan tyhjä.',
    ],
    correct:0, explanation:'Linja-autokaistalle ei saa vapaaehtoisesti pysäyttää henkilöautoa matkustajan jättämistä varten.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-vasemmalta', section:'11 §',
    prompt:'Valo-ohjaamattomassa tasa-arvoisessa risteyksessä vasemmalta lähestyy raitiovaunu. Merkkejä ei ole. Ajolinjanne risteävät. Miten toimit?',
    choices:[
      'Ajan ensin, sillä olen raitiovaunun oikealla puolella.',
      'Jätän raitiovaunulle tilan kulkea risteyksen läpi.',
      'Ajan ensin, jos aion jatkaa suoraan.',
    ],
    correct:1, explanation:'Esteettömän kulun antaminen raitiovaunulle ratkaisee tilanteen. Tavallinen oikealta tulevan ajoneuvon sääntö ei anna tässä autolle etusijaa.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-matkustaja', section:'24 §',
    prompt:'Olet sivuuttamassa pysäkillä seisovaa raitiovaunua autolla oikealta. Matkustajat astuvat vaunusta ajolinjallesi. Miten toimit?',
    choices:[
      'Jatkan kävelyvauhtia matkustajien välistä.',
      'Annan äänimerkin, jotta matkustajat jäävät ovelle.',
      'Odotan ja annan matkustajille esteettömän kulun.',
    ],
    correct:2, explanation:'Raitiovaunusta poistuvien ja siihen nousevien on päästävä kulkemaan vapaasti, kun vaunu sivuutetaan oikealta pysäkin kohdalla.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-vaunun-ohitus', section:'31 §',
    prompt:'Ajat liikkuvan raitiovaunun perässä kaksisuuntaisella kadulla. Kiskot ovat keskellä ja oikealla on tilaa turvalliseen ohitukseen. Kummalta puolelta voit näissä oloissa ohittaa?',
    choices:[
      'Oikealta.',
      'Vain vasemmalta.',
      'Kummalta puolelta tahansa, koska vaunu kulkee kiskoilla.',
    ],
    correct:0, explanation:'Tässä kiskojen sijainti mahdollistaa ohittamisen normaalisti oikealta. Varmista sivutila koko vaunun matkalta.',
  },
  {
    kind:'text', ...tram, id:'joukkoliikenne-kiskovali', section:'37 §',
    prompt:'Olet jättämässä matkustajaa kadun reunaan. Auton pyörät jäisivät kiskojen ulkopuolelle, mutta kori olisi raitiovaunun tiellä. Voitko pysähtyä tähän?',
    choices:[
      'Voin, koska pyörät eivät ole kiskon päällä.',
      'En voi, sillä pysähtyvä auto haittaisi kiskoliikennettä.',
      'Voin, jos matkustaja poistuu jalkakäytävän puolelta.',
    ],
    correct:1, explanation:'Kiskojen kohdalla ratkaisee koko auton sijainti ja vaunun tarvitsema tila. Lyhytkin pysähdys voi tukkia vaunun reitin.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-nakema', section:'11 §',
    prompt:'Puut peittävät näkymän oikealle ennen puomitonta tasoristeystä. Takana tuleva auto pysyy lähellä. Miten valitset lähestymisnopeuden?',
    choices:[
      'Pidän takana tulevan vauhdin kiskoille asti.',
      'Hidastan vasta, jos kuulen junan äänen.',
      'Hidastan ajoissa niin, että voin tarkistaa radan ja pysähtyä ennen sitä.',
    ],
    correct:2, explanation:'Valitse vauhti oman näkemäsi mukaan. Takana ajavan läheisyys tai radan hiljaisuus ei kerro, että ylitys olisi vapaa.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-suojalaitteet', section:'11 §',
    prompt:'Lähestyt tasoristeystä. Puomit ovat täysin ylhäällä ja varoitusvalot ovat pimeinä. Minkä tarkistuksen teet vielä?',
    choices:[
      'Tarkistan radan suunnat ja sen, että pääsen yli yhdellä kertaa.',
      'Tarkistan vain, seuraako takana tuleva auto perässäni.',
      'Tarkistan ainoastaan puomin asennon, koska valot eivät vilku.',
    ],
    correct:0, explanation:'Myös suojalaittein varustettua rataa lähestyttäessä pitää tarkkailla raideliikennettä. Tee havainto ennen kuin sitoudut ylitykseen.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-nouseva-puomi', section:'11 §',
    prompt:'Juna on mennyt ja puomi nousee. Autosi mahtuisi jo puomin alta. Milloin voit lähteä ylittämään rataa?',
    choices:[
      'Heti, kun autoni katto mahtuu puomin alle.',
      'Vasta kun puomi on kokonaan ylhäällä, opasteet sallivat ylityksen ja olen varmistanut radan vapaaksi.',
      'Heti, kun vastaantulija lähtee ylitykseen.',
    ],
    correct:1, explanation:'Myös ylöspäin liikkuva puomi estää ylityksen. Seuraa opasteita ja varmista itse, onko uutta junaa tulossa.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-aanivaroitus', section:'11 §',
    prompt:'Tasoristeyksen varoituskello soi. Et vielä näe junaa. Mitä teet?',
    choices:[
      'Ylitän radan, jos ensimmäinen kisko näyttää vapaalta.',
      'Ajan kiskoille kuuntelemaan, kummalta puolelta juna lähestyy.',
      'Pysähdyn turvallisen etäisyyden päähän radasta.',
    ],
    correct:2, explanation:'Tasoristeyksen oma ääniopaste riittää pysähtymisen perusteeksi. Älä siirry kiskoille etsimään näköyhteyttä junaan.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-tyokone', section:'11 §',
    prompt:'Puomittomalla radalla lähestyy pieni kiskoilla kulkeva kunnossapitokone. Miten toimit ylityspaikassa?',
    choices:[
      'Odotan ennen rataa ja annan myös työkoneen kulkea esteettä.',
      'Ylitän ensin, sillä väistämisvelvollisuus koskee vain matkustaja- ja tavarajunia.',
      'Ajan ensimmäiselle kiskolle näyttämään työkoneelle, että aion ylittää.',
    ],
    correct:0, explanation:'Myös muu rautatiekiskoilla kulkeva laite tarvitsee esteettömän kulun. Koneen koko tai tehtävä ei muuta ylityssääntöä.',
  },
  {
    kind:'text', ...train, id:'joukkoliikenne-raiteet', section:'11 § ja liite 3.1, A29.2',
    prompt:'Kaksi- tai useampiraiteisen tasoristeyksen ensimmäinen juna on juuri ohittanut tien. Viimeinen vaunu peittää vielä näkymän toiselle raiteelle. Mitä selvität ennen lähtöä?',
    choices:[
      'Onko odottava jono takanani kasvanut.',
      'Ovatko kaikki raiteet vapaita lähestyvästä liikenteestä ja voinko ylittää ne turvallisesti.',
      'Kulkiko ensimmäinen juna aikataulunsa mukaisesti.',
    ],
    correct:1, explanation:'Toinen juna voi lähestyä toisella raiteella myös vastakkaisesta suunnasta. Pysy ennen rataa, kunnes voit varmistaa kaikkien raiteiden tilanteen.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-tasoristeyksen-ohitus', section:'32 §',
    prompt:'Edellä ajava traktori hidastaa juuri ennen rautatien tasoristeystä. Ohitus veisi vastaantulevien kaistalle tasoristeyksen kohdalla. Mitä teet?',
    choices:[
      'Ohitan, jos pystyn näkemään radan molempiin suuntiin.',
      'Ohitan, jos traktorin kuljettaja antaa minulle käsimerkin.',
      'Jään traktorin taakse ja arvioin ohituspaikan uudelleen tasoristeyksen jälkeen.',
    ],
    correct:2, explanation:'Vastaantulevan liikenteen puolta ei saa käyttää ohittamiseen tasoristeyksessä eikä välittömästi ennen sitä.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-pysakointi', section:'38 §',
    prompt:'Haluat pysäköidä autosi tien reunaan 20 metriä rautatien tasoristeyksen jälkeen. Missä voit etsiä pysäköintipaikkaa?',
    choices:[
      'Vähintään 30 metrin päässä tasoristeyksestä, jos pysäköinti on muutenkin sallittu.',
      'Heti kiskojen jälkeen, koska etäisyysraja koskee vain lähestymissuuntaa.',
      'Suunnittelemassani paikassa, jos en peitä vinoristiä.',
    ],
    correct:0, explanation:'Rautatien tasoristeyksen kummallekin puolelle on jätettävä pysäköitäessä vähintään 30 metriä.',
  },
  {
    kind:'text', ...clear, id:'joukkoliikenne-ylitys', section:'11 §',
    prompt:'Olet varmistanut radan molemmat suunnat, ja tasoristeyksen toisella puolella on tilaa. Miten ajat itse ylityksen?',
    choices:[
      'Pysähdyn vielä raiteiden keskelle tarkistamaan peilit.',
      'Ajan hallitusti koko ylityksen viivyttelemättä.',
      'Hiljennän kiskoilla tarkistaakseni radan suunnat vielä sivupeileistä.',
    ],
    correct:1, explanation:'Tee ylityspäätöksen vaatimat tarkistukset ennen rataa. Kun tie on vapaa ja lähdet, jatka radan yli viipymättä.',
  },
]
