import type { TheoryQuestion } from './theory'

import ruralTour from './rural-tour.json'

const village=ruralTour.scenarios.economy
const economy={reading:village.economy.reading,driveId:village.id,driveGoal:'Pidä vauhti tasaisena Harjuntiellä ja sovita nopeus ennen Kylätien 40-merkkiä.'}
const merge = {driveId:'rantavayla-koivula', driveGoal:'Valitse liittymisväli Rantaväylällä ja valmistaudu ajoissa Koivulan erkanemiskaistalle.'}
const summer = {driveId:'rantavayla-kesa-120', driveGoal:'Arvioi nopeuseroja kesämoottoritien liikenteessä ja hidasta ajoissa Koivulan rampille.'}
const pass = {driveId:'koivula-overtaking-pass', driveGoal:'Arvioi Peltotien ohituspaikka ja jätä turvallinen väli myös omalle kaistalle palatessa.'}
const meet = {driveId:'koivula-overtaking-meet', driveGoal:'Seuraa edellä ajavaa ja sovita ajosi kohtaavan liikenteen vaatiman tilan mukaan.'}
const right = {driveId:'koivula-rural-right', driveGoal:'Valitse sivutieltä turvallinen väli maantielle oikealle kääntymiseen.'}
const left = {driveId:'koivula-rural-left', driveGoal:'Tarkista maantien molemmat suunnat ja aja vasen käännös omalle kaistalle.'}
const attentionReading = {title:'Liikenneturva · Tarkkaamattomuus liikenteessä', url:'https://www.liikenneturva.fi/liikenteessa/tarkkaamattomuus/'}
const phone = {reading:attentionReading, driveId:'peltotie-phone', driveGoal:'Jätä viesti odottamaan pysäköintiä ja seuraa edellä ajavan jarrutusta Peltotiellä.'}
const passenger = {reading:attentionReading, driveId:'peltotie-passenger', driveGoal:'Pidä huomio edellä ajavassa, kun matkustaja tarjoaa luettavaa.'}
const fatigue = {reading:{title:'Liikenneturva · Väsymys liikenteessä', url:'https://www.liikenneturva.fi/liikenteessa/vasymys-liikenteessa/'},
  driveId:'peltotie-fatigue', driveGoal:'Tunnista väsymyksen merkit ja aja levähdyspaikalle turvallisesti.'}

