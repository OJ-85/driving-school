import type { SignId } from './traffic-signs'

type RestrictionSign = Extract<SignId, `C${string}`>
type StudyText = readonly [alt: string, explanation: string]

function speedLimitCard(limit: number) {
  return {
    sv: [`En gul cirkel med röd kant visar talet ${limit} i svart.`, `Högsta tillåtna hastighet på vägen är ${limit} km/h. Anpassa farten efter sikten, väggreppet och den övriga trafiken.`],
    en: [`A red-bordered yellow circle shows the number ${limit} in black.`, `The speed limit on this road is ${limit} km/h. Adjust your speed for visibility, grip and other traffic.`],
  } as const
}

export const prohibitionSignCards = {
  'C1': {
    sv: ["En bred röd ring omger ett tomt gult fält.", "Du får inte köra in på vägen med ett fordon. Det gäller också den som cyklar. När en trafikreglerare håller upp märket ska du stanna."],
    en: ["A wide red ring surrounds a plain yellow centre.", "Vehicles may not enter this road, including bicycles being ridden. When a traffic controller holds up this sign, stop."],
  },
  'C2': {
    sv: ["Ett rött snedstreck går över en bil och en motorcykel i en gul cirkel.", "Förbudet gäller körning med motordrivna fordon."],
    en: ["A red diagonal bar crosses a car and a motorcycle inside a yellow circle.", "The restriction applies to driving motor vehicles."],
  },
  'C3': {
    sv: ["Ett rött snedstreck går över en lastbil som syns från sidan.", "Både lastbilar och paketbilar omfattas. Kontrollera om en tilläggsskylt begränsar förbudet till fordon över en viss klassificeringsmassa."],
    en: ["A red diagonal bar crosses the side view of a lorry.", "The restriction covers both lorries and vans. Check any supplementary plate for a rated mass above which the restriction applies."],
  },
  'C4': {
    sv: ["Ett rött snedstreck går över en släpvagn i en gul cirkel.", "Också en personbil med släpvagn är en fordonskombination. En tilläggsskylt kan ange vilken klassificeringsmassa för släpvagnen som förbudet gäller."],
    en: ["A red diagonal bar crosses a trailer inside a yellow circle.", "A car towing a trailer also counts as a vehicle combination. Check any supplementary plate for a restriction based on the trailer’s rated mass."],
  },
  'C5': {
    sv: ["Ett rött snedstreck går över en traktor med hjul av olika storlek.", "Förbudet gäller traktorer med en konstruktiv hastighet på högst 60 km/h, motorredskap och lätta fyrhjulingar."],
    en: ["A red diagonal bar crosses a tractor with wheels of different sizes.", "The restriction covers tractors with a design speed of up to 60 km/h, motorised work machines and light quadricycles."],
  },
  'C6': {
    sv: ["Ett rött snedstreck går över en motorcykel med en framåtlutad förare.", "På motorcykel måste du välja en annan väg. Jämför förarens silhuett med märket som förbjuder mopedtrafik."],
    en: ["A red diagonal bar crosses a motorcycle with its rider leaning forward.", "Motorcyclists must take another route. Compare the rider’s silhouette with the sign prohibiting mopeds."],
  },
  'C7': {
    sv: ["Ett rött snedstreck går över en förare på ett fordon med skida framtill.", "Du får inte köra snöskoter här. Förbudet gäller även tunga snöskotrar."],
    en: ["A red diagonal bar crosses a rider on a vehicle with a ski at the front.", "You may not ride a snowmobile here. The restriction also covers heavy snowmobiles."],
  },
  'C8': {
    sv: ["Ett rött snedstreck går över bakänden av ett fordon med en orange rektangel.", "Transport av farliga ämnen begränsas enligt myndighetens föreskrift. Vid en tunnel ska du också kontrollera tunnelkategorin på tilläggsskylten."],
    en: ["A red diagonal bar crosses the rear of a vehicle bearing an orange rectangle.", "The restriction applies to dangerous goods as specified by the transport authority. At a tunnel, also check the tunnel category on the supplementary plate."],
  },
  'C9': {
    sv: ["Ett rött snedstreck går över ett långt fordon med en rad fönster.", "Bussar får inte köra här. Fönsterraden hjälper dig att känna igen fordonet."],
    en: ["A red diagonal bar crosses a long vehicle with a row of windows.", "Buses may not use this road. The row of windows helps you identify the vehicle."],
  },
  'C10': {
    sv: ["Ett rött snedstreck går över en moped som syns från sidan.", "På moped måste du välja en annan väg. Mopeden är det enda fordonet på märket."],
    en: ["A red diagonal bar crosses the side view of a moped.", "Moped riders must take another route. The moped is the only vehicle shown."],
  },
  'C11': {
    sv: ["Ett rött snedstreck går över en ensam svart cykel.", "Du får inte cykla förbi märket. Om du leder cykeln är du gående. Kontrollera då om gångtrafik också är förbjuden."],
    en: ["A red diagonal bar crosses a single black bicycle.", "You may not ride a bicycle past this sign. If you push your bicycle you are a pedestrian, so check whether pedestrians are also prohibited."],
  },
  'C12': {
    sv: ["Ett rött snedstreck går över en cykel och en moped.", "Både cyklister och mopedförare måste välja en annan väg för att fortsätta köra."],
    en: ["A red diagonal bar crosses a bicycle and a moped.", "You may not ride either a bicycle or a moped along this route."],
  },
  'C13': {
    sv: ["Ett rött snedstreck går över en ensam gående person.", "Gående måste välja en annan väg. Förbudet gäller också den som leder en cykel."],
    en: ["A red diagonal bar crosses a single walking figure.", "Pedestrians must take another route. This includes anyone pushing a bicycle."],
  },
  'C14': {
    sv: ["Ett rött snedstreck går över en gående person och en cykel.", "Du får varken gå eller cykla här. Du måste välja en annan väg även om du stiger av och leder cykeln."],
    en: ["A red diagonal bar crosses a walking figure and a bicycle.", "Both walking and cycling are prohibited. You still need another route if you dismount and push the bicycle."],
  },
  'C15': {
    sv: ["Ett rött snedstreck går över en gående person, en cykel och en moped.", "Du får inte gå, cykla eller köra moped här. Jämför med C12, där bara cykeln och mopeden finns med."],
    en: ["A red diagonal bar crosses a walking figure, a bicycle and a moped.", "The route is closed to pedestrians, cyclists and moped riders. Compare C12, which only shows a bicycle and a moped."],
  },
  'C16': {
    sv: ["Ett rött snedstreck går över en häst med en ryttare.", "Till häst måste du välja en annan väg. Den röda kanten och strecket över ryttaren visar förbudet."],
    en: ["A red diagonal bar crosses a horse and rider.", "If you are riding a horse, take another route. The red border and the bar across the rider show the prohibition."],
  },
  'C17': {
    sv: ["En gul vågrät balk ligger mitt i en röd cirkel.", "Du får inte köra förbi märket med ett fordon från det här hållet."],
    en: ["A horizontal yellow bar runs across the centre of a red disc.", "You may not drive or ride a vehicle past the sign from this direction."],
  },
  'C18': {
    sv: ["Ett rött snedstreck går över en svart pil som svänger åt vänster.", "I korsningen är både vänstersväng och U-sväng förbjudna. En tilläggsskylt kan precisera var förbudet gäller."],
    en: ["A red diagonal bar crosses a black arrow turning left.", "At the junction, both turning left and making a U-turn are prohibited. Check any supplementary plate for the extent of the restriction."],
  },
  'C19': {
    sv: ["Ett rött snedstreck går över en svart pil som svänger åt höger.", "Du får inte svänga åt höger i korsningen."],
    en: ["A red diagonal bar crosses a black arrow turning right.", "You may not turn right at the junction."],
  },
  'C20': {
    sv: ["Ett rött snedstreck går över en pil som böjer sig tillbaka nedåt.", "Där märket gäller får du inte vända fordonet för att köra tillbaka i motsatt riktning."],
    en: ["A red diagonal bar crosses an arrow that curves back down.", "You may not turn your vehicle around to travel in the opposite direction where the sign applies."],
  },
  'C21': {
    sv: ["Två svarta trianglar pekar inåt från sidorna mot talet 2,2 med ett m under.", "Jämför fordonets hela bredd inklusive last med gränsen 2,2 meter. Last som sticker ut åt sidan kan göra fordonet för brett."],
    en: ["Two black triangles point inwards from the sides towards the number 2,2 with an m below it.", "Compare the full width of the vehicle and its load with the 2.2 metre limit. A load projecting sideways may make it too wide."],
  },
  'C22': {
    sv: ["Svarta trianglar pekar uppifrån och nedifrån mot texten 3,5 m.", "Räkna med eventuell taklast när du kontrollerar höjden. Välj en annan väg om den totala höjden överstiger 3,5 meter."],
    en: ["Black triangles point from above and below towards the marking 3,5 m.", "Include anything carried on the roof when checking height. Take another route if the total height exceeds 3.5 metres."],
  },
  'C23': {
    sv: ["Under en lastbil pekar två trianglar inåt mot texten 20 m.", "Jämför hela ekipagets längd inklusive last med gränsen 20 meter. Räkna med både dragfordonet och ett eventuellt släp."],
    en: ["Below a lorry, two triangles point inwards towards the marking 20 m.", "Compare the entire length, including the load, with the 20 metre limit. Include the towing vehicle and any trailer."],
  },
  'C24': {
    sv: ["En gul cirkel med röd kant innehåller bara texten 12 t.", "Gränsen gäller fordonets faktiska massa inklusive last. I en kombination får varje enskilt fordon väga högst 12 ton."],
    en: ["A red-bordered yellow circle contains only the marking 12 t.", "The limit applies to the actual mass of the loaded vehicle. In a combination, each vehicle must separately stay within the 12 tonne limit."],
  },
  'C25': {
    sv: ["Under en bild av ett dragfordon med släpvagn står det 30 t.", "Lägg ihop dragfordonets och släpvagnens faktiska massor med last. Hela kombinationen får väga högst 30 ton."],
    en: ["A towing vehicle and a trailer appear above the marking 30 t.", "Add the actual masses of the towing vehicle and the trailer, including their loads. The whole combination must stay within 30 tonnes."],
  },
  'C26': {
    sv: ["Under texten 8 t pekar en svart triangel ned mot en axel med två hjul.", "Gränsen på 8 ton gäller den faktiska massa som belastar en enskild axel när fordonet är lastat."],
    en: ["Below the marking 8 t, a black triangle points down towards one axle with two wheels.", "The 8 tonne limit applies to the actual load carried by a single axle when the vehicle is loaded."],
  },
  'C27': {
    sv: ["Under texten 14 t pekar en svart triangel ned mot två hjul som sitter efter varandra.", "På en tvåaxlad boggi får belastningen vara högst 14 ton. För boggier med fler axlar anger lagens tabell hur mycket värdet får överskridas."],
    en: ["Below the marking 14 t, a black triangle points down towards a pair of wheels in tandem.", "A two-axle bogie may carry up to 14 tonnes. For bogies with more axles, the table in the Act gives the permitted increases."],
  },
  'C28': {
    sv: ["I en gul cirkel syns två bilar bredvid varandra, en röd till vänster och en svart till höger.", "På en vanlig tvåfilig väg får du inte köra om en personbil som fortsätter rakt fram framför dig. Förbudet gäller fram till märke C29."],
    en: ["Two cars sit side by side in a yellow circle, a red one on the left and a black one on the right.", "On an ordinary two-lane road, you may not overtake a car ahead that is continuing straight on. The restriction continues until sign C29."],
  },
  'C29': {
    sv: ["Flera svarta snedstreck går över två grå bilar.", "Omkörningsförbudet som angavs med C28 upphör här. Kontrollera sikten, vägmarkeringarna och utrymmet innan du kör om."],
    en: ["Several black diagonal lines cross two grey cars.", "The overtaking restriction marked by C28 ends here. Check visibility, road markings and the space available before overtaking."],
  },
  'C30': {
    sv: ["I en gul cirkel syns en röd lastbil till vänster och en svart personbil till höger.", "Om du kör lastbil får du till exempel inte köra om en personbil som fortsätter rakt fram i samma körfält. Förbudet gäller fram till C31."],
    en: ["A yellow circle contains a red lorry on the left and a black car on the right.", "If you are driving a lorry, you may not, for example, overtake a car ahead that is continuing straight on in the same lane. The restriction continues until C31."],
  },
  'C31': {
    sv: ["Flera svarta snedstreck går över en grå lastbil och en grå personbil.", "Här upphör omkörningsförbudet för lastbilar som angavs med C30. Kontrollera vilka andra begränsningar som gäller innan du kör om."],
    en: ["Several black diagonal lines cross a grey lorry and a grey car.", "The overtaking restriction for lorries marked by C30 ends here. Check for other restrictions before overtaking."],
  },
  C32: speedLimitCard(60),
  C32_2: speedLimitCard(20),
  C32_3: speedLimitCard(30),
  C32_4: speedLimitCard(40),
  C32_5: speedLimitCard(50),
  C32_6: speedLimitCard(70),
  C32_7: speedLimitCard(80),
  C32_8: speedLimitCard(100),
  C32_9: speedLimitCard(120),
  'C33': {
    sv: ["Flera svarta snedstreck går över ett grått 40 i en gul cirkel.", "Den skyltade gränsen på 40 km/h upphör. För att avgöra vilken allmän hastighetsgräns som gäller behöver du veta om du kör i eller utanför en tätort."],
    en: ["Several black diagonal lines cross a grey 40 on a yellow disc.", "The posted 40 km/h limit ends and the general speed limit applies. Check whether you are inside or outside a built-up area."],
  },
  'C34': {
    sv: ["En gul kvadrat innehåller en cirkel med röd kant och talet 40.", "I zonen är högsta tillåtna hastighet 40 km/h. Begränsningen fortsätter att gälla efter en korsning."],
    en: ["A yellow square contains a red ring around the number 40.", "The speed limit throughout the zone is 40 km/h. It continues to apply after a junction."],
  },
  'C35': {
    sv: ["Svarta snedstreck går över en grå cirkel med talet 40 i en gul kvadrat.", "Här lämnar du zonen med hastighetsbegränsningen 40 km/h. Den fyrkantiga formen visar att det gäller en hel zon."],
    en: ["Black diagonal lines cross a grey ring and the number 40 inside a yellow square.", "You are leaving the 40 km/h zone. The square shape shows that a zone limit is ending."],
  },
  'C36': {
    sv: ["En gul skylt visar tre körfältspilar med talen 80, 80 och 50 i röda ringar.", "Följ pilen för ditt körfält. Här gäller 50 km/h i körfältet som viker av åt höger och 80 km/h i båda körfälten rakt fram."],
    en: ["A yellow panel shows three lane arrows with 80, 80 and 50 in red rings.", "Follow the arrow for your lane. Here the lane branching right has a 50 km/h limit and both lanes continuing straight have an 80 km/h limit."],
  },
  'C37': {
    sv: ["En blå cirkel med röd kant har två röda snedstreck som bildar ett kryss.", "Det är förbjudet att stanna med ett fordon på den sida av vägen där märket står."],
    en: ["Two red diagonal bars form an X on a blue disc with a red border.", "Stopping a vehicle is prohibited on the side of the road where the sign stands."],
  },
  'C38': {
    sv: ["En blå cirkel med röd kant har ett enda rött snedstreck.", "Det är förbjudet att parkera på den sida av vägen där märket står."],
    en: ["A single red diagonal bar crosses a blue disc with a red border.", "Parking is prohibited on the side of the road where the sign stands."],
  },
  'C39': {
    sv: ["En gul kvadrat innehåller en blå cirkel med röd kant och ett rött snedstreck.", "Parkeringsförbudet gäller i hela zonen och fortsätter efter en korsning. Särskilda märken kan tillåta parkering på platser inom zonen."],
    en: ["A yellow square contains a red-bordered blue disc crossed by a single red bar.", "The parking restriction applies throughout the zone, including beyond a junction. Separate signs may allow parking at places within the zone."],
  },
  'C40': {
    sv: ["I en svartkantad gul kvadrat går svarta snedstreck över den grå symbolen för parkeringsförbud.", "Här upphör parkeringsförbudszonen. Kontrollera skyltarna där du vill parkera och följ de allmänna parkeringsreglerna."],
    en: ["Inside a black-bordered yellow square, black diagonal lines cross a grey no-parking symbol.", "The no-parking zone ends here. Check any signs where you intend to park and follow the general parking rules."],
  },
  'C41': {
    sv: ["På en gul skylt står TAXI ovanför en blå cirkel med ett rött snedstreck.", "Parkeringen på den här sidan av vägen är reserverad för taxibilar. Begränsningen gäller fram till taxistationens märke E8."],
    en: ["A yellow panel reads TAXI above a blue disc crossed by a single red bar.", "Parking along this side of the road is reserved for taxis. The restriction continues to the taxi rank sign E8."],
  },
  'C42': {
    sv: ["På en gul skylt står TAXI ovanför en blå cirkel med ett rött kryss.", "En taxi i taxitrafik får stanna för att ta upp eller släppa av passagerare. Med privatbil får du inte stanna här för att hämta någon."],
    en: ["A yellow panel reads TAXI above a blue disc marked with a red X.", "A taxi in service may stop here to pick up or drop off passengers. You may not stop here in a private car to pick someone up."],
  },
  'C43': {
    sv: ["På en gul skylt står KUORMAUS och LASTNING ovanför en blå cirkel med ett rött kryss.", "Här får du stanna för att lasta eller lossa gods eller för att ta upp eller släppa av passagerare. Kontrollera om en tilläggsskylt begränsar vilka fordon som får använda platsen."],
    en: ["A yellow panel reads KUORMAUS and LASTNING above a blue disc marked with a red X.", "You may stop here to load or unload goods, or to pick up or drop off passengers. Check any supplementary plate for restrictions on which vehicles may use the bay."],
  },
  'C44.1': {
    sv: ["Ett rött snedstreck går över ett vitt lodrätt streck i en blå cirkel.", "På den här sidan av vägen börjar parkeringsförbudet klockan 8 på udda datum. Det gäller till klockan 8 nästa morgon, om en tilläggsskylt inte anger andra tider."],
    en: ["A red diagonal bar crosses one vertical white stroke on a blue disc.", "On this side of the road, the parking restriction starts at 08:00 on odd-numbered dates. It runs until 08:00 the following morning unless a supplementary plate gives different times."],
  },
  'C44.2': {
    sv: ["Ett rött snedstreck går över två vita lodräta streck i en blå cirkel.", "På den här sidan av vägen börjar parkeringsförbudet klockan 8 på jämna datum. Det gäller till klockan 8 nästa morgon, om en tilläggsskylt inte anger andra tider."],
    en: ["A red diagonal bar crosses two vertical white strokes on a blue disc.", "On this side of the road, the parking restriction starts at 08:00 on even-numbered dates. It runs until 08:00 the following morning unless a supplementary plate gives different times."],
  },
  'C45': {
    sv: ["En svart vågrät balk går genom en cirkel med röd kant. Ovanför balken står TULLI.", "Stanna fordonet för tullkontroll. Det räcker inte att sakta ner vid kontrollplatsen."],
    en: ["A horizontal black bar crosses a red-bordered circle. The word TULLI appears above the bar.", "Bring the vehicle to a stop for customs inspection. Slowing down at the checkpoint is insufficient."],
  },
  'C46': {
    sv: ["Ovanför en svart vågrät balk står POLIISI och under den står POLIS.", "Stanna för kontroll hos den myndighet som anges på märket. Här är det polisen som utför kontrollen."],
    en: ["The word POLIISI appears above a horizontal black bar and POLIS below it.", "Stop for inspection by the authority named on the sign. Here the inspection is by the police."],
  },
  'C47': {
    sv: ["I en cirkel med röd kant står 50 m ovanför bilder av två bilar.", "Med ett motordrivet fordon ska du hålla minst 50 meter till det motordrivna fordonet framför dig. Öka avståndet om farten eller väglaget kräver det."],
    en: ["A red-bordered circle shows 50 m above pictures of two cars.", "When driving a motor vehicle, keep at least 50 metres behind the motor vehicle ahead. Leave more space if your speed or the road conditions require it."],
  },
  'C48': {
    sv: ["Ett rött snedstreck går över nederdelen av ett däck med dubbar.", "Du får inte köra igenom här med dubbdäck. Du får köra till en fastighet längs vägen om det saknas en annan körbar förbindelse."],
    en: ["A red diagonal bar crosses the lower edge of a tyre with protruding studs.", "You may not drive through here with studded tyres. You may reach a property along the road if there is no other driveable access."],
  },
} satisfies Record<RestrictionSign, Record<'sv' | 'en', StudyText>>
