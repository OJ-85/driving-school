import type { TranslatedSignGroup } from './traffic-signs'

export const trafficControlSignCards = {
  'I1': {
    sv: ["Bommens översta bräda har omväxlande röda och gula fält och vilar på två ben.", "Bommen stänger hela vägen eller en del av den. Följ den väg som hålls öppen."],
    en: ["A barrier on two legs has alternating red and yellow panels across its top rail.", "The barrier closes all or part of the road. Follow the route that is open to traffic."],
  },
  'I2.1': {
    sv: ["Två vågräta brädor med röda och gula fält bildar en avstängning. Två ljus sitter överst.", "Anordningen stänger vägen eller avgränsar den del där du får köra. Ljusen gör avstängningen lättare att upptäcka."],
    en: ["Two horizontal boards have alternating red and yellow panels, with two lights above the top board.", "The barrier closes the road or marks the part you can use. The lights help you see it."],
  },
  'I2.2': {
    sv: ["Två röda brädor har gula vinklar som pekar åt vänster. Tre ljus sitter överst.", "Avstängningen markerar en stängd del av vägen. Följ vinklarna åt vänster för att passera."],
    en: ["Yellow chevrons point left across two red boards. Three lights line the top.", "The barrier marks a closed section of road. The chevrons direct you to the left."],
  },
  'I3.1': {
    sv: ["På en röd stolpe med fot lutar de gula ränderna nedåt åt höger.", "Stolpen står vid körfältets vänstra kant. Kör förbi på höger sida om stolpen."],
    en: ["Yellow stripes slope down to the right on a red post with a base.", "The post marks the left edge of the lane. Pass to the right of it."],
  },
  'I3.2': {
    sv: ["På en röd stolpe med fot lutar de gula ränderna nedåt åt vänster.", "Stolpen står vid körfältets högra kant. Kör förbi på vänster sida om stolpen."],
    en: ["Yellow stripes slope down to the left on a red post with a base.", "The post marks the right edge of the lane. Pass to the left of it."],
  },
  'I3.3': {
    sv: ["En smal stolpe på en fot har omväxlande röda och gula vågräta band.", "Stolparna avgränsar ett avstängt område eller visar var du kan köra. Följ vägen mellan avstängningarna."],
    en: ["A narrow post on a base has alternating red and yellow horizontal bands.", "These posts mark off a closed area or guide traffic along an open route. Follow the marked route."],
  },
  'I4': {
    sv: ["En röd kon smalnar av uppåt och har två gula band.", "Koner kan stänga av en del av vägen och leda trafiken förbi på den öppna delen."],
    en: ["A tapering red cone has two yellow bands around it.", "Cones can close off part of the road and guide you along the part that is open."],
  },
  'I5': {
    sv: ["Två breda gula vinklar pekar åt vänster på en svart, liggande tavla.", "Tavlan gör en snäv kurva eller en oväntad riktningsändring synlig. Den kan också stå på andra sidan av en T-korsning."],
    en: ["Two broad yellow chevrons point left on a horizontal black board.", "The board makes a sharp bend or a sudden change in direction easier to see. It can also mark the far side of a T-junction."],
  },
  'I6': {
    sv: ["En bred gul vinkel pekar åt höger på en svart kvadrat.", "Märket visar åt vilket håll vägen svänger. Det kan stå där en kurva blir snävare."],
    en: ["A single broad yellow chevron points right on a black square.", "The chevron shows which way the road bends. It can also mark a point where the bend gets tighter."],
  },
  'I7.1': {
    sv: ["Svarta och gula ränder lutar nedåt åt höger på en smal, stående skiva.", "Skivan markerar vägens vänstra kant vid ett hinder eller där körbanan plötsligt smalnar av."],
    en: ["Black and yellow stripes slope down to the right on a narrow upright board.", "The board marks the left edge of the road beside an obstruction or where the carriageway suddenly narrows."],
  },
  'I7.2': {
    sv: ["Svarta och gula ränder lutar nedåt åt vänster på en smal, stående skiva.", "Skivan markerar vägens högra kant vid ett hinder eller där körbanan plötsligt smalnar av."],
    en: ["Black and yellow stripes slope down to the left on a narrow upright board.", "The board marks the right edge of the road beside an obstruction or where the carriageway suddenly narrows."],
  },
  'I8': {
    sv: ["Ett vågrätt band består av omväxlande svarta och gula fält.", "Bandet markerar ett hinder ovanför vägen där den tillåtna höjden för passage är under 4,4 meter."],
    en: ["Alternating black and yellow blocks form a horizontal strip.", "The strip marks an overhead obstruction where the permitted clearance is below 4.4 metres."],
  },
  'I9': {
    sv: ["På gul botten står 2,9 m ovanför en svart linje som viker uppåt till höger.", "Talet anger höjden för passage vid den markerade punkten. Höjden kan variera över vägens bredd."],
    en: ["A yellow board reads 2,9 m above a black line that turns upwards at the right.", "The figure gives the clearance at the marked point. The height can vary across the width of the road."],
  },
  'I10.1': {
    sv: ["En smal, stående skylt har omväxlande blå och vita vågräta band.", "Banden gör vägmärkesstolpen lättare att upptäcka. Läs märket som sitter på stolpen."],
    en: ["A narrow upright panel has alternating blue and white horizontal bands.", "The bands make a traffic sign post easier to see. Read the sign mounted on the post."],
  },
  'I10.2': {
    sv: ["En smal, stående skylt har omväxlande svarta och gula vågräta band.", "De svarta och gula banden gör stolpen och vägmärket på den lättare att upptäcka."],
    en: ["A narrow upright panel has alternating black and yellow horizontal bands.", "The black and yellow bands draw attention to the post and the traffic sign mounted on it."],
  },
  'I11': {
    sv: ["Tre vita vinklar pekar uppåt på en blå, stående tavla.", "Tavlan markerar var vägen delar sig. Välj den sida som leder dit du ska i god tid."],
    en: ["Three white chevrons point upwards on an upright blue board.", "The board marks the point where a road branches off. Choose the side for your route in good time."],
  },
  'I12.1': {
    sv: ["En vit kantstolpe har två runda reflexer ovanför varandra på ett svart fält.", "Stolpen med två runda reflexer står på vänster sida av en körbana med trafik i båda riktningarna."],
    en: ["A white roadside post has two round reflectors one above the other on a black panel.", "The post with two round reflectors marks the left side of a two-way carriageway."],
  },
  'I12.2': {
    sv: ["En vit kantstolpe har en avlång reflex i ett svart fält upptill.", "Stolpen står på körbanans högra sida. På en enkelriktad körbana används den också på vänster sida."],
    en: ["A white roadside post has a single rectangular reflector in a black panel near the top.", "The post marks the right side of the carriageway. On a one-way carriageway it is also used on the left."],
  },
  'I13': {
    sv: ["En gul skylt med röd kant visar ordet SIIRTOKEHOTUS och en bärgningsbil som lyfter en bil.", "Kontrollera vilket område och vilken tid uppmaningen gäller. Flytta ditt fordon enligt anvisningen om det står där."],
    en: ["A red-bordered yellow board reads SIIRTOKEHOTUS above a tow truck lifting a car.", "Check the area and times covered by the notice. If you have left your vehicle there, move it as directed."],
  },
  'I14': {
    sv: ["En gul tavla visar SOS 112, en telefonlur och fält för ortnamn och koordinater.", "Tavlan anger en position längs en snöskoterled. Uppge platsuppgifterna om du behöver kalla på hjälp."],
    en: ["A yellow board shows SOS 112, a telephone handset and fields for a place name and coordinates.", "The board identifies a location on a snowmobile route. Give the location details when calling for help."],
  },
  'I15': {
    sv: ["En blå kvadrat visar en vit kamera med två cirklar på kamerahuset.", "Märket anger en vägsträcka med automatisk trafikövervakning."],
    en: ["A blue square shows a white camera with two circles on its body.", "The sign identifies a stretch of road with automated traffic enforcement."],
  },
  'I16': {
    sv: ["En vit övervakningskamera på ett fäste ses från sidan mot blå botten.", "Märket anger en plats där en myndighet utför teknisk övervakning."],
    en: ["A white surveillance camera on a bracket is shown from the side against a blue background.", "The sign marks a place where a public authority carries out technical surveillance."],
  },
  'I17.1': {
    sv: ["En gul tavla visar en Finlandskarta, en varningstriangel med en ren och ordet Renskötselområde på flera språk.", "Du kommer in i ett renskötselområde. Var beredd på renar på vägen även längre in i området."],
    en: ["A yellow board shows a map of Finland, a warning triangle with a reindeer and the words Area of reindeer husbandry in several languages.", "You are entering a reindeer husbandry area. Be prepared for reindeer on the road throughout the area."],
  },
  'I17.2': {
    sv: ["En Finlandskarta och en varningstriangel med en ren står bredvid varandra på en gul tavla.", "Märket står på de viktigaste vägarna vid gränsen till renskötselområdet. Det kan upprepas inne i området."],
    en: ["A map of Finland and a warning triangle containing a reindeer sit side by side on a yellow board.", "On major roads the sign marks the boundary of the reindeer husbandry area. It may also be repeated inside the area."],
  },
  'I18': {
    sv: ["På en blå tavla står Suomi-Finland. Bredvid tätortssymbolerna visas 50 och 80.", "Tavlan visar de allmänna hastighetsbegränsningarna i Finland. I tätort gäller 50 km/h och utanför tätort 80 km/h om inget annat anges."],
    en: ["A blue board reads Suomi-Finland. The signs for entering and leaving a built-up area appear beside 50 and 80.", "The board gives Finland’s general speed limits. The limit is 50 km/h in built-up areas and 80 km/h outside them unless otherwise indicated."],
  },
  'I19': {
    sv: ["Gula stjärnor omger orden SUOMI och FINLAND på blå botten.", "Märket visar var du passerar statsgränsen. Namnet anger vilket land du kommer in i."],
    en: ["Yellow stars surround the words SUOMI and FINLAND on a blue background.", "The sign marks a national border. The name tells you which country you are entering."],
  },
} satisfies TranslatedSignGroup<'I'>
