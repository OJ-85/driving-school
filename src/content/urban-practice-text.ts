export const demisterText = {
  fi:{
    start:'Lasit ovat huurussa. Kytke mittaristosta huurteenpoisto ja odota paikallasi.',
    wait:'Puhallus lämmittää laseja. Odota, kunnes näet ajoradan reunat.',
    events:'Havainnot ja huurteenpoisto',on:'Huurteenpoisto päälle',off:'Huurteenpoisto pois',
    misted:'Lasit huurtuivat',visible:'Tien reunat näkyvät',
  },
  sv:{
    start:'Rutorna är immiga. Slå på avimningen på instrumentpanelen och stå kvar.',
    wait:'Varmluften värmer rutorna. Vänta tills du ser körbanans kanter.',
    events:'Observationer och avimning',on:'Avimning på',off:'Avimning av',
    misted:'Rutorna immade igen',visible:'Vägkanterna syns',
  },
  en:{
    start:'The windows are misted up. Switch on the demister on the dashboard and stay stopped.',
    wait:'Warm air is clearing the windows. Wait until you can see the edges of the road.',
    events:'Observations and demisting',on:'Demister on',off:'Demister off',
    misted:'Windows misted up',visible:'Road edges visible',
  },
}

export const sharedStreetText={
  fi:{
    cycleStart:'Pyöräkatu alkaa. Sovita vauhti edellä ajavan pyöräilijän mukaan.',slow:'Hidasta ennen merkkiä. Sovita nopeus jalankulun mukaiseksi.',
    park:'Olet portin sisäpuolella. Pysäytä auto pihaan.',beyond:'Kadun erityissäännöt päättyivät. Jatka merkin jälkeistä katua.',
    cycle:'Seuraa pyöräilijän vauhtia. Jätä tilaa ennen pollareita ja niiden jälkeen.',
    approach:'Jalankulkija kadun oikeassa reunassa. Varaudu antamaan tilaa ja sovita vauhti kävelyyn.',
    crossing:'Jalankulkija ylittää kadun. Hidasta kävelyvauhtiin ja anna hänelle esteetön kulku.',
    gate:'Aja suoraan portista pihaan. Pysäytä auto kokonaan portin jälkeen.',continue:'Jatka pihakadun päättymismerkin ohi.',
    success:'turvallinen ajo',feedback:'ajopalaute',review:'Vertaa uusinnassa nopeuttasi, kadun merkkejä ja tilaa toisen liikkujan ympärillä.',
    entry:'Kadun aloitusmerkki',rider:'Pyöräilijä lähtee liikkeelle',walker:'Jalankulkija lähtee ylittämään katua',
  },
  sv:{
    cycleStart:'Cykelgatan börjar. Anpassa farten till cyklisten framför dig.',slow:'Sakta in före märket och anpassa farten till de gående.',
    park:'Du är innanför grinden. Stanna bilen på gården.',beyond:'Gatans särskilda regler upphör. Fortsätt på gatan efter märket.',
    cycle:'Håll samma fart som cyklisten. Lämna utrymme före och efter pollarna.',
    approach:'En fotgängare går vid gatans högra kant. Var beredd att ge plats och kör i gångfart.',
    crossing:'En fotgängare korsar gatan. Sakta ner till gångfart och ge fri passage.',
    gate:'Kör rakt in genom grinden. Stanna helt innanför grinden.',continue:'Fortsätt förbi märket som anger att gårdsgatan upphör.',
    success:'säker körning',feedback:'respons',review:'Jämför din fart med vägmärkena och utrymmet du gav den andra trafikanten i reprisen.',
    entry:'Märket vid gatans början',rider:'Cyklisten börjar cykla',walker:'Fotgängaren börjar gå över gatan',
  },
  en:{
    cycleStart:'The bicycle street starts here. Match the pace of the cyclist ahead.',slow:'Slow down before the sign and match walking pace.',
    park:'You are through the gate. Stop in the yard.',beyond:'The special street rules end here. Follow the road beyond the sign.',
    cycle:'Match the cyclist’s pace. Leave room before and after the bollards.',
    approach:'Pedestrian on the right edge of the street. Be ready to give way and slow to walking pace.',
    crossing:'A pedestrian is crossing the street. Slow to walking pace and leave the way clear.',
    gate:'Drive straight through the gate into the yard. Stop completely beyond the gate.',continue:'Continue past the sign marking the end of the residential shared street.',
    success:'safe drive',feedback:'driving feedback',review:'Review your speed, the street signs and the space you left the other road user.',
    entry:'Street entry sign',rider:'Cyclist moves off',walker:'Pedestrian starts crossing the street',
  },
}

export const crossingPracticeText={
  fi:{
    ready:'Lapsi on oikealla jalkakäytävällä. Varaudu pysähtymään ennen suojatietä.',
    running:'Lapsi juoksee suojatien yli. Anna hänelle tilaa.',clear:'Lapsi on vastakkaisella jalkakäytävällä. Tarkista suojatie ennen kuin jatkat.',
    childReview:'Vertaa uusinnan havaintovalikosta lapsen juoksun alkua oman jarrutuksesi ajoitukseen.',
    surfaceReview:'Vertaa uusinnassa jarrutuksen alkua siihen, milloin renkaat saavuttivat liukkaan kohdan.',
    events:'Havainnot ja suojatien tapahtumat',run:'Lapsi lähti juoksemaan',brake:'Ensimmäinen jarrutus',surface:'Havainnot, jarrutus ja tienpinta',
    slush:'Sohjo',leaves:'Märät lehdet',wheels:'renkaiden alla',first:'ensimmäiset renkaat liukkaalla',exit:'Kaikki renkaat jälleen märällä asfaltilla',
  },
  sv:{
    ready:'Ett barn står på trottoaren till höger. Var beredd att stanna före övergångsstället.',
    running:'Barnet springer över övergångsstället. Ge barnet plats.',clear:'Barnet är på andra sidan. Kontrollera övergångsstället innan du fortsätter.',
    childReview:'Jämför när barnet började springa med när du började bromsa i reprisens observationsmeny.',
    surfaceReview:'Jämför när du började bromsa med när däcken nådde det hala vägavsnittet.',
    events:'Observationer och händelser vid övergångsstället',run:'Barnet började springa',brake:'Första inbromsningen',surface:'Observationer, inbromsning och väglag',
    slush:'Slask',leaves:'Våta löv',wheels:'antal däck på ytan',first:'första däcken på halt underlag',exit:'Alla däck på våt asfalt igen',
  },
  en:{
    ready:'A child is on the pavement to your right. Be ready to stop before the crossing.',
    running:'The child is running across the road. Give them room.',clear:'The child has reached the far pavement. Check the crossing before continuing.',
    childReview:'Use the replay menu to compare when the child started running with when you first braked.',
    surfaceReview:'Compare when you started braking with when the tyres reached the slippery patch.',
    events:'Observations and crossing events',run:'Child started running',brake:'First braking',surface:'Observations, braking and road surface',
    slush:'Slush',leaves:'Wet leaves',wheels:'tyres on the patch',first:'first tyres on the slippery patch',exit:'All tyres back on wet asphalt',
  },
}
