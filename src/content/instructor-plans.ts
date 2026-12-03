import { lessons, type Lesson } from '../learning/lessons'
import { riskLessons } from './risk-lessons'

const motorway: Lesson = {
  number: 16, title: 'Moottoritiellä ajo', area: 'Moottoritie',
  goal: 'Suunnittele liittyminen, kaistan valinta ja poistuminen opasteiden avulla.',
  summary: '', tasks: [],
}

export const planLessons = [...lessons, ...riskLessons]
if (!planLessons.some(lesson => lesson.number === motorway.number)) planLessons.push(motorway)
planLessons.sort((a, b) => a.number - b.number)

export const teachingNotes: Record<number, { prepare: string, observe: string, debrief: string }> = {
  1: {
    prepare: 'Pyydä oppilasta näyttämään, miten hän valitsee ajoasennon ja tarkistaa näkyvyyden peileistä.',
    observe: 'Seuraa, tarkistaako oppilas oven, turvavyön ja kaikki kolme peiliä ennen tarkastuksen päättämistä.',
    debrief: 'Mikä jäi istuimen säädön jälkeen katveeseen? Miten tarkistaisit sen ennen lähtöä?',
  },
  2: {
    prepare: 'Valitkaa pysähtymiskohta etukäteen. Pyydä oppilasta näyttämään vaihde sekä kaasu- ja jarrupoljin.',
    observe: 'Katso, missä oppilas vapauttaa kaasun ja aloittaa jarrutuksen suhteessa pysähtymiskohtaan.',
    debrief: 'Miten muuttaisit jarrutuksen alkua, jotta auto pysähtyisi tavoitekohtaan?',
  },
  3: {
    prepare: 'Katsokaa porttirataa ja valitkaa ensimmäisen portin jälkeen seuraava katseen kohde.',
    observe: 'Seuraa auton paikkaa porttien välissä ja sitä, milloin oppilas alkaa suoristaa ohjausta.',
    debrief: 'Missä portissa jouduit korjaamaan eniten? Mihin suuntaisit katseen seuraavalla ajolla?',
  },
  4: {
    prepare: 'Käykää paikallaan läpi peruutusreitti ja ne kohdat, joissa kulkija voisi jäädä auton katveeseen.',
    observe: 'Seuraa havaintoja ennen liikkeellelähtöä ja peruuttamisen aikana sekä auton etukulmien tilaa käännettäessä.',
    debrief: 'Missä kohdassa näkyvyys heikkeni? Milloin pysähtyisit tarkistamaan tilan?',
  },
  5: {
    prepare: 'Piirtäkää tasa-arvoinen risteys. Pyydä oppilasta merkitsemään, mistä hän odottaa muuta liikennettä.',
    observe: 'Vertaa lähestymistä tyhjässä risteyksessä ja oikealta tulevan auton kohdalla. Missä oppilas saa riittävän näkymän?',
    debrief: 'Mistä tiesit, että voit jatkaa? Mikä havainto olisi saanut sinut vielä odottamaan?',
  },
  6: {
    prepare: 'Pyydä oppilasta osoittamaan, mistä kävelijä tai pyöräilijä voi tulla auton ajolinjalle.',
    observe: 'Katso, hidastaako oppilas näkemäesteen kohdalla ja tarkistaako hän kääntyessään myös pyörätien suunnan.',
    debrief: 'Milloin huomasit kulkijan ensimmäisen kerran? Mikä auttoi jättämään hänelle tilaa?',
  },
  7: {
    prepare: 'Etsikää lähestymiskuvasta liikennemerkki, pysäytysviiva ja kohta, josta näkee risteävälle tielle.',
    observe: 'Seuraa pysähtymistä STOP-tehtävässä sekä sitä, tarkistaako oppilas liikenteen uudelleen ennen liittymistä.',
    debrief: 'Mistä kohdasta näit parhaiten? Miten toimit, jos viivalta ei näy tarpeeksi?',
  },
  8: {
    prepare: 'Seuratkaa sormella reitti liittymästä toiseen poistumishaaraan ja nimetkää matkalla ylitettävät suojatiet.',
    observe: 'Katso valittu liittymisväli sekä vilkun ja poistumissuunnan tarkistuksen ajoitus.',
    debrief: 'Mistä tunnistit oman poistumishaarasi ja mitä tarkistit ennen poistumista?',
  },
  9: {
    prepare: 'Pyydä oppilasta etsimään oman kaistansa opastin ja pysäytysviiva sekä kuvailemaan vasemman käännöksen ajolinja.',
    observe: 'Vertaa toimintaa punaisella, vaihtuvalla valolla ja nuolivalolla. Seuraa, mille kaistalle käännös päättyy.',
    debrief: 'Miten nopeus ja etäisyys viivaan vaikuttivat päätökseesi valon vaihtuessa?',
  },
  10: {
    prepare: 'Etsikää viereisellä kaistalla olevan auton mahdolliset katvepaikat kummaltakin puolelta.',
    observe: 'Tarkkaile peilin, vilkun ja olkatarkistuksen ajoitusta sekä sitä, säilyykö viereisen auton etenemistila.',
    debrief: 'Mikä havainto olisi saanut sinut siirtämään kaistanvaihtoa?',
  },
  11: {
    prepare: 'Pyydä oppilasta ennakoimaan erikseen pysäkille hidastavan bussin ja pysäkiltä lähtevän bussin liike.',
    observe: 'Katso, milloin oppilas huomaa bussin aikeen ja miten seurantaetäisyys muuttuu bussin hidastaessa.',
    debrief: 'Mistä päättelit, että bussi oli lähdössä, ja mitä teit heti sen jälkeen?',
  },
  12: {
    prepare: 'Piirtäkää suora ruutu, vinoruutu ja kadunvarsitasku. Merkitkää kunkin lähestymissuunta.',
    observe: 'Katso auton kulmien liikerataa, tilan tarkistamista ennen peruutusta ja auton lopullista paikkaa.',
    debrief: 'Missä kohdassa kannatti pysähtyä ja korjata ajolinjaa? Mikä näkymä auttoi siinä?',
  },
  13: {
    prepare: 'Verratkaa oikealle ja vasemmalle liittymisen ajolinjoja. Pyydä oppilasta nimeämään tarkistettavat liikennesuunnat.',
    observe: 'Seuraa valittua väliä ja sitä, kuinka nopeasti lähestyvä auto saavuttaa liittymän.',
    debrief: 'Mistä arvioit lähestyvän auton nopeuden? Millä perusteella jättäisit välin käyttämättä?',
  },
  14: {
    prepare: 'Käykää läpi näkyvä tieosuus, vastaantulija ja kohta, johon ohituksen jälkeen pitäisi mahtua palaamaan.',
    observe: 'Vertaa oppilaan päätöstä kohtaamisessa ja vapaalla tieosuudella. Katso väli ohitettavaan ennen ja jälkeen ohituksen.',
    debrief: 'Mikä sai sinut pysymään takana tai aloittamaan ohituksen? Milloin teit päätöksen?',
  },
  15: {
    prepare: 'Anna oppilaalle määränpää. Pyydä häntä lukemaan ensimmäinen opaste ja kertomaan seuraava reittivalintansa.',
    observe: 'Anna oppilaan suunnistaa itsenäisesti. Seuraa, kuinka ajoissa hän valmistautuu viitan osoittamaan käännökseen.',
    debrief: 'Mikä opaste ratkaisi reittivalinnan? Miten jatkaisit turvallisesti, jos liittymä jäisi taakse?',
  },
  16: {
    prepare: 'Valitkaa kartalta moottoritien liittymä ja poistumisramppi. Osoittakaa kiihdytyskaista ja ensimmäinen poistumisopaste.',
    observe: 'Pyydä oppilasta kuvaamaan, miten hän vertaa nopeuksia, etsii liittymisvälin ja perustelee kaistan valinnan ennen poistumista.',
    debrief: 'Miten suunnittelisit uuden reitin, jos huomaisit poistumisliittymän liian myöhään?',
  },
  17: {
    prepare: 'Tarkastelkaa simulaattorin väistörataa ja jäistä kaarretta. Pyydä oppilasta ennustamaan, missä nopeuden pitää jo olla pienempi.',
    observe: 'Katso uusinnasta nopeus ohjauksen alkaessa sekä auton paikka väistön jälkeen ja kaarteen ulkoreunalla.',
    debrief: 'Mitä muuttaisit ennen ohjausliikettä, jotta pysyisit ajolinjalla?',
  },
  18: {
    prepare: 'Vertailkaa suojatien reunan ja valaisemattoman pientareen näkyvyyttä. Sopikaa, miten oppilas ilmoittaa havainnostaan.',
    observe: 'Katso, missä kohdassa oppilas havaitsee jalankulkijan ja miten hän käyttää ajovaloja kohtaamisessa.',
    debrief: 'Milloin kulkija erottui taustasta? Miten sovittaisit nopeuden näkyvään tieosuuteen?',
  },
  19: {
    prepare: 'Pysäyttäkää mielessänne tilanne ennen suojatietä. Pyydä oppilasta osoittamaan pakettiauton ja lumivallin peittämät alueet.',
    observe: 'Seuraa, missä oppilas hidastaa ja missä hän varmistaa, että näkemäesteen takaa tuleville jää tilaa.',
    debrief: 'Mitä et vielä voinut nähdä ensimmäisestä havaintopaikasta? Miten se vaikutti etenemiseesi?',
  },
  20: {
    prepare: 'Kirjatkaa ennuste neljälle simulaattoriajolle. Vertailkaa 20 ja 50 km/h lähtönopeuksia kuivalla asfaltilla ja jäällä.',
    observe: 'Kirjatkaa ennen jarrutusta kuljettu matka ja jarrutusmatka erikseen. Verratkaa ensin saman pinnan ajoja, sitten samaa nopeutta.',
    debrief: 'Mikä matka muuttui eniten ja miksi? Miten muuttaisit tämän perusteella omaa turvaväliäsi?',
  },
}
