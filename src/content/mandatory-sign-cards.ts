import type { TranslatedSignGroup } from './traffic-signs'

function minimumSpeed(limit: number) {
  return {
    sv: [`En blå cirkel visar talet ${limit} i vitt.`, `Kör minst ${limit} km/h om inte trafiksituationen kräver lägre fart. Var beredd att sakta ner när du närmar dig en kö.`],
    en: [`A blue disc shows the number ${limit} in white.`, `Drive at least ${limit} km/h unless traffic conditions require a lower speed. Be ready to slow down when approaching a queue.`],
  } as const
}

function endOfMinimumSpeed(limit: number) {
  return {
    sv: [`Ett rött snedstreck går över det vita talet ${limit} på en blå cirkel.`, `Här upphör minimihastigheten på ${limit} km/h. Anpassa farten efter väglaget och trafiken och följ den hastighetsbegränsning som gäller.`],
    en: [`A red diagonal bar crosses the white number ${limit} on a blue disc.`, `The minimum speed of ${limit} km/h ends here. Adjust your speed for road conditions and traffic, and observe the applicable speed limit.`],
  } as const
}

export const mandatorySignCards = {
  'D1.1': {
    sv: ["En vågrät vit pil pekar åt höger på en blå cirkel.", "Sväng höger i korsningen. Den vågräta pilen sitter i eller på andra sidan korsningen och visar åt vilket håll du ska köra."],
    en: ["A horizontal white arrow points right on a blue disc.", "Turn right at the junction. The horizontal arrow stands at the junction or on its far side and points in the required direction."],
  },
  'D1.2': {
    sv: ["En vågrät vit pil pekar åt vänster på en blå cirkel.", "Sväng vänster i korsningen. Den vågräta pilen sitter i eller på andra sidan korsningen och visar åt vilket håll du ska köra."],
    en: ["A horizontal white arrow points left on a blue disc.", "Turn left at the junction. The horizontal arrow stands at the junction or on its far side and points in the required direction."],
  },
  'D1.3': {
    sv: ["En vit pil på en blå cirkel pekar rakt uppåt.", "Fortsätt rakt fram i korsningen. Om märket sitter ovanför ett körfält gäller pilen det körfältet."],
    en: ["A white arrow points straight up on a blue disc.", "Continue straight ahead at the junction. If the sign is above a lane, the arrow applies to that lane."],
  },
  'D1.4': {
    sv: ["En vit pil går uppåt från nederkanten och böjer sedan av åt höger.", "Sväng höger i korsningen. Placera dig i god tid inför svängen och var beredd att väja för dem som korsar vägen du svänger in på."],
    en: ["A white arrow rises from the bottom and then bends to the right.", "Turn right at the junction. Get into position early and be ready to give way to people crossing the road you are turning into."],
  },
  'D1.5': {
    sv: ["En vit pil går uppåt från nederkanten och böjer sedan av åt vänster.", "Sväng vänster i korsningen. Håll uppsikt över mötande trafik och dem som korsar vägen du svänger in på."],
    en: ["A white arrow rises from the bottom and then bends to the left.", "Turn left at the junction. Check for oncoming traffic and people crossing the road you are turning into."],
  },
  'D1.6': {
    sv: ["En vit pil pekar rakt upp och en gren från skaftet pekar åt höger.", "Du får fortsätta rakt fram eller svänga höger. Sitter märket ovanför ett körfält visar det vilka riktningar du får välja därifrån."],
    en: ["A white arrow points straight up, with a branch pointing right from its shaft.", "You may continue straight ahead or turn right. If the sign is above a lane, it shows the directions permitted from that lane."],
  },
  'D1.7': {
    sv: ["En vit pil pekar rakt upp och en gren från skaftet pekar åt vänster.", "När du kommer från det här hållet får du fortsätta rakt fram eller svänga vänster."],
    en: ["A white arrow points straight up, with a branch pointing left from its shaft.", "From this approach you may continue straight ahead or turn left."],
  },
  'D1.8': {
    sv: ["En vit pil delar sig i två grenar med spetsarna åt vänster och höger.", "Välj mellan att svänga vänster och att svänga höger i korsningen. Du får inte fortsätta rakt fram."],
    en: ["A white arrow splits into two branches with arrowheads pointing left and right.", "Choose a left or a right turn at the junction. Continuing straight ahead is prohibited."],
  },
  'D1.9': {
    sv: ["Tre vita pilspetsar på samma skaft pekar åt vänster, rakt upp och åt höger.", "Du får välja någon av de tre riktningarna. Kontrollera den övriga trafiken innan du svänger."],
    en: ["Three white arrowheads on the same shaft point left, straight up and right.", "You may take any of the three directions shown. Check the surrounding traffic before turning."],
  },
  'D2': {
    sv: ["Tre böjda vita pilar bildar en ring mot blå bakgrund.", "Kör runt rondellen i den riktning pilarna visar."],
    en: ["Three curved white arrows form a ring on a blue background.", "Travel around the central island of the roundabout in the direction of the arrows."],
  },
  'D3.1': {
    sv: ["En vit pil i en blå cirkel pekar snett nedåt åt höger.", "Passera trafikdelaren på höger sida, i pilens riktning."],
    en: ["A white arrow on a blue disc points diagonally down to the right.", "Pass the traffic island on the right, following the arrow."],
  },
  'D3.2': {
    sv: ["En vit pil i en blå cirkel pekar snett nedåt åt vänster.", "Passera hindret eller refugen på vänster sida, i pilens riktning."],
    en: ["A white arrow on a blue disc points diagonally down to the left.", "Pass the obstruction or traffic island on the left, following the arrow."],
  },
  'D3.3': {
    sv: ["Två vita pilar i en blå cirkel pekar snett nedåt, en åt vänster och en åt höger.", "Du får passera på valfri sida. Välj den sida där du säkert kan fortsätta i den riktning du ska."],
    en: ["Two white arrows on a blue disc point diagonally down, one to the left and one to the right.", "You may pass on either side. Choose the side that lets you continue safely in your intended direction."],
  },
  'D4': {
    sv: ["En stor och en liten gående person syns bredvid varandra på en blå cirkel.", "Gångbanan är avsedd för fotgängare."],
    en: ["A large and a small walking figure stand side by side on a blue disc.", "The footway is designated for pedestrians."],
  },
  'D5': {
    sv: ["En ensam vit cykel syns från sidan på en blå cirkel.", "Märket visar en cykelbana avsedd för cykeltrafik."],
    en: ["A single white bicycle is shown side-on on a blue disc.", "The sign marks a cycle path designated for cyclists."],
  },
  'D6': {
    sv: ["Två gående personer syns ovanför en cykel på en blå cirkel.", "Gående och cyklister använder samma bana utan att ha var sin avskild del."],
    en: ["Two walking figures appear above a bicycle on a blue disc.", "Pedestrians and cyclists share the path across its width."],
  },
  'D7.1': {
    sv: ["Ett lodrätt streck delar den blå cirkeln. En cykel syns till vänster och två gående till höger.", "Banorna löper bredvid varandra. Från det här hållet ligger cykelbanan till vänster och gångbanan till höger."],
    en: ["A vertical line divides the blue disc. A bicycle is on the left and two walking figures are on the right.", "The paths run side by side. From this direction the cycle path is on the left and the footway is on the right."],
  },
  'D7.2': {
    sv: ["Ett lodrätt streck delar den blå cirkeln. Två gående syns till vänster och en cykel till höger.", "Banorna löper bredvid varandra. Från det här hållet ligger gångbanan till vänster och cykelbanan till höger."],
    en: ["A vertical line divides the blue disc. Two walking figures are on the left and a bicycle is on the right.", "The paths run side by side. From this direction the footway is on the left and the cycle path is on the right."],
  },
  'D8': {
    sv: ["På en blå cirkel syns en snöskoter med en sittande förare från sidan.", "Märket visar en snöskoterled och gäller när marken är snötäckt. Det ger inte personbilar rätt att köra på leden."],
    en: ["A blue disc shows a side view of a snowmobile with a seated rider.", "The sign marks a snowmobile route and applies when there is snow cover. It gives car drivers no permission to use the route."],
  },
  'D9': {
    sv: ["På en blå cirkel syns en vit häst med en ryttare, vänd åt vänster.", "Vägen är avsedd för ryttare. Lämna utrymme om du möter en häst med ryttare nära vägen och undvik plötsliga rörelser som kan skrämma hästen."],
    en: ["A white horse and rider face left on a blue disc.", "The route is designated for horse riders. If you meet a horse and rider near the road, leave space and avoid sudden movements that could startle the horse."],
  },
  D10: minimumSpeed(50),
  D10_2: minimumSpeed(60),
  D10_3: minimumSpeed(70),
  D10_4: minimumSpeed(80),
  D11: endOfMinimumSpeed(50),
  D11_2: endOfMinimumSpeed(60),
  D11_3: endOfMinimumSpeed(70),
  D11_4: endOfMinimumSpeed(80),
} satisfies TranslatedSignGroup<'D'>
