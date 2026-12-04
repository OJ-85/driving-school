import type { LessonLanguage } from './lesson-translations'

type Briefing = Record<LessonLanguage, {title:string, body:string}>

// Keyed by the upcoming driving lesson so a resumed lesson has the same briefing.
export const easBriefings: Partial<Record<number, Briefing>> = {
  2: {
    fi: {
      title: 'Ajokunto ennen lähtöä',
      body: 'Väsymys hidastaa havaintoja jo ennen kuin silmät painuvat kiinni. Jos et tunne itseäsi virkeäksi, siirrä lähtöä tai sovi toisesta kuljettajasta. Tee päätös ennen liikkeellelähtöä.',
    },
    sv: {
      title: 'Är du i skick att köra?',
      body: 'Trötthet gör att du upptäcker saker senare, redan innan ögonen börjar falla ihop. Om du inte känner dig pigg, skjut upp avfärden eller låt någon annan köra. Bestäm dig innan du kör i väg.',
    },
    en: {
      title: 'Are you fit to drive?',
      body: 'Fatigue slows your reactions even before your eyes start to close. If you feel tired, put off the trip or ask someone else to drive. Decide before you set off.',
    },
  },
  3: {
    fi: {
      title: 'Katse ohjaa autoa',
      body: 'Kun tuijotat auton etukulmaa, seuraava kaarre voi tulla yllätyksenä. Hae katseella seuraava portti jo ennen kuin saavut nykyiselle. Näin ehdit ohjata pienellä, rauhallisella liikkeellä.',
    },
    sv: {
      title: 'Blicken styr bilen',
      body: 'Om du stirrar på bilens främre hörn kan nästa kurva överraska dig. Leta med blicken efter nästa port innan du når den du är på väg mot. Då hinner du styra med små, lugna rörelser.',
    },
    en: {
      title: 'Look where you want to go',
      body: 'If you stare at the front corner of the car, the next bend can catch you by surprise. Look for the next gate before you reach the current one. That gives you time to steer smoothly.',
    },
  },
  4: {
    fi: {
      title: 'Katve syntyy lähelläkin',
      body: 'Pieni lapsi voi jäädä auton takana ikkunan alareunan ja peilien näkökentän alle. Tarkista auton ympäristö ennen peruutusta. Jos kadotat kulkijan näkyvistä, pysähdy ja selvitä, missä hän on.',
    },
    sv: {
      title: 'En död vinkel nära bilen',
      body: 'Ett litet barn bakom bilen kan vara för nära för att synas genom bakrutan eller i speglarna. Se efter runt bilen innan du backar. Om du tappar någon ur sikte, stanna och ta reda på var personen är.',
    },
    en: {
      title: 'Blind spots close to the car',
      body: 'A small child behind the car may be too low to see through the rear window or in the mirrors. Check around the car before reversing. If you lose sight of someone, stop and find out where they are.',
    },
  },
  5: {
    fi: {
      title: 'Sama risteys, eri näkymä',
      body: 'Rakennuksen kulma voi peittää sinut oikealta lähestyvältä yhtä pitkään kuin hänet sinulta. Valitse lähestymisnopeus sen mukaan, missä saat näköyhteyden ja paljonko pysähtymistilaa silloin jää.',
    },
    sv: {
      title: 'Samma korsning sedd från två håll',
      body: 'Ett hushörn kan skymma dig för en förare från höger lika länge som det skymmer föraren för dig. Anpassa farten efter var ni får syn på varandra och hur mycket utrymme du då har att stanna.',
    },
    en: {
      title: 'One junction, two viewpoints',
      body: 'A building on the corner can hide you from a driver approaching from the right for just as long as it hides them from you. Choose your speed based on where you can see each other and how much room you will have left to stop.',
    },
  },
  6: {
    fi: {
      title: 'Tie lapsen näkökulmasta',
      body: 'Pysäköity auto peittää lapselta näkymän tielle. Sinäkin saatat nähdä lapsen vasta auton keulan kohdalla. Etsi suojatien reunoilta tällaiset katveet ja hidasta jo ennen niitä.',
    },
    sv: {
      title: 'Vägen ur barnets perspektiv',
      body: 'En parkerad bil kan skymma vägen för ett barn. Du kanske ser barnet först när det når bilens främre hörn. Leta efter sådana skymda platser vid övergångsstället och sänk farten i god tid.',
    },
    en: {
      title: 'The road from a child’s viewpoint',
      body: 'A parked car can block a child’s view of the road. You might only see the child as they reach the front of the car. Look for places like this on both sides of the crossing and slow down before you reach them.',
    },
  },
  7: {
    fi: {
      title: 'Pysähdyspaikka ja havaintopaikka',
      body: 'STOP-merkin pysäytysviivalta voi olla huono näkyvyys risteävälle tielle. Pysähdy viivalle. Jos kulma peittää näkymän, etene siitä varovasti ja varmista vapaa väli ennen liittymistä.',
    },
    sv: {
      title: 'Stanna vid linjen och kontrollera sikten',
      body: 'Vid en stopplinje kan sikten längs den korsande vägen vara dålig. Stanna vid linjen. Om ett hörn skymmer sikten, rulla sedan försiktigt fram och försäkra dig om att du har en tillräcklig lucka innan du kör ut.',
    },
    en: {
      title: 'Stop at the line, then check the view',
      body: 'At a stop sign, you may have a poor view of the crossing road from the stop line. Stop at the line. If a corner blocks the view, ease forward and check for a safe gap before pulling out.',
    },
  },
  8: {
    fi: {
      title: 'Vilkku kertoo aikomuksesta',
      body: 'Ympyrän seuraavalla tulosuunnalla kuljettaja arvioi, jatkuuko matkasi hänen editseen. Oikealle näyttämäsi vilkku auttaa ennakoimaan poistumistasi. Kun itse odotat liittymisväliä, seuraa myös toisen auton ajolinjaa.',
    },
    sv: {
      title: 'Blinkersen visar vad du tänker göra',
      body: 'Vid nästa infart till cirkulationsplatsen försöker en förare bedöma om du kommer att passera. När du blinkar höger blir det lättare att förutse att du ska köra ut. När du själv väntar på en lucka, följ också den andra bilens färdväg.',
    },
    en: {
      title: 'A signal shows intent',
      body: 'At the next entrance to a roundabout, a driver is judging whether you will cross their path. Signalling right helps them anticipate your exit. When you are waiting to enter, watch the other car’s path as well as its signal.',
    },
  },
  9: {
    fi: {
      title: 'Vihreän takana voi olla jono',
      body: 'Katso opastimen lisäksi risteyksen toiselle puolelle. Jos joutuisit jonon takia pysähtymään keskelle risteystä, odota tulopuolella, kunnes autollesi on tilaa.',
    },
    sv: {
      title: 'Det kan stå en kö på andra sidan',
      body: 'Titta både på trafikljuset och på vägen bortom korsningen. Om en kö skulle tvinga dig att stanna mitt i korsningen, vänta före den tills det finns plats för din bil på andra sidan.',
    },
    en: {
      title: 'Look beyond the green light',
      body: 'Check the far side of the junction as well as the traffic light. If a queue would force you to stop in the middle of the junction, wait before entering until there is room for your car on the other side.',
    },
  },
  10: {
    fi: {
      title: 'Peilikuva muuttuu',
      body: 'Kun viereisellä kaistalla lähestyvä auto katoaa sivupeilistä, se voi jo olla rinnallasi. Tarkista katve ennen sivuttaissiirtymää ja sovita ajolinjasi niin, että molemmille jää tilaa.',
    },
    sv: {
      title: 'Spegelbilden förändras',
      body: 'När en bil som närmar sig i körfältet bredvid försvinner ur sidospegeln kan den redan vara jämsides med dig. Kontrollera döda vinkeln innan du flyttar dig i sidled och kör så att båda bilarna har utrymme.',
    },
    en: {
      title: 'When a car disappears from the mirror',
      body: 'A car approaching in the next lane may already be alongside you when it disappears from your side mirror. Check your blind spot before moving sideways and leave room for both cars.',
    },
  },
  11: {
    fi: {
      title: 'Pysäkki yhdistää kulkutavat',
      body: 'Sama matka voi alkaa kävellen, jatkua bussilla ja päättyä pyöräillen. Pysäkillä nämä reitit kohtaavat. Mieti pysäkkiä lähestyessäsi, mistä matkustaja saapuu bussille ja mihin bussista poistuva voi kulkea.',
    },
    sv: {
      title: 'Vid hållplatsen möts olika färdsätt',
      body: 'En resa kan börja till fots, fortsätta med buss och sluta på cykel. Vid hållplatsen korsas färdvägarna. När du närmar dig, fundera på varifrån passagerare kan komma och vart de som stiger av kan vara på väg.',
    },
    en: {
      title: 'People take different paths at a bus stop',
      body: 'A journey might start on foot, continue by bus and finish by bicycle. These paths meet at the bus stop. As you approach, look for people heading towards the bus and consider where those getting off might go.',
    },
  },
  12: {
    fi: {
      title: 'Vastuu jatkuu pysäköimisen jälkeen',
      body: 'Ovi aukeaa pyöräilijän ajolinjalle hetkessä. Kun olet pysäköinyt, tarkista sivupeili ja katve ennen oven avaamista. Muistuta myös matkustajaa tarkistamaan oma puolensa.',
    },
    sv: {
      title: 'Ansvaret fortsätter när du har parkerat',
      body: 'En bildörr kan på ett ögonblick hamna i vägen för en cyklist. När du har parkerat, kontrollera sidospegeln och döda vinkeln innan du öppnar dörren. Påminn passagerarna om att kontrollera sin sida.',
    },
    en: {
      title: 'Check before opening the door',
      body: 'A car door can swing into a cyclist’s path in an instant. Once you have parked, check the side mirror and your blind spot before opening your door. Remind passengers to check their side too.',
    },
  },
  13: {
    fi: {
      title: 'Arvioi väli ajassa',
      body: 'Maantiellä auto voi näyttää kaukaiselta ja silti saavuttaa liittymän ennen kuin olet ehtinyt kiihdyttää. Seuraa, kuinka nopeasti se lähestyy kiinteää maamerkkiä. Mieti, ehtisitkö sen eteen häiritsemättä sen kulkua.',
    },
    sv: {
      title: 'Bedöm luckan i tid',
      body: 'På en landsväg kan en bil se ut att vara långt borta och ändå nå korsningen innan du har hunnit få upp farten. Se hur snabbt den närmar sig en fast punkt vid vägen. Hinner du köra ut utan att störa dess färd?',
    },
    en: {
      title: 'Judge the gap in time',
      body: 'On a rural road, a car can look far away and still reach the junction before you have time to get up to speed. Watch how quickly it approaches a fixed landmark. Could you pull out without making that driver change speed or course?',
    },
  },
  14: {
    fi: {
      title: 'Kiire vaikuttaa ohituspäätökseen',
      body: 'Takana lähellä ajava voi tehdä odottamisesta epämukavaa. Tee ohituspäätös oman näkyvyytesi, vastaantulijoiden ja paluutilan perusteella. Tarvittaessa anna hitaamman ajoneuvon jatkaa edelläsi.',
    },
    sv: {
      title: 'Låt inte tidspress avgöra omkörningen',
      body: 'Det kan kännas svårt att vänta när någon kör tätt bakom dig. Avgör själv om du kan köra om utifrån sikten, den mötande trafiken och utrymmet för att återvända till ditt körfält. Om det behövs, låt det långsammare fordonet fortsätta framför dig.',
    },
    en: {
      title: 'Pressure from behind when overtaking',
      body: 'It can feel uncomfortable to wait when someone is following closely. Base your decision to overtake on how far you can see, oncoming traffic and the space to return to your lane. Stay behind the slower vehicle if you need to.',
    },
  },
  15: {
    fi: {
      title: 'Ennakointi säästää energiaa',
      body: 'Lue suunnistustaulu ajoissa. Kun tiedät kääntymiskohdan, voit nostaa kaasun aikaisemmin ja hidastaa tasaisesti. Näin vältät turhan kiihdytyksen juuri ennen liittymää.',
    },
    sv: {
      title: 'Framförhållning sparar energi',
      body: 'Läs vägvisningen i god tid. När du vet var du ska svänga kan du släppa gasen tidigare och sakta in jämnt. Då undviker du att öka farten i onödan precis före korsningen.',
    },
    en: {
      title: 'Looking ahead saves energy',
      body: 'Read the direction sign early. Once you know where to turn, you can ease off the accelerator sooner and slow down smoothly. That avoids an unnecessary burst of acceleration just before the junction.',
    },
  },
  16: {
    fi: {
      title: 'Väärä liittymä on korjattavissa',
      body: 'Jos poistumisramppi meni jo ohi, jatka seuraavaan liittymään ja suunnittele sieltä uusi reitti. Äkillinen kaistanvaihto pakottaisi muut reagoimaan juuri silloin, kun päätöksentekoaikaa on vähiten.',
    },
    sv: {
      title: 'Du kan ta nästa avfart',
      body: 'Om du redan har passerat avfarten, fortsätt till nästa trafikplats och planera en ny rutt därifrån. Ett plötsligt körfältsbyte skulle tvinga andra att reagera när de har som minst tid att fatta beslut.',
    },
    en: {
      title: 'If you miss your exit',
      body: 'If you have passed your exit, continue to the next junction and plan a new route from there. A sudden lane change would force others to react when they have the least time to decide what to do.',
    },
  },
}
