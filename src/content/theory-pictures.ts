import type { TheoryQuestion } from './theory'

const files = import.meta.glob<string>('../art/theory/*.webp',{eager:true,import:'default',query:'?url'})
export const theoryPictureUrl = (id: string) => files['../art/theory/'+id+'.webp']

export const roadPictures: Extract<TheoryQuestion,{kind:'picture'}>[] = [
  {
    id:'kuva-asemakatu-auto-rinnalla',kind:'picture',scene:{scenarioId:'koivula-emergency-behind',description:'Takapeili on korostettu. Sinisen auton kylkeä näkyy tuulilasin oikeassa alakulmassa aivan oman auton vieressä.'},
    prompt:'Voitko siirtyä heti oikealle antamaan tilaa takaa tulevalle ambulanssille, kun sininen auto näkyy tässä kohdassa?',correct:1,
    explanation:'Sininen auto on vielä vieressäsi. Anna sille tilaa edetä ja tarkista vapaa väli ennen kuin ohjaat oikealle.',section:'10 ja 35 §',
  },
  {
    id:'kuva-asemakatu-oikea-tila',kind:'picture',scene:{scenarioId:'koivula-emergency-behind',description:'Oikea vilkku palaa. Sinisen auton perä näkyy edessä oikealla ja katkoviiva erottaa sen kaistan kuljettajan kaistasta.'},
    prompt:'Pitääkö siniseen autoon säilyttää turvaväli myös silloin, kun siirryt sen taakse väistääksesi ambulanssia?',correct:0,
    explanation:'Siirry vasta sellaiseen väliin, että voit seurata edellä ajavan liikkeitä ja tarvittaessa jarruttaa turvallisesti.',section:'10, 20 ja 35 §',
  },
  {
    id:'kuva-asemakatu-ambulanssi-rinnalla',kind:'picture',scene:{scenarioId:'koivula-emergency-behind',description:'Vasemman sivuikkunan täyttää keltainen ambulanssi, jonka kyljessä lukee ENSIHOITO. Ambulanssin takapyörä näkyy sivulla.'},
    prompt:'Onko koko ambulanssi jo ohittanut oman autosi?',correct:1,
    explanation:'Kun näet kyljen vierelläsi, ajoneuvot ovat edelleen rinnakkain. Säilytä vakaa ajolinja ja anna ambulanssin peränkin edetä.',section:'10 §',
  },
  {
    id:'kuva-asemakatu-ambulanssi-edella',kind:'picture',scene:{scenarioId:'koivula-emergency-behind',description:'Vasemman kaistan kohdalla näkyy ambulanssin keltainen takaosa. Omalla kaistalla edessä oikealla kulkee sininen auto.'},
    prompt:'Saako ambulanssin perään vaihtava henkilöauto käyttää ambulanssin hälytysajoa perusteena sivuuttaa muun liikenteen väistämisvelvollisuudet?',correct:1,
    explanation:'Ambulanssille annettu esteetön kulku koskee tässä tilanteessa ambulanssia. Sitä seuraava tavallinen auto vastaa omasta kaistanvaihdostaan ja noudattaa liikennesääntöjä.',section:'10 ja 35 §',
  },
  {
    id:'kuva-asemakatu-yhdistyminen',kind:'picture',scene:{scenarioId:'koivula-zipper',description:'Oikealla on kaksi sinistä merkkiä. Lähimmässä kaksi punaista haaraa yhtyy yhdeksi nuoleksi. Sinistä autoa näkyy vasemmalla vieressä ja punainen auto peilissä.'},
    prompt:'Kertooko lähin merkki, että molemmilta kaistoilta siirrytään jatkuvalle kaistalle vuorotellen?',correct:0,
    explanation:'E30 osoittaa kahden ajokaistan yhdistymisen. Seuraa viereisen jonon järjestystä ja sovita nopeutesi turvalliseen väliin.',section:'liite 3.5, E30',
  },
  {
    id:'kuva-asemakatu-taaempi',kind:'picture',scene:{scenarioId:'koivula-zipper',description:'Kuljettaja katsoo vasemman olan yli. Punaisen auton keula näkyy vasemmalla takaviistossa. Mittariston vasen vilkku on päällä.'},
    prompt:'Antaako palava vilkku yksin varmuuden siitä, että kuvassa näkyvän punaisen auton eteen mahtuu?',correct:1,
    explanation:'Vilkku kertoo aikomuksesta. Arvioi myös taaemman auton etäisyys ja lähestymisnopeus, jotta se voi jatkaa turvallisesti.',section:'35 ja 48 §',
  },
  {
    id:'kuva-asemakatu-jonovali',kind:'picture',scene:{scenarioId:'koivula-zipper',description:'Sininen auto ajaa edessä ja punainen näkyy takapeilissä. Tien kapealla osuudella molemmilla reunoilla on reunapaalut.'},
    prompt:'Onko kuvan järjestys yhdenmukainen sen kanssa, että kuljettaja on liittynyt vetoketjussa sinisen auton jälkeen ja ennen punaista?',correct:0,
    explanation:'Sininen näkyy nyt tuulilasin ja punainen peilin kautta. Säilytä väli eteen myös sen jälkeen, kun jonot ovat yhdistyneet.',section:'20 § ja liite 3.5, E30',
  },
  {
    id:'kuva-puistoympyra-tulo',kind:'picture',scene:{scenarioId:'koivula-roundabout-third',description:'Ennen kiertotilaa oikealla on kärkikolmio ja sen alla sininen pyöreä merkki, jossa on valkoisia kiertäviä nuolia. Sininen auto lähestyy vasemmalta.'},
    prompt:'Osoittaako kärkikolmion alla oleva sininen merkki pakollisen kiertosuunnan?',correct:0,
    explanation:'D2 määrää kiertosuunnan. Sen yläpuolella oleva B5 osoittaa tulosuunnan väistämisvelvollisuuden.',section:'8 § sekä liitteet 3.2 ja 3.4, B5 ja D2',
  },
  {
    id:'kuva-puistoympyra-rinnalla',kind:'picture',scene:{scenarioId:'koivula-roundabout-third',description:'Nopeusmittari näyttää nollaa. Oma auto seisoo valkoisten väistämiskolmioiden takana, ja sinisen auton kylki näkyy suoraan edessä kiertävällä ajokaistalla.'},
    prompt:'Olisiko nyt turvallista lähteä väistämisviivan yli suoraan sinisen auton rinnalle?',correct:1,
    explanation:'Ympyrässä ajava auto on edelleen tulokohdan edessä. Odota niin, että myös sen perä pääsee esteettä ohi.',section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-puistoympyra-tilaa',kind:'picture',scene:{scenarioId:'koivula-roundabout-third',description:'Sininen auto on jo edennyt oikealle ja sen perä näkyy ensimmäisen poistumishaaran luona. Väistämisviiva on vielä oman auton edessä. Nopeus on 3 km/h.'},
    prompt:'Pitääkö myös vasemmalta lähestyvä liikenne tarkistaa, vaikka sinisen auton perä on jo sivuuttanut tulokohdan?',correct:0,
    explanation:'Yksi auto on vapauttanut edessä olevan tilan. Ennen liittymistä on varmistettava, että myös seuraavaan kiertävään ajoneuvoon jää riittävä väli.',section:'4 ja 25 § sekä liite 3.2, B5',
  },
  {
    id:'kuva-ohitus-vastaantulija',kind:'picture',scene:{scenarioId:'koivula-overtaking-pass',description:'Vasemman vilkun ilmaisin on päällä. Katkoviivan tuntumassa kauempana näkyy kaksi autoa, yksi kummallakin kaistalla. Oma nopeus on 50 km/h.'},
    prompt:'Antaako kuvassa näkyvä vasen suuntamerkki kuljettajalle etusijan vastaantulijaan nähden?',correct:1,
    explanation:'Vilkku kertoo aikeesta. Ohittajan pitää itse varmistaa, että vastaantulijoiden kaista on vapaa koko ohituksen vaatimalta matkalta.',section:'32 ja 48 §',
  },
  {
    id:'kuva-ohitus-ajolinja',kind:'picture',scene:{scenarioId:'koivula-overtaking-pass',description:'Punainen auto lähestyy suoraan edestä. Keskiviivan katkoviiva näkyy vastaantulijan oikealla puolella kuvan keskellä, ja edellä ajava auto on kaukana sen takana.'},
    prompt:'Onko ohitusta turvallista jatkaa kuvassa näkyvää ajolinjaa pitkin?',correct:1,
    explanation:'Vastaantulija on jo lähellä. Ajolinjat ovat liian lähellä toisiaan, eikä paluuseen edellä ajavan etupuolelle ole tilaa.',section:'31 ja 32 §',
  },
  {
    id:'kuva-ohitus-jonossa',kind:'picture',scene:{scenarioId:'koivula-overtaking-meet',description:'Oma auto on kahden yhtenäisen keskiviivan oikealla puolella. Punainen auto lähestyy viivojen vasemmalta puolelta ja omalla kaistalla näkyy edellä ajava auto.'},
    prompt:'Voitko kohdata kuvassa lähestyvän punaisen auton pysymällä omalla kaistallasi ja jättämällä riittävän sivuvälin?',correct:0,
    explanation:'Jätä vastaantulijalle tilaa vasemmalle puolellesi. Säilytä myös etäisyys omaa kaistaa edellä ajavaan autoon.',section:'20 ja 30 §',
  },
  {
    id:'kuva-ohitus-sivuikkuna',kind:'picture',scene:{scenarioId:'koivula-overtaking-meet',description:'Katse on vasemmalle. Punaisen auton kylki täyttää suuren osan näkymästä. Tuulilasin kautta edessä avautuva tie on kuvan ulkopuolella.'},
    prompt:'Voitko pelkästään tästä sivunäkymästä päätellä, että vastaantulijan takana on riittävästi vapaata tietä ohitukseen?',correct:1,
    explanation:'Rinnalla oleva auto kertoo kohtaamisesta. Vastakkaisen kaistan liikenne ja tiemerkintä täytyy tarkistaa edestä.',section:'4 ja 32 §',
  },
  {
    id:'kuva-ohitus-seuraava',kind:'picture',scene:{scenarioId:'koivula-overtaking-meet',description:'Vihreä auto lähestyy kaksoissulkuviivan vasemmalla puolella. Omalla kaistalla ajaa edelleen auto edessä. Nopeusmittari näyttää 50 km/h.'},
    prompt:'Onko tässä tilanteessa perusteltua sovittaa vauhti edellä ajavan mukaan ja jättää sille turvaväli?',correct:0,
    explanation:'Vastakkainen kaista on käytössä ja sulkuviiva erottaa ajosuunnat. Kun jätät tilaa eteen, pystyt reagoimaan edellä ajavan nopeuden muutoksiin.',section:'20 § ja liite 4.1, K3',
  },
  {
    id:'kuva-peltotie-puhelin-viesti', kind:'picture', scene:{scenarioId:'peltotie-phone',description:'Ohjaamossa näkyy ilmoitus saapuneesta viestistä. Näkymä on eteenpäin, samalla kaistalla kulkee auto ja oma nopeus on 52 km/h.'},
    prompt:'Voitko ottaa puhelimen käteen tarkistaaksesi viestin lähettäjän kuvan tilanteessa?', correct:1,
    explanation:'Auto liikkuu maantiellä. Jätä viesti odottamaan pysäköintiä ja tarkkaile edellä ajavan liikkeitä.', section:'98 §',
  },
  {
    id:'kuva-peltotie-puhelin-pysahdys', kind:'picture', scene:{scenarioId:'peltotie-phone',description:'Nopeus on 0 km/h ja vaihde D. Auto on omalla ajokaistalla kaksinkertaisen sulkuviivan oikealla puolella. Edessä on sininen auto ja vastakkaista kaistaa lähestyy toinen auto.'},
    prompt:'Onko auto kuvassa pysäköity liikenteen ulkopuolelle viestin lukemista varten?', correct:1,
    explanation:'Kuljettaja on pysähtynyt ajokaistalle seuraamaan liikennetilannetta. Varaudu liikenteen liikkeellelähtöön ja käsittele viesti sopivalla pysäköintipaikalla.', section:'3 ja 98 §',
  },
  {
    id:'kuva-peltotie-kortti-tarjous', kind:'picture', scene:{scenarioId:'peltotie-passenger',description:'Tuulilasista näkyy edessä kulkeva auto. Ohjaamossa matkustaja tarjoaa kutsukorttia luettavaksi. Nopeusmittari näyttää 52 km/h.'},
    prompt:'Voitko tässä vaiheessa pyytää matkustajaa kertomaan asian myöhemmin ja jatkaa edellä ajavan seuraamista?', correct:0,
    explanation:'Kuljettaja katsoo vielä eteen. Kortin lukemisen voi siirtää tauolle, jolloin katsetta ei tarvitse irrottaa tiestä.', section:'3 ja 5 §',
  },
  {
    id:'kuva-peltotie-kortti-lukeminen', kind:'picture', scene:{scenarioId:'peltotie-passenger',description:'Katse on oikealle tien sivuun. Kutsukortin teksti on näkyvissä, edellä ajanut auto on näkymän ulkopuolella ja nopeus on 50 km/h.'},
    prompt:'Pystyykö kuljettaja kuvan katseensuunnasta näkemään edellä ajavan jarruvalojen syttymisen?', correct:1,
    explanation:'Oikealle suunnatusta näkymästä puuttuu edessä oleva ajokaista. Palauta huomio tiehen ja arvioi ajoneuvojen väli uudelleen.', section:'4 ja 20 §',
  },
  {
    id:'kuva-peltotie-vireys-oire', kind:'picture', scene:{scenarioId:'peltotie-fatigue',description:'Nopeus on 47 km/h. Teksti kertoo silmäluomien painumisesta ja toistuvasta haukottelusta. Tien oikealle puolelle avautuu levähdysalue.'},
    prompt:'Onko väsymyksen vuoksi aihetta valmistautua siirtymään kuvassa näkyvälle levähdysalueelle?', correct:0,
    explanation:'Vireyden heikkeneminen on huomattu jo ennen liittymää. Tarkista muu liikenne, näytä vilkkua ja hidasta ajoissa turvallista pysäköintiä varten.', section:'17 ja 48 §',
  },
  {
    id:'kuva-peltotie-vireys-tauko', kind:'picture', scene:{scenarioId:'peltotie-fatigue',description:'Auto seisoo levähdysalueella maantien oikealla puolella. Mittari näyttää 0 km/h, vaihde on P ja ohjaamossa näkyy yhä väsymyksestä kertova teksti.'},
    prompt:'Pitääkö kuljettajan arvioida vireytensä ennen kuin hän lähtee tästä paikasta uudelleen liikenteeseen?', correct:0,
    explanation:'Pysäköinti mahdollistaa levon. Kuljettaja voi jatkaa matkaa itse vasta, kun hänen ajokuntonsa riittää turvalliseen ajoon.', section:'17 §',
  },
  {
    id:'kuva-koivukatu-ambulanssi-vasen', kind:'picture', scene:{scenarioId:'koivula-emergency-crossing',description:'Auto seisoo ennen risteystä. Vasemmalla poikkikadulla näkyy keltainen ensihoitoauto, jonka katolla palaa sininen valo. Sen keula osoittaa oikealle kohti risteystä.'},
    prompt:'Sireeni kuuluu. Voitko lähteä ambulanssin eteen sillä perusteella, että lähestyt sitä oikealta?', correct:1,
    explanation:'Anna hälytysääntä ja sinivaloja käyttävälle ambulanssille tilaa. Tässä tilanteessa sen ajoreitti kulkee suoraan oman kaistasi poikki.', section:'10 §',
  },
  {
    id:'kuva-koivukatu-ambulanssi-edessa', kind:'picture', scene:{scenarioId:'koivula-emergency-crossing',description:'Keltaisen ensihoitoauton kylki näkyy tuulilasin keskellä poikittain ajosuuntaan nähden. Ambulanssin takapyörät ovat vielä keskiviivan jatkeen vasemmalla puolella. Oma nopeus on 0 km/h.'},
    prompt:'Onko risteyksen poikki ajavalle ambulanssille edelleen jätettävä tilaa kuvan hetkellä?', correct:0,
    explanation:'Ambulanssi on suoraan pysähtyneen auton ajolinjalla. Odota ennen risteystä ja anna sen jatkaa esteettä.', section:'10 §',
  },
  {
    id:'kuva-koivukatu-ambulanssi-oikea', kind:'picture', scene:{scenarioId:'koivula-emergency-crossing',description:'Ensihoitoauto on tuulilasin oikealla puolella ja sen perä on jo ohittanut oman ajolinjan. Oma auto seisoo yhä ennen risteystä.'},
    prompt:'Riittääkö yhden ambulanssin poistuminen ajolinjalta ainoaksi tarkistukseksi ennen liikkeellelähtöä?', correct:1,
    explanation:'Tarkista myös sivukadut. Ambulanssin takaa voi lähestyä toinen ajoneuvo, jonka peittona ambulanssi hetkeä aiemmin oli.', section:'4 ja 10 §',
  },
  {
    id:'kuva-metsatie-hirvi-piennar', kind:'picture', scene:{scenarioId:'metsatie-moose',description:'Hämärän tien oikean reunaviivan ulkopuolella erottuu tumma hirvi metsän edessä. Mittarissa näkyvät rajoitus 60 ja nopeus 43 km/h.'},
    prompt:'Riittääkö kuvan nopeusrajoituksen alittaminen yksin perusteeksi pitää nopeus ennallaan hirveä lähestyessä?', correct:1,
    explanation:'Arvioi myös näkyvyys, eläimen sijainti ja pysähtymistila. Oikealla oleva hirvi voi liikkua omalle kaistallesi.', section:'5 §',
  },
  {
    id:'kuva-metsatie-hirvi-edessa', kind:'picture', scene:{scenarioId:'metsatie-moose',description:'Suuri hirvi on ajovalojen keilassa oikealla ajokaistalla auton edessä. Mittari näyttää 1 km/h.'},
    prompt:'Onko sinun varauduttava pysähtymään kokonaan, vaikka nopeutta on jäljellä vain 1 km/h?', correct:0,
    explanation:'Hirvi tarvitsee yhä auton edessä olevan tilan. Pysäytä auto ajoissa ja odota, että voit jatkaa turvallisesti.', section:'5 §',
  },
  {
    id:'kuva-metsatie-peura-vasen', kind:'picture', scene:{scenarioId:'metsatie-deer',description:'Vasemman reunaviivan tuntumassa erottuu pieni ruskea peura. Oma kaista näyttää vielä vapaalta. Mittarissa on 34 km/h.'},
    prompt:'Voitko jättää vasemmalla näkyvän peuran huomiotta siihen asti, kun se saavuttaa keskiviivan?', correct:1,
    explanation:'Peura voi jatkaa vastakkaisen kaistan yli eteesi. Sovita nopeus jo ensimmäisen havainnon perusteella, jotta jarrutukseen jää tilaa.', section:'5 §',
  },
  {
    id:'kuva-metsatie-peura-kaista', kind:'picture', scene:{scenarioId:'metsatie-deer',description:'Peura on keskiviivan oikealla puolella ajovalojen valossa. Se on sivuttain auton edessä ja mittari näyttää nollaa.'},
    prompt:'Onko sinun vielä odotettava, kun vasemmalta tullut peura on kuvan kohdassa?', correct:0,
    explanation:'Peura on edelleen omalla ajolinjallasi. Varmista ennen liikkeellelähtöä, että eläin on poistunut edestäsi ja tie on vapaa.', section:'5 §',
  },
  {
    id:'kuva-metsatie-poro-tiella', kind:'picture', scene:{scenarioId:'metsatie-reindeer',description:'Vaalea poro seisoo oikealla kaistalla ajovalojen keilassa. Auto liikkuu sitä kohti 27 km/h.'},
    prompt:'Onko kuvan poro jo este, jonka eteen sinun on pystyttävä pysäyttämään auto?', correct:0,
    explanation:'Poro on auton kulkureitillä jo seistessään paikallaan. Jarruta niin, että voit pysähtyä ennen eläintä, vaikka se jäisi paikoilleen.', section:'5 §',
  },
  {
    id:'kuva-metsatie-poro-vastakaista', kind:'picture', scene:{scenarioId:'metsatie-reindeer',description:'Auto seisoo oikealla kaistalla. Poro näkyy vasemmalla kaistalla, keskiviivan toisella puolella. Sen takana alkaa tumma piennar.'},
    prompt:'Onko keskiviivan vasemmalla puolella nyt vapaa ajolinja poron ohittamiseen?', correct:1,
    explanation:'Vasemmalle siirtyminen veisi auton poron kohdalle. Seuraa sen liikettä, tarkista myös tien reunat ja jatka omalla kaistalla vasta, kun se on turvallista.', section:'5 ja 35 §',
  },
  {
    id:'kuva-koivula-railway-clear-55', kind:'picture', scene:{scenarioId:'koivula-railway-clear',description:'Maantien oikealla pientareella näkyy keltainen, punareunainen kolmio, jossa on höyryveturin kuva.'},
    prompt:'Varoittaako kuvan veturimerkki edessä olevasta tasoristeyksestä, jossa ei ole puomeja?', correct:0,
    explanation:'A26 varoittaa puomittomasta tasoristeyksestä. Sovita lähestymisnopeus niin, että voit pysähtyä ennen rataa.', section:'11 § ja liite 3.1, A26',
  },
  {
    id:'kuva-koivula-railway-clear-642', kind:'picture', scene:{scenarioId:'koivula-railway-clear',description:'Ajoradan poikki kulkevien kiskojen vieressä on punareunainen keltainen vinoristi. Mittariston lukema on 10 km/h.'},
    prompt:'Osoittaako kiskojen vieressä oleva yksinkertainen vinoristi yksiraiteisen rautatien tasoristeyksen?', correct:0,
    explanation:'A29.1 merkitsee yksiraiteisen rautatien tasoristeyksen. Tarkista radan molemmat suunnat, vaikka et näkisi junaa suoraan edessäsi.', section:'11 § ja liite 3.1, A29.1',
  },
  {
    id:'kuva-ratatie-vaunut', kind:'picture', scene:{scenarioId:'koivula-railway-train',description:'Auto on pysähtynyt ennen kiskoja. Junan keula on tien oikealla puolella, mutta vaunun kylki näkyy yhä oman kaistan edessä.'},
    prompt:'Voitko jo lähteä ylittämään rataa, kun junan etuosa on kuvan mukaisesti ohittanut ajokaistasi?', correct:1,
    explanation:'Vaunut kulkevat edelleen tien poikki. Odota junan perän ohitusta ja varmista, että rata ja sen takana oleva tila ovat vapaat.', section:'11 §',
  },
  {
    id:'kuva-koivula-stop', kind:'picture', scene:{scenarioId:'koivula-stop',description:'Oikealla on punainen STOP-merkki. Oman kaistan poikki kulkee yhtenäinen valkoinen pysäytysviiva.'},
    prompt:'Onko sinun pysähdyttävä kuvan viivan kohdalle, vaikka risteys näyttäisi vapaalta?', correct:0,
    explanation:'STOP-merkki velvoittaa pysäyttämään auton. Tässä pysähtymispaikan osoittaa ajorataan maalattu viiva.', section:'liite 3.2, B6',
  },
  {
    id:'kuva-koivula-yield', kind:'picture', scene:{scenarioId:'koivula-yield',description:'Edessä on kärkikolmio ja väistämisviiva. Vasemmalla sivukadulla näkyy sininen ajoneuvo.'},
    prompt:'Saatko ajaa risteykseen niin, että kuvassa vasemmalta lähestyvä auto joutuu jarruttamaan?', correct:1,
    explanation:'Kärkikolmio velvoittaa väistämään risteävän kadun ajoneuvoja molemmista suunnista. Valitse riittävän pitkä väli.', section:'25 § ja liite 3.2, B5',
  },
  {
    id:'kuva-koivula-snowbank-yield', kind:'picture', scene:{scenarioId:'koivula-snowbank-yield',description:'Lumi peittää ajoradan. Vasemmalla risteyksen reunassa on korkea lumivalli ja oikealla näkyy kärkikolmio.'},
    prompt:'Poistaako lumen alle jäänyt tiemerkintä kuvan kärkikolmion osoittaman väistämisvelvollisuuden?', correct:1,
    explanation:'Kärkikolmio määrää ajojärjestyksen. Lähesty niin hitaasti, että voit tarkistaa myös vallin peittämän suunnan ennen risteävän liikenteen ajolinjaa.', section:'5 § ja liite 3.2, B5',
  },
  {
    id:'kuva-koivula-left-turn', kind:'picture', scene:{scenarioId:'koivula-left-turn',description:'Omalla kaistalla on vasemmalle osoittava valkoinen nuoli. Vastakkaisella kaistalla lähestyy sininen auto.'},
    prompt:'Osoittaako kuvan ajokaistanuoli, että tästä kaistasta käännytään vasemmalle?', correct:0,
    explanation:'Nuoli osoittaa sallitun poistumissuunnan henkilöautolle. Tarkista myös vastaantuleva liikenne ennen kuin ylität sen ajolinjan.', section:'8 ja 24 §, tiemerkintä M1',
  },
  {
    id:'kuva-koivula-roundabout', kind:'picture', scene:{scenarioId:'koivula-roundabout',description:'Liittymän edessä on kärkikolmio ja sininen kiertosuunnan merkki. Sininen ajoneuvo on jo kiertotilassa.'},
    prompt:'Pitääkö sinun antaa kuvassa ympyrässä ajavan auton jatkaa esteettä ennen liittymistäsi?', correct:0,
    explanation:'Kärkikolmio on sinun tulosuunnassasi. Odota tarvittaessa ennen väistämisviivaa, jotta kiertotilassa ajava pääsee ohi.', section:'liite 3.2, B5',
  },
  {
    id:'kuva-koivula-cycle-turn', kind:'picture', scene:{scenarioId:'koivula-cycle-turn',description:'Oikealla on punertava pyörätie. Oikeassa sivupeilissä näkyy pyöräilijä ja pyörätie jatkuu liittymän yli.'},
    prompt:'Saatko kääntyä oikealle pyöräilijän eteen niin, että hänen on jarrutettava?', correct:1,
    explanation:'Oikealle kääntyessäsi väistät risteävää tietä ylittävää pyöräilijää. Seuraa peilissä näkyvän pyöräilijän etenemistä ja tarkista katve.', section:'24 §',
  },
  {
    id:'kuva-koivula-narrow-priority', kind:'picture', scene:{scenarioId:'koivula-narrow-priority',description:'Oikealla olevassa sinisessä merkissä on valkoinen nuoli ylöspäin ja punainen alaspäin. Edessä on pysäköity auto.'},
    prompt:'Osoittaako kuvan sininen nuolimerkki suunnallesi etuajo-oikeuden kohdattaessa?', correct:0,
    explanation:'B3 antaa suunnallesi etuajo-oikeuden tässä kapeassa tienkohdassa. Tarkista ennen sivuuttamista, että kohtaaminen onnistuu turvallisesti.', section:'liite 3.2, B3',
  },
  {
    id:'kuva-koivula-narrow-yield', kind:'picture', scene:{scenarioId:'koivula-narrow-yield',description:'Pysäköity auto kaventaa ajoa oikealla. Pyöreässä keltapohjaisessa merkissä on punainen nuoli ylöspäin ja musta alaspäin.'},
    prompt:'Voitko vaatia vastaantulijaa odottamaan sillä perusteella, että kuvassa oleva nuolimerkki antaa sinulle etuajo-oikeuden?', correct:1,
    explanation:'Kuvan B4 velvoittaa sinun suunnastasi tulevan väistämään vastaantulijaa kapeassa kohdassa. Arvioi tila ennen pysäköityjen autojen sivuuttamista.', section:'liite 3.2, B4',
  },
  {
    id:'kuva-koivula-stopped-at-crossing', kind:'picture', scene:{scenarioId:'koivula-stopped-at-crossing',description:'Pakettiauto seisoo oikealla kaistalla aivan suojatien edessä. Sen keulan luona näkyy jalankulkija. Välissä ei ole koroketta eikä vapaata kaistaa.'},
    prompt:'Onko sinun pysähdyttävä ennen kuvan pakettiauton ohittamista?', correct:0,
    explanation:'Suojatien eteen pysähtyneen ajoneuvon rinnalta voi tulla jalankulkija näkyviin aivan viime hetkellä. Tässä ajoneuvojen välissä ei ole pysähtymisvelvollisuutta poistavaa kaistaa tai koroketta.', section:'27 §',
  },
  {
    id:'kuva-koivula-pedestrian-dusk', kind:'picture', scene:{scenarioId:'koivula-pedestrian-dusk',description:'Hämärässä valaistun suojatien oikealta puolelta kävelevä jalankulkija on jo valkoisten raitojen kohdalla.'},
    prompt:'Riittääkö tässä, että jatkat entistä vauhtia ja odotat jalankulkijan pysähtyvän?', correct:1,
    explanation:'Jalankulkija on jo suojatiellä. Sovita lähestyminen niin, että hän voi jatkaa esteettä.', section:'27 §',
  },
  {
    id:'kuva-koivula-pedestrian-night', kind:'picture', scene:{scenarioId:'koivula-pedestrian-night',description:'Pimeällä suojatiellä näkyy jalankulkija ajovalojen keilassa. Mittaristossa näkyvät nopeus 43 km/h ja rajoitus 30 km/h.'},
    prompt:'Ylittääkö kuvan auton nopeus mittaristossa näkyvän rajoituksen?', correct:0,
    explanation:'Auto kulkee 43 km/h alueella, jonka rajoitus on 30 km/h. Jalankulkijan esteetön kulku voi edellyttää pysähtymistä.', section:'27 § ja liite 3.3, C32',
  },
  {
    id:'kuva-koivula-priority-road', kind:'picture', scene:{scenarioId:'koivula-priority-road',description:'Oikealla ennen risteystä on valkoreunainen keltainen vinoneliö. Oma katu jatkuu suoraan risteyksen läpi.'},
    prompt:'Ilmoittaako kuvan vinoneliö, että ajat etuajo-oikeutetulla tiellä?', correct:0,
    explanation:'Keltainen vinoneliö on B1. Risteävältä tieltä tulevien on väistettävä tällä tiellä kulkevia. Tarkkaile silti sivukatujen liikennettä.', section:'liite 3.2, B1',
  },
]
