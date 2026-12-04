import type { TheoryQuestion } from './theory'

const cold = 'koivula-pedestrian-cold-start'
const fog = 'koivula-pedestrian-fog'
const sun = 'koivula-pedestrian-low-sun'

export const visibilityCrossingQuestions: TheoryQuestion[] = [
  {
    id:'riski-huuruinen-lahto', kind:'risk', scene:{clip:'koivukatu-huuruinen-lahto',
      description:'Puhallus käynnistyy auton seistessä. Nopeusmittari nousee nollasta lasien ollessa vielä huurussa. Kuljettaja pysähtyy ja tien reunat tulevat vähitellen näkyviin.'},
    translations:{
      sv:{prompt:'Vad visar att föraren valde ett riskfyllt ögonblick att köra iväg?',
        description:'Fläkten startar medan bilen står stilla. Hastighetsmätaren stiger från noll fast rutorna ännu är immiga. Föraren stannar och vägkanterna blir gradvis synliga.',
        choices:['Fläkten fortsätter gå efter att bilen stannat.', 'Bilen rör sig redan innan föraren ser tillräckligt bra framåt.', 'Hastighetsmätaren visar noll när fläkten startar.'],
        explanation:'Det tar tid för fläkten att få bort imman. Kontrollera medan bilen står stilla att du ser vägkanterna, övergångsstället och människorna där innan du kör iväg.'},
      en:{prompt:'What shows the danger in the timing of the departure?',
        description:'The blower starts while the car is stationary. The speedometer rises from zero while the windows are still misted. The driver stops, and the edges of the road gradually come into view.',
        choices:['The blower keeps running after the car stops.', 'The car is already moving before the driver can see well enough ahead.', 'The speedometer reads zero when the blower starts.'],
        explanation:'The blower needs time to clear the glass. While stationary, check that you can see the edges of the road, the crossing and the people there before setting off.'},
    },
    prompt:'Mistä tunnistat lähdön ajoitukseen liittyvän vaaran?',
    choices:['Puhallus jatkuu vielä auton pysähdyttyä.','Auto liikkuu jo ennen kuin kuljettaja näkee riittävästi eteen.','Nopeusmittari näyttää nollaa puhalluksen alkaessa.'], correct:1,
    explanation:'Puhallus tarvitsee tässä aikaa. Varmista paikallaan, että pystyt havaitsemaan tien reunat, suojatien ja siellä liikkuvat ihmiset ennen lähtöä.', section:'5 §',
  },
  {
    id:'riski-sumu-ajolinjalla', kind:'risk', scene:{clip:'koivukatu-sumu-ajolinjalla',
      description:'Etusumuvalot valaisevat asfalttia. Kävelijä siirtyy oikealta suojatielle auton eteen. Nopeus alkaa laskea, mutta auto osuu kävelijään.'},
    translations:{
      sv:{prompt:'Varför blir den gående påkörd trots att de främre dimljusen är på och föraren bromsar?',
        description:'De främre dimljusen lyser upp asfalten. En gående kommer från höger ut på övergångsstället framför bilen. Farten börjar sjunka men bilen kör på personen.',
        choices:['Den gående ändrar plötsligt riktning.', 'De främre dimljusen förlänger bilens bromssträcka.', 'Farten fram mot övergångsstället och den sena inbromsningen lämnar för kort sträcka att stanna på.'],
        explanation:'Ljuset gör det lättare att se vägen närmast bilen. Anpassa farten till sikten redan när du närmar dig så att du vid behov kan stanna före övergångsstället.'},
      en:{prompt:'Why is the pedestrian struck even though the front fog lights are on and the driver brakes?',
        description:'The front fog lights illuminate the asphalt. A pedestrian steps onto the crossing from the right in front of the car. The speed starts to fall, but the car strikes the pedestrian.',
        choices:['The pedestrian suddenly changes direction.', 'Front fog lights increase the car’s braking distance.', 'The approach speed and late braking leave too little distance to stop.'],
        explanation:'The lights help illuminate the road close to the car. Adjust your approach speed to visibility so you can stop before the crossing if necessary.'},
    },
    prompt:'Miksi jalankulkijaan osutaan, vaikka etusumuvalot ovat päällä ja kuljettaja jarruttaa?',
    choices:['Jalankulkija vaihtaa äkisti suuntaa.','Etusumuvalot pidentävät auton jarrutusmatkaa.','Lähestymisnopeus ja myöhäinen jarrutus jättävät liian vähän pysähtymismatkaa.'], correct:2,
    explanation:'Valot auttavat erottamaan tien lähialuetta. Nopeus pitää sovittaa näkyvyyteen jo lähestyttäessä, jotta auton voi tarvittaessa pysäyttää ennen suojatietä.', section:'5 ja 27 §',
  },
  {
    id:'riski-vastavalo-keskiviiva', kind:'risk', scene:{clip:'koivukatu-vastavalo-keskiviiva',
      description:'Auto pysähtyy ennen auringon valaisemaa suojatietä. Kävelijä ylittää oman kaistan ja jatkaa vastaantulevien puolelle. Auto lähtee sen jälkeen liikkeelle.'},
    translations:{
      sv:{prompt:'Vad kan föraren utläsa av den gåendes rörelse medan bilen väntar?',
        description:'Bilen stannar före ett solbelyst övergångsställe. En gående korsar bilens körfält och fortsätter över på den mötande trafikens sida. Därefter kör bilen iväg.',
        choices:['Den gående lämnar bilens färdväg och fortsätter över vägen.', 'Den gående tänker vänta mitt på körbanan tills bilen kör.', 'Solen skymmer inte längre sikten mot övergångsställets kanter.'],
        explanation:'Den gåendes position förändras men bländningen kvarstår. Kontrollera övergångsstället och dess kanter och fortsätt bara om de som korsar vägen kan gå obehindrat.'},
      en:{prompt:'What does the pedestrian’s movement tell the driver while waiting?',
        description:'The car stops before a sunlit crossing. A pedestrian crosses the driver’s lane and continues onto the oncoming side. The car then moves off.',
        choices:['The pedestrian is leaving the car’s path and continuing across.', 'The pedestrian will wait in the middle of the road for the car to move off.', 'Sun glare no longer limits the view of the edges of the crossing.'],
        explanation:'The pedestrian’s position changes but the glare remains. Check the crossing and its edges and proceed only if people can cross unhindered.'},
    },
    prompt:'Mitä jalankulkijan liike kertoo kuljettajalle odotuksen aikana?',
    choices:['Kävelijä poistuu oman auton ajolinjalta ja jatkaa ylitystään.','Kävelijä jää odottamaan auton lähtöä ajoradan keskelle.','Aurinko ei enää haittaa näkyvyyttä suojatien reunoille.'], correct:0,
    explanation:'Kävelijän paikka muuttuu, mutta häikäisy jatkuu. Tarkista suojatie ja sen reunat ja jatka vain, jos ylittäjät saavat kulkea esteettä.', section:'27 §',
  },
  {
    id:'kuva-huuru-puhallus', kind:'picture', scene:{scenarioId:cold,description:'Nopeusmittari näyttää nollaa ja huurteenpoisto on päällä. Tien edessä näkyy vaaleaa huurua, ja puut erottuvat vain hämärästi.'},
    prompt:'Riittääkö huurteenpoiston merkkivalo yksin osoittamaan, että kuvassa voi lähteä ajoon?', correct:1,
    explanation:'Merkkivalo kertoo puhalluksen toiminnasta. Odota, että lasin läpi näkee tien ja muut tielläliikkujat.', section:'5 §',
  },
  {
    id:'kuva-huuru-liikkeella', kind:'picture', scene:{scenarioId:cold,description:'Mittarissa näkyy 4 km/h. Näytössä lukee ”Lasit huurussa”, ja edessä erottuu vain osa tien oikeasta reunasta.'},
    prompt:'Onko tässä syytä keskeyttää liikkeellelähtö ja jatkaa lasien puhdistamista paikallaan?', correct:0,
    explanation:'Auto on jo liikkeessä ja näkyvyys eteen on heikko. Pysäytä auto hallitusti ja varmista riittävä näkyvyys ennen lähtöä.', section:'5 §',
  },
  {
    id:'kuva-huuru-odotus', kind:'picture', scene:{scenarioId:cold,description:'Auto seisoo ja puhallus jatkuu. Ajoradan reunat ja suojatietä ylittävä hahmo näkyvät nyt tuulilasin läpi.'},
    prompt:'Pitääkö edessä näkyvän jalankulkijan eteneminen tarkistaa, vaikka näkymä lasin läpi on jo parantunut?', correct:0,
    explanation:'Näkyvyyden paraneminen auttaa havaitsemaan kävelijän. Seuraa, mihin hän on etenemässä, ja anna hänen ylittää esteettä.', section:'27 §',
  },
  {
    id:'kuva-sumu-valot', kind:'picture', scene:{scenarioId:fog,description:'Etusumuvalot valaisevat auton edessä olevaa asfalttia. Suojatien oikeassa reunassa näkyy kävelijä. Nopeus on 31 km/h ja rajoitus 30 km/h.'},
    prompt:'Riittäisikö tässä pelkkä nopeuden pudottaminen mittarin lukemasta nopeusrajoituksen tasolle?', correct:1,
    explanation:'Rajoitus kertoo enimmäisnopeuden. Sumu ja oikealta lähestyvä jalankulkija edellyttävät nopeutta, josta ehdit pysähtyä ennen suojatietä.', section:'5 ja 27 §',
  },
  {
    id:'kuva-sumu-ajolinjalla', kind:'picture', scene:{scenarioId:fog,description:'Jalankulkija kävelee suojatien raidoilla oikealta vasemmalle. Etusumuvalot ovat päällä, ja mittarissa näkyy 33 km/h.'},
    prompt:'Voiko kuljettaja tässä olettaa jalankulkijan pysähtyvän ja jättävän autolle vapaan ajolinjan?', correct:1,
    explanation:'Jalankulkija on jo suojatiellä. Hänelle on annettava esteetön kulku. Tilanteeseen olisi pitänyt varautua hidastamalla aiemmin.', section:'27 §',
  },
  {
    id:'kuva-vastavalo-lahestyminen', kind:'picture', scene:{scenarioId:sun,description:'Matala aurinko paistaa edestä. Jalankulkija erottuu heikosti suojatien oikeassa päässä. Mittarissa näkyy 32 km/h.'},
    prompt:'Onko kuvan vastavalo syy hidastaa jo ennen kuin jalankulkijan kulkusuunta erottuu tarkasti?', correct:0,
    explanation:'Häikäisy lyhentää matkaa, jolta kävelijän liikkeen voi erottaa. Jätä itsellesi aikaa pysähtyä ennen suojatietä.', section:'5 ja 27 §',
  },
  {
    id:'kuva-vastavalo-odotus', kind:'picture', scene:{scenarioId:sun,description:'Mittarissa näkyy 0 km/h. Kävelijän hahmo on suojatiellä suoraan pysähtyneen auton edessä, matala aurinko taustallaan.'},
    prompt:'Onko ajolinja kuvassa jo vapaa liikkeellelähtöön?', correct:1,
    explanation:'Kävelijä ylittää parhaillaan oman autosi ajolinjaa. Odota niin, että hän voi jatkaa keskeyttämättä ylitystään.', section:'27 §',
  },
  {
    id:'kuva-vastavalo-keskikohta', kind:'picture', scene:{scenarioId:sun,description:'Jalankulkija on ylittänyt ajoradan keskikohdan oikealta vasemmalle. Auto seisoo edelleen ja aurinko paistaa suojatien takaa.'},
    prompt:'Pitääkö ennen lähtöä tarkistaa myös vastavaloon jäävä suojatien oikea reuna?', correct:0,
    explanation:'Seuraava kävelijä voi lähestyä samasta suunnasta. Tarkista molemmat reunat, jotta voit antaa myös hänelle esteettömän kulun.', section:'27 §',
  },
]
