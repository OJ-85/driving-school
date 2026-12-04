import type { SignId } from './traffic-signs'

type WarningSign = Extract<SignId, `A${string}`>
type StudyText = readonly [alt: string, explanation: string]

export const warningSignCards = {
  'A1.1': {
    sv: ["En tjock svart linje böjer av åt höger när man följer den nedifrån.", "Anpassa farten före högerkurvan så att du kan stanna på den sträcka du ser."],
    en: ["A thick black line bends to the right when followed from the bottom.", "Adjust your speed before the right-hand bend so you can stop within the distance you can see."],
  },
  'A1.2': {
    sv: ["En tjock svart linje böjer av åt vänster när man följer den nedifrån.", "Vägen svänger åt vänster. Sänk farten före kurvan om det behövs och håll dig i ditt körfält."],
    en: ["A thick black line bends to the left when followed from the bottom.", "The road bends to the left. Slow down before the bend if needed and stay in your lane."],
  },
  'A2.1': {
    sv: ["En svart linje svänger två gånger. Nedifrån går den först åt höger.", "Flera kurvor följer på varandra. Välj fart före den första och bedöm sikten på nytt mellan kurvorna."],
    en: ["A black line bends twice. From the bottom, the first bend goes to the right.", "Several bends lie ahead. Set your speed before the first and reassess how far you can see between bends."],
  },
  'A2.2': {
    sv: ["En svart linje svänger två gånger. Nedifrån går den först åt vänster.", "Den första kurvan går åt vänster. Var beredd på nästa kurva redan när du kör ut ur den första."],
    en: ["A black line bends twice. From the bottom, the first bend goes to the left.", "The first bend goes left. Be ready for the next bend as you come out of the first."],
  },
  'A3.1': {
    sv: ["En bil kör uppför en sluttning som stiger från vänster till höger.", "En brant uppförsbacke väntar. Välj en lämplig växel och tänk på att backkrönet skymmer sikten."],
    en: ["A car points uphill on a slope that rises from left to right.", "A steep climb lies ahead. Choose a suitable gear and allow for the limited view beyond the crest."],
  },
  'A3.2': {
    sv: ["En bil kör nedför en sluttning som faller från vänster till höger.", "Farten ökar lätt i en nedförsbacke. Anpassa farten före backen och motorbromsa enligt bilens anvisningar."],
    en: ["A car points downhill on a slope that falls from left to right.", "Speed builds up easily downhill. Adjust your speed before the descent and use engine braking as directed for your vehicle."],
  },
  'A4': {
    sv: ["Två svarta linjer står närmare varandra upptill än nedtill.", "Vägen blir smalare. Bedöm om det finns plats att mötas innan du kör in på det smala avsnittet."],
    en: ["Two black lines are closer together at the top than at the bottom.", "The road narrows ahead. Check whether there is room to pass oncoming traffic before entering the narrow section."],
  },
  'A5': {
    sv: ["Två svarta pilar står bredvid varandra. En pekar nedåt och den andra uppåt.", "På vägsträckan framför dig går trafiken i båda riktningarna."],
    en: ["Two black arrows stand side by side. One points down and the other up.", "Traffic travels in both directions on the stretch of road ahead."],
  },
  'A6': {
    sv: ["Ena änden av ett brospann är upplyft över vattnet.", "När bron öppnas kan du behöva stanna. Håll uppsikt över bommar, signaler och fordon som väntar framför dig."],
    en: ["One end of a bridge deck is raised above the water.", "The bridge may open and stop traffic. Watch for barriers, signals and vehicles waiting ahead."],
  },
  'A7': {
    sv: ["En bil tippar över en kant mot vågor nedanför.", "Vägen leder fram till vattnet. Sakta ner i god tid och se efter var du kan stanna eller köra säkert."],
    en: ["A car tips over an edge towards the waves below.", "The road leads to the water’s edge. Slow down early and check where you can safely stop or drive."],
  },
  'A8': {
    sv: ["Tre bilar syns på rad, med den största närmast betraktaren.", "En kö framför dig kan stå stilla eller röra sig långsamt. Var beredd att bromsa redan innan du ser det sista fordonet."],
    en: ["Three cars are shown in a line, with the largest nearest the viewer.", "A queue ahead may be stationary or moving slowly. Be ready to brake before you can see the last vehicle."],
  },
  'A9': {
    sv: ["Två rundade toppar syns bredvid varandra på en svart vägyta.", "Ojämnheter kan göra det svårare att hålla bilen under kontroll. Sänk farten före det ojämna avsnittet."],
    en: ["Two rounded humps sit side by side on a black road surface.", "An uneven surface can make the car harder to control. Reduce speed before reaching the rough section."],
  },
  'A10': {
    sv: ["En ensam rundad upphöjning syns på en svart vägyta.", "Det finns ett eller flera gupp på vägen. Anpassa farten innan du når det första guppet."],
    en: ["A single rounded hump rises from a black road surface.", "There are one or more humps in the road. Adjust your speed before reaching the first one."],
  },
  'A11': {
    sv: ["En person håller en spade intill en jordhög.", "Ett vägarbete kan ändra din körväg. Håll också uppsikt över dem som arbetar på vägen."],
    en: ["A person holds a shovel beside a pile of earth.", "Roadworks may change the path you need to take. Watch for people working on the road."],
  },
  'A12': {
    sv: ["Stenar av olika storlek sprätter från ett bilhjul.", "Däck kan kasta upp lösa stenar och väggreppet kan försämras. Sänk farten och öka avståndet till fordonet framför."],
    en: ["Stones of different sizes fly out from a car tyre.", "Tyres can throw up loose stones and grip may be poor. Reduce speed and leave more space behind the vehicle ahead."],
  },
  'A13': {
    sv: ["Två slingrande svarta hjulspår syns bakom en bil.", "Var beredd på dåligt väggrepp redan innan du når platsen. Undvik tvära rattrörelser och kraftiga inbromsningar."],
    en: ["Two winding black tyre tracks trail behind a car.", "Prepare for poor grip before reaching the hazard. Avoid sudden steering or braking."],
  },
  'A14': {
    sv: ["En bil lutar med hjulen på ena sidan utanför beläggningskanten.", "Vägkanten kan vara låg eller ge vika. Håll hjulen på fast underlag och sakta ner om utrymmet för möte minskar."],
    en: ["A car tilts with the wheels on one side beyond the edge of the paved surface.", "The verge may be low or soft. Keep the wheels on firm ground and slow down if there is less room to pass oncoming traffic."],
  },
  'A15': {
    sv: ["En person går över en rad svarta ränder i triangeln.", "Triangeln varnar för ett övergångsställe längre fram."],
    en: ["A person walks across a set of black stripes inside the triangle.", "The triangle warns of a pedestrian crossing ahead."],
  },
  'A16': {
    sv: ["En ensam gående person syns i en triangel med röd kant.", "Fotgängare kan röra sig på eller nära vägen."],
    en: ["A single walking figure appears inside a red-bordered triangle.", "Pedestrians may be on or near the road."],
  },
  'A17': {
    sv: ["Två barn i rörelse syns i en triangel med röd kant.", "Här rör sig fler barn än vanligt nära vägen. Var beredd på att ett barn plötsligt kan springa ut."],
    en: ["Two children in motion appear inside a red-bordered triangle.", "More children than usual may be near the road. Be ready for a child to move into your path unexpectedly."],
  },
  'A18': {
    sv: ["En cykel syns från sidan i en triangel med röd kant.", "Cyklister kan korsa din körväg längre fram. Håll uppsikt längs båda sidor av vägen."],
    en: ["A bicycle is shown side-on inside a red-bordered triangle.", "Cyclists may cross your path ahead. Check both sides of the road."],
  },
  'A19': {
    sv: ["En framåtlutad person har långa skidor och stavar.", "Ett skidspår kan korsa vägen eller skidåkare komma ut på körbanan på annat sätt. Håll uppsikt åt sidorna."],
    en: ["A person leans forward on long skis, holding poles.", "A ski trail may cross the road, or skiers may enter the carriageway elsewhere. Watch both sides of the road."],
  },
  'A20.1': {
    sv: ["Ett långbent djur har hög manke och bred mule.", "Älgar kan komma ut på vägen. Håll uppsikt över skogsbrynen och anpassa farten efter sikten."],
    en: ["A long-legged animal has high shoulders and a broad muzzle.", "Moose may enter the road. Watch the edges of the forest and adjust your speed to how far you can see."],
  },
  'A20.2': {
    sv: ["Ett djur går med huvudet högt och stora förgrenade horn.", "Renar kan stanna på vägen eller röra sig i flock. Sakta ner och lämna plats även för resten av flocken."],
    en: ["A walking animal holds its head high and has large branching antlers.", "Reindeer may linger on the road or travel in herds. Slow down and leave space for the rest of the herd."],
  },
  'A20.3': {
    sv: ["Ett smalt djur tar ett språng med alla fyra benen i luften.", "Ett hjortdjur kan snabbt hoppa ut på vägen. När ett djur har korsat vägen kan fler följa efter."],
    en: ["A slender animal leaps with all four legs off the ground.", "A deer can leap onto the road quickly. After one has crossed, watch for others following it."],
  },
  'A21': {
    sv: ["Två lika breda svarta streck bildar ett kryss.", "I korsningen framför dig ska du väja för fordon som närmar sig från höger."],
    en: ["Two black strokes of equal width form an X.", "At the junction ahead, give way to vehicles approaching from the right."],
  },
  'A22.1': {
    sv: ["Två smala grenar ansluter på samma höjd på var sin sida av en tjock lodrät linje.", "Sidovägarna ligger mitt emot varandra. Trafiken från dem har väjningsplikt. Kontrollera båda anslutningarna."],
    en: ["Two thin branches join a thick vertical line at the same height on opposite sides.", "The side roads are directly opposite each other. Traffic entering from them must give way. Check both junction entrances."],
  },
  'A22.2': {
    sv: ["En kort gren ansluter från vänster till en tjock lodrät linje. En annan ansluter högre upp från höger.", "Sidovägarna ansluter på olika ställen. Håll först uppsikt över den närmare anslutningen och sedan den längre bort."],
    en: ["A short branch joins a thick vertical line from the left. Another joins higher up from the right.", "The side roads meet the main road at different points. Check the nearer junction first, then the one further ahead."],
  },
  'A22.3': {
    sv: ["En kort vågrät gren ansluter från vänster till en tjock lodrät linje.", "Trafiken från sidovägen till vänster ska väja. Håll uppsikt över anslutningen och var beredd på svängande fordon."],
    en: ["A short horizontal branch joins a thick vertical line from the left.", "Traffic entering from the road on the left must give way. Keep the junction in view and watch for turning vehicles."],
  },
  'A22.4': {
    sv: ["En smal gren snett nedifrån höger ansluter till en tjock lodrät linje.", "Sidovägen ansluter snett från höger. Trafiken därifrån ska väja, men ett fordon som kör in kan vara svårt att se."],
    en: ["A thin branch coming diagonally from the lower right joins a thick vertical line.", "The side road joins at an angle from the right. Traffic entering from it must give way, but a vehicle approaching there can be hard to see."],
  },
  'A23': {
    sv: ["Tre ljus sitter ovanför varandra, rött överst, gult i mitten och grönt nederst.", "Det finns trafikljus längre fram. Följ signalen vid korsningen och var beredd på att en kö kan ha stannat före den."],
    en: ["Three lights are stacked vertically, red at the top, amber in the middle and green at the bottom.", "Traffic lights are ahead. Follow the signal at the junction and be ready for a queue of vehicles stopped before it."],
  },
  'A24': {
    sv: ["Tre svarta böjda pilar bildar en ring i triangeln.", "Triangeln varnar för en cirkulationsplats längre fram."],
    en: ["Three curved black arrows form a ring inside the triangle.", "The triangle warns of a roundabout ahead."],
  },
  'A25': {
    sv: ["En vagn syns från sidan med strömavtagare på taket och räls under hjulen.", "Var beredd på spårvagnstrafik. Följ spårens riktning med blicken och kontrollera att vägen är fri innan du korsar dem."],
    en: ["A vehicle is shown side-on with a current collector on the roof and rails under its wheels.", "Watch for trams. Check where the tracks lead and make sure your path is clear before crossing them."],
  },
  'A26': {
    sv: ["Ett svart ånglok syns i en gul triangel med röd kant.", "Du närmar dig en plankorsning utan bommar. Kör så att du kan stanna före spåret och kontrollera båda riktningarna."],
    en: ["A black steam locomotive appears inside a yellow triangle with a red border.", "A level crossing without barriers lies ahead. Approach at a speed that lets you stop before the track, and look both ways."],
  },
  'A27': {
    sv: ["En rödgul bom lutar över ett järnvägsspår i triangeln.", "Du närmar dig en plankorsning med bommar. Kör så att du kan stanna. Om varningsanläggningen aktiveras, vänta tills bommarna är uppe och de röda ljusen har slocknat. Kontrollera spåret innan du kör över."],
    en: ["A red and yellow barrier is angled across a railway track inside the triangle.", "A level crossing with barriers lies ahead. Approach at a speed that lets you stop. If the warning system activates, wait until the barriers are up and the red lights are off. Check the track before crossing."],
  },
  'A28.1': {
    sv: ["En hög gul skylt har tre röda snedstreck.", "Skylten med tre streck är den första i serien och står längst från spåret. Den sitter under triangeln som varnar för plankorsningen."],
    en: ["A tall yellow panel has three diagonal red stripes.", "The three-stripe panel is the first in the sequence and the furthest from the track. It sits below the triangular level-crossing warning sign."],
  },
  'A28.2': {
    sv: ["En hög gul skylt har två röda snedstreck.", "Skylten med två streck är den mellersta av tre. Du närmar dig spåret. Håll uppsikt över plankorsningen."],
    en: ["A tall yellow panel has two diagonal red stripes.", "The two-stripe panel is the middle one of three. The track is getting closer. Keep the crossing in view."],
  },
  'A28.3': {
    sv: ["En hög gul skylt har ett rött snedstreck.", "Skylten med ett streck står närmast plankorsningen. Se till att du vid behov kan stanna före spåret."],
    en: ["A tall yellow panel has one diagonal red stripe.", "The single-stripe panel is the closest to the crossing. Make sure you can stop before the track if needed."],
  },
  'A29.1': {
    sv: ["Två gula brädor med röd kant bildar ett kryss.", "Märket står vid en plankorsning med ett enda spår. Lämna fri passage för tåget."],
    en: ["Two red-bordered yellow boards form an X.", "The sign marks a level crossing with a single track. Give trains a clear passage."],
  },
  'A29.2': {
    sv: ["Under ett gult kryss med röd kant finns en extra vinklad bräda med spetsen uppåt.", "Du ska korsa flera spår. När ett tåg har passerat, kontrollera på nytt att inget tåg närmar sig på ett annat spår."],
    en: ["Below a red-bordered yellow X is an extra angled board with its point upwards.", "There is more than one track to cross. After a train passes, check again for trains approaching on another track."],
  },
  'A30': {
    sv: ["Flera svarta stenar faller intill en brant sluttning.", "Stenar kan falla från sluttningen vid vägen. Håll också utkik efter stenar som redan ligger på körbanan."],
    en: ["Several black rocks fall beside a steep slope.", "Rocks may fall from the slope beside the road. Look out for rocks already on the carriageway."],
  },
  'A31': {
    sv: ["Ett flygplan med utsträckta vingar syns ovanifrån i triangeln.", "Ett lågt flygande plan kan överraska dig med sitt ljud eller sin rörelse. Håll uppmärksamheten på vägen och trafiken."],
    en: ["An aeroplane with outstretched wings is shown from above inside the triangle.", "A low-flying aircraft may startle you with its noise or movement. Keep your attention on your path and the surrounding traffic."],
  },
  'A32': {
    sv: ["En randig vindstrut sträcker sig ut från en stolpe.", "En kastvind från sidan kan flytta bilen i sidled, särskilt på öppna vägavsnitt. Anpassa farten och lämna utrymme åt sidorna."],
    en: ["A striped windsock extends from a pole.", "A gust of side wind can push the car sideways, especially on an exposed stretch of road. Adjust your speed and leave room on either side."],
  },
  'A33': {
    sv: ["Ett svart utropstecken står mitt i en gul triangel med röd kant.", "Det finns en fara längre fram som saknar eget varningsmärke. En tilläggsskylt kan ange vad faran gäller."],
    en: ["A black exclamation mark sits in the middle of a red-bordered yellow triangle.", "There is a hazard ahead that has no specific warning sign. A supplementary plate may tell you what the hazard is."],
  },
} satisfies Record<WarningSign, Record<'sv' | 'en', StudyText>>
