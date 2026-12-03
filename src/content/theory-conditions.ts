import type { TheoryQuestion } from './theory'
import { stoppingDistanceSource as model } from './braking-surfaces'

const weather = {title:'Liikenneturva · Vaikeat ajo-olosuhteet',url:'https://www.liikenneturva.fi/liikenteessa/vaikeat-ajo-olosuhteet/'}
const blackIce = {title:'Liikenneturva · Musta jää',url:'https://www.liikenneturva.fi/ajankohtaista/alhainen-ajonopeus-auttaa-kun-musta-jaa-yllattaa/'}
const anticipation = {title:'Liikenneturva · Ennakoiva ajo',url:'https://www.liikenneturva.fi/liikenteessa/ennakoiva-ajo/'}

const dry = {driveId:'course-braking-dry', driveGoal:'Vertaa radalla ennen jarrutusta kuljettua matkaa ja varsinaista jarrutusmatkaa.'}
const wet = {driveId:'course-braking-wet', driveGoal:'Kokeile samaa lähtönopeutta märällä ja kuivalla radalla ja vertaa pysähdyspaikkoja.'}
const snow = {driveId:'course-braking-snow', driveGoal:'Tarkastele lumisen radan pysähtymismatkaa eri lähtönopeuksilla.'}
const ice = {driveId:'course-braking-ice', driveGoal:'Vertaa jäällä tarvitsemaasi jarrutusmatkaa kuivaan asfalttiin.'}
const corner = {driveId:'course-corner-snow', driveGoal:'Valitse lumiseen kaarteeseen tulonopeus, jolla auto pysyy kaistallasi.'}
const iceCorner = {driveId:'course-corner-ice', driveGoal:'Sovita nopeus ennen jäistä kaarretta ja seuraa auton ajolinjaa.'}
const ruts = {driveId:'course-corner-ruts', driveGoal:'Seuraa ajolinjaa, kun pyörät kulkevat lumelta jäisiin polanneuriin.'}
const avoid = {driveId:'course-avoidance-snow', driveGoal:'Arvioi ennen kartioriviä, kuinka paljon tilaa väistö lumella tarvitsee.'}
const night = {driveId:'metsatie-night-meeting', driveGoal:'Vertaa havaintoetäisyyttä lähi- ja kaukovaloilla kohtaamisen aikana.'}
const dusk = {driveId:'koivula-pedestrian-dusk', driveGoal:'Tarkista hämärän suojatien reunat ja sovita nopeutesi siihen, mitä näet.'}
const dark = {driveId:'koivula-pedestrian-night', driveGoal:'Lähesty pimeää suojatietä niin, että huomaat jalankulkijan ja voit antaa hänelle esteettömän kulun.'}
const bank = {driveId:'koivula-snowbank-yield', driveGoal:'Lähesty lumivallin peittämää risteystä niin, että voit pysähtyä ennen risteävää liikennettä.'}
const school = {driveId:'koivula-school-zone', driveGoal:'Seuraa tien reunalla olevia lapsia ja jätä aikaa reagoida heidän liikkeisiinsä.'}

