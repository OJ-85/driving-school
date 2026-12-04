import type { TranslatedSignGroup } from './traffic-signs'

export const regulatorySignCards = {
  'E1': {
    sv: ["I en vit triangel på en blå kvadrat går en person över svarta ränder.", "Märket visar var övergångsstället ligger. Lämna fri passage för fotgängare som korsar vägen eller är på väg att gå ut på övergångsstället."],
    en: ["A person walks across black stripes inside a white triangle on a blue square.", "The sign marks the crossing itself. Give pedestrians a clear passage when they are crossing or preparing to step onto the crossing."],
  },
  'E2': {
    sv: ["En blå kvadrat visar ett stort vitt P.", "Här finns en parkeringsplats. Läs eventuella tilläggsskyltar innan du parkerar."],
    en: ["A blue square shows a large white P.", "The sign marks a parking place. Check any supplementary plates before parking."],
  },
  'E3.1': {
    sv: ["En blå skylt visar ett vitt P, ett plustecken och ett lok.", "Parkeringen är avsedd för förare som lämnar sitt fordon här och fortsätter resan med tåg. Läs också eventuella tilläggsskyltar."],
    en: ["A blue sign shows a white P, a plus sign and a locomotive.", "This parking is for drivers who leave their vehicle here and continue by train. Check any supplementary plates as well."],
  },
  'E3.2': {
    sv: ["En vit buss syns från sidan under ett P och ett plustecken.", "Du får använda parkeringen när du fortsätter resan med buss. Ett ärende i närheten räcker inte för att få använda anslutningsparkeringen."],
    en: ["A white bus is shown side-on below a P and a plus sign.", "Use this parking when you continue your journey by bus. Visiting a nearby shop on its own does not qualify as park and ride."],
  },
  'E3.3': {
    sv: ["Under ett vitt P och ett plustecken syns en spårvagn med strömavtagare på taket.", "Spårvagnen visar vilken anslutning parkeringen betjänar. Här kan du lämna fordonet och fortsätta resan med spårvagn."],
    en: ["A tram with a current collector on its roof appears below a white P and a plus sign.", "The tram symbol identifies the onward connection. Park here to continue your journey by tram."],
  },
  'E3.4': {
    sv: ["Under ett P och ett plustecken står METRO i ett vitt fält.", "Platserna är reserverade för förare som fortsätter med metro. En tilläggsskylt kan till exempel ange hur länge du får parkera."],
    en: ["Below a P and a plus sign, a white panel reads METRO.", "These spaces are for drivers who continue by metro. Check any supplementary plates for conditions such as a time limit."],
  },
  'E3.5': {
    sv: ["Ett vitt plustecken står mellan bokstäverna P och R på en blå kvadrat.", "Parkeringen betjänar flera kollektivtrafikförbindelser. Lämna fordonet här när du som förare fortsätter med kollektivtrafik."],
    en: ["A white plus sign sits between the letters P and R on a blue square.", "The parking area serves several public transport connections. Leave your vehicle here when continuing your journey by public transport."],
  },
  'E4.1': {
    sv: ["Tre vågräta vita rektanglar ligger till vänster om en lodrät linje på en blå kvadrat.", "Parkera i en rad med fordonen vinkelrätt mot linjen, som på bilden. Håll hela fordonet inom den markerade rutan."],
    en: ["Three horizontal white rectangles sit to the left of a vertical line on a blue square.", "Park in a single row with vehicles at right angles to the line, as shown. Keep the vehicle within its marked bay."],
  },
  'E4.2': {
    sv: ["Tre vågräta vita rektanglar ligger på vardera sidan om en lodrät linje på en blå kvadrat.", "Bilden visar två parallella rader med parkeringsrutor. Följ placeringen på märket och rutmarkeringarna på platsen."],
    en: ["Three horizontal white rectangles sit on each side of a vertical line on a blue square.", "The sign shows two parallel rows of bays. Follow the illustrated layout and the bay markings on the ground."],
  },
  'E4.3': {
    sv: ["Tre snedställda vita rektanglar ligger till vänster om en lodrät linje på en blå kvadrat.", "Parkera i den vinkel som bilden visar. Rikta in bilen längs den sneda parkeringsrutan och håll körvägen fri."],
    en: ["Three slanted white rectangles sit to the left of a vertical line on a blue square.", "Park at the angle shown. Line up with the angled bay and keep the access lane clear."],
  },
  'E5': {
    sv: ["Två vita pilar på en blå kvadrat pekar nedåt till vänster och uppåt till höger.", "Här är den smala vägen bredare så att fordon kan mötas. Parkering är förbjuden på båda sidor av vägen vid mötesplatsen."],
    en: ["On a blue square, the left white arrow points down and the right one points up.", "The narrow road widens here so oncoming vehicles can pass each other. Parking is prohibited on either side of the road at the passing place."],
  },
  'E6': {
    sv: ["En gul rektangel visar en svart buss från sidan.", "Märket visar en busshållplats. Se efter om en buss ger tecken för att köra in till eller ut från hållplatsen."],
    en: ["A yellow rectangle shows a black bus in side view.", "The sign marks a bus stop. Watch the indicators of buses pulling in or out."],
  },
  'E7': {
    sv: ["En gul rektangel visar en svart spårvagn med strömavtagare på taket.", "Märket visar en spårvagnshållplats. Håll uppsikt över både spårvagnar som närmar sig och passagerare som rör sig vid hållplatsen."],
    en: ["A yellow rectangle shows a black tram with a current collector on its roof.", "The sign marks a tram stop. Watch for arriving trams and passengers moving to and from the stop."],
  },
  'E8': {
    sv: ["På en liggande gul skylt med svart kant står ordet TAXI.", "Märket står vid taxistationens bakre gräns i färdriktningen. Ett taxistationsområde som började vid märke C41 upphör här."],
    en: ["A horizontal yellow sign with a black border reads TAXI.", "The sign marks the rear boundary of the taxi rank in the direction of travel. If sign C41 marked the start of the taxi rank area, that area ends here."],
  },
  'E9.1': {
    sv: ["En blå kvadrat visar en vit buss från sidan.", "Märket visar ett körfält reserverat för bussar. Med en vanlig personbil får du använda fältet för att placera dig inför en sväng."],
    en: ["A blue square shows a white bus in side view.", "The sign marks a lane reserved for buses. In a private car you may use it to get into position for a turn."],
  },
  'E9.2': {
    sv: ["En vit buss syns ovanför ordet TAXI på en blå kvadrat.", "Även taxibilar får köra i det här busskörfältet. Med en vanlig personbil får du använda fältet för att placera dig inför en sväng."],
    en: ["A white bus appears above the word TAXI on a blue square.", "Taxis may also use this bus lane. In a private car you may enter it to get into position for a turn."],
  },
  'E10.1': {
    sv: ["Ett rött snedstreck går över en vit buss på en blå kvadrat.", "Busskörfältet upphör vid märket. Kontrollera trafiken bredvid dig innan du byter körfält."],
    en: ["A red diagonal bar crosses a white bus on a blue square.", "The bus lane ends at the sign. Check the traffic alongside you before changing lanes."],
  },
  'E10.2': {
    sv: ["Ett rött snedstreck går över en vit buss och ordet TAXI på en blå kvadrat.", "Körfältet är inte längre reserverat för bussar och taxibilar. Kontrollera trafiken innan du byter till fältet."],
    en: ["A red diagonal bar crosses a white bus and the word TAXI on a blue square.", "The lane reserved for buses and taxis ends here. Check traffic before moving into the lane."],
  },
  'E11.1': {
    sv: ["En vit spårvagn på räls har en rombformad strömavtagare på taket mot blå bakgrund.", "Märket ovanför körfältet reserverar det för spårvagnar. Följ körfältsskyltarna och välj ett tillåtet fält när du kör personbil."],
    en: ["A white tram on rails has a diamond-shaped current collector on its roof against a blue background.", "The overhead sign reserves the lane for trams. When driving a car, follow the lane signs and choose a permitted lane."],
  },
  'E11.2': {
    sv: ["På en blå kvadrat står TAXI under en vit spårvagn och dess räls.", "Taxibilar får använda det här spårvagnsfältet. Ett tomt spårvagnsfält ger inte i sig andra personbilar rätt att köra där."],
    en: ["On a blue square, TAXI appears below a white tram and its rails.", "Taxis may use this tram lane. An empty tram lane does not by itself give other cars permission to use it."],
  },
  'E12.1': {
    sv: ["Ett rött snedstreck går över en vit spårvagn på en blå kvadrat.", "Det reserverade spårvagnsfältet upphör här. Spårvagnar kan fortfarande använda rälsen. Kontrollera att vägen är fri innan du byter körfält."],
    en: ["A red diagonal bar crosses a white tram on a blue square.", "The reserved tram lane ends here. Trams may still use the tracks, so check that your path is clear before changing lanes."],
  },
  'E12.2': {
    sv: ["Ett rött snedstreck går över en vit spårvagn och ordet TAXI på en blå kvadrat.", "Här upphör körfältet för spårvagnar och taxibilar. Följ körfältsskyltarna på nästa vägavsnitt."],
    en: ["A red diagonal bar crosses a white tram and the word TAXI on a blue square.", "The lane reserved for trams and taxis ends here. Follow the lane signs on the next stretch of road."],
  },
  'E13.1': {
    sv: ["En lodrät streckad linje syns till vänster om en vit cykel på en blå kvadrat.", "Märket anger ett cykelfält på körbanan. Cykeln och den streckade linjen visar var fältet ligger."],
    en: ["A vertical broken line appears to the left of a white bicycle on a blue square.", "The sign marks a cycle lane on the carriageway. The bicycle and broken line show where the lane is."],
  },
  'E13.2': {
    sv: ["En vit cykel står mellan två lodräta streckade linjer på en blå kvadrat.", "Fältet mellan de streckade linjerna är ett cykelfält. Se efter om det kommer cyklister innan du korsar fältet för att svänga."],
    en: ["A white bicycle sits between two vertical broken lines on a blue square.", "The lane between the broken lines is a cycle lane. Check for cyclists before crossing the lane to turn."],
  },
  'E14.1': {
    sv: ["En lång vit pil pekar uppåt i en stående blå rektangel.", "Fordonstrafiken går i pilens riktning. Läs tilläggsskyltarna eftersom cykling kan vara särskilt tillåten också i motsatt riktning."],
    en: ["A long white arrow points upwards inside a tall blue rectangle.", "Vehicle traffic follows the arrow. Check supplementary plates because cycling may also be specifically permitted in the opposite direction."],
  },
  'E14.2': {
    sv: ["En lång vit pil pekar åt vänster i en liggande blå rektangel.", "Märket är placerat längs den enkelriktade vägen. När du närmar dig från en sidogata visar pilen åt vilket håll trafiken går."],
    en: ["A long white arrow points left inside a horizontal blue rectangle.", "The sign is set parallel to the one-way road. When you approach from a side street, the arrow shows which way traffic travels."],
  },
  'E15': {
    sv: ["På en grön skylt går två vita körbanor under en bro.", "Här börjar motorvägens regler gälla. Anpassa farten till trafikflödet när du kör in och väj för trafiken på motorvägen."],
    en: ["Two white carriageways pass under a bridge on a green sign.", "Motorway rules begin here. When joining, match your speed to the traffic flow and give way to traffic already on the motorway."],
  },
  'E16': {
    sv: ["Ett rött snedstreck går över två vita körbanor och en bro på en grön skylt.", "Motorvägen upphör vid märket. Håll uppsikt över hastighetsbegränsningen och förändringar i trafikmiljön."],
    en: ["A red diagonal bar crosses two white carriageways and a bridge on a green sign.", "The motorway ends at the sign. Watch for the speed limit and changes in the road ahead."],
  },
  'E17': {
    sv: ["En grön stående skylt visar en vit personbil framifrån.", "Här gäller reglerna för en motortrafikled. Trafik i motsatta riktningar kan gå på samma körbana."],
    en: ["A tall green sign shows a white car viewed from the front.", "The rules for a road for motor traffic apply here. Opposing streams of traffic may share the same carriageway."],
  },
  'E18': {
    sv: ["Ett rött snedstreck går över en vit personbil på en grön skylt.", "Här upphör reglerna för motortrafikleden. Läs märkena på nästa vägavsnitt."],
    en: ["A red diagonal bar crosses a white car on a green sign.", "The rules for a road for motor traffic end here. Check the signs on the next stretch of road."],
  },
  'E19': {
    sv: ["Ett vitt fält på en blå skylt visar en svart välvd tunnelmynning.", "Efter märket gäller trafikreglerna för tunnlar. Det är förbjudet att backa eller göra en U-sväng i tunneln."],
    en: ["A white panel on a blue sign shows a black arched tunnel entrance.", "Tunnel traffic rules apply beyond the sign. Reversing and making a U-turn are prohibited in the tunnel."],
  },
  'E20': {
    sv: ["Ett rött snedstreck går över en välvd tunnelmynning på en blå skylt.", "Den skyltade tunnelsträckan upphör. Var beredd på ändrat ljus och väglag när du kör ut."],
    en: ["A red diagonal bar crosses an arched tunnel entrance on a blue sign.", "The signed tunnel section ends. Be ready for changes in light and road surface conditions as you emerge."],
  },
  'E21': {
    sv: ["En blå skylt visar en vit ficka med streckad kant och bokstäverna SOS under varandra.", "Platsen är avsedd för att stanna eller parkera i en nöd- eller farosituation. Välj en rastplats för en vanlig paus."],
    en: ["A blue sign shows a white bay with a broken line along its edge and the letters SOS stacked vertically.", "Use the bay to stop or park in an emergency or a dangerous situation. For a routine break, choose a rest area."],
  },
  'E22': {
    sv: ["En svart silhuett av byggnader syns på en gul rektangel.", "Här börjar en tätort. Följ trafikreglerna för körning i tätort."],
    en: ["A black silhouette of buildings appears on a yellow rectangle.", "You are entering a built-up area. Follow the traffic rules for built-up areas."],
  },
  'E23': {
    sv: ["Ett rött snedstreck går över en svart silhuett av byggnader på en gul rektangel.", "Vid märket lämnar du tätorten och kör vidare utanför den."],
    en: ["A red diagonal bar crosses a black silhouette of buildings on a yellow rectangle.", "At this sign you leave the built-up area."],
  },
  'E24': {
    sv: ["På en blå skylt syns en gående person, en bil, ett hus och ett barn som leker med en boll.", "På en gårdsgata ska förare lämna gående fri passage."],
    en: ["A blue sign shows a walking figure, a car, a house and a child playing with a ball.", "On a residential shared street, drivers must give pedestrians a clear passage."],
  },
  'E25': {
    sv: ["Ett rött snedstreck går över huset, bilen och personerna på en blå skylt.", "Gårdsgatan upphör. När du kör ut från en gårdsgata på en annan väg ska du väja för den övriga trafiken."],
    en: ["A red diagonal bar crosses a house, a car and people on a blue sign.", "The residential shared street ends. Give way to other traffic when entering another road from this street."],
  },
  'E26': {
    sv: ["På en blå skylt syns två gående personer och en mindre cykel i det övre vänstra hörnet.", "Lämna gående fri passage. När du får köra här ska du anpassa farten till gångtrafiken och hålla högst 20 km/h."],
    en: ["A blue sign shows two walking figures and a smaller bicycle in the upper left corner.", "Give pedestrians a clear passage. Where driving is permitted, adapt your speed to pedestrians and stay within the 20 km/h maximum."],
  },
  'E27': {
    sv: ["Ett rött snedstreck går över två gående personer och en cykel på en blå skylt.", "Gågatan upphör. Väj för den övriga trafiken när du kör ut från gågatan på en annan väg."],
    en: ["A red diagonal bar crosses two walking figures and a bicycle on a blue sign.", "The pedestrian street ends. Give way to other traffic when entering another road from the pedestrian street."],
  },
  'E28': {
    sv: ["På en blå skylt syns en stor vit cykel och en liten bil i det övre vänstra hörnet.", "Du får köra bil på en cykelgata. Lämna cyklister fri passage och anpassa farten till cykeltrafiken."],
    en: ["A blue sign shows a large white bicycle and a small car in the upper left corner.", "Cars may use a bicycle street. Give cyclists a clear passage and adapt your speed to cycle traffic."],
  },
  'E29': {
    sv: ["Ett rött snedstreck går över en stor cykel och en liten bil på en blå skylt.", "Cykelgatans särskilda regler upphör. Kontrollera vem som ska väja i nästa korsning med hjälp av märkena och trafikreglerna."],
    en: ["A red diagonal bar crosses a large bicycle and a small car on a blue sign.", "The special rules for a bicycle street end here. Check the signs and traffic rules to determine who must give way at the next junction."],
  },
  'E30': {
    sv: ["På en blå rektangel går två röda linjer ihop till en pil som pekar uppåt.", "Fordon från de två körfälten ska turas om att köra in i det fortsatta körfältet."],
    en: ["On a blue rectangle, two red lines join to form a single arrow pointing upwards.", "Traffic from the two lanes must take turns merging into the continuing lane."],
  },
} satisfies TranslatedSignGroup<'E'>
