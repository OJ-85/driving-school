import type {LessonLanguage} from './lesson-translations'

export const junctionReplayText = {
  fi:{
    scan:{
      left:'Vasen sivukatu jäi tarkistamatta ennen risteykseen ajoa.',
      right:'Oikea sivukatu jäi tarkistamatta ennen risteykseen ajoa.',
      both:'Ajoit risteykseen tarkistamatta kumpaakaan sivukatua.',
      complete:'Tarkistit molemmat sivukadut ennen risteykseen ajoa.',
      late:'Myöhäinen katse',before:'ennen risteykseen ajoa',after:'risteykseen ajon jälkeen',entry:'risteykseen ajettaessa',
      lookLeft:'Tarkista vielä vasen sivukatu ennen ylitystä.',lookRight:'Tarkista vielä oikea sivukatu ennen ylitystä.',
    },
    traffic:{
      braking:(n:number,side:string)=>`${side} tullut auto ${n} joutui jarruttamaan.`,
      collision:(n:number,side:string)=>`Törmäsit ${side} tulleeseen autoon ${n}.`,
      nearMiss:(n:number,side:string)=>`Ohitit ${side} tulleen auton ${n} läheltä.`,
      compare:'Vertaa väliä siihen hetkeen, kun ajoit risteykseen.',
    },
    missedCheck:'Keltaisen auton keula ylitti risteyksen reunan ennen kuin kuljettaja tarkisti molemmat sivukadut. Katso vasemmalle ja oikealle jo lähestyessäsi.',
    forcedBrake:'Keltainen auto ajoi oikealta tulevan sinisen auton eteen. Sinisen auton kuljettaja joutui jarruttamaan. Odota, että oikealta tuleva pääsee ensin.',
    paths:'Näytä ajolinjat ylhäältä', checks:'Katseet ennen risteystä',
    left:'Vasen',right:'Oikea',missing:'Ei katsetta',emptyTitle:'Tarkista molemmat sivukadut',
    yieldTitle:'Väistä molemmista suunnista tulevia',stopTitle:'STOP · Pysähdy ja väistä risteävää liikennettä',
    obscured:'Näköeste',blockedCaption:'Lumivalli peitti näkymän',
    fence:{
      caption:'Aita peitti näkymän',look:'Katse aidan kohdalla',
      blocked:'Katse suuntautui vasemmalle, mutta aita peitti osan sivukadusta. Tarkista suunta uudelleen viivalla.',
      visible:'Tästä näet aidan ohi. Pysähdy viivalle ja tarkista molemmat suunnat.',
      checked:'Kuljettaja tarkisti vasemman sivukadun kohdasta, josta näki aidan ohi.',
      missed:'Vasen sivukatu jäi tarkistamatta aidan ohi. Pysähdy viivalle ja tarkista molemmat suunnat ennen ylitystä.',
    },
    moments:{
      blocked:'Katse lumivallin taakse',visible:'Näkymä vasemmalle avautui',stopped:'Pysähdys viivalla',missedStop:'Viivan ylitys pysähtymättä',
      entry:'Risteykseen ajo',passed:'Auto ohitti ajolinjan',braking:'Toinen auto jarrutti',collision:'Törmäys',nearMiss:'Läheltä piti'
    },
    phase:{
      stopApproach:'Pysäytä auto kokonaan pysäytysviivan kohdalle. Aita peittää osan vasemmasta sivukadusta. Tarkista molemmat suunnat.',
      yieldApproach:'Kärkikolmio koskee molempia suuntia. Katso vasemmalle ja oikealle ja valitse väli, jossa muut voivat jatkaa esteettä.',
      winterApproach:'Lumivalli peittää vasemman sivukadun. Etene hitaasti ja tarkista molemmat suunnat, kun näet vallin ohi.',
      blocked:'Kuljettaja katsoi vasemmalle, mutta lumivalli peitti sivukadun. Katso uudelleen, kun näet vallin ohi.',
      visible:'Tästä kohdasta näkee lumivallin ohi. Tarkista vasen sivukatu ennen risteykseen ajoa.',
      missedView:'Vasen sivukatu jäi tarkistamatta kohdasta, josta näki lumivallin ohi.',
      stopped:'Auto pysähtyi kokonaan viivan kohdalle. Tarkista vielä liikenne molemmista suunnista ennen ylitystä.',
      missedStop:'Auto ylitti pysäytysviivan pysähtymättä sen kohdalle. STOP edellyttää pysähdystä myös vapaassa risteyksessä.',
      signedClear:'Risteävä liikenne pääsi jatkamaan esteettä. Vertaa katseiden ajankohtia risteykseen ajoon.',
      leftBraking:'Vasemmalta tullut auto joutui jarruttamaan. Tarkista sen sijainti risteykseen ajon hetkellä.',
      rightBraking:'Oikealta tullut auto joutui jarruttamaan. Tarkista sen sijainti risteykseen ajon hetkellä.',
      signedCollision:'Autot törmäsivät. Palaa risteykseen ajoon ja tarkista, mistä suunnasta toinen auto lähestyi.',
      approach:'Katso vasemmalle ja oikealle jo lähestyessäsi. Anna oikealta tulevan auton mennä ensin.',
      entry:'Keltaisen auton keula ylitti risteyksen reunan. Vertaa katseiden ajankohtia tähän hetkeen.',
      passed:'Oikealta tullut auto ohitti ajolinjan. Tarkista vielä, tuleeko sen takana muita.',
      braking:'Keltainen auto ajoi sinisen eteen. Sinisen auton kuljettaja joutui jarruttamaan.',
      collision:'Autot törmäsivät. Keltaisen auton olisi pitänyt väistää oikealta tullutta autoa. Palaa risteykseen ajoon ja vertaa autojen sijainteja.',
      nearMiss:'Autot ohittivat toisensa läheltä. Vertaa ajolinjoja juuri ennen tätä hetkeä.',
      clear:'Oikealta tullut liikenne pääsi jatkamaan esteettä.',
      empty:'Risteys oli vapaa. Tarkista alta, mihin kuljettaja katsoi ennen ylitystä.',
      emptyApproach:'Katso vasemmalle ja oikealle ennen risteykseen ajoa, vaikka et vielä näkisi muita.',
    },
  },
  sv:{
    scan:{
      left:'Du körde in i korsningen utan att kontrollera sidogatan till vänster.',
      right:'Du körde in i korsningen utan att kontrollera sidogatan till höger.',
      both:'Du körde in i korsningen utan att kontrollera någondera sidogatan.',
      complete:'Du kontrollerade båda sidogatorna innan du körde in i korsningen.',
      late:'Sen blick',before:'före infarten',after:'efter infarten',entry:'vid infarten',
      lookLeft:'Kontrollera också sidogatan till vänster innan du kör in.',lookRight:'Kontrollera också sidogatan till höger innan du kör in.',
    },
    traffic:{
      braking:(n:number,side:string)=>`Bil ${n} ${side} fick bromsa.`,
      collision:(n:number,side:string)=>`Du kolliderade med bil ${n} ${side}.`,
      nearMiss:(n:number,side:string)=>`Du passerade nära bil ${n} ${side}.`,
      compare:'Jämför avståndet med när du körde in i korsningen.',
    },
    missedCheck:'Den gula bilens front passerade korsningens kant innan föraren kontrollerat båda sidogatorna. Se åt vänster och höger redan på väg mot korsningen.',
    forcedBrake:'Den gula bilen körde ut framför den blå bilen från höger. Föraren av den blå bilen var tvungen att bromsa. Låt bilen från höger köra först.',
    paths:'Visa körlinjer ovanifrån',checks:'Blickar före korsningen',
    left:'Vänster',right:'Höger',missing:'Ingen blick',emptyTitle:'Kontrollera båda sidogatorna',
    yieldTitle:'Väj för trafik från båda hållen',stopTitle:'STOP · Stanna och väj för trafik från båda hållen',
    obscured:'Skymd sikt',blockedCaption:'Snövallen skymde sikten',
    fence:{
      caption:'Staketet skymde sikten',look:'Blick vid staketet',
      blocked:'Föraren såg åt vänster, men staketet skymde en del av sidogatan. Titta igen vid stopplinjen.',
      visible:'Här ser du förbi staketet. Stanna vid linjen och kontrollera båda hållen.',
      checked:'Föraren kontrollerade sidogatan till vänster från en plats med fri sikt förbi staketet.',
      missed:'Sidogatan till vänster kontrollerades inte med fri sikt förbi staketet. Stanna vid linjen och kontrollera båda hållen.',
    },
    moments:{
      blocked:'Blick mot snövallen',visible:'Fri sikt åt vänster',stopped:'Stopp vid linjen',missedStop:'Linjen passerades utan stopp',
      entry:'Infart i korsningen',passed:'Bilen passerade körlinjen',braking:'Den andra bilen bromsade',collision:'Kollision',nearMiss:'Nära ögat'
    },
    phase:{
      stopApproach:'Stanna helt vid stopplinjen. Staketet skymmer en del av sidogatan till vänster. Kontrollera båda hållen.',
      yieldApproach:'Väjningsplikten gäller åt båda hållen. Se åt vänster och höger och välj en lucka där andra kan fortsätta obehindrat.',
      winterApproach:'Snövallen skymmer sidogatan till vänster. Kör långsamt fram och kontrollera båda hållen när du ser förbi vallen.',
      blocked:'Föraren såg åt vänster men snövallen skymde sidogatan. Se åt vänster igen när du ser förbi vallen.',
      visible:'Här ser du förbi snövallen. Kontrollera sidogatan till vänster innan du kör in i korsningen.',
      missedView:'Föraren kontrollerade inte sidogatan till vänster från en plats med fri sikt förbi snövallen.',
      stopped:'Bilen stannade helt vid linjen. Kontrollera ännu trafiken från båda hållen innan du korsar vägen.',
      missedStop:'Bilen passerade stopplinjen utan att stanna där. Vid STOP ska du stanna även om korsningen är fri.',
      signedClear:'Den korsande trafiken kunde fortsätta obehindrat. Jämför blickarna med infarten i korsningen.',
      leftBraking:'Bilen från vänster var tvungen att bromsa. Se var den var vid infarten i korsningen.',
      rightBraking:'Bilen från höger var tvungen att bromsa. Se var den var vid infarten i korsningen.',
      signedCollision:'Bilarna kolliderade. Gå tillbaka till infarten och se från vilket håll den andra bilen kom.',
      approach:'Se åt vänster och höger redan på väg mot korsningen. Låt bilen från höger köra först.',
      entry:'Den gula bilens front passerade korsningens kant. Jämför tidpunkterna för blickarna med detta ögonblick.',
      passed:'Bilen från höger har passerat körlinjen. Kontrollera om fler bilar följer efter.',
      braking:'Den gula bilen körde ut framför den blå. Föraren av den blå bilen var tvungen att bromsa.',
      collision:'Bilarna kolliderade. Den gula bilen borde ha väjt för bilen från höger. Gå tillbaka till infarten och jämför bilarnas positioner.',
      nearMiss:'Bilarna passerade nära varandra. Jämför körlinjerna strax före detta ögonblick.',
      clear:'Trafiken från höger kunde fortsätta obehindrat.',
      empty:'Korsningen var fri. Se nedan åt vilka håll föraren tittade före korsningen.',
      emptyApproach:'Se åt vänster och höger före korsningen även om du ännu inte ser någon annan.',
    },
  },
  en:{
    scan:{
      left:'You entered the junction without checking the left side street.',
      right:'You entered the junction without checking the right side street.',
      both:'You entered the junction without checking either side street.',
      complete:'You checked both side streets before entering the junction.',
      late:'Late look',before:'before entry',after:'after entry',entry:'at entry',
      lookLeft:'Check the left side street too before entering.',lookRight:'Check the right side street too before entering.',
    },
    traffic:{
      braking:(n:number,side:string)=>`Car ${n} ${side} had to brake.`,
      collision:(n:number,side:string)=>`You collided with car ${n} ${side}.`,
      nearMiss:(n:number,side:string)=>`You passed close to car ${n} ${side}.`,
      compare:'Compare the gap with the one at junction entry.',
    },
    missedCheck:'The yellow car entered the junction before the driver checked both side streets. Look left and right on the approach.',
    forcedBrake:'The yellow car pulled out in front of the blue car from the right. The other driver had to brake. Let the car from the right go first.',
    paths:'Show paths in overhead view',checks:'Side checks before entry',
    left:'Left',right:'Right',missing:'No check',emptyTitle:'Check both side streets',
    yieldTitle:'Give way to traffic from both sides',stopTitle:'STOP · Stop and give way to both sides',
    obscured:'View blocked',blockedCaption:'Snowbank blocked the view',
    fence:{
      caption:'Fence blocked the view',look:'Look towards the fence',
      blocked:'The driver looked left while the fence still hid part of the side street. Look again at the stop line.',
      visible:'You can see past the fence here. Stop at the line and check both ways.',
      checked:'The driver checked the left side street from a position with a view past the fence.',
      missed:'The driver did not check left with a view past the fence. Stop at the line and check both ways before crossing.',
    },
    moments:{
      blocked:'Look towards snowbank',visible:'Left view opened',stopped:'Stopped at the line',missedStop:'Crossed line without stopping',
      entry:'Junction entry',passed:'Car cleared the path',braking:'Other car braked',collision:'Collision',nearMiss:'Near miss'
    },
    phase:{
      stopApproach:'Stop completely at the line. The fence hides part of the street on the left. Check both directions.',
      yieldApproach:'The give way sign applies to both directions. Look left and right and choose a gap that lets other traffic continue unhindered.',
      winterApproach:'The snowbank hides the street on the left. Move forward slowly and check both directions when you can see past it.',
      blocked:'The driver looked left, but the snowbank hid the side street. Look again when you can see past it.',
      visible:'The driver can now see past the snowbank. Check the street on the left before entering the junction.',
      missedView:'The driver did not check the street on the left from a point with a clear view past the snowbank.',
      stopped:'The car came to a complete stop at the line. Check traffic from both sides before crossing.',
      missedStop:'The car crossed the stop line without stopping there. A STOP sign requires a full stop even when the junction is clear.',
      signedClear:'Crossing traffic continued unhindered. Compare the side checks with the moment of entry.',
      leftBraking:'The car from the left had to brake. Go back to junction entry to see where it was.',
      rightBraking:'The car from the right had to brake. Go back to junction entry to see where it was.',
      signedCollision:'The cars collided. Go back to junction entry to see which direction the other car came from.',
      approach:'Look left and right on the approach. Let the car from the right go first.',
      entry:'The front of the yellow car entered the junction. Compare this moment with the side checks.',
      passed:'The car from the right has crossed your path. Check for another car behind it.',
      braking:'The yellow car pulled out in front of the blue car. The other driver had to brake.',
      collision:'The cars collided. The yellow car should have given way to the car from the right. Go back to junction entry and compare their positions.',
      nearMiss:'The cars passed close together. Compare their paths just before this moment.',
      clear:'Traffic from the right continued unhindered.',
      empty:'The junction was clear. See which way the driver looked before crossing.',
      emptyApproach:'Look left and right before entering, even if you cannot see any traffic yet.',
    },
  },
}

export function winterScanSummary(language:LessonLanguage,checks:{sawLeft:boolean,sawRight:boolean}) {
  if(checks.sawLeft) return emptyScanSummary(language,checks)
  const copy=junctionReplayText[language]
  return checks.sawRight ? copy.phase.missedView : copy.phase.missedView+' '+copy.scan.right
}

export function emptyScanSummary(language:LessonLanguage,{sawLeft,sawRight}:{sawLeft:boolean,sawRight:boolean}) {
  const text=junctionReplayText[language].scan
  if(sawLeft && sawRight) return text.complete
  return sawLeft ? text.right : sawRight ? text.left : text.both
}
