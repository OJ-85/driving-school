import type { CourseVariant } from './course-scenarios'
import course from './practice-course.json'

export function isHandlingPractice(variant:CourseVariant) {
  return variant==='combined' || variant==='inspection' || variant==='exit' || variant==='stop' || variant==='steering' || variant==='reverse'
}

export const handlingText={
  fi:{
    cyclist:'Ohittava pyöräilijä', exitTitle:'Autosta poistuminen',
    check:(mirror:string,shoulder:string)=>'Vasen sivupeili ('+mirror+') ja vasen katve ('+shoulder+').',
    brake:'Kytke seisontajarru', secured:'Seisontajarru kytketty', engine:'Sammuta moottori', off:'Moottori sammutettu',
    open:'Avaa kuljettajan ovi', leave:'Nouse autosta ja sulje ovi', left:'Poistuit autosta ja suljit oven.',
    approaching:'Vasemmassa peilissä lähestyy pyöräilijä.', clearMirror:'Vasemmassa peilissä ei näy lähestyjää.',
    alongside:'Pyöräilijä on oven vieressä.', clearShoulder:'Oven vieressä ei näy liikkujaa.', passed:'Pyöräilijä ohitti oven',
    controls:'Havainnot ja auton käsittely', inspection:'Lähtötarkastuksen vaiheet', finished:'Tarkastus päätetty',
    reset:'Tarkista peilit uudelleen', gear:(gear:string)=>gear+' valittu', forward:'Liikkeellelähtö', reverse:'Peruutus alkoi',
    bothMissed:'Molemmat tarkistukset puuttuivat',
    braking:'Jarrutus alkoi', stop:'Auto pysähtyi', gate:(n:number)=>'Portti '+n+' läpäisty',
    yellow:'Pysähdys keltaiseen ruutuun', blue:'Auto kokonaan sinisessä ruudussa', target:'Pysähdys tavoiteruutuun',
    parked:'Pysäköinti onnistui', incomplete:'Harjoitus jäi kesken',
    combined:course.scenarios.combined.summary,
    contact:'Tarkista uusinnasta auton asento. Kokeile samaa kohtaa pienemmällä nopeudella.',
  },
  sv:{
    cyclist:'Passerande cyklist', exitTitle:'Stiga ur bilen',
    check:(mirror:string,shoulder:string)=>'Vänster sidospegel ('+mirror+') och döda vinkeln till vänster ('+shoulder+').',
    brake:'Dra åt parkeringsbromsen', secured:'Parkeringsbromsen åtdragen', engine:'Stäng av motorn', off:'Motorn avstängd',
    open:'Öppna förardörren', leave:'Stig ur och stäng dörren', left:'Du steg ur och stängde dörren.',
    approaching:'I vänster spegel ser du en cyklist närma sig.', clearMirror:'Ingen närmar sig i vänster spegel.',
    alongside:'Cyklisten är intill dörren.', clearShoulder:'Ingen trafik syns intill dörren.', passed:'Cyklisten passerade dörren',
    controls:'Observationer och fordonsmanövrering', inspection:'Kontroller före start', finished:'Kontrollen avslutad',
    reset:'Kontrollera speglarna igen', gear:(gear:string)=>gear+' valt', forward:'Start från stillastående', reverse:'Backningen började',
    bothMissed:'Båda kontrollerna saknades',
    braking:'Inbromsningen började', stop:'Bilen stannade', gate:(n:number)=>'Port '+n+' passerad',
    yellow:'Stopp i den gula rutan', blue:'Hela bilen i den blå rutan', target:'Stopp i målrutan',
    parked:'Parkeringen lyckades', incomplete:'Övningen avbröts',
    combined:'Du stannade i den gula rutan, backade in i den blå och valde P.',
    contact:'Granska bilens läge i reprisen. Försök igen med lägre fart.',
  },
  en:{
    cyclist:'Passing cyclist', exitTitle:'Getting out of the car',
    check:(mirror:string,shoulder:string)=>'Left side mirror ('+mirror+') and left blind spot ('+shoulder+').',
    brake:'Apply parking brake', secured:'Parking brake applied', engine:'Switch off engine', off:'Engine off',
    open:'Open driver’s door', leave:'Get out and close the door', left:'You got out and closed the door.',
    approaching:'A cyclist is approaching in the left mirror.', clearMirror:'No one is approaching in the left mirror.',
    alongside:'The cyclist is beside the door.', clearShoulder:'No traffic is visible beside the door.', passed:'Cyclist passed the door',
    controls:'Observations and vehicle handling', inspection:'Pre-drive checks', finished:'Inspection finished',
    reset:'Check the mirrors again', gear:(gear:string)=>gear+' selected', forward:'Moved off', reverse:'Reversing started',
    bothMissed:'Both checks missed',
    braking:'Braking started', stop:'Car stopped', gate:(n:number)=>'Passed gate '+n,
    yellow:'Stopped in the yellow bay', blue:'Whole car inside the blue bay', target:'Stopped in the target bay',
    parked:'Parking completed', incomplete:'Exercise incomplete',
    combined:'You stopped in the yellow bay, reversed into the blue bay and selected P.',
    contact:'Check the car’s position in the replay. Try the same part again at a lower speed.',
  },
}
