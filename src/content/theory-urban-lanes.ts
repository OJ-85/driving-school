import type { TheoryQuestion } from './theory'

const circle = {
  driveId:'asemanaukio-two-lane',
  driveGoal:'Harjoittele Asemanaukion sisäkaistalta poistumista. Valitse ensin turvallinen väli ulkokaistalla.',
  reading:{title:'Liikenneturva · Liikenneympyrä',url:'https://www.liikenneturva.fi/liikenteessa/liikenneympyra/'},
}
const left = {
  driveId:'koivula-lane-change-left',
  driveGoal:'Seuraa vasemmalta takaa lähestyvän auton nopeutta ja valitse turvallinen vaihtoväli.',
}
const right = {
  driveId:'koivula-lane-change-right',
  driveGoal:'Tarkista Asemakadulla oikea katve ja siirry vasta, kun viereinen kaista on vapaa.',
}
const curb = {
  driveId:'koivula-departure',
  driveGoal:'Lähde Koivukadun taskusta niin, että takaa ajava voi jatkaa esteettä.',
  reading:{title:'Liikenneturva · Liikkeellelähtö tien reunasta',url:'https://www.liikenneturva.fi/kysymykset-ja-vastaukset/vaistamisvelvollisuus-lahdettaessa-liikkeelle-ajoradan-reunasta/'},
}
const zip = {
  driveId:'koivula-zipper',
  driveGoal:'Sovita Asemakadulla vauhtisi vasemman jonon kahden auton väliin.',
  reading:{title:'Liikenneturva · Kaistojen yhdistyminen',url:'https://www.liikenneturva.fi/kampanjat/tunne-liikennesaannot/'},
}
const narrow = {
  driveId:'koivula-narrow-street',
  driveGoal:'Valitse Pihlajakadulla odotuspaikka, jätä autoriville sivutilaa ja palaa omalle puolellesi.',
}
const priority = {
  driveId:'koivula-narrow-priority',
  driveGoal:'Tarkista B3-merkin jälkeen, että vastaantulija jättää sinulle tilaa kapeikkoon.',
}
const yieldSign = {
  driveId:'koivula-narrow-yield',
  driveGoal:'Tulkitse Pihlajakadun B4-merkki ja ajoita kapeikkoon ajaminen vastaantulijan mukaan.',
}

