import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  await page.goto(process.env.URL ?? 'http://127.0.0.1:5180/')
  const trigger = page.getByRole('button', { name: 'Tienda', exact: true })
  const menu = page.locator('#mega-tienda')
  await trigger.hover()
  const box = await trigger.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 5, { steps: 12 })
  await menu.getByRole('tab', { name: 'Almacenaje' }).waitFor()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  assert.deepEqual(await menu.getByRole('tab').allTextContents(), [
    'Almacenaje', 'Mesas y sillas', 'Dormitorio', 'Complementos',
  ])
  await menu.getByRole('link', { name: 'Aparadores', exact: true }).waitFor()
  await menu.getByRole('tab', { name: 'Dormitorio' }).click()
  await menu.getByRole('link', { name: 'Roperos', exact: true }).waitFor()
  assert.equal(await menu.getByRole('link', { name: 'Aparadores', exact: true }).count(), 0)
  assert.equal(await menu.getByRole('link', { name: 'Ver Dormitorio', exact: true }).count(), 0)
  const lastCard = menu.locator('.mega__cards > a').last()
  assert.equal(await lastCard.getAttribute('href'), '#catalogo?grupo=dormitorio')
  await lastCard.and(menu.getByRole('link', { name: 'Ver todo en Dormitorio', exact: true })).click()
  await page.waitForURL(/grupo=dormitorio/)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  const bar = page.getByRole('navigation', { name: 'Categorías del catálogo' })
  await bar.getByRole('button', { name: 'Dormitorio', exact: true, pressed: true }).waitFor()

  await trigger.hover()
  await menu.getByRole('tab', { name: 'Almacenaje' }).click()
  await menu.getByRole('link', { name: 'Aparadores', exact: true }).click()
  await page.waitForURL(/categoria=aparadores/)
  await bar.getByRole('button', { name: 'Almacenaje', exact: true, pressed: true }).waitFor()
  console.log('PASS cabecera: recorrido del cursor, macrogrupos y enlaces de subcategoría')
} finally {
  await browser.close()
}
