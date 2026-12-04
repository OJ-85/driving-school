import type { TranslatedSignGroup } from './traffic-signs'

export const supplementaryPlateCards = {
  'H1': {
    sv: ["En svart pil på gul botten går först uppåt och böjer sedan av åt höger.", "Målet som huvudmärket anger ligger på den korsande vägen. För att nå det i det här exemplet svänger du höger."],
    en: ["A black arrow on yellow rises and then bends to the right.", "The destination shown on the main sign is on the intersecting road. In this example, turn right to reach it."],
  },
  'H2.1': {
    sv: ["En vågrät svart pil pekar åt höger på en bred gul skylt.", "Målet som huvudmärket anger ligger i pilens riktning. Tilläggsskylten kan också visa avståndet dit."],
    en: ["A horizontal black arrow points right on a wide yellow plate.", "The destination on the main sign is in the direction of the arrow. The plate can also show the distance to it."],
  },
  'H2.2': {
    sv: ["En svart pil pekar åt vänster bredvid texten 3 km.", "Följ pilen åt vänster för att nå målet som huvudmärket anger. Det är 3 km dit."],
    en: ["A black arrow points left beside the text 3 km.", "Follow the arrow to the left for the destination shown on the main sign. It is 3 km away."],
  },
  'H2.3': {
    sv: ["En svart pil pekar uppåt bredvid texten 3 km.", "Fortsätt rakt fram. Målet som huvudmärket anger ligger 3 km längre fram."],
    en: ["A black arrow points up beside the text 3 km.", "Continue straight ahead. The destination shown on the main sign is 3 km further on."],
  },
  'H3': {
    sv: ["På vardera sidan om texten 4,5 km pekar en svart pil uppåt.", "Förhållandet eller begränsningen som huvudmärket anger gäller längs en sträcka på 4,5 km."],
    en: ["An upward black arrow stands on each side of the text 4,5 km.", "The condition or restriction on the main sign extends over a stretch of 4.5 km."],
  },
  'H4': {
    sv: ["På en bred gul skylt står bara texten 300 m.", "Det som huvudmärket anger finns 300 meter längre fram."],
    en: ["A wide yellow plate bears just the text 300 m.", "The location indicated by the main sign is 300 metres ahead."],
  },
  'H5': {
    sv: ["En gul skylt visar ordet STOP ovanför texten 200 m.", "Ett obligatoriskt stopp väntar om 200 meter. Var beredd att stanna där stoppmärket längre fram kräver det."],
    en: ["A yellow plate shows STOP above the text 200 m.", "A compulsory stop lies 200 metres ahead. Be ready to stop where the stop sign ahead requires it."],
  },
  'H6': {
    sv: ["Två svarta trianglar pekar in från sidorna mot texten 4,8 m.", "Den fria bredden är 4,8 meter. Kontrollera bredden på fordonet inklusive lasten innan du når det smala avsnittet."],
    en: ["Two black triangles point inwards from the sides towards the text 4,8 m.", "The clear width is 4.8 metres. Check the width of your vehicle, including its load, before entering the narrow section."],
  },
  'H7': {
    sv: ["Svarta trianglar pekar uppifrån och nedifrån mot texten 4,5 m.", "Den fria höjden är 4,5 meter. Räkna med lasten när du kontrollerar fordonets höjd."],
    en: ["Black triangles point from above and below towards the text 4,5 m.", "The vertical clearance is 4.5 metres. Include the load when checking your vehicle’s height."],
  },
  'H8': {
    sv: ["Bredvid en blixt står 4,5 m mellan två svarta trianglar som pekar mot varandra uppifrån och nedifrån.", "Blixten anger en elledning. På den här platsen är den säkra passagehöjden under ledningen 4,5 meter."],
    en: ["Beside a lightning bolt, the text 4,5 m sits between black triangles pointing towards it from above and below.", "The lightning bolt identifies an overhead power line. The safe clearance for passing beneath the line here is 4.5 metres."],
  },
  'H9.1': {
    sv: ["Två vågräta pilar på en fyrkantig gul skylt pekar utåt, en åt vänster och en åt höger.", "Huvudmärket gäller från skylten i båda riktningarna som pilarna visar."],
    en: ["Two horizontal arrows on a square yellow plate point outwards, one left and one right.", "The main sign applies from the plate in both directions indicated by the arrows."],
  },
  'H9.2': {
    sv: ["Två lodräta pilar på en gul skylt pekar utåt, en uppåt och en nedåt.", "Huvudmärket gäller längs vägen både före och efter skylten i färdriktningen."],
    en: ["Two vertical arrows on a yellow plate point outwards, one up and one down.", "The main sign applies along the road both before and beyond the sign in your direction of travel."],
  },
  'H10': {
    sv: ["En ensam tjock svart pil pekar åt höger mitt på en fyrkantig gul skylt.", "I det här exemplet sträcker sig huvudmärkets verkningsområde från skylten åt höger."],
    en: ["A single thick black arrow points right in the centre of a square yellow plate.", "In this example, the main sign applies from the plate to the right."],
  },
  'H11': {
    sv: ["En ensam svart pil pekar nedåt mitt på en fyrkantig gul skylt.", "Här slutar sträckan där huvudmärket gäller. Se efter vilka märken som följer."],
    en: ["A single black arrow points down in the centre of a square yellow plate.", "The section covered by the main sign ends at this point. Look for any further signs."],
  },
  'H12.1': {
    sv: ["På en gul skylt syns en låg svart personbil från sidan med två sidorutor.", "Bilsymbolen begränsar huvudmärkets regel till personbilar. Läs huvudmärket för att se vilken regel som gäller."],
    en: ["A yellow plate shows a low black car in side view with two side windows.", "The car symbol limits the rule on the main sign to passenger cars. Read the main sign to find out which rule applies."],
  },
  'H12.2': {
    sv: ["Ett långt svart fordon har en rad stora fönster längs sidan.", "Fönsterraden hör till bussymbolen. Begränsningen eller regeln på huvudmärket gäller här bussar."],
    en: ["A long black vehicle has a row of large windows along its side.", "The row of windows identifies the bus symbol. Here the restriction or rule on the main sign applies to buses."],
  },
  'H12.3': {
    sv: ["På det svarta fordonet är förarhytten skild från ett stort rektangulärt lastutrymme.", "Lastbilssymbolen anger att föreskriften eller begränsningen på huvudmärket gäller lastbilar."],
    en: ["The black vehicle has a cab separate from a large rectangular cargo body.", "The lorry symbol shows that the instruction or restriction on the main sign applies to lorries."],
  },
  'H12.4': {
    sv: ["Ett svart fordon med kort front och högt slutet lastutrymme syns från sidan.", "Huvudmärket gäller här paketbilar. På bilden bildar hytten och lastutrymmet en sammanhängande kaross."],
    en: ["A black vehicle with a short front and a tall enclosed load space is shown side-on.", "Here the main sign applies to vans. The cab and load compartment form a single body in the picture."],
  },
  'H12.5': {
    sv: ["En svart vagn med fönster, ett synligt hjul och en dragstång syns från sidan.", "Dragstången hjälper dig att känna igen husvagnen. Läs huvudmärket för att se vilken regel som gäller för den fordonsgruppen."],
    en: ["A black trailer is shown side-on with windows, one visible wheel and a tow bar.", "The tow bar helps identify a caravan. Read the main sign to see which rule applies to this vehicle category."],
  },
  'H12.6': {
    sv: ["Ett svart fordon har en förarhytt, två synliga hjul och fönster i bodelen.", "Husbilen har en egen förarhytt. Tilläggsskylten anger att huvudmärkets regel gäller husbilar."],
    en: ["A black vehicle has a cab, two visible wheels and windows in the living compartment.", "A motorhome has its own cab. The plate shows that the rule on the main sign applies to motorhomes."],
  },
  'H12.7': {
    sv: ["En gul skylt visar en svart symbol för en person i rullstol.", "Vid parkering kan skylten ange en plats för ett fordon med parkeringstillstånd för rörelsehindrade. Under ett varningsmärke uppmanar den till särskild försiktighet med personer med funktionsnedsättning."],
    en: ["A yellow plate shows a black symbol of a person in a wheelchair.", "In a parking area the plate can mark a space for a vehicle displaying a disabled parking permit. With a warning sign it calls for particular care around people with disabilities."],
  },
  'H12.8': {
    sv: ["En förare sitter på en svart tvåhjulig motorcykel som syns från sidan.", "Tilläggsskylten anger att huvudmärkets regel gäller motorcyklar. Föraren ingår i symbolen."],
    en: ["A rider sits on a black two-wheeled motorcycle shown side-on.", "The plate applies the rule on the main sign to motorcycles. The rider is part of the symbol."],
  },
  'H12.9': {
    sv: ["På gul botten syns ett litet tvåhjuligt fordon med lågt insteg och tom sadel.", "Fordonet på skylten är en moped. Läs huvudmärket för att se vilken begränsning eller regel som gäller mopedförare."],
    en: ["A small two-wheeler with a step-through frame and an empty saddle appears on yellow.", "The vehicle shown is a moped. Read the main sign for the restriction or rule that applies to moped riders."],
  },
  'H12.10': {
    sv: ["Två stora hjul, en smal cykelram och ett styre syns i svart.", "Cykelsymbolen anger att huvudmärkets regel gäller cyklar. Ett undantag anges särskilt på en tilläggsskylt."],
    en: ["Two large wheels, a slender bicycle frame and handlebars appear in black.", "The bicycle symbol applies the main sign’s rule to bicycles. An exemption is indicated separately on a supplementary plate."],
  },
  'H12.11': {
    sv: ["En förare sitter på ett fordon med band baktill och en skida framtill.", "Huvudmärket gäller snöskotrar. Skidan framtill hjälper dig att skilja symbolen från fordon med hjul."],
    en: ["A rider sits on a vehicle with a track at the back and a ski at the front.", "The main sign applies to snowmobiles. The front ski helps distinguish this symbol from wheeled vehicles."],
  },
  'H12.12': {
    sv: ["En svart traktor syns från sidan med större hjul bak än fram.", "Tilläggsskylten begränsar huvudmärkets föreskrift, regel eller begränsning till traktorer."],
    en: ["A black tractor is shown side-on with a larger wheel at the rear than at the front.", "The plate limits the instruction, rule or restriction on the main sign to tractors."],
  },
  'H12.13': {
    sv: ["På en gul skylt står CO₂ < xx och under det g/km.", "Jämför fordonets registrerade CO₂-utsläpp vid blandad körning med värdet på skylten. Fordonet hör till gruppen om utsläppet är lägre än det angivna värdet."],
    en: ["A yellow plate reads CO₂ < xx with g/km underneath.", "Compare the vehicle’s registered combined CO₂ emissions with the value on the plate. The vehicle qualifies if its emissions are below that value."],
  },
  'H12.14': {
    sv: ["Ett svart fordon har två små hjul, en låg ståplatta och ett högt styre framtill.", "Huvudmärket gäller lätta elfordon. En elsparkcykel kan höra till den här fordonsgruppen."],
    en: ["A black vehicle has two small wheels, a low standing deck and tall handlebars at the front.", "The main sign applies to light electric vehicles. An electric kick scooter can belong to this category."],
  },
  'H13.1': {
    sv: ["En vit bil syns framifrån på en blå skylt. Båda synliga hjulen står på den upphöjda ytan.", "Parkera enligt bilden där huvudmärket anger parkering. Här ska hela fordonet stå på den upphöjda sidan av kantstenen."],
    en: ["A blue plate shows a white car from the front with both visible wheels on the raised surface.", "Park as illustrated where the main sign designates parking. Here the whole vehicle goes on the raised side of the kerb."],
  },
  'H13.2': {
    sv: ["En vit bil syns framifrån och lutar på en blå skylt. Hjulen på ena sidan står högre än på den andra.", "Parkera med hjulen på ena sidan uppe på den upphöjda kanten som på bilden. Hjulen på andra sidan står kvar på körbanan."],
    en: ["A blue plate shows a tilted white car from the front. The wheels on one side are raised.", "Park with the wheels on one side up on the raised surface as shown. The wheels on the other side stay on the carriageway."],
  },
  'H16': {
    sv: ["En stor svart bokstav B står på en fyrkantig gul skylt.", "Under märke C8 anger bokstaven tunnelkategorin för transport av farliga ämnen. Här visas kategori B."],
    en: ["A large black letter B appears on a square yellow plate.", "Below sign C8, the letter gives the tunnel category for the transport of dangerous goods. This example shows category B."],
  },
  'H17.1': {
    sv: ["På en gul skylt står 8–17 i svart utan parenteser.", "Huvudmärket gäller klockan 8–17 på helgfria måndagar till fredagar."],
    en: ["A yellow plate shows 8–17 in black without parentheses.", "The main sign applies from 08:00 to 17:00 on Mondays to Fridays other than public holidays."],
  },
  'H17.2': {
    sv: ["På en gul skylt står den svarta tidsangivelsen (8–13) inom parentes.", "Svarta tider inom parentes gäller helgfria lördagar. Här gäller huvudmärket klockan 8–13 dessa dagar."],
    en: ["A yellow plate shows the black time range (8–13) in parentheses.", "Black times in parentheses apply on Saturdays other than public holidays. Here the main sign applies from 08:00 to 13:00 on those days."],
  },
  'H17.3': {
    sv: ["På en gul skylt står 8–14 i rött utan parenteser.", "Röda tider gäller söndagar, självständighetsdagen, första maj och kyrkliga helgdagar. Här gäller huvudmärket klockan 8–14 dessa dagar."],
    en: ["A yellow plate shows 8–14 in red without parentheses.", "Red times apply on Sundays, Independence Day, May Day and church holidays. Here the main sign applies from 08:00 to 14:00 on those days."],
  },
  'H18': {
    sv: ["På en gul skylt står bara 30 min i svart.", "Tiden på tilläggsskylten anger hur länge du får parkera. I det här exemplet är gränsen en halvtimme."],
    en: ["A yellow plate bears just the black text 30 min.", "The plate sets the maximum parking duration. In this example you may park for up to half an hour."],
  },
  'H19.1': {
    sv: ["På en gul skylt finns en svart parkeringsskiva bredvid texten 30 min.", "När du parkerar en personbil ska du ange när parkeringen började. Tidsgränsen är 30 minuter och gäller även mopeder och motorcyklar."],
    en: ["A yellow plate shows a black parking disc beside the text 30 min.", "When parking a car, display the parking start time. The 30-minute time limit also applies to mopeds and motorcycles."],
  },
  'H19.2': {
    sv: ["På en blå skylt finns en vit parkeringsskiva bredvid texten 30 min.", "Under ett P-märke innebär skylten att du ska ange när du parkerade personbilen. Här är parkeringstiden begränsad till 30 minuter."],
    en: ["A blue plate shows a white parking disc beside the text 30 min.", "Below a parking sign, this plate requires you to display the start time when parking a car. The parking limit here is 30 minutes."],
  },
  'H20': {
    sv: ["På en gul skylt syns en parkeringsmätare och de svarta tiderna 8–17 och (8–15).", "Parkeringen är avgiftsbelagd under de angivna tiderna. Här betalar du klockan 8–17 på helgfria vardagar måndag till fredag och klockan 8–15 på helgfria lördagar."],
    en: ["A yellow plate shows a parking meter and the black time ranges 8–17 and (8–15).", "Payment is required during the indicated hours. On non-holiday Mondays to Fridays the hours are 08:00 to 17:00, and on non-holiday Saturdays they are 08:00 to 15:00."],
  },
  'H21': {
    sv: ["En vit stickpropp med en kort sladd syns på en blå skylt.", "Under ett parkeringsmärke visar skylten en plats avsedd för laddning av ett eldrivet fordon."],
    en: ["A white electrical plug with a short cable appears on a blue plate.", "Below a parking sign, the plate identifies a space intended for charging an electric vehicle."],
  },
  'H22.1': {
    sv: ["På en gul skylt böjer en tjock linje från nederkanten åt höger. En smal gren ansluter snett uppifrån vänster.", "Den tjocka linjen visar den förkörsberättigade trafikens riktning i korsningen. På den smala grenen anges väjningsplikten med en väjningstriangel eller ett stoppmärke."],
    en: ["On a yellow plate a thick line curves from the bottom to the right. A thin branch joins from the upper left.", "The thick line shows the direction of priority traffic through the junction. Traffic entering from the thin branch faces a give-way or stop sign."],
  },
  'H22.2': {
    sv: ["På en gul skylt böjer en tjock linje från nederkanten åt höger. Två smala linjer ansluter från vänster och uppifrån.", "Följ den tjocka linjen för att se var trafiken har förkörsrätt. Trafiken från de smala grenarna har vägmärken som anger väjningsplikt."],
    en: ["On a yellow plate a thick line curves from the bottom to the right. Two thin lines join from the left and from above.", "Trace the thick line to see the route of priority traffic. Traffic approaching from the thin branches has signs requiring it to give way."],
  },
  'H23.1': {
    sv: ["En gul skylt visar två cyklar ovanför vågräta pilar som pekar mot varandra.", "På den korsande cykelbanan kan cyklister komma både från höger och från vänster."],
    en: ["A yellow plate shows two bicycles above horizontal arrows pointing towards each other.", "On the crossing cycle path, cyclists can approach from both the right and the left."],
  },
  'H23.2': {
    sv: ["En blå skylt visar två vita pilar bredvid varandra, en nedåt och en uppåt.", "Under ett cykelbanemärke visar skylten att cykelbanan används i båda riktningarna."],
    en: ["A blue plate shows two white arrows side by side, one down and one up.", "Below a cycle path sign, the plate indicates that cyclists use the path in both directions."],
  },
  'H24': {
    sv: ["På en lång gul skylt står Ajoittain sumua i svart.", "Texten förtydligar huvudmärkets budskap. I exemplet varnar den för att dimma tidvis förekommer på platsen."],
    en: ["A long yellow plate bears the black text Ajoittain sumua.", "The text adds detail to the main sign. In this example it warns of occasional fog at this location."],
  },
  'H25': {
    sv: ["På en gul skylt står Huoltoajo sallittu på två rader.", "Huvudmärkets förbud har ett undantag för servicekörning enligt lagen. Dit hör till exempel nödvändig körning för fastighetsskötsel och distribution av varor."],
    en: ["A yellow plate reads Huoltoajo sallittu on two lines.", "The main sign’s prohibition has an exception for service access as defined by law. Examples include necessary property maintenance trips and deliveries."],
  },
  'H26': {
    sv: ["På en blå skylt syns en röd brandsläckare, en telefonlur och bokstäverna SOS.", "Under märket för en nöduppställningsplats visar skylten vilken utrustning som finns där. Här finns både nödtelefon och brandsläckare."],
    en: ["A blue plate shows a red fire extinguisher, a telephone handset and the letters SOS.", "Below the emergency stopping place sign, the plate lists the equipment available there. This bay has both an emergency telephone and a fire extinguisher."],
  },
  'H27': {
    sv: ["På en gul skylt syns två gående ovanför vågräta pilar som pekar mot varandra.", "Under en väjningstriangel eller ett stoppmärke visar skylten att du korsar en genomgående gångbana före den korsande körbanan. Kontrollera gångbanan åt båda hållen innan du korsar den."],
    en: ["A yellow plate shows two walking figures above horizontal arrows pointing towards each other.", "Below a give-way or stop sign, the plate indicates that you cross a continuous footway before reaching the intersecting carriageway. Check both directions along the footway before crossing it."],
  },
} satisfies TranslatedSignGroup<'H'>
