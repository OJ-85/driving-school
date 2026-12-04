import type { TranslatedSignGroup } from './traffic-signs'

export const directionSignCards = {
  'F1.1': {
    sv: ["En blå tavla visar en korsning med Lahti rakt fram, Tammihaara till vänster och Luhanka åt höger på väg 610.", "Välj riktning före korsningen. Fortsätt rakt fram mot Lahti eller sväng höger mot Luhanka."],
    en: ["A blue junction diagram shows Lahti ahead, Tammihaara to the left and Luhanka to the right on road 610.", "Choose your direction before the junction. Continue straight for Lahti or turn right for Luhanka."],
  },
  'F1.2': {
    sv: ["Vita pilar går ut från en cirkel mot Jyväskylä till vänster, Lahti rakt fram och Tampere till höger.", "Läs tavlan före cirkulationsplatsen så att du vet vilken utfart som leder till ditt mål."],
    en: ["White arrows leave a circle towards Jyväskylä on the left, Lahti straight ahead and Tampere on the right.", "Read the board before entering the roundabout and identify the exit for your destination."],
  },
  'F1.3': {
    sv: ["En grön tavla visar Helsinki rakt fram och en gren åt höger mot Lappeenranta. Nedtill står 83 och 1,5 km.", "Stanna på huvudvägen mot Helsinki. För Lappeenranta tar du avfart 83 om 1,5 km."],
    en: ["A green board shows Helsinki ahead and a branch to the right for Lappeenranta. At the bottom are 83 and 1,5 km.", "Stay on the main road for Helsinki. For Lappeenranta, take exit 83 in 1.5 km."],
  },
  'F2.1': {
    sv: ["En uppåtpil står vid Tampere och Tammerfors. En vänsterpil står vid Kivihaka och Stenhagen.", "Sväng vänster mot Stenhagen eller fortsätt rakt fram mot Tammerfors."],
    en: ["An upward arrow is beside Tampere and Tammerfors. A left arrow is beside Kivihaka and Stenhagen.", "Turn left for Kivihaka or continue straight for Tampere."],
  },
  'F2.2': {
    sv: ["Överst syns väg 12, i mitten en högerpil mot Mallila och nederst en vänsterpil mot Lammi med vägnummer 317.", "Leta upp ditt mål innan du väljer riktning. Mot Lammi följer du väg 317 åt vänster."],
    en: ["Road 12 appears at the top, a right arrow for Mallila in the middle and a left arrow for Lammi with road number 317 at the bottom.", "Find your destination before choosing a direction. Follow road 317 to the left for Lammi."],
  },
  'F2.3': {
    sv: ["En grön rad visar 4 och E75 rakt fram. En blå rad visar Orimattila åt höger. Nedtill står 15 och 500 m.", "Ta avfart 15 mot Orimattila. Avståndet på 500 meter ger dig tid att välja körfält."],
    en: ["A green panel shows 4 and E75 straight ahead. A blue panel shows Orimattila to the right. At the bottom are 15 and 500 m.", "Take exit 15 for Orimattila. The 500 metre advance notice gives you time to choose a lane."],
  },
  'F3': {
    sv: ["På en blå tavla visar pilarna Testimaa åt vänster, Paikkala rakt fram och Mallila åt höger.", "Välj körfält efter ditt mål. Följ högerpilen mot Mallila och vänstergrenen mot Testimaa."],
    en: ["On a blue board the arrows show Testimaa to the left, Paikkala straight ahead and Mallila to the right.", "Choose your lane by destination. Follow the right arrow for Mallila or the left branch for Testimaa."],
  },
  'F4.1': {
    sv: ["På vägen mot Tampere går en gul linje runt en höjdbegränsning på 3,5 m. Bredvid syns en lastbil.", "Den gula rutten leder lastbilar förbi platsen med begränsad fri höjd och tillbaka till vägen mot Tampere."],
    en: ["On the route to Tampere a yellow line goes around a 3.5 m height restriction. A lorry symbol sits alongside.", "The yellow route takes lorries around the restricted clearance and back onto the route towards Tampere."],
  },
  'F4.2': {
    sv: ["Svarta pilar på gul botten pekar åt höger mot Tampere och åt vänster mot Turku.", "Välj gren av omvägen efter ditt mål. Sväng höger för Tampere och vänster för Turku."],
    en: ["Black arrows on yellow point right for Tampere and left for Turku.", "Choose the diversion branch for your destination. Turn right for Tampere or left for Turku."],
  },
  'F5': {
    sv: ["På gul botten går en heldragen svart linje runt en streckad sträcka på höger sida.", "Följ den heldragna linjen för att komma runt den sträcka som ska undvikas."],
    en: ["On a yellow background a solid black line loops to the right of a broken section.", "Follow the solid line around the bypassed stretch of road."],
  },
  'F6': {
    sv: ["En svart pil följer flera svängar längs gula gator mellan grå kvarter och pekar till sist åt vänster.", "Diagrammet visar vägen till gatan åt vänster. Följ pilen en korsning i taget."],
    en: ["A black arrow makes several turns along yellow streets between grey blocks and finally points left.", "The diagram shows how to reach the road on the left. Follow the turns one junction at a time."],
  },
  'F7.1': {
    sv: ["På en blå tavla pekar vänstra pilen både framåt och åt vänster. Högra pilen svänger höger.", "Läs pilen för varje körfält. För att svänga höger väljer du det högra körfältet."],
    en: ["On a blue board the left arrow branches ahead and left. The right arrow turns right.", "Read the arrow for each lane. Choose the right-hand lane to turn right."],
  },
  'F7.2': {
    sv: ["En vit pil pekar nedåt till vänster om två uppåtpilar på blå botten.", "Pilarna visar färdriktningen i varje körfält. Nedåtpilen står för mötande trafik."],
    en: ["One white arrow points down to the left of two upward arrows on a blue board.", "The arrows show the direction of travel in each lane. The downward arrow represents oncoming traffic."],
  },
  'F7.3': {
    sv: ["Mellan en nedåtpil och en uppåtpil finns ett vitt streckat spärrfält. Under diagrammet står 300 m.", "Om 300 meter börjar den körfältsindelning som tavlan visar. Pilarna visar vilken sida av spärrfältet du ska köra på."],
    en: ["A white hatched area separates a downward arrow from an upward arrow. A panel below reads 300 m.", "The lane layout shown begins in 300 metres. The arrows show which side of the separation to use."],
  },
  'F7.4': {
    sv: ["Två vita pilar pekar framåt och en tredje pil grenar av åt höger från den högra pilen.", "Ett nytt körfält öppnas till höger. Följ pilarna för att se hur körfälten fortsätter."],
    en: ["Two white arrows point ahead and a third branches to the right from the right-hand arrow.", "A new lane opens on the right. Trace the arrows to see how the lanes continue."],
  },
  'F7.5': {
    sv: ["Den vänstra pilen går rakt upp. Den högra böjer av åt vänster och pekar sedan uppåt.", "Det högra körfältet förskjuts åt vänster. Båda körfälten fortsätter framåt."],
    en: ["The left arrow goes straight up. The right arrow bends left and then points up.", "The right-hand lane shifts left. Both lanes continue ahead."],
  },
  'F7.6': {
    sv: ["Två vita pilar pekar snett uppåt åt höger. Den högra pilen börjar med en böj.", "Följ pilen för ditt körfält. Här fortsätter båda körfälten åt höger."],
    en: ["Two white arrows point diagonally up and right. The right-hand arrow begins with a curve.", "Follow the arrow for your lane. Here both lanes lead to the right."],
  },
  'F8.1': {
    sv: ["På en blå tavla böjer vänsterpilen in mot en ensam uppåtpil till höger.", "Det vänstra körfältet upphör. Kontrollera trafiken i god tid och byt till det fortsatta körfältet när det är säkert."],
    en: ["On a blue board the left arrow bends towards a single straight arrow on the right.", "The left lane ends. Check the traffic alongside you early and move into the continuing lane when safe."],
  },
  'F8.2': {
    sv: ["Vänsterpilen böjer av åt höger mot två vita pilar som går rakt upp.", "Det vänstra körfältet upphör. De båda andra körfälten fortsätter i samma riktning."],
    en: ["The left arrow bends right towards two white arrows pointing straight up.", "The leftmost lane ends. The other two lanes continue in the same direction."],
  },
  'F9': {
    sv: ["Ett vitt fält med Hansaterminaali och Hansaterminalen har en spets ned mot Vuosaari och Nordsjö.", "Följ vägvisningen mot Nordsjö för att nå Hansaterminalen. Tavlan visar vilket namn du ska leta efter på kommande skyltar."],
    en: ["A white panel labelled Hansaterminaali and Hansaterminalen points down to Vuosaari and Nordsjö.", "To reach the Hansa terminal, follow signs for Vuosaari. The board tells you which name to look for on subsequent signs."],
  },
  'F10': {
    sv: ["På en blå tavla står Helsinki och Korkeakoski ovanför en högerpil och numren 3573, 7 och E18.", "Vägvisaren ovanför körfältet visar vart fältet leder. Läs pilen tillsammans med namnen och vägnumren."],
    en: ["A blue panel shows Helsinki and Korkeakoski above a right arrow and the numbers 3573, 7 and E18.", "The overhead sign shows where the lane leads. Read the arrow together with the destinations and road numbers."],
  },
  'F11': {
    sv: ["På en blå tavla böjer en vit pil åt vänster bredvid 170, Helsinki, Kyminlinna och Hovila.", "Vägvisaren ovanför körfältet leder åt vänster till väg 170 och de angivna målen."],
    en: ["On a blue board a white arrow turns left beside 170, Helsinki, Kyminlinna and Hovila.", "The overhead sign directs you left onto road 170 for the listed destinations."],
  },
  'F12': {
    sv: ["En blå tavla visar Joensuu och nummer 9 bredvid en vit pil som pekar snett uppåt åt höger.", "Vägvisaren ovanför körfältet visar var avfarten är. Ta avfarten för att fortsätta mot Joensuu."],
    en: ["A blue board shows Joensuu and number 9 beside a white arrow pointing diagonally up and right.", "The overhead sign marks the exit. Take the exit to continue towards Joensuu."],
  },
  'F13': {
    sv: ["En blå vägvisare med spetsen åt höger har texten HELSINKI 119.", "Sväng åt höger i korsningen mot Helsinki. Avståndet dit är 119 kilometer."],
    en: ["A blue sign pointing right reads HELSINKI 119.", "Turn right at the junction for Helsinki. The distance shown is 119 kilometres."],
  },
  'F14': {
    sv: ["Borgå och Hyvinge anges på finska och svenska bredvid en sned högerpil och avfartsnummer 60.", "Lämna huvudvägen vid avfart 60 för att följa den skyltade vägen mot Borgå eller Hyvinge."],
    en: ["Porvoo and Hyvinkää are named in Finnish and Swedish beside a diagonal right arrow and exit number 60.", "Leave the main road at exit 60 for the signed route towards Porvoo or Hyvinkää."],
  },
  'F15': {
    sv: ["En gul vägvisare med svart bård och ett svart vågrätt streck har spetsen åt höger.", "Omvägen fortsätter åt höger. Följ skyltarna för omvägen också vid nästa vägval."],
    en: ["A yellow sign with a black border and a black horizontal bar points right.", "The diversion continues to the right. Follow the diversion signs at subsequent junctions."],
  },
  'F16': {
    sv: ["På en svart vägvisare med spetsen åt höger syns en öppen bok och ordet Kirjasto.", "Spetsen visar åt vilket håll du ska svänga för att komma till biblioteket."],
    en: ["A black sign pointing right shows an open book and the word Kirjasto.", "The pointed end shows which way to turn for the library."],
  },
  'F17': {
    sv: ["På en svart tavla står Päiväkoti ovanför en vit pil som böjer av åt höger.", "Tavlan förvarnar om svängen till daghemmet. Själva avtagsvägen ligger längre fram."],
    en: ["A black board reads Päiväkoti above a white arrow turning right.", "The board gives advance notice of the turn for the day-care centre. The turning is further ahead."],
  },
  'F18.1': {
    sv: ["En vägvisare med spetsen åt höger visar ett P, ett plustecken och ett lok.", "Följ vägvisaren till parkeringen om du vill fortsätta resan med tåg."],
    en: ["A right-pointing sign shows a P, a plus sign and a locomotive.", "Follow the sign to the car park to continue your journey by train."],
  },
  'F18.2': {
    sv: ["En vägvisare med spetsen åt höger visar ett P, ett plustecken och en buss från sidan.", "Följ vägvisaren för att parkera bilen och fortsätta resan med buss."],
    en: ["A right-pointing sign shows a P, a plus sign and a bus in side view.", "Follow the sign to park your car and continue by bus."],
  },
  'F18.3': {
    sv: ["Bredvid ett P och ett plustecken syns en spårvagn med strömavtagare på taket.", "Vägvisaren leder till en anslutningsparkering där du kan byta till spårvagn."],
    en: ["Beside a P and a plus sign is a tram with a current collector on its roof.", "The sign directs you to a park-and-ride site where you can transfer to a tram."],
  },
  'F18.4': {
    sv: ["En vägvisare med spetsen åt höger visar ett P, ett plustecken och ordet METRO.", "Följ vägvisaren till en parkering där du kan byta från bil till metro."],
    en: ["A right-pointing sign shows a P, a plus sign and the word METRO.", "Follow the sign to a car park where you can transfer to the metro."],
  },
  'F18.5': {
    sv: ["En vägvisare med spetsen åt höger visar P+R och texten MATKAKESKUS.", "Vägvisaren leder till resecentrumets anslutningsparkering. Därifrån kan du fortsätta med kollektivtrafik."],
    en: ["A right-pointing sign shows P+R and the word MATKAKESKUS.", "The sign directs you to park-and-ride at the travel centre. From there you can continue by public transport."],
  },
  'F19': {
    sv: ["En blå vägvisare med spetsen åt höger visar två gående, namnet Pihlajamäki och talet 2,1.", "Till fots kan du följa vägvisaren mot Pihlajamäki. Det är 2,1 kilometer dit."],
    en: ["A blue sign pointing right shows two pedestrians, the name Pihlajamäki and the number 2,1.", "On foot, follow the sign for Pihlajamäki. The distance is 2.1 kilometres."],
  },
  'F20.1': {
    sv: ["På en blå vägvisare med spetsen åt höger står Tampere bredvid en vit cykel.", "Följ spetsen åt höger om du cyklar mot Tampere."],
    en: ["A blue sign pointing right reads Tampere beside a white bicycle.", "Follow the point to the right for the cycle route to Tampere."],
  },
  'F20.2': {
    sv: ["En blå vägvisare visar en cykel, två gående, Tampere och talet 9,5.", "Vägvisaren leder cyklister och gående mot Tampere. Avståndet är 9,5 kilometer."],
    en: ["A blue sign shows a bicycle, two pedestrians, Tampere and the number 9,5.", "The sign directs cyclists and pedestrians towards Tampere. The distance is 9.5 kilometres."],
  },
  'F21.1': {
    sv: ["Under en cykel visar pilarna Tampere och Pirkkala rakt fram samt Vihola åt höger.", "Välj riktning före korsningen när du cyklar. Rutten mot Vihola viker av åt höger."],
    en: ["Below a bicycle, arrows show Tampere and Pirkkala straight ahead and Vihola to the right.", "Choose your direction before the junction when cycling. The route to Vihola branches right."],
  },
  'F21.2': {
    sv: ["Under en vit cykel syns talet 10 i en ring av stjärnor och en pil som svänger höger.", "Cykelrutt 10 svänger höger. Följ samma nummer vid följande korsningar för att hålla dig på rutten."],
    en: ["Below a white bicycle, the number 10 appears inside a ring of stars above a right-turn arrow.", "Cycle route 10 turns right. Follow the same number through subsequent junctions to stay on the route."],
  },
  'F22': {
    sv: ["Under en cykel står Tampere och Pirkkala. Längst till höger står 13 respektive 6,0.", "Tavlan anger avstånd längs cykelrutten. Det är 13 kilometer till Tampere och 6 kilometer till Pirkkala."],
    en: ["Below a bicycle are the names Tampere and Pirkkala. The rightmost figures are 13 and 6,0 respectively.", "The board gives distances along the cycle route. Tampere is 13 kilometres away and Pirkkala is 6 kilometres away."],
  },
  'F23': {
    sv: ["Namnet Punkaharju står på en blå skylt under en vit cykel.", "Ortnamnet talar om för cyklister att de har kommit till Punkaharju."],
    en: ["The name Punkaharju appears on a blue panel below a white bicycle.", "The place-name sign tells cyclists that they have reached Punkaharju."],
  },
  'F24.1': {
    sv: ["En vit lodrät linje på blå botten slutar upptill i ett rött tvärstreck.", "Vägen rakt fram tar slut. Du kan inte köra igenom på den."],
    en: ["A vertical white line on blue ends at a red crossbar at the top.", "The road ahead is a dead end. There is no through route for drivers."],
  },
  'F24.2': {
    sv: ["En gren går åt höger från en vit lodrät linje och slutar vid ett rött streck.", "Det är sidovägen till höger som är en återvändsväg. Följ grenen i diagrammet för att se vilken väg som tar slut."],
    en: ["A branch leaves a vertical white line to the right and ends at a red bar.", "The side road on the right is a dead end. Trace the branch on the diagram to identify which road ends."],
  },
  'F24.3': {
    sv: ["På blå botten finns en vit cykel ovanför ett rött tvärstreck i änden av en vit linje.", "Vägen tar slut för bilar, men det går att fortsätta med cykel från änden av vägen."],
    en: ["On a blue background a white bicycle appears above the red bar at the end of a white line.", "The road ends for cars, but cyclists can continue beyond the end."],
  },
  'F25': {
    sv: ["En blå kvadrat visar det vita talet 70 med km/h nedanför.", "I normala väg- och trafikförhållanden är den rekommenderade högsta hastigheten här 70 km/h. Anpassa farten efter förhållandena vid den farliga platsen."],
    en: ["A blue square shows the white number 70 with km/h underneath.", "At this hazardous location the recommended maximum speed in normal road and traffic conditions is 70 km/h. Adjust your speed to the conditions you encounter."],
  },
  'F26': {
    sv: ["Under vägnumren 3 och E12 står HELSINKI 64 och HYVINKÄÄ 14 på blå botten.", "Tavlan visar återstående avstånd längs vägen. Det är 64 kilometer till Helsinki och 14 till Hyvinkää."],
    en: ["Below road numbers 3 and E12, the blue sign reads HELSINKI 64 and HYVINKÄÄ 14.", "The board gives the remaining distances along the road. Helsinki is 64 kilometres away and Hyvinkää is 14 kilometres away."],
  },
  'F27.1': {
    sv: ["En blå rektangel har namnet PUNKAHARJU i vitt.", "Ortnamnstavlan visar att du har kommit till Punkaharju."],
    en: ["A blue rectangle has the name PUNKAHARJU in white.", "The place-name sign tells you that you have reached Punkaharju."],
  },
  'F27.2': {
    sv: ["På en grön tavla syns vita våglinjer till vänster om namnet MALLIJOKI.", "Våglinjerna visar att namnet avser vattendraget som du korsar."],
    en: ["A green board shows white wavy lines to the left of the name MALLIJOKI.", "The waves identify the name as that of the waterway you are crossing."],
  },
  'F28': {
    sv: ["En grön rektangel med vit kant har den vita beteckningen E63.", "E-numret anger en internationell huvudled. Samma väg kan också ha ett finländskt vägnummer."],
    en: ["A green rectangle with a white border shows E63 in white.", "The E number identifies an international main route. The same road can also have a Finnish road number."],
  },
  'F29': {
    sv: ["En röd ruta med vit kant visar en vit sjua.", "Den röda färgen anger en riksväg. Här är numret 7."],
    en: ["A red panel with a white border shows a white 7.", "The red background identifies a national road. This is national road 7."],
  },
  'F30': {
    sv: ["En gul ruta med svart kant visar talet 44 i svart.", "En svart siffra på gul botten anger en stamväg. Här är det stamväg 44."],
    en: ["A yellow panel with a black border shows 44 in black.", "Black digits on a yellow background identify a main road. This is main road 44."],
  },
  'F31': {
    sv: ["En vit ruta med svart kant visar talet 522 i svart.", "Den vita rutan med svart nummer anger en regionväg. Här är det regionväg 522."],
    en: ["A white panel with a black border shows 522 in black.", "Black digits on a white panel identify a regional road. This is regional road 522."],
  },
  'F32': {
    sv: ["En blå ruta visar de vita siffrorna 3622.", "Beteckningen anger numret på en annan landsväg. Följ samma nummer för att hålla dig på den skyltade rutten."],
    en: ["A blue panel shows the white digits 3622.", "This marker gives the number of another public road. Follow the number to stay on the signposted route."],
  },
  'F33': {
    sv: ["I en vit ruta finns en svart oval ring och siffran 1.", "Ringen och siffran identifierar ringvägen. Leta efter samma beteckning på följande vägvisare."],
    en: ["A white panel shows a black oval ring beside the number 1.", "The ring and number identify the ring road. Look for the same marker on the next direction signs."],
  },
  'F34': {
    sv: ["En avrundad blå ruta visar en vit avfartssymbol och talet 27.", "Numret identifierar den planskilda anslutningen. Leta efter avfart 27 redan på orienteringstavlan."],
    en: ["A rounded blue panel shows a white exit symbol and the number 27.", "The number identifies the interchange. Look for exit 27 on the advance direction board."],
  },
  'F35': {
    sv: ["En vit sjua står i ett rött fält med vit streckad kant.", "Den streckade kanten visar att vägvisningen leder till riksväg 7. Följ beteckningen för att komma till den vägen."],
    en: ["A white 7 sits in a red panel with a broken white border.", "The broken border shows that the signposted route leads to national road 7. Follow this marker to reach that road."],
  },
  'F36': {
    sv: ["Talet 44 står i blått på vit botten innanför en blå streckad kant.", "Beteckningen visar den planerade reservrutten för väg 44. Den kan användas om den ordinarie vägen tillfälligt stängs."],
    en: ["The number 44 appears in blue on white inside a broken blue border.", "The marker identifies the planned alternative route for road 44. It can be used if the usual road is temporarily closed."],
  },
  'F37': {
    sv: ["I en grön ruta går två vita körbanor under en bro.", "Motorvägssymbolen på en vägvisare visar vilken riktning som leder till en motorväg."],
    en: ["Two white carriageways pass under a bridge in a green panel.", "On a direction sign, the motorway symbol identifies the direction that leads to a motorway."],
  },
  'F38': {
    sv: ["En grön ruta visar en vit personbil framifrån.", "Bilsymbolen visar vilken riktning som leder till en motortrafikled."],
    en: ["A green panel shows a white car viewed from the front.", "On a direction sign, the car symbol identifies the route to a road for motor traffic."],
  },
  'F39': {
    sv: ["En blå ruta visar ett vitt flygplan sett ovanifrån.", "Flygplanet på vägvisaren anger riktningen till flygplatsen."],
    en: ["A blue panel shows a white aeroplane viewed from above.", "The aeroplane on a direction sign shows which way to go for the airport."],
  },
  'F40': {
    sv: ["En vit färja med ett fordon på däck syns över en våglinje i en blå ruta.", "Symbolen leder till en bilfärja där du kan ta med fordonet ombord."],
    en: ["A blue panel shows a white ferry with a vehicle on deck above a wavy line.", "The symbol directs you to a car ferry that can take your vehicle on board."],
  },
  'F41': {
    sv: ["Ett vitt fartyg med en rad fönster syns ovanför vågor.", "Passagerarfartyget på vägvisaren visar vägen till passagerarhamnen."],
    en: ["A white vessel with a row of windows appears above waves.", "The passenger vessel on the sign shows the way to the passenger port."],
  },
  'F42': {
    sv: ["En kran lyfter en last ovanför ett fartyg på vågorna.", "Kranen och fartyget visar vägen till en godshamn där fartygslaster hanteras."],
    en: ["A crane lifts a load above a ship on the waves.", "The crane and ship show the way to a freight port where cargo is handled."],
  },
  'F43': {
    sv: ["En vit lastbil står under ett utskjutande tak på blå botten.", "Symbolen leder till en godsterminal där gods lastas om eller hanteras för vidare transport."],
    en: ["A white lorry stands beneath a projecting roof on a blue background.", "The symbol directs you to a freight terminal where goods are handled or transferred for onward transport."],
  },
  'F44': {
    sv: ["En vit byggnad har sågtandat tak och en hög skorsten.", "Fabriken på vägvisaren visar vägen till ett industri- eller företagsområde."],
    en: ["A white building has a sawtooth roof and a tall chimney.", "The factory on the sign shows the route to an industrial or business area."],
  },
  'F45': {
    sv: ["I en blå ruta syns en vit kundvagn med handtag och två hjul.", "Kundvagnen visar vägen till en stor detaljhandelsenhet."],
    en: ["A blue panel shows a white shopping trolley with a handle and two wheels.", "The trolley symbol shows the way to a large retail centre."],
  },
  'F46.1': {
    sv: ["En blå ruta visar en stor vit bokstav P.", "P-symbolen på en vägvisare leder till en parkeringsplats. Läs villkoren på plats innan du parkerar."],
    en: ["A blue panel shows a large white letter P.", "The P on a direction sign guides you to a car park. Check the conditions when you arrive."],
  },
  'F46.2': {
    sv: ["En vit taklinje syns ovanför bokstaven P i en blå ruta.", "Taket visar att vägvisningen leder till en parkeringsanläggning, till exempel ett parkeringshus."],
    en: ["A white roof outline appears above the letter P in a blue panel.", "The roof shows that the sign leads to a parking facility such as a multi-storey car park."],
  },
  'F47': {
    sv: ["En vit loksilhuett syns från sidan under ett tak med en urtavla intill.", "Loket tillsammans med stationstaket och klockan visar vägen till järnvägsstationen."],
    en: ["A white locomotive is shown side-on below a roof with a clock beside it.", "The locomotive, station roof and clock direct you to the railway station."],
  },
  'F48': {
    sv: ["En vit buss syns från sidan under ett tak med en urtavla intill.", "Bussen tillsammans med stationstaket och klockan visar vägen till busstationen."],
    en: ["A white bus is shown side-on below a roof with a clock beside it.", "The bus, station roof and clock direct you to the bus station."],
  },
  'F49': {
    sv: ["Svarta ringar omger en svart punkt på vit botten.", "Ringarna är symbolen för centrum. På en vägvisare anger de riktningen till ortens centrum."],
    en: ["Black rings surround a black dot on a white background.", "The rings are the town centre symbol. On a direction sign they show the way to the centre."],
  },
  'F50': {
    sv: ["En blå ruta visar en vit lastbil från sidan.", "Fordonet på vägvisaren anger vem rutten är avsedd för. Här vägleds lastbilar."],
    en: ["A blue panel shows a white lorry in side view.", "The vehicle on the sign identifies the intended users of the route. Here the route is for lorries."],
  },
  'F51': {
    sv: ["På orange botten syns den svarta konturen av ett fordon bakifrån.", "Symbolen leder fordon som transporterar farliga ämnen till den rutt som är avsedd för dem."],
    en: ["An orange panel shows the black outline of a vehicle from behind.", "The symbol guides vehicles carrying dangerous goods to their designated route."],
  },
  'F52': {
    sv: ["En stor och en liten gående person syns i vitt på blå botten.", "Personerna på vägvisaren visar en rutt avsedd för gående."],
    en: ["A large and a small walking figure appear in white on blue.", "The walking figures on a direction sign identify a pedestrian route."],
  },
  'F53': {
    sv: ["En blå ruta visar en vit bild av en person i rullstol.", "Symbolen visar en tillgänglig rutt. Följ vägvisarna längs rutten."],
    en: ["A blue panel shows a white figure seated in a wheelchair.", "The symbol identifies an accessible route. Follow the signs along it."],
  },
  'F54.1': {
    sv: ["En person går åt höger nedför en vit trappa.", "Symbolen visar att det finns trappor längs gångrutten. Här leder trappan nedåt."],
    en: ["A person walks to the right down a white staircase.", "The signposted walking route includes steps. Here they lead down."],
  },
  'F54.2': {
    sv: ["En person går åt vänster uppför en vit trappa.", "Symbolen visar att det finns trappor längs gångrutten. Här leder trappan uppåt."],
    en: ["A person walks to the left up a white staircase.", "The signposted walking route includes steps. Here they lead up."],
  },
  'F55.1': {
    sv: ["En person går åt höger nedför en sluttande vit yta.", "Vägvisningen anger en gångrutt utan trappor. Den sluttande ytan visar ett lutande avsnitt."],
    en: ["A person walks to the right down a white slope.", "The sign directs pedestrians along a step-free route. The slope shows an inclined section."],
  },
  'F55.2': {
    sv: ["En person går åt vänster uppför en sluttande vit yta.", "Den obrutna gångytan visar en rutt utan trappor. Följ symbolen om du vill undvika trappsteg."],
    en: ["A person walks to the left up a white slope.", "The continuous surface indicates a step-free route. Follow this symbol to avoid stairs."],
  },
  'F55.3': {
    sv: ["En person i rullstol rör sig åt höger nedför en vit ramp.", "Den skyltade rutten är utan trappor. Bilden visar en rullstolsanvändare på ett lutande avsnitt."],
    en: ["A wheelchair user travels to the right down a white ramp.", "The signposted route is step-free. The picture shows a wheelchair user on an inclined section."],
  },
  'F55.4': {
    sv: ["En person i rullstol rör sig åt vänster uppför en vit ramp.", "Symbolen visar en rutt utan trappor. Den lutande ytan är en ramp längs rutten."],
    en: ["A wheelchair user travels to the left up a white ramp.", "The symbol directs you to a step-free route. The sloping surface represents a ramp along the way."],
  },
  'F56.1': {
    sv: ["En vit springande person är vänd mot en dörröppning till vänster på grön botten.", "Personen och dörröppningen visar var nödutgången finns. På bilden är öppningen till vänster."],
    en: ["A white running figure faces a doorway on the left against a green background.", "The figure and doorway mark the location of an emergency exit. Here the doorway is on the left."],
  },
  'F56.2': {
    sv: ["En vit springande person är vänd mot en dörröppning till höger på grön botten.", "Personen och dörröppningen visar var nödutgången finns. På bilden är öppningen till höger."],
    en: ["A white running figure faces a doorway on the right against a green background.", "The figure and doorway mark the location of an emergency exit. Here the doorway is on the right."],
  },
  'F57.1': {
    sv: ["En grön tavla visar en vänsterpil, en springande person och texten 150 m.", "Tavlan anger riktningen och avståndet till nödutgången. Här är den 150 meter åt vänster."],
    en: ["A green board shows a left arrow, a running figure and the text 150 m.", "The board gives the direction and distance to the emergency exit. Here it is 150 metres to the left."],
  },
  'F57.2': {
    sv: ["På en grön tavla står 150 m under en vänsterpil och 50 m under en högerpil.", "Det finns en utrymningsväg åt båda hållen. Den närmaste nödutgången är 50 meter åt höger."],
    en: ["A green board shows 150 m below a left arrow and 50 m below a right arrow.", "There are escape routes in both directions. The nearer emergency exit is 50 metres to the right."],
  },
} satisfies TranslatedSignGroup<'F'>