export const ruralQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text',...economy,id:'ennakointi-kylan-merkki',section:'8 § ja liite 3.3, C32',
    prompt:'Lähestyt 60 km/h -alueelta kylää. Missä kohdassa nopeuden on viimeistään oltava enintään 40 km/h, kun uusi rajoitus alkaa 40-merkistä?',
    choices:['Ensimmäisen kylässä olevan talon kohdalla.','Merkin kohdalla.','Kun merkki poistuu taustapeilistä.'],
    correct:1,explanation:'Alempi rajoitus alkaa merkin kohdalta. Havaitse merkki niin ajoissa, että voit hidastaa ennen sitä.',
  },
  {
    kind:'text',...economy,id:'ennakointi-kaasun-kevennys',section:'4 ja 5 §',
    prompt:'Näet alempaa nopeusrajoitusta osoittavan merkin kaukana edessä. Takana on hyvin tilaa. Miten lähestyt merkkiä taloudellisesti?',
    choices:['Pidän kaasun ennallaan ja jarrutan voimakkaasti aivan merkin edessä.','Kiihdytän ensin, jotta voin rullata pidempään.','Kevennän kaasua ajoissa, seuraan nopeutta ja jarrutan tarvittaessa.'],
    correct:2,explanation:'Kun huomaat muutoksen ajoissa, voit käyttää jo kertynyttä liike-energiaa etenemiseen nopeuden vähitellen alentuessa.',
  },
  {
    kind:'text',...economy,id:'ennakointi-este',section:'4 ja 5 §',
    prompt:'Harjoittelet tasaista ajamista. Pientareelta vierii pallo tielle ja sen perässä juoksee lapsi ajolinjallesi. Miten toimit?',
    choices:['Jarrutan heti tilanteen vaatimalla voimalla.','Pidän nopeuden tasaisena ja annan äänimerkin.','Vapautan vain kaasun, jotta säästän energiaa.'],
    correct:0,explanation:'Vaaran torjuminen edellyttää välitöntä reagointia. Tilanteen vaatima voimakas jarrutus kuuluu turvalliseen ajamiseen.',
  },
  {
    kind:'text',...economy,id:'ennakointi-vapaa-suora',section:'4 ja 5 §',
    prompt:'Ajat tyhjällä, tasaisella suoralla. Rajoitus ja näkyvyys pysyvät samoina. Mikä tapa kuluttaa yleensä vähiten energiaa samalla keskinopeudella?',
    choices:['Jarrutan aina tavoitevauhdista ja kiihdytän ripeästi takaisin.','Pidän sopivan vauhdin tasaisena pienillä kaasun muutoksilla.','Painan kaasua ja jarrua yhtä aikaa vauhdin tasaamiseksi.'],
    correct:1,explanation:'Jarrutus vähentää auton liike-energiaa. Menetetyn vauhdin hankkiminen uudella kiihdytyksellä vaatii energiaa.',
  },
  {
    kind:'text', ...fatigue, id:'maantie-levahdysalueen-tunnus', section:'17 § ja liite 3.7, G19',
    prompt:'Vireytesi laskee Peltotiellä. Tien oikealla puolella on sinikehyksinen merkki, jossa on kuusi ja pöytä. Mihin se opastaa?',
    choices:['Hätäpuhelimelle.','Ulkoilureitin lähtöpaikalle.','Levähdysalueelle, jossa voit pitää ajotauon.'],
    correct:2, explanation:'G19 osoittaa levähdysalueen. Näytä suuntamerkki, hidasta ja siirry turvallisesti pysäköintipaikalle. Jatka vasta, kun olet ajokunnossa.',
  },
  {
    kind:'text', ...merge, id:'maantie-liittyja', section:'59 §',
    prompt:'Kaksi autoa lähestyy rinnakkain. Sinä olet kiihdytyskaistalla ja toinen moottoritien oikealla kaistalla. Kumpi sovittaa liittymisen?',
    choices:[
      'Kiihdytyskaistalta tuleva valitsee välin, johon voi liittyä.',
      'Moottoritiellä ajava vaihtaa aina vasemmalle.',
      'Ratkaisevaa on, kumman auton keula on edempänä.',
    ],
    correct:0, explanation:'Moottoritiellä ajava voi jatkaa kaistallaan. Liittyjä arvioi lähestyvän liikenteen ja ajoittaa oman siirtymisensä.',
  },
  {
    kind:'text', ...summer, id:'maantie-sulkeutuva-vali', section:'4, 35 ja 59 §',
    prompt:'120 km/h osuudella takana näkyvä auto kasvaa nopeasti sivupeilissä. Sen edessä näyttää vielä olevan auton mittainen aukko. Mitä päättelet?',
    choices:[
      'Auton mittainen aukko riittää nopeuserosta riippumatta.',
      'Peilikuvan kasvu kertoo lähestyjän jo jarruttavan.',
      'Väli pienenee ja minun on arvioitava toinen liittymispaikka.',
    ],
    correct:2, explanation:'Nopeusero ratkaisee, paljonko tilaa on jäljellä kaistanvaihdon lopussa. Alkuhetken etäisyys voi johtaa harhaan.',
  },
  {
    kind:'text', ...merge, id:'maantie-katve', section:'35 ja 59 §',
    prompt:'Juuri kun harkitset liittymistä, viereisellä kaistalla lähestynyt auto häviää sivupeilistä. Miten varmistat sen paikan?',
    choices:[
      'Katson uudelleen vain keskimmäiseen taustapeiliin.',
      'Tarkistan vasemman katveen ennen siirtymistä.',
      'Tulkitsen peilistä katoamisen merkiksi siitä, että auto on jo edellä.',
    ],
    correct:1, explanation:'Rinnalla kulkeva auto voi jäädä peilien näkökenttien väliin. Lyhyt olkatarkistus täydentää peilihavaintoa.',
  },
  {
    kind:'text', ...merge, id:'maantie-vilkun-ajoitus', section:'48 ja 59 §',
    prompt:'Olet löytänyt liittymisvälin ja olet vielä kokonaan kiihdytyskaistalla. Milloin näytät vasenta vilkkua?',
    choices:[
      'Vasta kun vasen etupyörä ylittää katkoviivan.',
      'Ennen siirtymistä niin ajoissa, että muut ehtivät havaita aikeeni.',
      'Vain, jos moottoritiellä ajava väläyttää valoja.',
    ],
    correct:1, explanation:'Suuntamerkki antaa muille aikaa ennakoida sivuttaisliikkeen. Liittymisväli tarkistetaan silti.',
  },
  {
    kind:'text', ...merge, id:'maantie-vapaa-kaista', section:'61 §',
    prompt:'Ohitus on päättynyt, oikealla on riittävästi vapaata tilaa eikä kaistoja ole opastettu eri suuntiin. Missä jatkat moottoritieajoa?',
    choices:[
      'Palaan oikealle tarkistettuani välin ja näytettyäni vilkkua.',
      'Jään vasemmalle, jos ajan nopeusrajoituksen mukaista nopeutta.',
      'Jään vasemmalle, kunnes joku saapuu taakseni.',
    ],
    correct:0, explanation:'Vapaa oikea kaista on tässä tavallinen ajokaista. Paluun ajoituksessa on jätettävä ohitetulle tilaa.',
  },
  {
    kind:'text', ...merge, id:'maantie-opastetut-kaistat', section:'61 §',
    prompt:'Moottoritien kaistojen yläpuoliset opasteet osoittavat eri määränpäitä. Miten valitset kaistan?',
    choices:[
      'Ajan aina oikealle, vaikka opaste ohjaisi sinne vain poistuvan liikenteen.',
      'Valitsen kaistan yksinomaan sillä liikkuvan jonon nopeuden mukaan.',
      'Valitsen turvallisesti kaistan, joka johtaa omaan ajosuuntaani.',
    ],
    correct:2, explanation:'Suuntakohtaiset opasteet auttavat ryhmittymään ennen teiden haarautumista.',
  },
  {
    kind:'text', ...summer, id:'maantie-oikealta-jonossa', section:'61 §',
    prompt:'Ruuhkassa moottoritien molemmat kaistat ovat jonossa. Oikeanpuoleinen jonosi kulkee hetken vasenta nopeammin. Miten toimit?',
    choices:[
      'Jarrutan aina vasemman jonon viimeisen auton kohdalla.',
      'Vaihdan vasemmalle joka kerta, kun jononi saavuttaa toisen auton.',
      'Voin jatkaa omassa jonossani sopivalla turvavälillä.',
    ],
    correct:2, explanation:'Jonojen etenemisvauhti voi vaihdella. Oikean jonon mukana eteneminen omalla kaistalla on tässä sallittua.',
  },
  {
    kind:'text', ...merge, id:'maantie-ulos-vasemmalta', section:'59 §',
    prompt:'Ajat vasemmalla kaistalla ja Koivulan ennakko-opaste näkyy. Liittymä erkanee oikealle. Mikä on ensimmäinen valmistelu?',
    choices:[
      'Odotan erkanemiskohtaa ja ylitän pääkaistan kerralla.',
      'Etsin ajoissa turvallisen välin oikealle kaistalle.',
      'Hidastan vasemmalla rampin nopeuteen ennen kaistan arviointia.',
    ],
    correct:1, explanation:'Ajoissa aloitettu ryhmittyminen jättää aikaa kahdelle eri siirtymälle, ensin oikealle ajokaistalle ja sitten hidastuskaistalle.',
  },
  {
    kind:'text', ...summer, id:'maantie-ramppimerkki', section:'5 § ja liite 3.3, C32',
    prompt:'Kesämoottoritien rampille on merkitty 60 km/h. Missä nopeuden on viimeistään oltava rajoituksen mukainen?',
    choices:[
      'Merkin kohdalla.',
      'Rampin ensimmäisen kaarteen lopussa.',
      'Kuudenkymmenen metrin kuluttua merkistä.',
    ],
    correct:0, explanation:'Rajoitus alkaa merkistä. Käytä erkanemiskaistan pituutta hidastamiseen niin, että nopeus on sopiva jo ennen kaarretta.',
  },
  {
    kind:'text', ...merge, id:'maantie-liittyma-ohi', section:'59 ja 60 §',
    prompt:'Havaitset oman ramppisi vasta sen jälkeen, kun erkanemiskohta on jäänyt taakse. Miten korjaat reitin?',
    choices:[
      'Jatkan seuraavaan sopivaan liittymään.',
      'Peruutan piennarta pitkin rampin alkuun.',
      'Pysähdyn ajokaistalle päivittämään navigaattorin.',
    ],
    correct:0, explanation:'Ohitetulle rampille palaaminen peruuttaen on kiellettyä. Seuraava liittymä tarjoaa turvallisen paikan reitin muuttamiseen.',
  },
  {
    kind:'text', ...merge, id:'maantie-poikittaistie', section:'60 ja 61 §',
    prompt:'Moottoritien keskikaiteessa on huoltoa varten aukko ja poikittaistie. Olet tavallisella henkilöautomatkalla väärään suuntaan. Mitä teet?',
    choices:[
      'Käännyn poikittaistien kautta, jos vastaantulijoita ei näy.',
      'Käytän aukkoa, kunhan näytän vasenta vilkkua.',
      'Jatkan liikennemerkillä osoitettuun liittymään.',
    ],
    correct:2, explanation:'Huollon yhteys ei ole henkilöauton kääntymispaikka. Ajosuuntaa vaihdetaan liittymän kautta.',
  },
  {
    kind:'text', ...summer, id:'maantie-nopeusero', section:'5 ja 20 §',
    prompt:'Edellä ajava kulkee 100 km/h ja sinä 118 km/h. Nopeudet pysyvät samoina. Mitä 18 km/h nopeusero merkitsee välillenne?',
    choices:[
      'Väli lyhenee noin 18 metriä sekunnissa.',
      'Väli lyhenee noin viisi metriä sekunnissa.',
      'Väli säilyy, koska kumpikin ajaa alle 120 km/h.',
    ],
    correct:1, explanation:'18 kilometriä tunnissa vastaa viittä metriä sekunnissa. Kymmenessä sekunnissa välistä häviää noin 50 metriä.',
  },
  {
    kind:'text', ...summer, id:'maantie-kaistojen-ero', section:'5 ja 20 §',
    prompt:'Edessäsi oleva liikenne hidastuu 120 km/h osuudella. Viereisen kaistan jono liikkuu vielä nopeammin. Mihin perustat oman hidastamisesi?',
    choices:[
      'Viereisen kaistan vauhtiin niin kauan kuin nopeusrajoitus ei muutu.',
      'Omaa kaistaani pitkin etenevän liikenteen nopeuteen ja jäljellä olevaan väliin.',
      'Siihen, milloin takana tuleva on aloittanut jarrutuksen.',
    ],
    correct:1, explanation:'Nopeusrajoitus säilyy, vaikka tarvittava ajonopeus muuttuu. Aikainen hidastus säilyttää välin omaan edellä ajavaan.',
  },
  {
    kind:'text', ...merge, id:'maantie-pysahdys-kartanluku', section:'37 §',
    prompt:'Haluat pysähtyä lukemaan karttaa kesken tavallisen moottoritiematkan. Mihin suuntaat?',
    choices:[
      'Opastetulle levähdys- tai pysäköintialueelle.',
      'Leveälle pientareelle heti opastaulun jälkeen.',
      'Kiihdytyskaistan päähän, jossa on tilaa reunassa.',
    ],
    correct:0, explanation:'Kartan lukeminen on suunniteltavissa oleva tauko. Moottoritien ajokaista ja piennar eivät ole siihen tarkoitettuja pysäköintipaikkoja.',
  },
  {
    kind:'text', ...pass, id:'maantie-nyppyla', section:'32 §',
    prompt:'Traktori ajaa edessäsi mäenharjan alla. Yhden kaistan maantiellä ohitus vaatisi vastaantulijoiden kaistan käyttöä. Mikä estää ohituksen?',
    choices:[
      'Traktorin pieni nopeus suhteessa omaani.',
      'Se, että traktorin kuljettaja seuraa peiliään.',
      'Harjan takainen tieosuus jää näkymättä.',
    ],
    correct:2, explanation:'Harjan takaa voi tulla ajoneuvo jo ohituksen aikana. Vapaan tieosuuden on riitettävä myös paluuseen.',
  },
  {
    kind:'text', ...pass, id:'maantie-katveessa-kaarteessa', section:'32 §',
    prompt:'Maantien keskiviiva on katkoviiva, mutta metsänreuna peittää kaarteen lopun. Miten tulkitset merkinnän?',
    choices:[
      'Katkoviiva vahvistaa, että kaarteen saa aina ohittaa ulkokautta.',
      'Katkoviiva antaa minulle etuoikeuden vastaantulijaan nähden.',
      'Arvioin näkyvyyden erikseen ja odotan ohitusta.',
    ],
    correct:2, explanation:'Katkoviiva ei kerro, onko vastaantulijan kaista vapaana riittävän kaukaa.',
  },
  {
    kind:'text', ...pass, id:'maantie-paluupaikka', section:'32 §',
    prompt:'Kaksikaistaisella maantiellä näkyvyyttä on runsaasti. Hitaan auton edessä on kuitenkin tiivis jono ilman paluuväliä. Miksi odotat?',
    choices:[
      'Jonon viimeisen auton pitäisi ensin antaa äänimerkki.',
      'En voi vielä päättää ohitusta turvallisesti omalla kaistallani.',
      'Ohituskielto alkaa aina kahden peräkkäisen auton muodostamasta jonosta.',
    ],
    correct:1, explanation:'Paluupaikka ratkaistaan ennen vastaantulijoiden puolelle siirtymistä. Jonossa ajavia ei saa pakottaa tekemään tilaa vaarallisella jarrutuksella.',
  },
  {
    kind:'text', ...pass, id:'maantie-takaa-ohittaja', section:'32 §',
    prompt:'Olet ohittamassa hidasta autoa. Peilissä näet, että takana tullut auto on jo aloittanut ohituksesi vastaantulijoiden kaistalla. Mitä teet?',
    choices:[
      'Pysyn kaistallani ja odotan uuden ohitusmahdollisuuden.',
      'Lähden sen eteen, koska havaitsin hitaan auton ensin.',
      'Siirryn sen rinnalle ja kiihdytän samaan nopeuteen.',
    ],
    correct:0, explanation:'Takaa aloitettu ohitus estää oman ohituksen aloittamisen vastaantulevan liikenteen puolta käyttäen.',
  },
  {
    kind:'text', ...pass, id:'maantie-edella-vilkuttaa', section:'32 §',
    prompt:'Edessäsi ajava näyttää vasenta vilkkua ja valmistautuu ohittamaan traktoria. Saako sen takaa lähteä ensin vastaantulevan liikenteen kaistalle ohittamaan sitä?',
    choices:[
      'Ei, odotan ja arvioin tilanteen myöhemmin uudelleen.',
      'Saa, jos autoni kiihtyy nopeammin.',
      'Saa, jos annan äänimerkin ennen sivuttaissiirtymää.',
    ],
    correct:0, explanation:'Edellä ajavan ilmoittama ohitusaie vaikuttaa myös takana tulevan ohituspäätökseen.',
  },
  {
    kind:'text', ...pass, id:'maantie-sulkuviiva', section:'liite 4.1, K3',
    prompt:'Näet suoran tieosuuden, mutta ohitus edellyttäisi oman ajosuuntasi sulkuviivan ylittämistä. Milloin lähdet?',
    choices:[
      'Heti, jos suora näyttää tyhjältä.',
      'Heti, jos ohitettava on henkilöautoa hitaampi.',
      'Vasta sallitusta kohdasta, jos muutkin ohituksen edellytykset täyttyvät.',
    ],
    correct:2, explanation:'Sulkuviivaa on noudatettava myös silloin, kun kuljettajan oma arvio näkyvyydestä on hyvä.',
  },
  {
    kind:'text', ...pass, id:'maantie-ohitettavan-nopeus', section:'33 §',
    prompt:'Ajat maantiellä ja toinen auto on rinnallasi ohittamassa sinua vastaantulijoiden puolella. Rajoitus nousee juuri suuremmaksi. Mitä teet?',
    choices:[
      'Kiihdytän heti uuteen rajoitukseen, vaikka ohitus pidentyisi.',
      'Annan ohituksen päättyä lisäämättä nopeuttani.',
      'Siirryn keskiviivan tuntumaan lyhentääkseni ohittajan reittiä.',
    ],
    correct:1, explanation:'Nopeuden lisääminen pidentäisi rinnakkain ajoa. Ohitettavan on annettava ohituksen edetä turvallisesti.',
  },
  {
    kind:'text', ...pass, id:'maantie-paluu-vilkku', section:'35 ja 48 §',
    prompt:'Olet päässyt ohitettavan edelle ja paluuväli on turvallinen. Miten kerrot siirtymisestä takaisin oikealle?',
    choices:[
      'Jätän vasemman vilkun päälle, kunnes olen kokonaan oikealla.',
      'Näytän oikeaa vilkkua ennen kaistanvaihtoa.',
      'Palaan ilman merkkiä, koska ohitus itsessään kertoi paluusta.',
    ],
    correct:1, explanation:'Myös paluu on sivuttaissiirtymä. Oikea suuntamerkki kertoo muille, milloin aiot palata.',
  },
  {
    kind:'text', ...pass, id:'maantie-nopeusraja', section:'5 § ja liite 3.3, C32',
    prompt:'80 km/h maantiellä arvioit, että ehtisit ohittaa vain nostamalla nopeuden 95 kilometriin tunnissa. Mikä ratkaisu sopii tilanteeseen?',
    choices:[
      'Jätän ohituksen tekemättä.',
      'Ylitän rajoituksen vain rinnakkain ajon ajaksi.',
      'Aloitan ohituksen ja luotan siihen, että ohitettava hidastaa.',
    ],
    correct:0, explanation:'Ohitus ei muuta nopeusrajoitusta. Suunnitelma, joka edellyttää ylinopeutta, ei tarjoa sopivaa ohituspaikkaa.',
  },
  {
    kind:'text', ...pass, id:'maantie-pitka-yhdistelma', section:'32 ja 33 §',
    prompt:'Edessä on pitkän ajoneuvoyhdistelmän perä. Miksi tavallista henkilöautoa varten arvioitu ohitusmatka voi olla liian lyhyt?',
    choices:[
      'Ohitusmatka riippuu vain oman auton nopeudesta.',
      'Yhdistelmän saa aina ohittaa muuta liikennettä suuremmalla nopeudella.',
      'Koko yhdistelmän pituus ja turvallinen paluuväli on voitettava nopeuserolla.',
    ],
    correct:2, explanation:'Rinnalla olo pitenee, kun ohitettava on pitkä. Samalla vastaantulija ehtii lähemmäs.',
  },
  {
    kind:'text', ...meet, id:'maantie-lahestyminen', section:'5 ja 30 §',
    prompt:'Suoralla maantiellä kaksi autoa lähestyy toisiaan kumpikin 80 km/h. Miten nopeasti niiden välinen matka pienenee?',
    choices:[
      'Noin 22 metriä sekunnissa.',
      'Noin 11 metriä sekunnissa.',
      'Noin 44 metriä sekunnissa.',
    ],
    correct:2, explanation:'Kumpikin etenee sekunnissa noin 22 metriä. Vastakkaisissa ajosuunnissa molemmat matkat vähentävät kohtaamiseen jäävää tilaa.',
  },
  {
    kind:'text', ...meet, id:'maantie-este-omalla', section:'30 §',
    prompt:'Omalla kaistallasi on pysähtynyt huoltoauto. Sen ohitse mahtuu vain vastaantulijan kaistan kautta, ja vastaan tulee auto. Kumpi odottaa?',
    choices:[
      'Vastaantulija, koska olen lähempänä estettä.',
      'Minä odotan ennen estettä.',
      'Se, joka ajaa pienemmällä autolla.',
    ],
    correct:1, explanation:'Este on sinun puolellasi. Jätä vastaantulijalle tilaa kulkea ennen kuin siirryt hänen kaistalleen.',
  },
  {
    kind:'text', ...meet, id:'maantie-sivutila', section:'29 ja 33 §',
    prompt:'Pyöräilijä ajaa maantien reunassa ja vastaan tulee kuorma-auto. Kolmelle rinnakkaiselle kulkijalle ei jää turvallista tilaa. Miten ajoitat ohituksen?',
    choices:[
      'Hidastan pyöräilijän taakse ja odotan väljempää kohtaa.',
      'Ohitan heti mahdollisimman läheltä pyöräilijää.',
      'Annan äänimerkin ja odotan pyöräilijän poistuvan tieltä.',
    ],
    correct:0, explanation:'Turvallinen sivuväli kuuluu myös hitaalle tienkäyttäjälle. Kohtaaminen ja ohitus voidaan tehdä eri aikaan.',
  },
  {
    kind:'text', ...right, id:'maantie-kolmio-nopeus', section:'24 ja 25 § sekä liite 3.2, B5',
    prompt:'Olet kärkikolmion takana kääntymässä oikealle 80 km/h maantielle. Vasemmalta tuleva on kaukana mutta lähestyy nopeasti. Mitä otat huomioon?',
    choices:[
      'Ehdinkö kääntyä ja kiihdyttää häiritsemättä sen kulkua.',
      'Vain sen, ehdinkö saada etupyöräni maantielle ennen sitä.',
      'Vain maantien nopeusrajoituksen, en lähestyjän liikettä.',
    ],
    correct:0, explanation:'Risteyksen ylittämishetki ei yksin ratkaise. Myös kiihdytykseen kuluu aikaa ja matkaa.',
  },
  {
    kind:'text', ...left, id:'maantie-toinen-suunta', section:'24 § sekä liite 3.2, B5',
    prompt:'Käännyt kolmion takaa vasemmalle maantielle. Vasemmalta tuleva auto on juuri ohittanut liittymän. Mikä tarkistus vielä tarvitaan?',
    choices:[
      'Seuraan vain poistuvan auton takavaloja.',
      'Tarkistan vain sen suunnan, johon olen kääntymässä.',
      'Varmistan uuden tilanteen molemmissa suunnissa ennen ylittämistä ja liittymistä.',
    ],
    correct:2, explanation:'Vasemmalle käännyttäessä ylitetään yksi ajolinja ja liitytään toiseen. Ensimmäisen auton poistuminen ei vapauta molempia.',
  },
  {
    kind:'text', ...right, id:'maantie-vilkku-maantiella', section:'4 ja 24 §',
    prompt:'Maantiellä lähestyvä auto vilkuttaa oikealle. Odotat kolmion takana sivutiellä. Mikä havainto ratkaisee, voitko lähteä?',
    choices:[
      'Vilkku on välähtänyt vähintään kaksi kertaa.',
      'Auton liike ja muiden kulkijoiden sijainti osoittavat, että väli on turvallinen.',
      'Kuljettaja on nähnyt sinun vilkkusi.',
    ],
    correct:1, explanation:'Merkki voi jäädä päälle tai tarkoittaa myöhempää käännöstä. Varmista todellinen ajolinja ja mahdollinen liikenne auton takana.',
  },
  {
    kind:'text', ...left, id:'maantie-kaarteen-leikkaus', section:'21 ja 22 §',
    prompt:'Käännyt kaksisuuntaiselta sivutieltä vasemmalle tavalliselle kaksikaistaiselle maantielle. Mille puolelle maantietä päätät käännöksen?',
    choices:[
      'Lähimmälle kaistalle keskiviivan vasemmalle puolelle.',
      'Omaan kulkusuuntaani keskiviivan oikealle puolelle.',
      'Keskiviivan päälle, kunnes olen saavuttanut maantien nopeuden.',
    ],
    correct:1, explanation:'Käännöksessä ylitetään vastaantulijoiden kaista ja asetutaan oman suunnan kaistalle.',
  },
  {
    kind:'text', ...phone, id:'huomio-handsfree', section:'98 §',
    prompt:'Puhut handsfree-puhelua. Huomaat, että seuraat vaativaa keskustelua niin tiiviisti, että liittymän opaste meni ohi. Miten jatkat?',
    choices:['Jään puheluun, koska molemmat käteni ovat vapaina.','Sovitaan uusi soittoaika ja keskityn ajamiseen.','Siirrän puhelimen käteen kuullakseni paremmin.'],
    correct:1, explanation:'Myös keskustelun sisältö voi viedä ajatukset liikenteestä. Kädet vapauttava laite ei poista tätä haittaa.',
  },
  {
    kind:'text', ...phone, id:'huomio-ilmoitukset', section:'3 ja 98 §',
    prompt:'Odotat ajomatkan aikana useita ryhmäviestejä. Mikä valmistelu vähentää houkutusta tarkistaa näyttö jokaisen viestin kohdalla?',
    choices:['Asetan ilmoitukset äänettömiksi ja puhelimen sivuun ennen lähtöä.','Suurennan ilmoitusten tekstiä, jotta luen ne kauempaa.','Pidän puhelinta sylissä, jotta sitä ei tarvitse etsiä.'],
    correct:0, explanation:'Kun ilmoitukset eivät vaadi huomiota, voit seurata tietä keskeytyksettä. Varaa viestien lukemiseen aika turvallisen pysäköinnin jälkeen.',
  },
  {
    kind:'text', ...phone, id:'huomio-kaksi-sekuntia', section:'5 ja 98 §',
    prompt:'Auto kulkee tasaisesti 72 km/h eli 20 metriä sekunnissa. Kuinka pitkän matkan auto etenee, jos katsot viestiä kahden sekunnin ajan?',
    choices:['Noin 10 metriä.','Noin 20 metriä.','Noin 40 metriä.'],
    correct:2, explanation:'Kahdessa sekunnissa auto etenee 2 × 20 eli 40 metriä. Tänä aikana edellä ajava voi aloittaa jarrutuksen ilman, että näet sen alkua.',
  },
  {
    kind:'text', ...phone, id:'huomio-reitti', section:'5 ja 98 §',
    prompt:'Puhelimen ajo-ohje kuuluu liian myöhään ja liittymä jää taakse. Miten saat reitin korjattua turvallisesti?',
    choices:['Jarrutan ajokaistalle ja syötän osoitteen uudelleen.','Jatkan ajokaistallani ja annan opastuksen laskea reitin uudelleen. Tarvittaessa pysäköin säätöä varten.','Peruutan ohi ajamaani liittymään, jos peilissä ei näy autoa.'],
    correct:1, explanation:'Seuraava turvallinen reitti antaa aikaa havainnoida. Kartan tai osoitteen muokkaus voi odottaa paikkaan, jossa sen voi tehdä pysäköitynä.',
  },
  {
    kind:'text', ...passenger, id:'huomio-pudonnut', section:'3 ja 5 §',
    prompt:'Matkustajan silmälasit putoavat hänen jalkatilaansa. Hän pyytää sinua katsomaan, mihin ne menivät. Edelläsi kulkee auto. Miten vastaat?',
    choices:['Pyydän häntä etsimään lasit itse tai odottamaan turvallista pysähdystä.','Katson alas, kun edellä ajava on juuri kiihdyttänyt.','Kumarrun etsimään laseja ja annan matkustajan seurata tietä.'],
    correct:0, explanation:'Alas katsominen vie edellä ajavan pois näkyvistä. Kuljettajan on pystyttävä seuraamaan liikennettä myös matkustajan tarvitessa apua.',
  },
  {
    kind:'text', ...passenger, id:'huomio-opastus', section:'3 ja 4 §',
    prompt:'Vieras liittymä lähestyy. Matkustaja löysi kartasta oikean reitin. Millainen apu tukee ajamistasi parhaiten?',
    choices:['Hän pitää karttaa ohjauspyörän edessä.','Hän näyttää sopivan kääntymiskohdan vasta sen kohdalla.','Hän kertoo ajoissa kadun nimen ja kääntymissuunnan ääneen.'],
    correct:2, explanation:'Ajoissa annettu lyhyt ohje jättää sinulle aikaa tarkistaa liikenteen, ryhmittyä ja näyttää vilkkua katse tiessä.',
  },
  {
    kind:'text', ...passenger, id:'huomio-keskustelu', section:'3 ja 4 §',
    prompt:'Matkustaja odottaa vastausta vaikeaan kysymykseen juuri, kun saavut vilkkaaseen risteykseen. Miten ajoitat vastauksesi?',
    choices:['Vastaan heti ja seuraan vain edellä ajavan liikkeitä.','Pyydän odottamaan ja jatkan keskustelua, kun ajotilanne sen sallii.','Annan matkustajan päättää puolestani, milloin voin ajaa risteykseen.'],
    correct:1, explanation:'Vaativa keskustelu vie ajatuksia liikenteestä, vaikka katsoisit eteen. Käytä risteyksessä huomiosi liikenteen arviointiin.',
  },
  {
    kind:'text', ...passenger, id:'huomio-katseen-paluu', section:'4 ja 20 §',
    prompt:'Palaat hetkellisen sivulle katsomisen jälkeen seuraamaan edellä ajavaa. Väli oli ensin pitkä. Minkä asian tarkistat uudestaan?',
    choices:['Edellä ajavan nykyisen nopeuden ja jäljellä olevan välin.','Ainoastaan sen, onko oma suuntamerkkini pois päältä.','Vain nopeusrajoituksen, koska turvaväli säilyy katseen suunnasta riippumatta.'],
    correct:0, explanation:'Aiempi havainto kuvaa aiempaa hetkeä. Jos edellä ajava ehti hidastaa, käytettävissä oleva väli on voinut lyhentyä.',
  },
  {
    kind:'text', ...fatigue, id:'huomio-lahtovireys', section:'17 §',
    prompt:'Olet nukkunut hyvin vähän ja silmäsi painuvat kiinni jo ennen lähtöä. Matkaa olisi vain kymmenen minuuttia. Miten järjestät matkan?',
    choices:['Ajan, jos valitsen valmiiksi tutun reitin.','Ajan lyhyen matkan pysähtymättä, jotta väsymys ei ehdi lisääntyä.','Siirrän lähtöä tai järjestän kyydin ajokuntoisen kuljettajan kanssa.'],
    correct:2, explanation:'Lyhytkin matka edellyttää riittävää ajokuntoa. Ratkaise kuljetus ennen liikkeellelähtöä, kun tiedät jo olevasi liian väsynyt ajamaan.',
  },
  {
    kind:'text', ...fatigue, id:'huomio-vireysvahti', section:'17 §',
    prompt:'Autossa on kuljettajan vireystilan valvonta. Et saa varoitusta, vaikka huomaat itse torkahtelevasi. Mihin perustat päätöksen keskeyttää ajo?',
    choices:['Omiin oireisiini. Siirryn turvalliseen paikkaan ja keskeytän ajon.','Vasta auton antamaan ensimmäiseen varoitukseen.','Siihen, havaitseeko matkustaja auton ylittäneen keskiviivan.'],
    correct:0, explanation:'Kuljettaja vastaa ajokunnostaan. Järjestelmä ei välttämättä havaitse väsymystä ajoissa.',
  },
  {
    kind:'text', ...fatigue, id:'huomio-tauon-jalkeen', section:'17 §',
    prompt:'Olet pysäköinyt ja pitänyt tauon, mutta silmiesi auki pitäminen on edelleen vaikeaa. Milloin lähdet taas ajamaan?',
    choices:['Heti ajastimeen asetetun tauon päätyttyä.','Vasta virkeänä. Muuten jatkan lepoa tai järjestän toisen kuljettajan.','Heti kun levähdyspaikan liittymässä on vapaa väli.'],
    correct:1, explanation:'Pelkkä pysähdyksen kesto ei osoita ajokuntoa. Arvioi oma vireytesi ennen kuin palaat tielle.',
  },
  {
    kind:'text', ...fatigue, id:'huomio-yoajo', section:'4 ja 17 §',
    prompt:'Suunnittelet pitkää paluumatkaa työpäivän jälkeen. Ajo osuisi aikaan, jolloin tavallisesti nukut. Mikä suunnitelma vähentää väsymysriskiä jo etukäteen?',
    choices:['Ajan koko matkan yhdellä kertaa ennen kuin ehdin väsyä.','Valitsen tien, jonka korkea nopeusrajoitus pitää mielen virkeänä.','Järjestän riittävästi unta ennen ajoa, siirrän lähtöaikaa ja suunnittelen taukopaikat.'],
    correct:2, explanation:'Ota matkan suunnittelussa huomioon sekä valvominen että vuorokaudenaika. Aikatauluun tarvitaan myös mahdollisuus keskeyttää ajo.',
  },
  {
    kind:'text', ...phone, id:'maantie-puhelin-teline', section:'98 §',
    prompt:'Navigaattorina toimiva puhelin on telineessä. Reitin muokkaaminen vaatisi katseen siirtämistä pitkäksi aikaa pois tiestä. Mitä teet?',
    choices:[
      'Siirrän muokkauksen turvalliseen pysähdykseen.',
      'Teen muutoksen ajossa, koska puhelin on telineessä.',
      'Ajan aivan edellä menevän perässä ja seuraan ruutua.',
    ],
    correct:0, explanation:'Myös telineessä olevan laitteen käyttö voi haitata ajamista. Reitin muokkaamisen voi tehdä sopivalla pysähtymispaikalla.',
  },
  {
    kind:'text', ...phone, id:'maantie-viestin-lukeminen', section:'98 §',
    prompt:'Viestin lähettäjä pyytää vain kuittaamaan saapumisajan. Auto liikkuu maantiellä. Milloin luet kädessä pidettävän puhelimen viestin?',
    choices:[
      'Heti kun tien keskiviiva muuttuu katkoviivaksi.',
      'Kun alennan nopeutta kymmenellä kilometrillä tunnissa.',
      'Pysäköityäni turvalliseen paikkaan.',
    ],
    correct:2, explanation:'Lyhyt vastauskin edellyttäisi puhelimen pitämistä kädessä ajon aikana ja veisi huomiota liikenteestä.',
  },
  {
    kind:'text', ...fatigue, id:'maantie-uni-oireet', section:'17 §',
    prompt:'Huomaat maantiellä, että silmät painuvat kiinni ja kaistalla pysyminen vaatii toistuvia korjauksia. Miten toimit?',
    choices:[
      'Nostan nopeutta, jotta ajoaika lyhenee.',
      'Seuraan kuorma-autoa läheltä, jotta pysyn sen ajolinjalla.',
      'Keskeytän ajon ensimmäisessä turvallisessa paikassa ja lepään.',
    ],
    correct:2, explanation:'Väsymys voi viedä ajokyvyn. Tauon paikka on valittava ajoissa, kun pystyt vielä pysäköimään turvallisesti.',
  },
  {
    kind:'text', ...passenger, id:'maantie-matkustajan-naytto', section:'3 ja 5 §',
    prompt:'Matkustaja ojentaa sinulle luettavaksi kortin samalla, kun ajat hitaamman auton perässä. Miten vastaat?',
    choices:[
      'Luen kortin heti, koska se ei ole puhelin.',
      'Pyydän kertomaan asian ääneen tai näyttämään kortin tauolla.',
      'Pienennän seuraamisväliä ja luen kortin nopeasti.',
    ],
    correct:1, explanation:'Paperikin sitoo katseen. Säilytä näkymä edellä ajavan liikkeisiin ja jarruvaloihin.',
  },
  {
    kind:'text', ...summer, id:'maantie-nopeustuntuma', section:'5 § ja liite 3.3, C32',
    prompt:'Pitkän moottoritieosuuden jälkeen rampilla tuntuu siltä, että vauhti on jo hyvin pieni. Miten tarkistat sopivan nopeuden ennen kiristyvää kaarretta?',
    choices:[
      'Vertaan mittarilukemaa rajoitukseen ja sovitan nopeuden myös kaarteeseen ja pitoon.',
      'Arvioin vauhdin vain moottorin äänen perusteella.',
      'Säilytän takana tulevan auton nopeuden, jotta väli ei pienene.',
    ],
    correct:0, explanation:'Nopeustuntuma voi muuttua pitkän nopean osuuden aikana. Mittari auttaa tunnistamaan todellisen vauhdin, ja kaarre voi edellyttää rajoitusta hitaampaa ajoa.',
  },
]