export const urbanLaneQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...circle, id:'asemanaukio-opastus', section:'8 ja 35 §',
    prompt:'Ajat Asemanaukion sisäkaistalla. Kaistaviiva kaartuu vasemmalle, ja Puistotien haaraan päästäksesi sinun on ylitettävä viiva oikealle. Mitä tämä merkitsee ajolinjasi kannalta?',
    choices:[
      'Ennen poistumista minun on tehtävä kaistanvaihto ja varmistettava tila oikealla.',
      'Kaartuvassa ympyrässä viivan ylitys kuuluu aina suoraan ajamiseen.',
      'Poistumishaaran kohdalla sisäkaista saa etusijan ulkokaistaan nähden.',
    ],
    correct:0, explanation:'Seuraa kaistasi rajoja. Tässä ympyrässä sisäkaista jatkuu saarekkeen ympäri, joten reitti Puistotielle kulkee toisen ajokaistan kautta.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-rinnakkain', section:'35 §',
    prompt:'Olet ympyrän sisäkaistalla ja näet oman poistumishaarasi. Ulkokaistalla vieressäsi ajaa auto. Mikä ratkaisee, voitko siirtyä sen kaistalle?',
    choices:[
      'Onko etupuskurini jo hieman toisen auton keulan edellä.',
      'Voinko siirtyä turvallisesti häiritsemättä tarpeettomasti ulkokaistalla ajavaa.',
      'Onko oikea vilkkuni ollut päällä pidempään kuin viereisen auton vilkku.',
    ],
    correct:1, explanation:'Samassa ympyrässä ajavista autoista sivusuunnassa siirtyvä vastaa vaihdon turvallisuudesta. Rinnakkain ajettaessa pelkkä keulojen järjestys ei osoita vapaata väliä.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-katoava-auto', section:'4 ja 35 §',
    prompt:'Sininen auto näkyi äsken ympyrän ulkokaistalla oikeassa peilissä. Nyt peili näyttää tyhjältä, etkä ole nähnyt auton menevän edellesi. Mitä selvität ennen ohjaamista oikealle?',
    choices:[
      'Onko autoni vilkku ehtinyt välähtää kahdesti.',
      'Onko seuraavan tulosuunnan kärkikolmion takana odottajia.',
      'Onko sininen auto siirtynyt peilin katveeseen oikealle takaviistoon.',
    ],
    correct:2, explanation:'Kaartavalla tiellä auton sijainti peilikuvassa muuttuu nopeasti. Varmista sivulle katsomalla, mihin auto jäi, ja pidä oma ajolinja vakaana.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-lisakierros', section:'35 §',
    prompt:'Puistotien haara on jo kohdallasi. Jatkuvalta sisäkaistaltasi saisi kiertää uuden kierroksen, mutta viereinen ulkokaista on varattu. Miten pääset turvallisesti perille?',
    choices:[
      'Jatkan kierroksen ja valmistaudun poistumaan seuraavan turvallisen tilaisuuden tullen.',
      'Pysähdyn sisäkaistalle poistumishaaran kohdalle odottamaan aukkoa.',
      'Käännyn jyrkemmin, jotta ehdin viereisen auton etupuolitse.',
    ],
    correct:0, explanation:'Tässä ympyrässä oma kaista jatkuu. Lisäkierros antaa aikaa löytää turvallinen siirtymisväli ilman äkkipysähdystä tai toisen ajolinjan leikkaamista.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-kaksi-merkkia', section:'48 §',
    prompt:'Olet vaihtanut ulkokaistalle. Kaistanvaihto on ohi ja vilkku sammunut. Ohitat vielä yhden haaran ennen Puistotietä. Miten kerrot tulijoille, mistä poistut?',
    choices:[
      'Jätän vilkun pois, koska käytin sitä jo siirtyessäni ulkokaistalle.',
      'Näytän oikeaa vilkkua ennen omaa poistumistani, kun edellinen haara on ohitettu.',
      'Näytän vasenta vilkkua Puistotien kohdalla, jotta tulijat pysyvät paikallaan.',
    ],
    correct:1, explanation:'Ensimmäinen merkki kertoi kaistanvaihdosta. Uusi oikea suuntamerkki kertoo poistumisesta myös sille tulijalle, joka ei nähnyt aiempaa siirtymistä.',
  },
  {
    kind:'text', ...circle, id:'asemanaukio-kaksi-kolmiota', section:'24 ja 35 § sekä liite 3.2, B5',
    prompt:'Ympyrän tulossa odottava auto antaa sinulle tilaa kärkikolmion takaa. Voitko tästä päätellä, että sisäkaistalta on turvallista vaihtaa ulos?',
    choices:[
      'Kyllä, sillä tulijan pysähtyminen varaa koko ulkokaistan käyttööni.',
      'Kyllä, jos tulija on nähnyt oikean vilkkuni.',
      'En. Tarkistan erikseen jo ympyrässä ulkokaistaa ajavat.',
    ],
    correct:2, explanation:'Tulijan väistämisvelvollisuus koskee ympyrään saapumista. Sisällä rinnakkain kulkevien kaistojen tilanne on tarkistettava erikseen.',
  },
  {
    kind:'text', ...left, id:'asemakatu-sulkeutuva-tila', section:'35 §',
    prompt:'Vasemmassa peilissä takana tuleva auto näkyy kahdella peräkkäisellä vilkaisulla selvästi suurempana. Väli riittäisi juuri nyt autosi pituudelle. Miten arvioit vaihtoa?',
    choices:[
      'Arvioin myös lähestymisnopeuden ja annan auton mennä ensin, jos väli sulkeutuu.',
      'Vertaan vain autojen pituuksia, koska etäisyys pysyy samana siirtymisen ajan.',
      'Aloitan vaihdon heti, sillä vilkun syttyminen pysäyttää viereisen jonon.',
    ],
    correct:0, explanation:'Auton paikalle tarvitaan tilaa koko siirtymisen ajan. Nopeammin ajava voi saavuttaa sinut jo ennen kuin autosi on uudella kaistalla.',
  },
  {
    kind:'text', ...right, id:'asemakatu-peilin-valinta', section:'35 §',
    prompt:'Aiot siirtyä yksisuuntaisella kadulla vasemmalta kaistalta oikealle. Taustapeilissä näet auton suoraan takanasi. Mitä tietoa vielä tarvitset?',
    choices:[
      'Onko takana näkyvän auton kuljettaja kääntänyt päätään.',
      'Onko oikealla vieressä tai takaviistossa joku, jota taustapeili ei näytä.',
      'Onko vastaantulijoiden kaista vapaa koko kadun pituudelta.',
    ],
    correct:1, explanation:'Taustapeilistä näkyvä auto kertoo vain osan tilanteesta. Oikea sivupeili ja oikean katveen tarkistus täydentävät kuvan tavoitekaistasta.',
  },
  {
    kind:'text', ...left, id:'asemakatu-vilkun-kesto', section:'48 §',
    prompt:'Etuosa on jo siirtynyt vasemmalle kaistalle, mutta auton takaosa ylittää edelleen kaistaviivaa. Milloin päätät kaistanvaihdon suuntamerkin?',
    choices:[
      'Kun etupyörä koskettaa ensimmäisen kerran viivaa.',
      'Kun joku takana hidastaa ja osoittaa huomanneensa minut.',
      'Kun sivuttaissiirtymä on päättynyt.',
    ],
    correct:2, explanation:'Merkki kertoo muille käynnissä olevasta liikkeestä. Sen pitää näkyä ajoissa ennen vaihtoa ja jatkua koko siirtymisen ajan.',
  },
  {
    kind:'text', ...right, id:'asemakatu-uutena-tietona', section:'35 §',
    prompt:'Olet näyttänyt oikeaa vilkkua mutta ajat vielä kokonaan omalla kaistallasi. Olkatarkistuksessa huomaat auton, jota et äsken nähnyt. Mitä teet nyt?',
    choices:[
      'Pysyn omalla kaistallani ja perun tai siirrän vaihdon, kunnes tila on vapaa.',
      'Vien aloittamani merkinannon vuoksi vaihdon heti loppuun.',
      'Käännän renkaita hiukan oikealle saadakseni viereisen hidastamaan.',
    ],
    correct:0, explanation:'Aikomusta voi muuttaa uuden havainnon perusteella. Jos perut vaihdon, sammuta myös vilkku, jotta muut ymmärtävät ajolinjasi.',
  },
  {
    kind:'text', ...curb, id:'tasku-odotus', section:'35 §',
    prompt:'Olet tarkistanut liikenteen pysäköintitaskussa. Odotat vielä matkustajaa hetken ennen lähtöä. Mitä teet havainnoille juuri ennen liikkeellelähtöä?',
    choices:[
      'Luotan ensihavaintoon, jos takaa ei kuulu moottorin ääntä.',
      'Tarkistan liikenteen ja katveen uudelleen, sillä lähestymistilanne on voinut muuttua.',
      'Tarkistan vain etulasin läpi, koska auto on pysynyt paikallaan.',
    ],
    correct:1, explanation:'Liikenne on liikkunut, vaikka oma autosi seisoi. Viimeisen havainnon pitää kuvata tilannetta silloin, kun siirrät autoa.',
  },
  {
    kind:'text', ...curb, id:'tasku-lahdon-suunta', section:'48 §',
    prompt:'Autosi on oikean reunan taskussa keula ajosuuntaan. Katu jatkuu suoraan, ja siirryt taskusta vasemmalle liikennevirtaan. Miten osoitat lähtöaikeesi?',
    choices:[
      'Oikealla vilkulla, koska lähden kadun oikeasta reunasta.',
      'Hätävilkuilla siihen asti, kunnes saavutan jonon nopeuden.',
      'Vasemmalla vilkulla jo ennen kuin lähden siirtymään ajokaistalle.',
    ],
    correct:2, explanation:'Muu liikenne tarvitsee tiedon siitä, mihin suuntaan autosi liikkuu. Tien suora linja ei poista merkinannon tarvetta reunasta lähdettäessä.',
  },
  {
    kind:'text', ...curb, id:'tasku-etupuskuri', section:'35 §',
    prompt:'Taskun vieressä kulkeva auto lähestyy. Jos työnnät nyt auton keulan kaistalle, se joutuu jarruttamaan voimakkaasti. Mikä on sopiva odotuspaikka?',
    choices:[
      'Taskussa niin, että kaistalla ajavan reitti säilyy vapaana.',
      'Keula puoliksi kaistalla, jotta toinen näkee varmasti lähtöaikeeni.',
      'Ajokaistalla vinossa, koska takaosa mahtuu vielä taskuun.',
    ],
    correct:0, explanation:'Sivuttaissiirtymä alkaa jo keulan tullessa toisen ajolinjalle. Valitse ensin väli, jossa ehdit lähteä turvallisesti.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-merkki', section:'liite 3.5, E30',
    prompt:'Edessä olevassa E30-merkissä kaksi haaraa yhtyy yhdeksi nuoleksi. Mitä merkki kertoo kahdella samaan suuntaan johtavalla kaistalla ajaville?',
    choices:[
      'Vasen jono ajaa kokonaan ensin.',
      'Ajoneuvot etenevät jatkuvalle kaistalle vuorotellen.',
      'Oikean kaistan liikenne on pysäytettävä aina merkin kohdalle.',
    ],
    correct:1, explanation:'Vuorottelu koskee juuri merkillä osoitettua yhdistymistä. Se antaa molemmista jonoista tuleville ennakoitavan etenemisjärjestyksen.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-edellisen-pera', section:'liite 3.5, E30',
    prompt:'Oikean jonon edellinen auto on juuri siirtynyt yhdistyvälle kaistalle. Vasemman jonon ensimmäinen auto on sen takana valmiina etenemään. Olet oikean jonon seuraava kuljettaja. Mihin väliin sovitat autosi?',
    choices:[
      'Edellisen oikealta tulleen perään ennen vasemmalta tulevaa.',
      'Vasta koko vasemman jonon viimeisen auton taakse.',
      'Vasemman jonon ensimmäisen auton taakse, kun väli on turvallinen.',
    ],
    correct:2, explanation:'Kun yksi auto on edennyt oikealta, seuraava vuoro kuuluu vasemmalle. Sovita vauhti jo lähestyessä niin, että vuorosi kohdalle jää tilaa.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-liian-pieni-vali', section:'3 ja 20 § sekä liite 3.5, E30',
    prompt:'Yhdistymiskohdassa olisi vuorosi, mutta edessä ajava pysähtyy eikä autollesi jää tilaa. Miten toimit?',
    choices:[
      'Hidastan tai pysähdyn tarvittaessa ja odotan riittävää tilaa.',
      'Jatkan omalla vuorollani takapuskurin tuntumaan, jotta jono ei katkea.',
      'Ohitan pysähtyneen auton pientareen kautta säilyttääkseni vuoroni.',
    ],
    correct:0, explanation:'Vuorottelu järjestää jonot mutta ei lisää pysähtymistilaa. Seuraa myös yhdistymiskohdan jälkeen etenevää liikennettä.',
  },
  {
    kind:'text', ...zip, id:'vetoketju-ennakointi', section:'4 ja 20 § sekä liite 3.5, E30',
    prompt:'Ajat jonossa kohti kaistojen yhdistymistä. Vierellä ajava tarvitsee paikan edelläsi. Miten voit tehdä tilaa aiheuttamatta äkkijarrutusta takanasi?',
    choices:[
      'Pidän välin suljettuna yhdistymiskohtaan asti ja jarrutan sitten.',
      'Kevennän kaasua ajoissa ja annan etäisyyden edellä ajavaan kasvaa.',
      'Vilkutan vasemmalle merkiksi siitä, että vieressä ajavan pitäisi jarruttaa.',
    ],
    correct:1, explanation:'Pieni nopeuden muutos riittävän kaukana antaa välin kasvaa vähitellen. Myös takanasi ajava ehtii mukauttaa vauhtiaan.',
  },
  {
    kind:'text', ...left, id:'vetoketju-tavallinen-vaihto', section:'35 § sekä liite 3.5, E30',
    prompt:'Harjoittelit eilen E30-merkillä osoitettua yhdistymistä. Tänään ajat tavallisella kadulla, jonka molemmat kaistat jatkuvat. Voitko odottaa vuorottelua halutessasi viereiseen jonoon?',
    choices:[
      'Kyllä, jos vaihdon syynä on lyhyempi jono.',
      'Kyllä, jos olet ajanut rinnakkain toisen kanssa riittävän pitkään.',
      'Et. Tavallisessa kaistanvaihdossa sinun on itse varmistettava turvallinen siirtyminen.',
    ],
    correct:2, explanation:'E30 koskee merkittyä kaistojen yhdistymistä. Kahden jatkuvan kaistan välillä pelkkä vaihtoaikomus ei velvoita vieressä ajavaa avaamaan väliä.',
  },
  {
    kind:'text', ...narrow, id:'kapeikko-odotuspaikka', section:'30 §',
    prompt:'Pysäköidyt autot vievät osan omasta puolestasi. Vastaantulija on jo lähellä, eikä väliin mahdu kahta autoa rinnakkain. Mihin jätät oman autosi odottamaan?',
    choices:[
      'Ennen ensimmäistä pysäköityä autoa niin, että vastaantulija mahtuu ulos kapeikosta.',
      'Pysäköidyn auton rinnalle, jotta näen seuraavan auton taakse.',
      'Keskelle kapeikkoa, jotta vastaantulija tietää minun odottavan.',
    ],
    correct:0, explanation:'Oman puolen este pakottaisi sinut vastaantulijan ajolinjalle. Odota kohdassa, jossa myös vastaantulijan poistumisreitille jää tilaa.',
  },
  {
    kind:'text', ...narrow, id:'kapeikko-oven-tila', section:'3 ja 5 §',
    prompt:'Pysäköityjen autojen riviä sivuuttaessasi näet ensimmäisessä autossa kuljettajan. Miten tämä vaikuttaa ajolinjaasi?',
    choices:[
      'Ajan aivan kyljen vierestä, koska pysäköity auto pysyy paikallaan.',
      'Varaan sivutilaa mahdollisesti avautuvalle ovelle ja sovitan nopeuden käytettävissä olevaan tilaan.',
      'Siirryn lähemmäs heti, kun näen sivupeilin olevan käännettynä sisään.',
    ],
    correct:1, explanation:'Myös paikallaan olevan auton ympäristö voi muuttua. Sivutila ja riittävän pieni nopeus antavat aikaa reagoida oven tai ihmisen liikkeeseen.',
  },
  {
    kind:'text', ...narrow, id:'kapeikko-paluu', section:'35 ja 48 §',
    prompt:'Olet sivuuttamassa autorivin viimeistä autoa. Sen keula näkyy vielä oikean sivuikkunasi kohdalla. Milloin voit palata takaisin oikealle?',
    choices:[
      'Kun ohjauspyöräsi on ohittanut pysäköidyn auton keulan.',
      'Heti, kun olet näyttänyt oikeaa vilkkua.',
      'Kun koko autosi mahtuu palaamaan ja olet tarkistanut oikean puolen sekä näyttänyt merkin.',
    ],
    correct:2, explanation:'Takapyörät ja auton takakulma kulkevat eri linjaa kuin keula. Aloita paluu vasta, kun myös auton takaosalle on tilaa.',
  },
  {
    kind:'text', ...priority, id:'kapeikko-b3-merkitys', section:'liite 3.2, B3',
    prompt:'Kapeikon alussa sinulla on sininen B3-merkki, jossa oman suunnan nuoli on valkoinen. Vastakkaisella puolella auto hidastaa odotuspaikkaan. Mitä merkki kertoo?',
    choices:[
      'Vastasuunnalle on määrätty väistämisvelvollisuus tässä kohtaamispaikassa.',
      'Katu on tästä eteenpäin yksisuuntainen.',
      'Oma suunta saa käyttää myös jalkakäytävää kapeikon kohdalla.',
    ],
    correct:0, explanation:'B3 liittyy vastakkaisten ajosuuntien kohtaamiseen määrätyssä tienkohdassa. Varmista vielä, että toinen tosiasiallisesti jättää kulkutilan.',
  },
  {
    kind:'text', ...priority, id:'kapeikko-b3-varattu', section:'3 § ja liite 3.2, B3',
    prompt:'Sinulla on etuajo-oikeus kapeikossa, mutta vastaantulija on jo sen puolivälissä. Ajoneuvot eivät mahdu kohtaamaan. Mitä teet ennen kapeikkoa?',
    choices:[
      'Etenen hitaasti vastaantulijaa kohti, jotta se peruuttaa pois.',
      'Jätän vastaantulijalle tilaa poistua ja ajan sitten vapaaseen kapeikkoon.',
      'Ajan keskelle ja pysähdyn, jotta vastasuunnan väistämisvelvollisuus tulee selväksi.',
    ],
    correct:1, explanation:'Merkki kertoo ajovuorosta. Jo syntynyttä vaaratilannetta ei saa pahentaa ajamalla tilaan, josta toinen ei voi turvallisesti väistää.',
  },
  {
    kind:'text', ...yieldSign, id:'kapeikko-b4-tyhja', section:'liite 3.2, B4',
    prompt:'Pyöreä B4-merkki velvoittaa väistämään vastaantulijoita. Näet koko kapeikon ja kummankin lähestymissuunnan. Vastaan ei ole tulossa ketään. Miten toimit?',
    choices:[
      'Pysähdyn aina täsmälleen merkin kohdalle.',
      'Odotan, kunnes vähintään yksi vastakkaisen suunnan auto on käyttänyt vuoronsa.',
      'Varmistan vapaan kulun ja etenen kapeikkoon sopivalla nopeudella.',
    ],
    correct:2, explanation:'Merkki määrää ajovuoron kohtaamistilanteessa. Kun ajat yksin ja näet vapaan tien, pakollista pysähdystä ei synny pelkän B4-merkin vuoksi.',
  },
]
