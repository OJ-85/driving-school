import routeVoice from './route-voice.json'
import ruralTour from './rural-tour.json'
import exitConfig from './vehicle-exit.json'
import course from './practice-course.json'

export const examRoadText = {
  fi:{
    arrived:'Saavuit varikolle', interrupted:'Koereitti keskeytyi', distance:'Ajomatka',
    closePass:'Jalankulkijan läheltä sivuuttaminen keskeytti koeajon.', stopInBay:'Pysäytä auto varikon keltaiseen ruutuun.',
    leftCar:'Poistuit autosta', blockedCyclist:'Ovi esti pyöräilijän kulun', incompleteExit:'Poistuminen jäi kesken',
    safeExit:course.scenarios.exit.summary, checkExit:'Tarkasta auton tila ja sivulla kulkeva liikenne.',
    exitChecks:'Havainnot ja autosta poistuminen', openedDoor:'Kuljettajan ovi avattiin', exitMarker:'Autosta poistuttiin',
    exitRules:exitConfig.rules,
    voice:routeVoice, rural:ruralTour.voice,
    ruralFinish:'Saavuit Järvitielle', ruralStop:'Maantieajo keskeytyi', ruralDriven:'Ajettu maantieosuus',
    exit:'Pysäköinti valmis. Varmista auto, tarkista vasen sivupeili ja katve ja poistu turvallisesti.',
    bay:'Ruudun keskelle', next:'Seuraavana', proceed:'Jatka varikolle.', depot:'Varikolle',
    continueRural:'Jatka maantietä Järvitielle.', remaining:'Osuutta jäljellä',
  },
  sv:{
    arrived:'Du kom fram till depån', interrupted:'Körningen på provrutten avbröts', distance:'Körsträcka',
    closePass:'Provet avbröts när du körde för nära en fotgängare.', stopInBay:'Stanna i den gula rutan vid depån.',
    leftCar:'Du lämnade bilen', blockedCyclist:'Dörren blockerade cyklistens väg', incompleteExit:'Du hann inte lämna bilen',
    safeExit:'Du säkrade bilen och steg ur utan att störa övrig trafik.', checkExit:'Kontrollera bilen och trafiken bredvid den.',
    exitChecks:'Observationer och urstigning', openedDoor:'Förardörren öppnades', exitMarker:'Du steg ur bilen',
    exitRules:{
      look:{title:'Dörren öppnades utan att trafiken kontrollerades',tip:'Kontrollera vänster sidospegel och döda vinkeln precis innan du öppnar dörren.'},
      traffic:{title:'Dörren hindrade cyklisten från att passera',tip:'Håll dörren stängd tills cyklisten har passerat.'},
      secure:{title:'Bilen säkrades inte',tip:'Dra åt parkeringsbromsen och stäng av motorn innan du stiger ur.'},
    },
    ruralFinish:'Du kom fram till Järvitie', ruralStop:'Landsvägskörningen avbröts', ruralDriven:'Körd sträcka på landsvägen',
    voice:{
      start:'Kör längs Koivukatu och följ huvudvägen till depån.',
      lehmustie:'Följ huvudvägen åt höger in på Lehmustie.',
      koulukatu:'Följ huvudvägen åt vänster in på Koulukatu.',
      puistotie:'Följ huvudvägen åt vänster in på Puistotie.',
      rantatie:'Följ huvudvägen åt vänster in på Rantatie.',
      varikkokatu:'Följ huvudvägen åt vänster in på Varikkokatu.',
      arrival:'Stanna i den gula rutan vid depån.',
      parking:'Backa in i den blå rutan. Stanna och välj parkeringsläget P.',
    },
    rural:{harjuntie:'Följ landsvägen till Järvitie.',kyla:'Fortsätt på huvudvägen genom byn.',jarvitie:'Du närmar dig Järvitie. Landsvägssträckan tar slut.'},
    exit:'Parkeringen är klar. Säkra bilen, kontrollera vänster sidospegel och döda vinkeln och lämna bilen säkert.',
    bay:'Till rutans mitt', next:'Nästa gata är', proceed:'Fortsätt till depån.', depot:'Avstånd till depån',
    continueRural:'Fortsätt på landsvägen till Järvitie.', remaining:'Återstående sträcka',
  },
  en:{
    arrived:'You reached the depot', interrupted:'The test route ended early', distance:'Distance driven',
    closePass:'The driving test ended because you passed too close to a pedestrian.', stopInBay:'Stop in the yellow bay at the depot.',
    leftCar:'You left the car', blockedCyclist:'The door blocked the cyclist’s path', incompleteExit:'You did not finish leaving the car',
    safeExit:'You secured the car and got out without disrupting other traffic.', checkExit:'Check the car and the traffic alongside it.',
    exitChecks:'Observations and getting out', openedDoor:'Driver’s door opened', exitMarker:'You got out of the car',
    exitRules:{
      look:{title:'Door opened without checking traffic',tip:'Check the left mirror and blind spot just before opening the door.'},
      traffic:{title:'The door blocked the passing cyclist',tip:'Keep the door closed until the cyclist has passed.'},
      secure:{title:'The car was left unsecured',tip:'Apply the parking brake and switch off the engine before getting out.'},
    },
    ruralFinish:'You reached Järvitie', ruralStop:'The rural drive ended early', ruralDriven:'Distance driven on the rural road',
    voice:{
      start:'Drive along Koivukatu and follow the main road to the depot.',
      lehmustie:'Follow the main road as it bends right onto Lehmustie.',
      koulukatu:'Follow the main road as it bends left onto Koulukatu.',
      puistotie:'Follow the main road as it bends left onto Puistotie.',
      rantatie:'Follow the main road as it bends left onto Rantatie.',
      varikkokatu:'Follow the main road as it bends left onto Varikkokatu.',
      arrival:'Stop in the yellow bay at the depot.',
      parking:'Reverse into the blue bay. Stop and select Park (P).',
    },
    rural:{harjuntie:'Follow the rural road to Järvitie.',kyla:'Stay on the main road through the village.',jarvitie:'You are approaching Järvitie. The rural stage is ending.'},
    exit:'Parking complete. Secure the car, check the left mirror and blind spot, then leave the car safely.',
    bay:'Distance to the centre of the bay', next:'Next street:', proceed:'Continue to the depot.', depot:'Distance to the depot',
    continueRural:'Continue along the rural road to Järvitie.', remaining:'Distance remaining',
  },
}
