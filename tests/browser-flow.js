// Run with playwright-cli run-code --filename tests/browser-flow.js against an open dev server.
async page => {
  await page.reload()
  await page.getByRole('button', { name: 'Aloita harjoitus' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('heading', { name: 'Tauko', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Jatka ajoa' }).click()
  await page.keyboard.down('ArrowRight')
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(300)
  await page.keyboard.up('ArrowRight')
  const retry = page.getByRole('button', { name: 'Yritä uudelleen' })
  await retry.waitFor({ timeout: 45000 })
  await page.keyboard.up('ArrowUp')
  const outcome = await page.locator('#title').innerText()
  await retry.click()
  await page.getByRole('button', { name: 'Pidä tauko' }).click()
  return outcome
}
