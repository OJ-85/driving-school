import type { TheoryQuestion } from './theory'

const work = {
  driveId:'koivula-roadworks-controller',
  driveGoal:'Lähesty Siltatien ohjaajaa niin, että ehdit havaita merkin ja pysähtyä. Seuraa ajoluvan jälkeen avointa kaistaa.',
  reading:{title:'Liikenneturva · Tietyömaat haastavat liikennettä',url:'https://www.liikenneturva.fi/ajankohtaista/tietyomaat-haastavat-liikennetta/'},
}
const detour = {
  driveId:'koivula-detour-koskela',
  driveGoal:'Seuraa Koskelan opastusta liittymä kerrallaan. Valmistele käännökset ajoissa ja palaa Järvitielle suljetun sillan jälkeen.',
}

export const roadworksQuestions: Extract<TheoryQuestion,{kind:'text'}>[] = [
  {
    kind:'text', ...work, id:'tyomaa-ennakkovaroitus', section:'4 ja 5 § sekä liite 3.1, A11',
    prompt:'Näet tietyön varoitusmerkin ennen mäenharjaa. Kaista on kohdallasi vielä ennallaan. Mihin varaudut jo ennen harjaa?',
    choices:[
      'Työstä johtuvaan esteeseen tai jonon päähän, joka voi olla vielä näkymättömissä.',
      'Siihen, että vastakkaista kaistaa käytetään tästä merkistä alkaen vain sinun ajosuuntaasi.',
      'Siihen, että aiempi nopeusrajoitus päättyy varoitusmerkkiin.',
    ],
    correct:0, explanation:'Varoitus antaa aikaa sovittaa ajaminen tulevaan vaarakohtaan. Katveessa voi olla pysähtynyt jono jo ennen varsinaista työaluetta.',
  },
  {
    kind:'text', ...work, id:'tyomaa-iltarajoitus', section:'8 § ja liite 3.3, C32',
    prompt:'Ajat illalla työmaan läpi. Työkoneet on sammutettu, mutta tien reunassa on edelleen 30 km/h:n merkki ilman voimassaoloa rajaavaa lisäkilpeä. Mitä nopeusrajoitusta noudatat?',
    choices:[
      'Tien tavallista 50 km/h:n rajoitusta heti, kun viimeinen kone sammuu.',
      'Merkin osoittamaa 30 km/h:n rajoitusta myös tähän aikaan.',
      '30 km/h vain, jos näen työvaatteissa olevan henkilön ajoradalla.',
    ],
    correct:1, explanation:'Rajoituksen voimassaolo ei riipu siitä, näkyykö työmaalla työntekijöitä. Kapea ajotila ja epätasainen pinta voivat jäädä paikalleen yöksi.',
  },
  {
    kind:'text', ...work, id:'tyomaa-polypilvi', section:'5 §',
    prompt:'Työmaan rajoitus on 30 km/h. Pöly peittää näkyvistä osan kartioiden välisestä ajourasta. Millä perusteella valitset vauhdin?',
    choices:[
      'Pidän tasan 30 km/h, jotta takana ajavat tietävät nopeuteni.',
      'Säilytän edellä ajavan vauhdin niin kauan kuin näen sen takavalot.',
      'Hidastan niin, että pystyn pysähtymään näkyvällä vapaalla osuudella.',
    ],
    correct:2, explanation:'Näkyvä vapaa matka voi edellyttää huomattavasti rajoitusta pienempää nopeutta. Jos turvallista ajolinjaa ei enää näe, ajoa ei voi jatkaa entiseen tapaan.',
  },
  {
    kind:'text', ...work, id:'tyomaa-kuorma-auton-takana', section:'4 ja 20 §',
    prompt:'Edellä ajava kuorma-auto peittää näkymän liikenteenohjaajaan. Mikä parantaa mahdollisuuttasi havaita pysäytysmerkki ja reagoida jonon liikkeisiin?',
    choices:[
      'Kasvatan etäisyyttä kuorma-autoon ja seuraan ohjaajan merkkiä itse.',
      'Siirryn aivan kuorma-auton perään, jotta pääsemme varmasti samalla vuorolla.',
      'Ajan osittain vastaantulijoiden kaistalle nähdäkseni ohjaajan.',
    ],
    correct:0, explanation:'Väli antaa aikaa pysähtyä, jos kuorma-auto jarruttaa. Kauempaa myös ohjaaja ja työalueen rajat voivat tulla näkyviin aikaisemmin.',
  },
  {
    kind:'text', ...work, id:'tyomaa-ajovuoron-vaihto', section:'8 ja 65 §',
    prompt:'Jonon edelliset autot pääsivät työmaalle. Ennen kuin saavut ohjaajan kohdalle, hän kääntää pysäytysmerkin sinua kohti. Miten toimit?',
    choices:[
      'Seuraan viimeistä autoa, jos väli siihen on alle auton mitta.',
      'Pysähdyn ennen ohjaajaa ja odotan oman suuntani seuraavaa ajolupaa.',
      'Ajan ohjaajan rinnalle ja pysähdyn vasta kaivannon kohdalla.',
    ],
    correct:1, explanation:'Ohjaaja voi katkaista jonon vaihtaessaan ajosuuntaa yksikaistaisella osuudella. Tarkista sinulle annettu merkki myös jonossa ajaessasi.',
  },
  {
    kind:'text', ...work, id:'tyomaa-ajolupa-este', section:'3, 5 ja 8 §',
    prompt:'Ohjaaja antaa etenemisluvan. Työalueelta vierii tynnyri suoraan auton eteen. Mitä teet?',
    choices:[
      'Jatkan, koska ajoluvan antaja vastaa nyt ajolinjastani.',
      'Kierrän tynnyrin välittömästi kaivannon puolelta.',
      'Jään paikalleni tai pysäytän auton ja jatkan vasta, kun reitti on turvallinen.',
    ],
    correct:2, explanation:'Ajolupa antaa vuoron käyttää avointa kaistaa. Kuljettajan on silti havaittava esteet ja voitava pysäyttää auto ennen niitä.',
  },
  {
    kind:'text', id:'tyomaa-ohjaamaton-este', section:'30 §', reading:work.reading,
    driveId:'koivula-narrow-street', driveGoal:'Aja Pihlajakadulla esteiden ohi vasta sitten, kun vastaantulijalle jää tilaa.',
    prompt:'Toisella työmaalla ei ole ohjaajaa eikä ajovuoroa osoittavia merkkejä. Este on sinun kaistallasi. Vastaantulija lähestyy, eikä sen viereen mahdu turvallisesti. Kumpi odottaa?',
    choices:[
      'Minä, koska esteen kiertäminen vaatisi siirtymistä vastaantulijan puolelle.',
      'Vastaantulija, koska sen oma kaista on leveämpi.',
      'Se kuljettaja, joka huomasi esteen myöhemmin.',
    ],
    correct:0, explanation:'Esteen puolella ajavan on väistettävä vastaantulevaa liikennettä. Odota omalla puolellasi kohdassa, jossa vastaantulijalle jää tilaa edetä.',
  },
  {
    kind:'text', ...work, id:'tyomaa-sivusiirtyma', section:'35 ja 48 §',
    prompt:'Olet saanut ohjaajalta luvan käyttää kaivannon vasemmalla puolella olevaa ajokaistaa. Miten ilmoitat sivusiirtymästä takana ajavalle?',
    choices:[
      'Näytän oikeaa vilkkua, koska kaivanto jää oikealle.',
      'Näytän vasenta suuntamerkkiä hyvissä ajoin ja varmistan vapaan tilan ennen ohjaamista.',
      'Käytän hätävilkkuja koko sivuutuksen ajan vasemman suuntamerkin sijasta.',
    ],
    correct:1, explanation:'Suuntamerkki osoittaa ajoneuvon suunniteltua liikettä. Tarkista peilit ja katve ennen sivusiirtymää, vaikka ohjaaja on jo antanut ajoluvan.',
  },
  {
    kind:'text', ...work, id:'tyomaa-kaivannon-paa', section:'3, 35 ja 48 §',
    prompt:'Autosi keula on ohittanut viimeisen sulkuaidan jalan. Jalan kärki näkyy vielä oikeassa sivuikkunassa auton rinnalla. Milloin siirryt takaisin oikealle?',
    choices:[
      'Heti, kun näen aidan jalan etusivuikkunasta.',
      'Kun vasen etupyörä on jo sivuuttanut jalan.',
      'Kun koko autolle on paluussa tilaa ja voin näyttää suuntamerkin ajoissa.',
    ],
    correct:2, explanation:'Myös kyljen ja takapyörien on mahduttava aidan ohi. Tarkista vapaa tila ennen paluuta, jotta auton takaosa ei osu esteeseen.',
  },
  {
    kind:'text', ...work, id:'tyomaa-tyontekija', section:'3–5 §',
    prompt:'Työntekijä kantaa pitkää putkea kapean ajouran vierellä. Putken pää heilahtaa lähelle kaistaa. Miten lähestyt?',
    choices:[
      'Hidastan ja jätän tilaa työntekijälle sekä kuormalle. Pysähdyn tarvittaessa.',
      'Pidän nopeuden ennallaan, koska työntekijän jalat ovat kartioiden takana.',
      'Annan äänimerkin ja ajan heti putken vierestä.',
    ],
    correct:0, explanation:'Arvioi myös kuorman tarvitsema tila. Työntekijän liike voi tuoda putken hetkessä auton ajolinjalle.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-navigaattori', section:'8 § ja liite 3.3, C1',
    prompt:'Navigaattori näyttää nopeimmaksi reitiksi suljetun sillan. Tien edessä on ajoneuvolla ajon kieltävä merkki ja sulkuaita. Missä muutat reittisuunnitelmaa?',
    choices:[
      'Aidan takana, jos näen sillalla vapaata tilaa.',
      'Valitsen avoimen, viitoitetun kiertotien jo ennen sulkua ja annan laitteen laskea reitin uudelleen.',
      'Sillan alkupäässä, jos navigaattori edelleen kehottaa jatkamaan.',
    ],
    correct:1, explanation:'Tien päällä annettu liikenteenohjaus ratkaisee, missä saa ajaa. Reittiopastus voi perustua työmaata vanhempaan karttatietoon.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-seuraava-haara', section:'4 ja 48 § sekä liite 3.6',
    prompt:'Käännyit ensimmäiseltä kiertotieopasteelta oikealle. Seuraavassa liittymässä Louhos on suoraan ja Koskela vasemmalle. Edellä ajanut auto jatkaa suoraan. Miten jatkat Koskelaan?',
    choices:[
      'Seuraan edellä ajavaa, koska kiertotien ensimmäinen nuoli koskee koko reittiä.',
      'Pysähdyn keskelle liittymää katsomaan, minne jono menee.',
      'Valmistaudun vasempaan käännökseen Koskelan nuolen mukaan ja näytän vasenta vilkkua.',
    ],
    correct:2, explanation:'Kiertotiellä voi olla useita suunnanmuutoksia. Lue oman määränpääsi nuoli ennen jokaista liittymää.',
  },
  {
    kind:'text', id:'kiertotie-oikealta', section:'24 §',
    driveId:'koivula-right', driveGoal:'Havaitse oikealta tuleva auto tasa-arvoisessa risteyksessä ja anna sen ajaa ensin.',
    prompt:'Molemmat kadut ovat tavallisia katuja. Risteyksessä ei ole väistämismerkkejä eikä liikennevaloja. Keltainen kiertotieopaste osoittaa suoraan ja oikealta lähestyy auto. Kuka väistää?',
    choices:[
      'Minä väistän oikealta lähestyvää autoa.',
      'Oikealta tuleva väistää, koska reittini on viitoitettu.',
      'Se auto, joka saapuu risteykseen alemmalla nopeudella.',
    ],
    correct:0, explanation:'Kiertotien suuntaa osoittava opaste ei anna etuajo-oikeutta. Tässä tasa-arvoisessa risteyksessä sovelletaan oikealta tulevan väistämistä.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-mennyt-kaannos', section:'3 ja 34 §',
    prompt:'Huomaat kiertotiellä ohittaneesi Koskelan käännöksen. Takana on liikennettä, ja peruutus veisi takaisin risteykseen. Miten korjaat reitin?',
    choices:[
      'Peruutan omalla kaistalla takaisin niin kauan kuin vilkku on päällä.',
      'Jatkan turvalliseen sallittuun paikkaan, jossa voin valita uuden reitin tai kääntyä vaarantamatta liikennettä.',
      'Teen heti U-käännöksen, vaikka takana tulevat joutuisivat sen vuoksi väistämään.',
    ],
    correct:1, explanation:'Reittivirhettä ei pidä korjata vaarallisella peruutuksella. Jatkamalla eteenpäin saat aikaa etsiä turvallisen kääntymispaikan.',
  },
  {
    kind:'text', id:'kiertotie-pyorailija', section:'24 §',
    driveId:'koivula-cycle-turn', driveGoal:'Tarkista pyörätie oikealta ja ajoita käännös pyöräilijän kulun mukaan.',
    prompt:'Kiertotien nuoli kääntyy oikealle. Oikealla rinnallasi pyörätietä ajava pyöräilijä jatkaa suoraan sen tien yli, jolle olet kääntymässä. Miten ajoitat käännöksen?',
    choices:[
      'Käännyn ensin, koska tilapäistä reittiä on seurattava viipymättä.',
      'Käännyn pyöräilijän eteen, jos ehdin käyttää vilkkua ennen risteystä.',
      'Tarkistan oikean puolen ja annan pyöräilijän jatkaa ennen kuin ylitän hänen ajolinjansa.',
    ],
    correct:2, explanation:'Kääntyvän kuljettajan väistämisvelvollisuus koskee myös viitoitettua kiertotietä. Sovita käännös pyöräilijän liikkeeseen.',
  },
  {
    kind:'text', ...detour, id:'kiertotie-nopeus', section:'5 ja 8 § sekä liite 3.3, C32',
    prompt:'Kylätien alussa on 40 km/h:n merkki. Seuraavassa opastetaulussa on Koskelan nimi ja nuoli. Edessä on tiukka käännös. Miten valitset kääntymisnopeuden?',
    choices:[
      'Hidastan jo ennen käännöstä niin paljon kuin näkyvyys ja ajolinja vaativat, 40 km/h:n rajoituksen puitteissa.',
      'Pidän 40 km/h koko käännöksen ajan, koska nuoli vahvistaa nopeuden sopivaksi.',
      'Käytän suljetun päätien nopeutta, koska kiertotie korvaa sen.',
    ],
    correct:0, explanation:'Reittiopaste kertoo suunnan. Nopeusrajoitus on enimmäisnopeus, ja kapeaan käännökseen voi tarvita selvästi pienemmän vauhdin.',
  },
]
