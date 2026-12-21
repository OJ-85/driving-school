import type { CourseVariant } from './course-scenarios'
import type { LessonLanguage } from './lesson-translations'
import course from './practice-course.json'

export function isHandlingPractice(variant:CourseVariant) {
  return variant==='combined' || variant==='inspection' || variant==='exit' || variant==='stop' || variant==='steering' || variant==='reverse' || variant==='reverseCorner' || variant==='threePoint'
}

export const reverseCornerText = {
  fi: {
    approach: (m:number) => `Peruuta hitaasti suoraan. Kulmaan ${m} m.`,
    bend: 'Seuraa kartioita ja tarkkaile auton etukulmaa.',
    stop: 'Pysähdy siniseen ruutuun ennen kuin valitset P.',
    parked: 'Auto on suorassa sinisen ruudun sisällä.',
    retry: 'Yritä uudelleen',
    halfway: 'Käännöksen puoliväli · 45°',
    route: 'Peruutus kulman ympäri keskeytyi',
    routeTip: 'Peruuta molempien keltaisten viivojen yli kartioiden välistä. Voit pysähtyä kesken käännöksen.',
    bay: 'Peruutus ruutuun jäi kesken',
    bayTip: 'Peruuta koko auto sinisen ruudun sisään ennen kuin valitset P.',
    alignment: 'Auto ei ollut suorassa ruudussa',
    alignmentTip: 'Oikaise ohjaus ennen toista keltaista viivaa ja peruuta ruudun pitkien sivujen suuntaisesti.',
    summary: course.scenarios.reverseCorner.summary,
  },
  sv: {
    approach: (m:number) => `Backa långsamt rakt bakåt. ${m} m till hörnet.`,
    bend: 'Följ konerna och håll uppsikt över bilens främre hörn.',
    stop: 'Stanna i den blå rutan innan du väljer P.',
    parked: 'Bilen står rakt i den blå rutan.',
    retry: 'Försök igen',
    halfway: 'Halvvägs i svängen · 45°',
    route: 'Backningen runt hörnet avbröts',
    routeTip: 'Backa över båda gula linjerna mellan konerna. Du kan stanna i svängen.',
    bay: 'Backningen in i rutan blev inte klar',
    bayTip: 'Backa in hela bilen i den blå rutan innan du väljer P.',
    alignment: 'Bilen stod inte rakt i rutan',
    alignmentTip: 'Räta upp hjulen före den andra gula linjen och backa parallellt med rutans långsidor.',
    summary: 'Du kontrollerade utrymmet bakom bilen, backade åt höger runt hörnet och parkerade i den blå rutan.',
  },
  en: {
    approach: (m:number) => `Reverse slowly in a straight line. ${m} m to the corner.`,
    bend: 'Follow the cones and watch the front corner of the car.',
    stop: 'Stop in the blue bay before selecting P.',
    parked: 'The car is straight and fully inside the blue bay.',
    retry: 'Try again',
    halfway: 'Halfway through the turn · 45°',
    route: 'Reverse turn interrupted',
    routeTip: 'Reverse across both yellow lines between the cones. You can stop during the turn.',
    bay: 'Reverse parking incomplete',
    bayTip: 'Reverse the whole car into the blue bay before selecting P.',
    alignment: 'Car parked at an angle',
    alignmentTip: 'Straighten the wheels before the second yellow line and reverse parallel to the long sides of the bay.',
    summary: 'You checked behind you, reversed around the corner to the right and parked in the blue bay.',
  },
}

export function reverseCornerFailure(state:{gatesPassed:number,reverseEntry:boolean}, language:LessonLanguage) {
  const copy = reverseCornerText[language]
  if (state.gatesPassed < 2) return {title:copy.route, tip:copy.routeTip}
  if (!state.reverseEntry) return {title:copy.bay, tip:copy.bayTip}
  return {title:copy.alignment, tip:copy.alignmentTip}
}

