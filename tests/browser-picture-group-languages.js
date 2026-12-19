// Verify a set of localized pictures through the production exam and review interfaces.
async root => {
  const ctx = await root.context().browser().newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), field = id => page.locator('#'+id)
    const batch = await root.evaluate(() => new URL(location.href).searchParams.get('pictureBatch')) ?? 'side-observations'
    const groups = {
      'side-observations':{
        ids:[
          'kuva-tasku-peili','kuva-tasku-katve','kuva-tasku-sulkeutuva','kuva-ovi-varmistus',
          'kuva-ovi-peili','kuva-ovi-rinnalla','kuva-ovi-ohittanut','kuva-kiihdytyskaista-sivuikkuna',
          'kuva-kiihdytyskaista-jaljessa','kuva-kesaliittyma-peili','kuva-kesaliittyma-katve','kuva-kesaliittyma-ajolinja',
        ],
        review:{id:'kuva-ovi-rinnalla',prompt:'Does the cyclist still need',en:'Let the whole bicycle pass.',
          sv:'Låt hela cykeln passera.',drive:'course-safe-exit'},
      },
      'rural-junctions':{
        ids:[
          'kuva-harjuntie-vasemmalta','kuva-harjuntie-sivutien-suu','kuva-harjuntie-oma-kaista',
          'kuva-harjuntie-ensimmainen','kuva-harjuntie-oikealta','kuva-harjuntie-pieni-vali',
          'kuva-koivula-rural-right-75','kuva-koivula-rural-left-80',
        ],
        review:{id:'kuva-harjuntie-pieni-vali',prompt:'Should the driver have let the reddish-brown car',
          en:'The reddish-brown car has to brake',sv:'Den rödbruna bilen måste bromsa',drive:'koivula-rural-left'},
      },
      'rural-tour':{
        ids:['curve-entry','meeting-ahead','meeting-close','meeting-past','right-bend','left-bend','village-ahead',
          'village-sign','inside-village','village-50','after-50','village-exit','open-road'].map(view=>'kuva-maantiekierros-'+view),
        references:{
          'kuva-maantiekierros-meeting-close':'kuva-maantiekierros-meeting-ahead',
          'kuva-maantiekierros-meeting-past':'kuva-maantiekierros-meeting-close',
          'kuva-maantiekierros-village-sign':'kuva-maantiekierros-village-ahead',
          'kuva-maantiekierros-inside-village':'kuva-maantiekierros-village-sign',
          'kuva-maantiekierros-after-50':'kuva-maantiekierros-inside-village',
          'kuva-maantiekierros-open-road':'kuva-maantiekierros-village-exit',
        },
        review:{id:'kuva-maantiekierros-village-sign',prompt:'Has the driver already slowed',
          en:'The earlier speed was 77 km/h.',sv:'Tidigare var farten 77 km/h.',drive:'koivula-rural-tour'},
      },
      'night-and-snow':{
        ids:[
          'kuva-piennar','kuva-koivula-pedestrian-snowfall-125',
          ...[54,286,370,545,604,667,862,942].map(tick => 'kuva-metsatie-night-meeting-'+tick),
          ...[48,113,184,257,398,576,747].map(tick => 'kuva-koivula-pedestrian-snowfall-'+tick),
        ],
        review:{id:'kuva-metsatie-night-meeting-286',prompt:'Must you switch to dipped headlights',
          en:'Switch to dipped headlights early enough',sv:'Växla till halvljus i tid',drive:'metsatie-night-meeting'},
      },
      parking:{
        ids:[
          ...[130,200].map(tick => 'kuva-koivula-stop-passenger-'+tick),
          ...[260,396].map(tick => 'kuva-koivula-park-shopping-'+tick),
          'kuva-koivula-parking-disc-330','kuva-koivula-parking-square-65',
          ...[302,399].map(tick => 'kuva-koivula-parking-crosswalk-'+tick),
          ...[225,323].map(tick => 'kuva-koivula-parking-junction-'+tick),
          ...[175,306,416].map(tick => 'kuva-koivula-parking-angled-'+tick),
          ...[5,89,246,404].map(tick => 'kuva-koivula-parking-parallel-'+tick),
        ],
        review:{id:'kuva-koivula-stop-passenger-200',prompt:'May you stop briefly beyond the sign',
          en:'Sign C38 prohibits parking.',sv:'C38 förbjuder parkering.',drive:'koivula-stop-passenger'},
      },
      motorway:{
        ids:[
          ...[90,220,366,395,560,990,1201,1350,1940,2130].map(tick => 'kuva-rantavayla-koivula-'+tick),
          ...[343,700,1136,1320,1450,1790].map(tick => 'kuva-rantavayla-kesa-120-'+tick),
          ...[40,620,936,1018,1770,2130,2230].map(tick => 'kuva-rantavayla-talvi-'+tick),
        ],
        review:{id:'kuva-rantavayla-talvi-936',prompt:'Can the roadside sign already show',
          en:'The new limit begins at the sign.',sv:'Den nya gränsen börjar vid märket.',drive:'rantavayla-talvi'},
      },
      signposted:{
        ids:[
          ...[620,1240,2280,2962,3052,3260].map(step => 'kuva-koivula-signposted-koskela-'+step),
          ...[665,2320,2908,2988,3180].map(step => 'kuva-koivula-signposted-rantala-'+step),
        ],
        review:{id:'kuva-koivula-signposted-koskela-620',prompt:'You are heading to Koskela.',
          en:'The arrow beside Koskela',sv:'Pilen vid Koskela',drive:'koivula-signposted-koskela'},
      },
      'shared-streets':{
        ids:[
          ...['merkki','reuna','ylitys','vasen'].map(view => 'kuva-pihlajapiha-'+view),
          ...['merkki','nopeus','edessa'].map(view => 'kuva-kauppakuja-'+view),
          ...['rajoitus','seuranta','pollarit','vali'].map(view => 'kuva-pyorakuja-'+view),
        ],
        review:{id:'kuva-pyorakuja-pollarit',prompt:'Should you leave room for the cyclist',
          en:'Give the cyclist room to choose their path.',sv:'Ge cyklisten utrymme att välja sin färdlinje.',drive:'koivula-bicycle-street'},
      },
      'traffic-decisions':{
        ids:[
          ...['vastakaista','keula-kaantyy','kaantyjan-kylki'].map(view => 'kuva-ennakointi-'+view),
          ...['este-omalla','keula-nakyy','vastaantulija-rinnalla'].map(view => 'kuva-pihlajakatu-'+view),
          ...['ensimmainen-ohittaa','sivulle','toinen-lahestyy'].map(view => 'kuva-lehmustie-'+view),
          ...['pysayta','vastaantulija','ohjaaja-sivussa'].map(view => 'kuva-siltatie-'+view),
          ...['ennen-valonvaihtoa','keltainen-viiva','viivan-taakse'].map(view => 'kuva-koivukatu-'+view),
          ...['left-turn','narrow-priority','narrow-yield','signals-red-120','signals-amber-110','protected-left-110',
            'left-turn-96','narrow-priority-115','narrow-yield-100'].map(view => 'kuva-koivula-'+view),
        ],
        review:{id:'kuva-siltatie-vastaantulija',prompt:'Should you remain stopped',
          en:'The stop signal still applies',sv:'Stopptecknet gäller även',drive:'koivula-roadworks-controller'},
      },
      'junctions-and-lanes':{
        ids:[
          ...['yhdistyminen','taaempi','jonovali'].map(view => 'kuva-asemakatu-'+view),
          ...['stop','yield','snowbank-yield','priority-road','snowbank-yield-145','empty-120','stop-155','priority-road-100',
            'departure-50','lane-change-left-70','lane-change-right-110','right-90'].map(view => 'kuva-koivula-'+view),
          'kuva-risteys',...['katve','ohittanut','vaihto'].map(view => 'kuva-oikealta-'+view),
        ],
        review:{id:'kuva-asemakatu-yhdistyminen',prompt:'Does the nearer sign',
          en:'Sign E30 marks the merging',sv:'Märke E30 visar',drive:'koivula-zipper'},
      },
      attention:{
        ids:['puhelin-viesti','puhelin-pysahdys','kortti-tarjous','kortti-lukeminen','vireys-oire','vireys-tauko'].map(view => 'kuva-peltotie-'+view),
        review:{id:'kuva-peltotie-kortti-tarjous',prompt:'Can you ask the passenger',
          en:'You are still looking ahead.',sv:'Föraren tittar fortfarande framåt.',drive:'peltotie-passenger'},
      },
      wildlife:{
        ids:['hirvi-piennar','hirvi-edessa','peura-vasen','peura-kaista','poro-tiella','poro-vastakaista'].map(view => 'kuva-metsatie-'+view),
        review:{id:'kuva-metsatie-hirvi-edessa',prompt:'Should you be ready to stop completely',
          en:'The moose still needs the space',sv:'Älgen behöver fortfarande utrymmet',drive:'metsatie-moose'},
      },
      'scooter-turn':{
        ids:[5,20,50,140,186,223,250,283,335,456,481].map(step => 'kuva-koivula-scooter-turn-'+step),
        references:{'kuva-koivula-scooter-turn-186':'kuva-koivula-scooter-turn-140',
          'kuva-koivula-scooter-turn-335':'kuva-koivula-scooter-turn-250'},
        review:{id:'kuva-koivula-scooter-turn-5',prompt:'Does the turn shown by your lane arrow',
          en:'Turning right takes the car across',sv:'När du svänger höger kör du över',drive:'koivula-scooter-turn'},
      },
      weather:{
        ids:[
          ...['puhallus','liikkeella','odotus'].map(view => 'kuva-huuru-'+view),
          ...['valot','ajolinjalla'].map(view => 'kuva-sumu-'+view),
          ...['lahestyminen','odotus','keskikohta'].map(view => 'kuva-vastavalo-'+view),
          ...['lahestyminen','reuna','pysahdys'].map(view => 'kuva-sohjo-'+view),
          ...['ilta','jarrutus','ajolinja'].map(view => 'kuva-lehdet-'+view),
          ...[7,1130,1603].map(step => 'kuva-soratie-kelirikko-'+step),
          ...['ennen-jarrua','tavoitevauhti','oikeat-renkaat'].map(view => 'kuva-ura-'+view),
          ...['oikea','vasen','ajolinja'].map(view => 'kuva-saderisteys-'+view),
          'kuva-koivula-rain-yield-125','kuva-koivula-pedestrian-fog-90',
          'kuva-koivula-pedestrian-low-sun-120','kuva-koivula-pedestrian-cold-start-6',
        ],
        review:{id:'kuva-huuru-liikkeella',prompt:'Should you stop here',
          en:'The car is already moving',sv:'Bilen rullar redan',drive:'koivula-pedestrian-cold-start'},
      },
      'crossing-observations':{
        ids:[
          ...['merkit','lasten-suunta','etaisyys'].map(view => 'kuva-koulukatu-'+view),
          ...['reuna','askeleet','ajolinja'].map(view => 'kuva-juokseva-lapsi-'+view),
          ...['valot','jarrutus','ylittaja'].map(view => 'kuva-iltasuojatie-'+view),
          ...['nakoeste','keula','pysahdys'].map(view => 'kuva-pakettiauto-'+view),
          ...['rinnakkain','sivuikkuna','risteava'].map(view => 'kuva-lehmustie-'+view),
          ...['cycle-turn','stopped-at-crossing','pedestrian-dusk','pedestrian-night','pedestrian-150',
            'stopped-at-crossing-130','pedestrian-night-150','cycle-turn-117','school-zone-145','pedestrian-dusk-92'].map(view => 'kuva-koivula-'+view),
          'kuva-koulu',
        ],
        review:{id:'kuva-koivula-school-zone-145',prompt:'Are you already exceeding the speed limit',
          en:'The car is exceeding the current 30 km/h limit.',sv:'Bilen kör fortare än den gällande gränsen på 30 km/h.',drive:'koivula-school-zone'},
      },
      'public-transport':{
        ids:[
          ...['ennen-pysakkia','bussin-pera','pysakkisyvennys','pysakilla','lahtomerkki','kaistalle','bussin-jaljessa'].map(view => 'kuva-torikatu-'+view),
          ...['kiskojen-suunta','vaunu-lahestyy','vaunu-ajolinjalla','vaunun-pera'].map(view => 'kuva-lehmustie-'+view),
          ...['vasen-nakyma','oikea-nakyma','jarrutus','ennen-kiskoja','vaunut'].map(view => 'kuva-ratatie-'+view),
          'kuva-koivula-bus-arrival-95','kuva-koivula-bus-departure-150',
          'kuva-koivula-railway-clear-55','kuva-koivula-railway-clear-642',
        ],
        review:{id:'kuva-lehmustie-kiskojen-suunta',prompt:'Should you be ready to stop before the tracks',
          en:'The tram is approaching from the left.',sv:'Spårvagnen närmar sig från vänster.',drive:'koivula-tram-crossing'},
      },
      'skid-comparisons':{
        ids:[
          ...[4,24,52,81,118].map(tick => 'kuva-course-driver-assists-on-'+tick),
          ...[24,52,81].map(tick => 'kuva-course-driver-assists-no-abs-'+tick),
          ...[24,52,81].map(tick => 'kuva-course-driver-assists-no-esc-'+tick),
          ...[160,212,292].map(tick => 'kuva-course-avoidance-dry-'+tick),
          ...[12,160,212,292].map(tick => 'kuva-course-avoidance-ice-'+tick),
          ...[35,209,293,410].map(tick => 'kuva-course-corner-dry-'+tick),
          ...[209,293].map(tick => 'kuva-course-corner-ice-'+tick),
        ],
        references:{
          'kuva-course-driver-assists-no-abs-24':'kuva-course-driver-assists-on-24',
          'kuva-course-driver-assists-no-abs-52':'kuva-course-driver-assists-on-52',
          'kuva-course-driver-assists-no-esc-52':'kuva-course-driver-assists-on-52',
          'kuva-course-driver-assists-no-esc-81':'kuva-course-driver-assists-on-81',
          'kuva-course-avoidance-ice-160':'kuva-course-avoidance-dry-160',
          'kuva-course-avoidance-ice-292':'kuva-course-avoidance-dry-292',
          'kuva-course-corner-ice-209':'kuva-course-corner-dry-209',
          'kuva-course-corner-ice-293':'kuva-course-corner-dry-293',
        },
        review:{id:'kuva-course-driver-assists-no-abs-52',prompt:'Do the pictures show a difference in the car’s heading',
          en:'Compare the position of the house in the windscreen.',sv:'Jämför husets läge i vindrutan.',
          drive:'course-driver-assists',assists:{abs:false,esc:true}},
      },
      'braking-course':{
        ids:[
          ...[5,60,65].map(tick => 'kuva-course-braking-dry-'+tick),
          ...[12,60,82].map(tick => 'kuva-course-braking-wet-'+tick),
          ...[17,60,136].map(tick => 'kuva-course-braking-snow-'+tick),
          ...[18,60,227].map(tick => 'kuva-course-braking-ice-'+tick),
          ...[14,124,206,270].map(tick => 'kuva-course-avoidance-snow-'+tick),
          ...[10,122,335].map(tick => 'kuva-course-corner-snow-'+tick),
        ],
        references:{
          'kuva-course-braking-wet-60':'kuva-course-braking-dry-60',
          'kuva-course-braking-ice-60':'kuva-course-braking-snow-60',
        },
        review:{id:'kuva-course-braking-wet-60',prompt:'Both cars started braking at the same speed',
          en:'The speedometer reads 16 km/h on wet asphalt',sv:'På den våta banan visar mätaren 16 km/h',
          drive:'course-braking-wet',entryKmh:30},
      },
      'handling-lessons':{
        ids:[
          ...[6,28,58,87,117].map(tick => 'kuva-course-inspection-'+tick),
          ...[13,143,310,490,635].map(tick => 'kuva-course-start-stop-'+tick),
          ...[175,480,660,810].map(tick => 'kuva-course-steering-'+tick),
          ...[10,36,65,208,405,572,705].map(tick => 'kuva-course-reverse-'+tick),
        ],
        references:{
          'kuva-course-inspection-28':'kuva-course-inspection-6',
          'kuva-course-reverse-572':'kuva-course-reverse-10',
        },
        review:{id:'kuva-course-reverse-572',prompt:'Has the car moved closer to the blue bay',
          en:'The blue bay now fills more of the same mirror.',sv:'Den blå rutan tar nu upp mer plats i samma innerbackspegel.',drive:'course-reverse'},
      },
      'manual-driving':{
        ids:[
          ...[4,18,38,64,170,290,415].map(tick => 'kuva-course-manual-launch-'+tick),
          ...[4,110,190,240,290,365,460,590,730].map(tick => 'kuva-course-manual-gear-changes-'+tick),
          ...[5,120,260,340,455,630,950].map(tick => 'kuva-course-manual-hill-start-'+tick),
        ],
        references:{
          'kuva-course-manual-gear-changes-460':'kuva-course-manual-gear-changes-365',
          'kuva-course-manual-hill-start-120':'kuva-course-manual-hill-start-5',
        },
        review:{id:'kuva-course-manual-hill-start-120',prompt:'Must you stop the rolling car',
          en:'Apply the footbrake',sv:'Trampa på fotbromsen',drive:'course-manual-hill-start'},
      },
      overtaking:{
        ids:[
          ...['vastaantulija','ajolinja','jonossa','sivuikkuna','seuraava'].map(view => 'kuva-ohitus-'+view),
          ...[12,1470,1960,2020].map(tick => 'kuva-harjuntie-ennakoiva-'+tick),
          ...[140,275,325,455,850,980,1020,1431,1470,1570].map(tick => 'kuva-koivula-overtaking-pass-'+tick),
          ...[32,100,225,250,420].map(tick => 'kuva-koivula-overtaking-meet-'+tick),
          ...[55,300,385,545,750].map(tick => 'kuva-peltotie-sudden-stop-'+tick),
        ],
        references:{
          'kuva-harjuntie-ennakoiva-2020':'kuva-harjuntie-ennakoiva-1960',
          'kuva-koivula-overtaking-pass-1020':'kuva-koivula-overtaking-pass-980',
          'kuva-koivula-overtaking-pass-1570':'kuva-koivula-overtaking-pass-1470',
          'kuva-koivula-overtaking-meet-420':'kuva-koivula-overtaking-meet-225',
          'kuva-peltotie-sudden-stop-385':'kuva-peltotie-sudden-stop-300',
        },
        review:{id:'kuva-koivula-overtaking-pass-1570',prompt:'Does the change in the position',
          en:'Continue in the right lane',sv:'Fortsätt i det högra körfältet',drive:'koivula-overtaking-pass'},
      },
      roundabout:{
        ids:[
          'kuva-puistoympyra-tulo','kuva-puistoympyra-rinnalla','kuva-puistoympyra-tilaa',
          'kuva-koivula-roundabout','kuva-koivula-roundabout-first-82','kuva-koivula-roundabout-third-135',
          ...[25,150,360,480,600,850,1050,1150,1240].map(tick => 'kuva-asemanaukio-two-lane-'+tick),
          'kuva-ulkokaista-peili','kuva-ulkokaista-olkatarkistus','kuva-ulkokaista-siirtyma',
        ],
        review:{id:'kuva-asemanaukio-two-lane-150',prompt:'Should you stay in the inner lane',
          en:'Stay in your lane and look for a safe gap',sv:'Håll ditt körfält och leta efter en säker lucka',drive:'asemanaukio-two-lane'},
      },
      lanes:{
        ids:[
          ...[38,164,630,852,958,1420,1730].map(tick => 'kuva-koivula-roadworks-controller-'+tick),
          ...[228,625,1098].map(tick => 'kuva-koivula-detour-koskela-'+tick),
          ...[258,386,688].map(tick => 'kuva-koivula-bus-lane-'+tick),
          ...[34,210,387].map(tick => 'kuva-koivula-zipper-'+tick),
        ],
        review:{id:'kuva-koivula-roadworks-controller-852',prompt:'Must you keep waiting',
          en:'Wait for permission to proceed',sv:'Vänta på klartecken',drive:'koivula-roadworks-controller'},
      },
    }
    const {ids,review,references = {}} = groups[batch]
    let framesVerified = 0
    const language = async locale => {
      await field('open-settings').click()
      await field('settings-language').selectOption(locale)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    await ctx.addInitScript(() => { Math.random = () => .99999 })
    await page.goto(root.url())
    await field('open-theory-exam').click()
    await field('te-start').click()
    await page.evaluate(ids => {
      const key = 'ajovuoro.theory-exam.v1', exam = JSON.parse(sessionStorage.getItem(key))
      for (const [i,id] of ids.entries()) {
        const previous = exam.items.findIndex(item => item.id === id)
        if (previous >= 0) exam.items[previous] = exam.items[15+i]
        exam.items[15+i] = {id,order:[0,1]}
      }
      exam.index = 15
      sessionStorage.setItem(key,JSON.stringify(exam))
    },ids)
    await page.reload()
    const allLanguages = ['parking','junctions-and-lanes','lanes','roundabout','overtaking','motorway',
      'rural-junctions','rural-tour','attention','wildlife']
    const locales = allLanguages.includes(batch) ? ['fi','sv','en'] : ['sv','en']
    const signs = {
      'kuva-koivula-roundabout-first-82':[550,175,90,110],
      'kuva-koivula-lane-change-left-70':[635,60,165,145],
      'kuva-harjuntie-ennakoiva-1960':[515,195,60,55],
      'kuva-koivula-overtaking-meet-32':[570,160,80,70],
      'kuva-rantavayla-koivula-90':[635,135,100,85],
      'kuva-rantavayla-kesa-120-1790':[590,165,80,70],
      'kuva-koivula-rural-right-75':[620,80,180,125],
      'kuva-koivula-rural-left-80':[620,80,180,125],
    }
    for (const locale of locales) {
      await language(locale)
      await field('open-theory-exam').click()
      for (const [i,id] of ids.entries()) {
        await field('te-jump').selectOption(String(15+i))
        await field('te-go').click()
        const images = field('theory-picture').locator('img')
        const expected = references[id] ? [id,references[id]] : [id]
        await images.nth(expected.length-1).waitFor()
        if (await images.count() !== expected.length) throw Error('Wrong number of frames: '+id)
        const description = await field('theory-description').textContent()
        for (const [index,frameId] of expected.entries()) {
          const frame = await images.nth(index).evaluate(async img => {
            await img.decode()
            return {url:img.currentSrc,alt:img.alt,width:img.naturalWidth,height:img.naturalHeight,
              caption:img.closest('figure')?.querySelector('figcaption')?.textContent}
          })
          const prefix=frameId+(locale==='fi' ? '-' : '-'+locale+'-')
          const name=frame.url.split('/').at(-1)
          if (!name.startsWith(prefix) || (locale==='fi' && /^(sv|en)-/.test(name.slice(prefix.length))) ||
              frame.width !== 800 || frame.height !== 600) throw Error('Wrong cockpit frame: '+frameId)
          if (!frame.alt || !description.includes(frame.alt)) throw Error('Wrong description: '+frameId)
          if (['kuva-rantavayla-koivula-990','kuva-rantavayla-koivula-1201','kuva-rantavayla-kesa-120-700'].includes(frameId)) {
            const indicator={fi:'vasen',sv:'vänster blinkers',en:'left indicator'}[locale]
            if (!frame.alt.toLowerCase().includes(indicator)) throw Error('Missing left indicator: '+frameId+' '+locale)
          }
          if (frameId === 'kuva-koivula-overtaking-pass-1020') {
            const mirror = {fi:'sivupeilissä',sv:'sidospegel',en:'right side mirror'}[locale]
            const bluePixels = await images.nth(index).evaluate(img => {
              const ctx=document.createElement('canvas').getContext('2d')
              ctx.drawImage(img,-740,-450)
              const pixels=ctx.getImageData(0,0,45,30).data
              let blue=0
              for (let i=0;i<pixels.length;i+=4) {
                const r=pixels[i], g=pixels[i+1], b=pixels[i+2]
                if (b>r+22 && b>g && b<150) blue++
              }
              return blue
            })
            if (!frame.alt.includes(mirror) || bluePixels<500) throw Error('Missing car in right mirror: '+locale)
          }
          if (signs[frameId]) {
            // A bare post or a clipped speed sign still produces a valid 800x600 image.
            const visible = await images.nth(index).evaluate((img,{roundabout,giveWay,box}) => {
              const canvas=document.createElement('canvas')
              const ctx=canvas.getContext('2d')
              const [x,y,w,h]=box
              ctx.drawImage(img,-x,-y)
              const pixels=ctx.getImageData(0,0,w,h).data
              let red=0, blue=0, yellow=0, black=0
              for (let i=0;i<pixels.length;i+=4) {
                const r=pixels[i], g=pixels[i+1], b=pixels[i+2]
                if (r>180 && g<80 && b<80) {
                  if (i/4%w>=w-10) return false
                  red++
                }
                if (b>100 && b>2*r && b>g+40) blue++
                if (r>195 && g>155 && b<100) yellow++
                if (Math.max(r,g,b)<65) black++
              }
              if (roundabout) return red>130 && yellow>120 && blue>200
              if (giveWay) return red>2000 && yellow>1100
              if (w>100) return red>1000 && yellow>1500 && black>300
              return red>w*h*.04 && yellow>w*h*.075 && black>w*h*.012
            },{roundabout:frameId.includes('roundabout'),giveWay:frameId.includes('rural-'),box:signs[frameId]})
            if (!visible) throw Error('Missing or clipped road sign: '+frameId+' '+locale)
          }
          if (frameId === 'kuva-koivula-stop-passenger-130' || frameId === 'kuva-koivula-park-shopping-260') {
            // Locate the rim, then distinguish C37's cross from C38's single diagonal.
            const sign = await images.nth(index).evaluate(img => {
              const canvas = document.createElement('canvas')
              canvas.width = 240
              canvas.height = 160
              const context = canvas.getContext('2d')
              context.drawImage(img,-560,-60)
              const pixels = context.getImageData(0,0,240,160).data
              const color = (x,y) => {
                const i=4*(y*240+x)
                const r=pixels[i], g=pixels[i+1], b=pixels[i+2]
                if (r>180 && r>2*g && r>2*b) return 'red'
                if (b>90 && b>2*r && b>g) return 'blue'
              }
              let left=240, right=0, top=160, bottom=0
              for (let y=0;y<160;y++) for (let x=0;x<240;x++) {
                if (color(x,y)!=='red') continue
                left=Math.min(left,x)
                right=Math.max(right,x)
                top=Math.min(top,y)
                bottom=Math.max(bottom,y)
              }
              if (right>=235 || top<=5 || right-left<60 || bottom-top<60) return 'missing or clipped'
              const x=Math.round((left+right)/2), y=Math.round((top+bottom)/2)
              if (color(x-12,y-12)!=='red' || color(x+12,y+12)!=='red' || color(x,y-18)!=='blue') return 'missing stripe or background'
              const other=color(x-12,y+12)
              if (other!==color(x+12,y-12)) return 'partial stripe'
              return other==='red' ? 'C37' : other==='blue' ? 'C38' : 'unknown'
            })
            const expectedSign=frameId.endsWith('-130') ? 'C37' : 'C38'
            if (sign!==expectedSign) throw Error(frameId+' '+locale+' expected '+expectedSign+', saw '+sign)
          }
          if (references[id] && (!frame.caption || !description.includes(frame.caption))) throw Error('Wrong caption: '+frameId)
          framesVerified++
        }
        if (await field('te-title').getAttribute('lang') !== locale) throw Error('Wrong question language: '+id)
        if (await field('theory-picture').evaluate(node => node.scrollWidth > node.clientWidth+1)) throw Error('Picture overflow: '+id)
      }
      await field('te-leave').click()
    }

    // Answer a due question incorrectly and follow its recommendation.
    await page.evaluate(id => new Promise((resolve,reject) => {
      const open = indexedDB.open('ajovuoro')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction('theory-reviews','readwrite')
        tx.objectStore('theory-reviews').put({id,step:0,dueDay:0})
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }),review.id)
    await field('open-theory').click()
    await field('theory-form').waitFor()
    for (let i=0; i<3; i++) {
      if ((await field('theory-question').innerText()).startsWith(review.prompt)) break
      if (i===2) throw Error('Due question missing: '+review.id)
      await field('theory-answers').locator('input').first().check()
      await field('theory-submit').click()
      await field('theory-next').click()
    }
    await field('theory-answers').getByLabel('No',{exact:true}).check()
    await field('theory-submit').click()
    await field('theory-reason').filter({hasText:review.en}).waitFor()
    if (batch === 'rural-tour' || batch === 'attention') {
      const source=batch==='rural-tour' ? 'Annex 3.3, C32' : 'sections 3, 5 and 20'
      await field('theory-law').filter({hasText:source+' · Legal reference checked 19/12/2026'}).waitFor()
    }
    if (batch === 'overtaking') {
      await field('theory-law').filter({hasText:'sections 19 and 35 and Annex 4.1, K1 · Legal reference checked 19/12/2026'}).waitFor()
    }
    if (batch === 'junctions-and-lanes' || batch === 'roundabout') {
      const source=batch==='roundabout' ? 'section 35' : 'Annex 3.5, E30'
      await field('theory-law').filter({hasText:source+' · Legal reference checked 19/12/2026'}).waitFor()
    }
    if (batch === 'parking') {
      await field('theory-law').filter({hasText:'sections 2 and 37 and Annex 3.3, C38 · Legal reference checked 19/12/2026'}).waitFor()
    }
    if (batch === 'lanes') {
      await field('theory-law').filter({hasText:'sections 8 and 65 and Annex 3.3, C1 · Legal reference checked 19/12/2026'}).waitFor()
    }
    if (batch === 'braking-course') {
      await field('theory-reason').filter({hasText:'specific to this simulation'}).waitFor()
      await field('theory-law').filter({hasText:'section 5 · Legal reference checked 19/12/2026'}).waitFor()
    }
    await field('theory-drive').click()
    if (await field('exercise').inputValue() !== review.drive) throw Error('Incorrect recommended drive')
    for (const [assist,enabled] of Object.entries(review.assists ?? {})) {
      if (await field('assist-'+assist).isChecked() !== enabled) throw Error('Incorrect recommended '+assist+' setting')
    }
    if (review.entryKmh !== undefined && await field('entry-speed').inputValue() !== String(review.entryKmh)) throw Error('Incorrect recommended entry speed')
    await language('sv')
    await field('open-theory').click()
    await field('theory-reason').filter({hasText:review.sv}).waitFor()
    if (batch === 'rural-tour' || batch === 'attention') {
      const source=batch==='rural-tour' ? 'bilaga 3.3, C32' : '3, 5 och 20 §'
      await field('theory-law').filter({hasText:source+' · Laghänvisningen kontrollerad 19.12.2026'}).waitFor()
    }
    if (batch === 'overtaking') {
      await field('theory-law').filter({hasText:'19 och 35 § samt bilaga 4.1, K1 · Laghänvisningen kontrollerad 19.12.2026'}).waitFor()
    }
    if (batch === 'junctions-and-lanes' || batch === 'roundabout') {
      const source=batch==='roundabout' ? '35 §' : 'bilaga 3.5, E30'
      await field('theory-law').filter({hasText:source+' · Laghänvisningen kontrollerad 19.12.2026'}).waitFor()
    }
    if (batch === 'parking') {
      await field('theory-law').filter({hasText:'2 och 37 § samt bilaga 3.3, C38 · Laghänvisningen kontrollerad 19.12.2026'}).waitFor()
    }
    if (batch === 'lanes') {
      await field('theory-law').filter({hasText:'8 och 65 § samt bilaga 3.3, C1 · Laghänvisningen kontrollerad 19.12.2026'}).waitFor()
    }
    if (batch === 'braking-course') {
      await field('theory-reason').filter({hasText:'den här simuleringen'}).waitFor()
      await field('theory-law').filter({hasText:'5 § · Laghänvisningen kontrollerad'}).waitFor()
    }
    if (!await field('theory-answers').getByLabel('Nej',{exact:true}).isChecked()) throw Error('Lost answer on return')
    return {pictures:ids.length,locales,framesVerified,mobile:true,feedback:true,recommendedDrive:review.drive}
  } finally { await ctx.close() }
}
