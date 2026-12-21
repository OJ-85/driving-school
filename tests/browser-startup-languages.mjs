import assert from 'node:assert/strict'

const labels={
  fi:['Ajoharjoitukset','Pelin lataus','Ladataan ajonäkymää…','Ajonäkymän lataaminen epäonnistui.','Yritä uudelleen','Harjoituksen ohjeet','Peli ei korvaa ajo-opetusta.'],
  sv:['Körövningar','Laddar spelet','Laddar körvyn…','Det gick inte att ladda körvyn.','Försök igen','Anvisningar för övningen','Spelet ersätter inte körundervisning.'],
  en:['Driving practice','Loading the game','Loading the driving view…','The driving view could not be loaded.','Try again','Exercise instructions','This game does not replace driving instruction.'],
}

export default async function startupLanguages(root,base) {
  const browser=root.context().browser()
  const options={serviceWorkers:'block',viewport:{width:320,height:680}}
  const errors=[]
  let context=await browser.newContext(options)
  async function newPage() {
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    page.on('pageerror',error=>errors.push(error.message))
    return page
  }
  try {
    let page=await newPage()
    const by=id=>page.locator('#'+id)
    const checkLanguage=async language=>{
      assert.equal(await page.locator('html').getAttribute('lang'),language)
      assert.equal(await page.title(),'Ajovuoro · '+labels[language][0])
    }
    const checkMenu=async language=>{
      await by('startup').waitFor({state:'hidden'})
      await checkLanguage(language)
      const panel=page.getByRole('complementary',{name:labels[language][5],exact:true})
      assert.ok(await panel.isVisible())
      assert.ok((await panel.locator('.notice').innerText()).startsWith(labels[language][6]))
      assert.ok(await by('instruction-notice').evaluate(node=>node.scrollWidth<=node.clientWidth))
    }
    await page.goto(base)
    await checkMenu('fi')
    for (const [language,asset] of [['sv','index'],['en','main'],['sv','three'],['fi','index']]) {
      await by('open-settings').click()
      await by('settings-language').selectOption(language)
      await page.keyboard.press('Escape')
      await checkMenu(language)
      // Keep the learner's actual settings, but start without any loaded modules.
      const storageState=await context.storageState()
      await context.close()
      context=await browser.newContext({...options,storageState})
      page=await newPage()
      // Hold the real production module until the first paint has been checked.
      let hold
      const held=new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Missing startup request for '+asset)),15000)
        hold=route=>{clearTimeout(timer);resolve(route)}
      })
      await page.route('**/assets/'+asset+'-*.js',route=>hold(route),{times:1})
      const [,route]=await Promise.all([page.goto(base,{waitUntil:'commit'}),held])
      const [,loading,progress,error,retry]=labels[language]
      await page.getByRole('progressbar',{name:progress,exact:true}).waitFor()
      assert.equal(await by('startup').getAttribute('aria-label'),loading)
      await checkLanguage(language)
      assert.ok(await by('primary').isHidden())
      if (asset==='three') await route.fulfill({status:503,body:'Unavailable'})
      else await route.abort()
      await page.getByText(error,{exact:true}).waitFor()
      const link=page.getByRole('link',{name:retry,exact:true})
      await link.focus()
      await Promise.all([page.waitForEvent('domcontentloaded'),page.keyboard.press('Enter')])
      await checkMenu(language)
    }
    await page.evaluate(()=>localStorage.setItem('ajovuoro.briefing-language','de'))
    await page.reload()
    await checkMenu('fi')
    assert.deepEqual(errors,[])
    return {entryFailure:true,gameFailure:true,dependencyFailure:true,languages:Object.keys(labels)}
  } finally { await context.close() }
}