export const handlingText={
  fi:{
    cyclist:'Ohittava pyöräilijä', exitTitle:'Autosta poistuminen',
    wait:'Odota ja katso uudelleen', doorClosed:'Pidä ovi kiinni pyöräilijän ohituksen ajan.',
    check:(mirror:string,shoulder:string)=>'Vasen sivupeili ('+mirror+') ja vasen katve ('+shoulder+').',
    brake:'Kytke seisontajarru', secured:'Seisontajarru kytketty', engine:'Sammuta moottori', off:'Moottori sammutettu',
    open:'Avaa kuljettajan ovi', leave:'Nouse autosta ja sulje ovi', left:'Poistuit autosta ja suljit oven.',
    approaching:'Vasemmassa peilissä lähestyy pyöräilijä.', clearMirror:'Vasemmassa peilissä ei näy lähestyjää.',
    alongside:'Pyöräilijä on oven vieressä.', clearShoulder:'Oven vieressä ei näy liikkujaa.', passed:'Pyöräilijä ohitti oven',
    controls:'Havainnot ja auton käsittely', inspection:'Lähtötarkastuksen vaiheet', finished:'Tarkastus päätetty',
    reset:'Tarkista peilit uudelleen', gear:(gear:string)=>gear+' valittu', forward:'Liikkeellelähtö', reverse:'Peruutus alkoi',
    repeatChecks:'Tarkista peili ja katve uudelleen',bothMissed:'Molemmat tarkistukset puuttuivat',
    braking:'Jarrutus alkoi', stop:'Auto pysähtyi', gate:(n:number)=>'Portti '+n+' läpäisty',
    yellow:'Pysähdys keltaiseen ruutuun', blue:'Auto kokonaan sinisessä ruudussa', target:'Pysähdys tavoiteruutuun',
    parked:'Pysäköinti onnistui', incomplete:'Harjoitus jäi kesken',
    combined:course.scenarios.combined.summary,
    contact:'Tarkista uusinnasta auton asento. Kokeile samaa kohtaa pienemmällä nopeudella.',
  },
  sv:{
    cyclist:'Passerande cyklist', exitTitle:'Stiga ur bilen',
    wait:'Vänta och titta igen', doorClosed:'Håll dörren stängd medan cyklisten passerar.',
    check:(mirror:string,shoulder:string)=>'Vänster sidospegel ('+mirror+') och döda vinkeln till vänster ('+shoulder+').',
    brake:'Dra åt parkeringsbromsen', secured:'Parkeringsbromsen åtdragen', engine:'Stäng av motorn', off:'Motorn avstängd',
    open:'Öppna förardörren', leave:'Stig ur och stäng dörren', left:'Du steg ur och stängde dörren.',
    approaching:'I vänster spegel ser du en cyklist närma sig.', clearMirror:'Ingen närmar sig i vänster spegel.',
    alongside:'Cyklisten är intill dörren.', clearShoulder:'Ingen trafik syns intill dörren.', passed:'Cyklisten passerade dörren',
    controls:'Observationer och fordonsmanövrering', inspection:'Kontroller före start', finished:'Kontrollen avslutad',
    reset:'Kontrollera speglarna igen', gear:(gear:string)=>gear+' valt', forward:'Start från stillastående', reverse:'Backningen började',
    repeatChecks:'Kontrollera spegeln och döda vinkeln igen',bothMissed:'Båda kontrollerna saknades',
    braking:'Inbromsningen började', stop:'Bilen stannade', gate:(n:number)=>'Port '+n+' passerad',
    yellow:'Stopp i den gula rutan', blue:'Hela bilen i den blå rutan', target:'Stopp i målrutan',
    parked:'Parkeringen lyckades', incomplete:'Övningen avbröts',
    combined:'Du stannade i den gula rutan, backade in i den blå och valde P.',
    contact:'Granska bilens läge i reprisen. Försök igen med lägre fart.',
  },
  en:{
    cyclist:'Passing cyclist', exitTitle:'Getting out of the car',
    wait:'Wait and check again', doorClosed:'Keep the door closed while the cyclist passes.',
    check:(mirror:string,shoulder:string)=>'Left side mirror ('+mirror+') and left blind spot ('+shoulder+').',
    brake:'Apply parking brake', secured:'Parking brake applied', engine:'Switch off engine', off:'Engine off',
    open:'Open driver’s door', leave:'Get out and close the door', left:'You got out and closed the door.',
    approaching:'A cyclist is approaching in the left mirror.', clearMirror:'No one is approaching in the left mirror.',
    alongside:'The cyclist is beside the door.', clearShoulder:'No traffic is visible beside the door.', passed:'Cyclist passed the door',
    controls:'Observations and vehicle handling', inspection:'Pre-drive checks', finished:'Inspection finished',
    reset:'Check the mirrors again', gear:(gear:string)=>gear+' selected', forward:'Moved off', reverse:'Reversing started',
    repeatChecks:'Check the mirror and blind spot again',bothMissed:'Both checks missed',
    braking:'Braking started', stop:'Car stopped', gate:(n:number)=>'Passed gate '+n,
    yellow:'Stopped in the yellow bay', blue:'Whole car inside the blue bay', target:'Stopped in the target bay',
    parked:'Parking completed', incomplete:'Exercise incomplete',
    combined:'You stopped in the yellow bay, reversed into the blue bay and selected P.',
    contact:'Check the car’s position in the replay. Try the same part again at a lower speed.',
  },
}