export const conditionsQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...dry, id:'pysahdys-osat', section:'5 §', reading:model,
    prompt:'Mistä matka vaaran havaitsemisesta auton pysähtymiseen muodostuu?',
    choices:[
      'Ennen jarrutusta kuljetusta reaktiomatkasta ja jarrutuksen aikana kuljetusta matkasta.',
      'Pelkästä matkasta, jonka auto kulkee jarrupolkimen painamisen jälkeen.',
      'Reaktioajan ja nopeusrajoituksen summasta.',
    ],
    correct:0, explanation:'Auto etenee myös havainnon ja jarrutuksen alun välisen ajan. Lisää tämä matka varsinaiseen jarrutusmatkaan.',
  },
  {
    kind:'text', ...dry, id:'reaktio-50', section:'5 §', reading:model,
    prompt:'Auto kulkee tasaisesti 50 km/h. Kuinka pitkälle se etenee yhden sekunnin aikana ennen jarrutusta?',
    choices:[
      'Noin 5 metriä.',
      'Noin 14 metriä.',
      'Noin 50 metriä.',
    ],
    correct:1, explanation:'Jaa kilometritunnit luvulla 3,6. Nopeus 50 km/h on noin 13,9 metriä sekunnissa.',
  },
  {
    kind:'text', ...dry, id:'reaktio-katseviive', section:'4 ja 5 §', reading:model,
    prompt:'Ajat 72 km/h. Myöhäisempi havainto siirtää muuten saman jarrutuksen alkua puolella sekunnilla. Miten pysähdyspaikka muuttuu?',
    choices:[
      'Se siirtyy noin metrin eteenpäin.',
      'Se pysyy samana, kun jarrutusteho on sama.',
      'Se siirtyy noin 10 metriä eteenpäin.',
    ],
    correct:2, explanation:'Nopeus on 20 m/s. Puolessa sekunnissa auto etenee 10 metriä ennen jarrutuksen alkamista. Samanlainen jarrutus alkaa nyt tämän verran myöhemmin.',
  },
  {
    kind:'text', ...dry, id:'pysahdys-nopeus-kaksinkertainen', section:'5 §', reading:model,
    prompt:'Nopeus kaksinkertaistuu. Vertailussa reaktioaika ja jarrutuksen vakiohidastuvuus pysyvät samoina. Miten matkat muuttuvat?',
    choices:[
      'Reaktiomatka kaksinkertaistuu ja jarrutusmatka nelinkertaistuu.',
      'Molemmat matkat kaksinkertaistuvat.',
      'Reaktiomatka pysyy ennallaan ja jarrutusmatka kaksinkertaistuu.',
    ],
    correct:0, explanation:'Saman ajan aikana kuljettu matka kasvaa nopeuden suhteessa. Vakiohidastuvuudella jarrutusmatka kasvaa nopeuden neliön suhteessa.',
  },
  {
    kind:'text', ...ice, id:'pysahdys-hidastuvuus', section:'5 §', reading:model,
    prompt:'Kahdessa jarrutuksessa alkunopeus on sama. Toisessa vakiohidastuvuus on vain puolet ensimmäisestä. Mitä varsinaiselle jarrutusmatkalle tapahtuu?',
    choices:[
      'Se puolittuu.',
      'Se kaksinkertaistuu.',
      'Se pysyy samana, mutta jarrutusaika pitenee.',
    ],
    correct:1, explanation:'Samasta nopeudesta pysäyttäminen puolella hidastuvuudella vaatii kaksinkertaisen matkan. Vertailu alkaa jarrutuksen alusta.',
  },
  {
    kind:'text', ...snow, id:'pysahdys-lumi-50', section:'5 §', reading:model,
    prompt:'Vertailumallissa nopeudella 50 km/h reaktiomatka on noin 14 m ja jarrutusmatka lumella noin 32 m. Kuinka pitkän matkan auto kulkee yhteensä havainnosta pysähdykseen?',
    choices:[
      'Noin 32 metriä.',
      'Noin 18 metriä.',
      'Noin 46 metriä.',
    ],
    correct:2, explanation:'Yhteen laskettuna 14 m ja 32 m ovat 46 m. Malli käyttää yhden sekunnin reaktioaikaa. Todellisessa liikenteessä arvioon tarvitaan varaa.',
  },
  {
    kind:'text', ...ice, id:'pysahdys-pito-reaktio', section:'5 §', reading:model,
    prompt:'Kokeilet samaa alkunopeutta kuivalla asfaltilla ja jäällä. Vertailumallin reaktioaika on molemmissa yksi sekunti. Mikä osa tuloksesta säilyy samana?',
    choices:[
      'Reaktiomatka.',
      'Jarrutusmatka.',
      'Koko pysähtymismatka.',
    ],
    correct:0, explanation:'Ennen jarrutusta auto kulkee saman nopeuden vuoksi saman matkan samassa ajassa. Mallin pienempi hidastuvuus jäällä pidentää jarrutusta.',
  },
  {
    kind:'text', ...wet, id:'pysahdys-nakema-malli', section:'5 §', reading:model,
    prompt:'Märän tien vertailussa nopeus 50 km/h tuottaa noin 30 m pysähtymismatkan. Näet vapaata kaistaa vain 25 m. Mitä päätät ennen näkemäestettä?',
    choices:[
      'Pidän nopeuden, sillä 25 metriä riittää pelkkään reagointiin.',
      'Pienennän nopeutta, jotta tilaa jää koko pysähtymiseen.',
      'Pidän nopeuden, jos edellä kulkeva ajaa yhtä nopeasti.',
    ],
    correct:1, explanation:'Laskelman pysähtymismatka ylittää jo näkyvän vapaan matkan. Säilytä myös varaa pidon ja havaintoajan vaihtelulle.',
  },
  {
    kind:'text', ...dry, id:'pysahdys-palaute', section:'5 §',
    prompt:'Radan palautteessa lukee, että ennen jarrua kului 8 m ja jarrutuksen aikana 12 m. Mitä 12 metrin luku kertoo tästä suorituksesta?',
    choices:[
      'Koko 20 metrin matkan ensimmäisestä lähtöhetkestä.',
      'Matkan, jonka auto kulki ennen kuin kuljettaja painoi poljinta.',
      'Matkan jarrutuksen alusta pysähdykseen.',
    ],
    correct:2, explanation:'Jarrun alkamista edeltävä osuus näkyy erikseen. Nämä kaksi osuutta muodostavat tässä ajossa yhteensä 20 m.',
  },
  {
    kind:'text', ...snow, id:'pysahdys-malli-mittaus', section:'5 §', reading:model,
    prompt:'Oma jarrutusajo ja vertailulaskuri antavat samalla nimellisellä lähtönopeudella eri pysähtymismatkan. Mitä tarkistat ensimmäiseksi?',
    choices:[
      'Milloin jarrutus alkoi ja mitä reaktioaikaa ja hidastuvuutta laskelma olettaa.',
      'Kumpi tulos on pienempi, koska se on aina todellinen turvamarginaali.',
      'Oliko molemmissa sama nopeusrajoitusmerkki.',
    ],
    correct:0, explanation:'Laskurin oletukset ja ajon mitattu suoritus voivat erota. Vertaa samoista alku- ja loppuhetkistä mitattuja matkoja.',
  },
  {
    kind:'text', ...dry, id:'vali-sekunnit', section:'20 §', reading:anticipation,
    prompt:'Edellä ajava ohittaa valaisinpylvään. Miksi on hyödyllistä arvioida, montako sekuntia kestää ennen kuin itse olet pylvään kohdalla?',
    choices:[
      'Saat selville toisen auton jarrujen kunnon.',
      'Saat arvion ajallisesta välistä, jonka nopeus muuntaa metreiksi.',
      'Voit käyttää samaa metrimäärää turvavälinä kaikissa nopeuksissa.',
    ],
    correct:1, explanation:'Kiinteä vertailukohta auttaa arvioimaan väliä tien päällä. Sama sekuntimäärä vastaa suuremmalla nopeudella pidempää matkaa.',
  },
  {
    kind:'text', ...wet, id:'vali-kiilaaja', section:'5 ja 20 §', reading:anticipation,
    prompt:'Auto vaihtaa sateella kaistaa tiiviisti eteesi ja jää samaan nopeuteen. Miten rakennat turvavälin takaisin tavallisessa liikenteessä?',
    choices:[
      'Kiihdytän lähemmäs, jotta kuljettaja vaihtaa pois kaistaltani.',
      'Pidän uuden lyhyen välin loppumatkan, koska toinen auto aiheutti tilanteen.',
      'Kevennän kaasua ja annan välin kasvaa hallitusti.',
    ],
    correct:2, explanation:'Oman auton etäisyys pitää sovittaa muuttuneeseen tilanteeseen. Hallittu nopeuden vähennys antaa myös takana tuleville aikaa reagoida.',
  },
  {
    kind:'text', ...ice, id:'keli-rajoitus-jaakelissa', section:'5 §', reading:weather,
    prompt:'Tie muuttuu paljaasta asfaltista peilijääksi heti nopeusrajoitusmerkin jälkeen. Miten valitset ajonopeuden?',
    choices:[
      'Arvioin pidon uudelleen ja hiljennän ennen jäistä osuutta.',
      'Pidän merkin osoittaman nopeuden, koska se on asetettu juuri tälle tielle.',
      'Siirryn lähemmäs edellä ajavaa, jotta näen hänen jarrutuksensa aiemmin.',
    ],
    correct:0, explanation:'Nopeusrajoitus on yläraja. Kelin edellyttämä turvallinen nopeus voi jäädä siitä selvästi.',
  },
  {
    kind:'text', ...ice, id:'keli-silta', section:'4 ja 5 §', reading:blackIce,
    prompt:'Ilma on lähellä nollaa. Lähestyt siltaa, vaikka tie ennen siltaa on näyttänyt kuivalta. Mihin varaudut?',
    choices:[
      'Pidon voi päätellä varmasti viimeisestä kilometristä.',
      'Sillan pinta voi olla muuta tietä liukkaampi, joten sovitan nopeuden ennen sillalle ajoa.',
      'Sillan kaiteet estävät tienpinnan jäätymisen.',
    ],
    correct:1, explanation:'Sillan kansi jäähtyy myös alapuolelta. Aiemman tienpinnan tuntuma ei takaa samaa pitoa sillalla.',
  },
  {
    kind:'text', ...iceCorner, id:'keli-musta-jaa', section:'4 ja 5 §', reading:blackIce,
    prompt:'Syysaamuna varjoisan mutkan pinta näyttää tummalta ja kostealta. Lämpötila on lähellä nollaa. Mikä on perusteltu tulkinta?',
    choices:[
      'Jäätä voi olla vain kohdassa, jossa näkyy valkoista huurretta.',
      'Musta asfaltti kertoo, että pito on varmasti kesäkelin veroinen.',
      'Ohut jää voi olla vaikea erottaa märästä pinnasta.',
    ],
    correct:2, explanation:'Ohut jää voi jättää päällysteen värin näkyviin. Ennakoi pidon mahdollinen heikkeneminen jo ennen mutkaa.',
  },
  {
    kind:'text', driveId:'koivula-pedestrian-snowfall', driveGoal:'Aloita hidastaminen lumisella tiellä ennen suojatietä ja anna jalankulkijalle tilaa.', id:'keli-ensilumi', section:'5 ja 20 §', reading:weather,
    prompt:'Ajon alussa tie oli sula. Nyt vilkas risteys on tuoreen lumen peitossa. Mitä muutat lähestymisessäsi?',
    choices:[
      'Aloitan hidastamisen aiemmin ja jätän enemmän tilaa edellä ajavaan.',
      'Käytän kesältä tuttua jarrutuskohtaa muuttamatta nopeutta.',
      'Jarrutan vasta pysäytysviivan luona, missä lumi näyttää sileältä.',
    ],
    correct:0, explanation:'Uusi pinta muuttaa käytettävissä olevaa pitoa. Aikaisempi hidastaminen jättää varaa pysähtyä ennen jonoa tai viivaa.',
  },
  {
    kind:'text', ...corner, id:'keli-mutka-tulonopeus', section:'5 §',
    prompt:'Lähestyt lumista kaarretta suoralla tiellä. Milloin suurin tarvittava nopeuden vähennys kannattaa tehdä?',
    choices:[
      'Vasta mutkan jyrkimmässä kohdassa samalla, kun lisään ohjausta.',
      'Jo suoralla ennen kaarteeseen ohjaamista.',
      'Vasta kun ulkokaarteen reunaviiva jää auton alle.',
    ],
    correct:1, explanation:'Kaarteessa osa renkaiden pidosta tarvitaan auton suunnan muuttamiseen. Maltillinen tulonopeus jättää enemmän varaa ohjaukselle.',
  },
  {
    kind:'text', ...iceCorner, id:'keli-jaakaarre', section:'5 §',
    prompt:'Jäisessä mutkassa auto alkaa kulkea kohti ulkoreunaa. Mikä muutos seuraavan yrityksen alussa auttaa pitämään saman kaarteen ajolinjan?',
    choices:[
      'Valitsen suuremman tulonopeuden, jotta liukas kohta kestää vähemmän aikaa.',
      'Aloitan lähempää vastaantulevien kaistaa saadakseni enemmän tilaa.',
      'Valitsen pienemmän tulonopeuden ennen kaarretta.',
    ],
    correct:2, explanation:'Sama kaarresäde vaatii suuremmalla nopeudella enemmän sivuttaispitoa. Nopeuden pienentäminen laskee pitovaatimusta.',
  },
  {
    kind:'text', ...ruts, id:'keli-polanne', section:'5 §',
    prompt:'Lumisen tien ajourat kiiltävät jäästä, ja urien välissä näkyy karkeampaa lunta. Mikä on tärkeää ajolinjan kannalta?',
    choices:[
      'Pito voi vaihtua kesken ohjausliikkeen, kun pyörät ylittävät uran reunan.',
      'Kaikki saman kaistan kohdat tarjoavat saman pidon.',
      'Syvin ura antaa aina parhaan mahdollisen pidon kaarteeseen.',
    ],
    correct:0, explanation:'Tienpinta voi vaihtua yksittäisenkin renkaan alla. Maltillinen nopeus antaa aikaa mukauttaa ohjausta pidon muuttuessa.',
  },
  {
    kind:'text', ...avoid, id:'keli-vaisto', section:'4 ja 5 §',
    prompt:'Kartiot pakottavat väistämään lumella. Miksi aiemmin havaittu este parantaa onnistumisen mahdollisuutta?',
    choices:[
      'Nopea havainto kasvattaa renkaiden ja lumen välistä kitkaa.',
      'Voin laskea nopeutta ja suunnitella loivemman ohjausliikkeen.',
      'Ajoissa nähty este poistuu, kun painan jarrun pohjaan.',
    ],
    correct:1, explanation:'Ennakointi lisää käytössä olevaa aikaa ja tilaa. Pidon raja pysyy samana, mutta auton suunnan ei tarvitse muuttua yhtä äkillisesti.',
  },
  {
    kind:'text', ...ice, id:'keli-neliveto', section:'5 §',
    prompt:'Nelivetoinen auto lähtee liukkaasta risteyksestä vaivattomasti. Mitä liikkeellelähdöstä voi päätellä edessä olevasta pysähtymisestä?',
    choices:[
      'Neliveto puolittaa jarrutusmatkan kaikissa keleissä.',
      'Jos pyörät eivät luista lähdössä, jarrutusmatka on sama kuin kuivalla.',
      'Hyvä liikkeellelähtö ei vielä osoita, että pysähtymismatka olisi lyhyt.',
    ],
    correct:2, explanation:'Vetävien pyörien määrä auttaa välittämään voimaa lähdössä. Jarrutuksessa ratkaisevat muun muassa nopeus ja renkaiden pito tienpintaan.',
  },
  {
    kind:'text', ...wet, id:'keli-vesiurassa', section:'5 §',
    prompt:'Rankkasateessa ajouriin on kertynyt näkyvästi vettä. Mikä on järkevä ensimmäinen päätös ennen vesikerrosta?',
    choices:[
      'Pienennän nopeutta ajoissa ja pidän ajolinjan hallittuna.',
      'Kiihdytän, jotta renkaat ehtivät syrjäyttää enemmän vettä.',
      'Teen äkillisen kaistanvaihdon tarkistamatta viereistä liikennettä.',
    ],
    correct:0, explanation:'Veden määrä ja nopeus vaikuttavat vesiliirron riskiin. Nopeutta kannattaa sovittaa ennen kuin renkaiden ote heikkenee.',
  },
  {
    kind:'text', ...wet, id:'keli-roiske', section:'5 ja 20 §', reading:weather,
    prompt:'Kuorma-auton renkaista nouseva vesisumu peittää näkymää eteen. Miten saat lisää aikaa havaita jonon hidastuminen?',
    choices:[
      'Ajan mahdollisimman lähelle kuorma-auton perää sen valoja seuraten.',
      'Kasvatan etäisyyttä ja sovitan nopeuden näkyvyyteen.',
      'Pidän välin muuttumattomana ja katson pelkästään tien reunaviivaa.',
    ],
    correct:1, explanation:'Suurempi väli antaa aikaa havaita muutokset. Kun näkymä lyhenee, tarvitaan myös siihen sopiva nopeus.',
  },
  {
    kind:'text', ...bank, id:'keli-maki-nakema', section:'5 §',
    prompt:'Lähestyt kuperaa mäenharjaa, jonka takana tietä ei vielä näy. Mikä määrää sopivan lähestymisnopeuden?',
    choices:[
      'Oletan tien olevan vapaa, koska reitti on minulle tuttu.',
      'Pidän edellisen suoran nopeuden, jos takana ei näy liikennettä.',
      'Minun pitää pystyä pysähtymään vapaaksi näkemälläni tieosuudella.',
    ],
    correct:2, explanation:'Näkemä voi lyhentyä myös tien muodon vuoksi. Valitse nopeus ennen kuin harjanne peittää seuraavan tieosuuden.',
  },
  {
    kind:'text', ...school, id:'keli-lumivalli-lapsi', section:'4 ja 29 §',
    prompt:'Lapset laskevat liukurilla pihan lumivallilta lähellä katua. Mikä havainnoinnissa on olennaista?',
    choices:[
      'Arvioin myös, mihin lapsi voi seuraavaksi liukua, ja varaan pysähtymistilaa.',
      'Seuraan vain sitä, onko ajoradalla juuri nyt joku.',
      'Päätän lasten liikesuunnan pelkästään heidän katseestaan.',
    ],
    correct:0, explanation:'Lapsen liike voi jatkua ajoradalle nopeasti. Erityinen varovaisuus tarkoittaa myös seuraavan mahdollisen liikkeen ennakointia.',
  },
  {
    kind:'text', ...snow, id:'keli-jono-hidastuu', section:'4 ja 20 §', reading:anticipation,
    prompt:'Näet usean auton jarruvalot kauempana lumisessa jonossa, mutta edelläsi ajava etenee vielä tasaisesti. Miten hyödynnät havaintoa?',
    choices:[
      'Odotan aina oman edellä ajavan voimakasta jarrutusta ennen mitään muutosta.',
      'Kevennän kaasua ja varaudun siihen, että hidastuminen etenee omalle kohdalleni.',
      'Kavennan väliä, jotta muut eivät ehdi jonoon väliimme.',
    ],
    correct:1, explanation:'Kauemmas katsomalla voit hidastaa asteittain ja säilyttää välin. Et jää pelkän viime hetken jarrutuksen varaan.',
  },
  {
    kind:'text', ...dusk, id:'valo-paiva', section:'49 §',
    prompt:'Ajat henkilöautolla keskellä kirkasta päivää ja näkyvyys on hyvä. Mikä on etuvalojen käytön lähtökohta ajossa?',
    choices:[
      'Ajan ilman valoja taajamassa, koska näen tien itse.',
      'Käytän pelkästään seisontavaloja kaikessa päivänvalossa.',
      'Käytän ajovaloja tai huomiovaloja.',
    ],
    correct:2, explanation:'Myös hyvässä päivänvalossa henkilöautossa käytetään ajon aikana ajovaloja tai huomiovaloja.',
  },
  {
    kind:'text', ...dusk, id:'valo-hamara', section:'49 §',
    prompt:'Ilta hämärtyy. Auton huomiovalot palavat edessä, mutta takavalot ovat pimeinä. Mitä teet?',
    choices:[
      'Valitsen valaistuksen, jolla ajovalot ja takavalot palavat.',
      'Jätän huomiovalot päälle yksinään, jos näen kaistaviivat.',
      'Sytytän vain takasumuvalon korvaamaan muut takavalot.',
    ],
    correct:0, explanation:'Hämärässä muun liikenteen on voitava havaita auto myös takaa. Varmista valojen toiminta, vaikka autossa olisi automaattiasento.',
  },
  {
    kind:'text', ...wet, id:'valo-paivasade', section:'49 §',
    prompt:'Kello on vasta keskipäivä, mutta voimakas sade heikentää näkyvyyttä selvästi. Miksi tarkistat ajovalot ja takavalot?',
    choices:[
      'Ne ovat ajossa tarpeen vain auringonlaskun jälkeen.',
      'Heikentynyt näkyvyys edellyttää niiden käyttöä myös päivällä.',
      'Niitä tarvitaan vain, jos perässä ajaa jo toinen ajoneuvo.',
    ],
    correct:1, explanation:'Kellonajan lisäksi ratkaisevat todelliset näkyvyysolosuhteet. Kirkas ympäristövalo saattaa pitää auton huomiovalotilassa sateestakin huolimatta.',
  },
  {
    kind:'text', ...night, id:'valo-kohtaaminen', section:'49 §',
    prompt:'Vastaantuleva auto ilmestyy valaisemattoman tien kaarteesta. Millä perusteella päätät siirtyä kaukovaloilta lähivaloille?',
    choices:[
      'Odotan aina siihen asti, että autot ovat rinnakkain.',
      'Odotan vastaantulijan antamaa valomerkkiä ennen vaihtamista.',
      'Vaihdan ennen kuin kaukovaloni voivat häikäistä toista kuljettajaa.',
    ],
    correct:2, explanation:'Häikäisyn mahdollisuus ratkaisee. Tarkka vaihtokohta riippuu muun muassa tien muodosta ja ajoneuvojen sijainnista.',
  },
  {
    kind:'text', ...night, id:'valo-edella', section:'49 §',
    prompt:'Saavutat pimeällä samaan suuntaan ajavan henkilöauton ja ajat jo lähellä sen takana. Miten käytät valoja?',
    choices:[
      'Käytän lähivaloja ja säilytän turvallisen välin.',
      'Pidän kaukovalot päällä, kunhan vastaan ei näy ketään.',
      'Sammutan kaikki etuvalot, koska edellä ajavan valot valaisevat tien.',
    ],
    correct:0, explanation:'Lähellä toisen ajoneuvon takana ajettaessa kaukovalot ovat kielletyt. Valo voi osua edellä ajavan peileihin.',
  },
  {
    kind:'text', ...dark, id:'valo-katuvalaistus', section:'49 §',
    prompt:'Valaisematon tie vaihtuu toimivilla katuvaloilla valaistuksi kaduksi. Miten muutat valojen käyttöä pimeällä?',
    choices:[
      'Jatkan kaukovaloilla, jos kadulla ei juuri nyt näy autoja.',
      'Siirryn lähivaloille ja pidän takavalot toiminnassa.',
      'Sammutan ajovalot koko valaistun osuuden ajaksi.',
    ],
    correct:1, explanation:'Valaistulla tiellä ei käytetä kaukovaloja. Katuvalaistus ei poista auton oman valaistuksen tarvetta pimeällä.',
  },
  {
    kind:'text', ...night, id:'valo-palautus', section:'5 ja 49 §',
    prompt:'Kohtaaminen on ohi valaisemattomalla maantiellä. Edessä ei ole muita ajoneuvoja, etkä häikäise ketään. Mikä auttaa tarkastamaan pientareen pidemmältä?',
    choices:[
      'Jätän katseen juuri ohittamani auton peilikuvaan.',
      'Sammutan etuvalot hetkeksi, jotta silmät tottuvat pimeään.',
      'Palautan kaukovalot ja tarkistan myös tien reunat.',
    ],
    correct:2, explanation:'Kun käyttöedellytykset täyttyvät, kaukovalot pidentävät havaintoaluetta. Valojen vaihdon jälkeen pientareelta voi paljastua aiemmin katveeseen jäänyt kulkija.',
  },
  {
    kind:'text', ...night, id:'valo-lahivalomatka', section:'5 §',
    prompt:'Kohtaamisen ajaksi vaihdetut lähivalot valaisevat selvästi lyhyemmän tieosuuden. Miten tämä vaikuttaa ajamiseen?',
    choices:[
      'Arvioin uudelleen, ehdinkö pysähtyä nyt näkyvällä matkalla, ja hidastan tarvittaessa.',
      'Pidän nopeuden aina samana, koska kaukovalot palaavat pian käyttöön.',
      'Siirryn keskiviivan päälle saadakseni vastaantulijan valokeilan käyttööni.',
    ],
    correct:0, explanation:'Vapaaksi todettu matka voi lyhentyä heti valoja vaihdettaessa. Nopeuden pitää sopia myös kohtaamisen aikaiseen näkyvyyteen.',
  },
  {
    kind:'text', driveId:'koivula-pedestrian-fog', driveGoal:'Kokeile etusumuvaloja sumussa. Vertaa tien reunojen valaistusta ja sovita nopeutesi siihen, mitä näet.', id:'valo-sumuvalot', section:'49 §',
    prompt:'Millaisessa säätilanteessa henkilöauton etusumuvaloja saa käyttää?',
    choices:[
      'Aina hämärän alkaessa, vaikka sää olisi kirkas.',
      'Sumussa tai voimakkaassa sateessa.',
      'Aina, kun tien pinta on märkä sateen jo lakattua ja näkyvyys on hyvä.',
    ],
    correct:1, explanation:'Etusumuvalojen käyttö on sidottu sumuun tai voimakkaaseen sateeseen. Pelkkä märkä päällyste kirkkaassa säässä ei riitä.',
  },
  {
    kind:'text', ...snow, id:'valo-takapoly', section:'49 §',
    prompt:'Taivaalta ei sada, mutta ajoviima nostaa tieltä niin paljon lunta, että autosi näkyy takaa erittäin huonosti. Mitä lisävaloa voit käyttää?',
    choices:[
      'Peruutusvaloja eteenpäin ajettaessa.',
      'Kaukovaloja takavalojen sijasta.',
      'Takasumuvaloa.',
    ],
    correct:2, explanation:'Myös tiestä nouseva lumi, pöly tai loka voi oikeuttaa takasumuvalon käyttöön, kun näkyvyys taaksepäin olennaisesti heikkenee.',
  },
  {
    kind:'text', ...wet, id:'valo-sumuvalot-pois', section:'49 §',
    prompt:'Olet ajanut sumussa takasumuvalo päällä. Sumu päättyy, sää kirkastuu eikä tiestä nouse näkyvyyttä heikentävää ainesta. Mitä teet?',
    choices:[
      'Sammutan takasumuvalon ja pidän olosuhteiden edellyttämät muut valot käytössä.',
      'Pidän takasumuvalon päällä loppumatkan varmuuden vuoksi.',
      'Sammutan tavalliset takavalot mutta jätän takasumuvalon päälle.',
    ],
    correct:0, explanation:'Lisävalon käyttöperuste päättyi. Kirkas takasumuvalo voi hyvällä näkyvyydellä häiritä takana ajavaa.',
  },
  {
    kind:'text', ...dark, id:'valo-heijastin', section:'4 ja 5 §',
    prompt:'Pimeän suojatien lähellä et näe yhtään heijastinta. Mitä tästä voi päätellä?',
    choices:[
      'Kaikki lähellä olevat jalankulkijat näkyisivät heijastimina.',
      'Siitä ei voi päätellä, että ylityspaikka olisi tyhjä.',
      'Suojatien voi ohittaa tarkistamatta sen reunoja.',
    ],
    correct:1, explanation:'Katso koko ylitysalue ja sovita nopeus näkyvyyteen. Tummiin vaatteisiin pukeutunut kulkija voi erottua vasta läheltä.',
  },
  {
    kind:'text', driveId:'koivula-pedestrian-low-sun', driveGoal:'Lähesty vastavalossa olevaa suojatietä niin, että ehdit antaa jalankulkijalle tilaa.', id:'valo-tuulilasi', section:'5 §', reading:weather,
    prompt:'Likainen tuulilasi hajottaa matalalta tulevaa valoa niin, että tien tapahtumia on vaikea erottaa. Miten toimit?',
    choices:[
      'Lisään nopeutta, jotta häikäisevä osuus päättyy nopeammin.',
      'Seuraan edellä ajavan perää aivan läheltä, jotta se varjostaa valoa.',
      'Vähennän nopeutta näkyvyyden mukaan ja puhdistan lasin turvallisesti ennen kuin jatkan huonossa näkyvyydessä.',
    ],
    correct:2, explanation:'Lasin lika voi voimistaa häikäisyä. Palauta näkyvyys ja valitse tarvittaessa turvallinen pysähtymispaikka puhdistamista varten.',
  },
  {
    kind:'text', ...dark, id:'valo-katve-kirkas', section:'4 ja 27 §',
    prompt:'Suojatien keskikohta on valaistu, mutta sen oikea pää jää varjoon. Mihin suuntaat havaintosi ennen suojatietä?',
    choices:[
      'Tarkistan myös varjoisan reunan ja valitsen nopeuden, josta voin pysähtyä.',
      'Katson vain valaistua keskikohtaa, koska kulkijat erottuvat siinä varmasti ajoissa.',
      'Seuraan pelkästään vastaan tulevan auton valoja.',
    ],
    correct:0, explanation:'Ylitys voi alkaa varjosta ennen kuin jalankulkija tulee kirkkaaseen kohtaan. Koko lähestymisalueen tarkistaminen antaa enemmän aikaa reagoida.',
  },
]
