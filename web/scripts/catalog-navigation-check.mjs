import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = process.env.URL ?? 'http://127.0.0.1:5178/'
const browser = await chromium.launch({ channel: 'chrome' })
const currency = { currency_code: 'PEN', currency_minor_unit: 2 }
const terms = [
  { name: 'Color', taxonomy: 'pa_color', has_variations: true, terms: [
    { name: 'Nogal', slug: 'nogal' }, { name: 'Blanco', slug: 'blanco' },
  ] },
  { name: 'Medida', has_variations: true, terms: [{ name: 'Grande', slug: 'Grande' }] },
]
const photos = name => [{ src: '/fixture/' + name + '.png', alt: name }]
const make = (id, name, category) => ({
  id, name, category, type: 'simple', is_in_stock: true, is_purchasable: true,
  images: photos('parent-' + id), prices: { ...currency, price: '10000' },
})
const products = [
  { ...make(10, 'Aparador Álamos', 1), type: 'variable',
    images: [...photos('parent-10'), ...photos('alternate-10')],
    prices: { ...currency, price: '10000', price_range: { min_amount: '10000', max_amount: '17000' } },
    attributes: terms,
    variations: [
      { id: 100, attributes: [{ name: 'Color', value: 'Nogal' }, { name: 'Medida', value: null }] },
      { id: 101, attributes: [{ name: 'Color', value: 'Blanco' }, { name: 'Medida', value: 'Grande' }] },
    ],
  },
  make(11, 'Repisa Carla', 2), make(12, 'Mesa de centro Fabela', 3), make(13, 'Silla Lia', 4),
  make(14, 'Ropero Runa', 5), make(15, 'Velador Vera', 6),
  make(16, 'Perchero Gestella', 7), make(17, 'Macetero Vela', 8),
]
const asVariation = (id, image, price) => ({
  ...make(id, 'Variante Álamos', 1), type: 'variation', parent: 10,
  images: image, prices: { ...currency, price },
})
const variants = [asVariation(100, photos('variant-100'), '17000'), asVariation(101, [], '13000')]
const families = ['aparadores', 'repisas', 'mesas-de-centro', 'sillas', 'roperos', 'veladores', 'percheros', 'maceteros']
const groups = [
  ['Almacenaje', 'aparadores', 'Aparadores', '1,2'],
  ['Mesas y sillas', 'mesas-de-centro', 'Mesas de centro', '3,4'],
  ['Dormitorio', 'roperos', 'Roperos', '5,6'],
  ['Complementos', 'percheros', 'Percheros', '7,8'],
]

function collection(route, json, total = json.length, pages = 1) {
  return route.fulfill({ json, headers: { 'X-WP-Total': String(total), 'X-WP-TotalPages': String(pages) } })
}

try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' })
    const errors = []
    const individualRequests = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/fixture/*.png', route => route.fulfill({
      contentType: 'image/png',
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r9sAAAAASUVORK5CYII=', 'base64'),
    }))
    await page.route('**/wp-json/wc/store/v1/products**', route => {
      const url = new URL(route.request().url())
      if (url.pathname.endsWith('/categories')) {
        return collection(route, families.map((slug, index) => ({ id: index + 1, name: slug, slug, count: 1 })))
      }
      const id = Number(url.pathname.split('/').at(-1))
      if (id >= 100) {
        individualRequests.push(id)
        return route.fulfill({ json: variants.find(item => item.id === id) })
      }
      if (id) return route.fulfill({ json: products.find(item => item.id === id) })
      if (url.searchParams.get('type') === 'variation') return collection(route, variants)
      const category = url.searchParams.get('category')
      const search = url.searchParams.get('search')?.toLowerCase()
      if (!category && !search) return collection(route, products, 607, 51)
      const ids = category?.split(',').map(Number)
      if (ids?.length > 1) assert.equal(url.searchParams.get('category_operator'), 'in')
      return collection(route, products.filter(product =>
        (!ids || ids.includes(product.category)) && (!search || product.name.toLowerCase().includes(search))))
    })

    await page.goto(new URL('#catalogo', base).href)
    await page.getByRole('status').filter({ hasText: '607 productos' }).waitFor()
    const navigation = page.getByRole('navigation', { name: 'Categorías del catálogo' })
    const selector = page.getByRole('combobox', { name: 'Filtrar por categoría' })
    const panel = page.locator('#catalog-categories')
    for (const [label, , family, ids] of groups) {
      await navigation.getByRole('button', { name: label, exact: true }).click()
      await page.locator('.catalog-family').first().waitFor()
      assert.ok(await page.locator('.catalog-family').filter({ hasText: family }).count())
      assert.ok(await page.locator('.catalog-family').filter({ hasText: /1 producto/ }).count())
      await navigation.getByRole('button', { name: label, exact: true }).click()
      assert.deepEqual(await panel.getByRole('heading').allTextContents(), [label])
      await page.keyboard.press('Escape')
      const request = page.waitForRequest(request => new URL(request.url()).searchParams.get('category') === ids)
      await page.getByRole('link', { name: 'Ver todos los productos de ' + label }).click()
      await request
      await page.getByRole('status').filter({ hasText: /^2 productos$/ }).waitFor()
      assert.equal(await navigation.getByRole('button', { name: label, exact: true }).getAttribute('aria-pressed'), 'true')
    }
    await navigation.getByRole('button', { name: 'Todas las categorías', exact: true }).click()
    await page.getByRole('status').filter({ hasText: '607 productos' }).waitFor()
    assert.equal(await panel.getByRole('heading').count(), 4)
    await panel.getByRole('button', { name: 'Aparadores', exact: true }).focus()
    await panel.getByRole('button', { name: 'Ver categoría' }).click()
    await panel.waitFor({ state: 'detached' })
    assert.equal(await selector.inputValue(), 'aparadores')

    const breadcrumb = page.getByRole('navigation', { name: 'Ruta de navegación' })
    await breadcrumb.getByRole('link', { name: 'Almacenaje' }).click()
    await page.locator('.catalog-family').first().waitFor()
    assert.equal(await page.locator('.catalog-family').count(), 9)
    const search = page.getByRole('searchbox', { name: 'Buscar en el catálogo' })
    await search.fill('Carla')
    await page.getByRole('heading', { name: 'Repisa Carla', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Limpiar búsqueda' }).click()
    await page.locator('.catalog-family').first().waitFor()
    await page.getByRole('link', { name: /^Aparadores/ }).click()
    await page.waitForURL(/grupo=almacenaje&categoria=aparadores/)
    await page.goBack()
    await page.locator('.catalog-family').first().waitFor()
    await page.goForward()
    await page.getByRole('heading', { name: 'Aparador Álamos', exact: true }).waitFor()

    await page.goto(new URL('#catalogo?categoria=mesas-de-centro&q=fabela', base).href)
    await page.getByRole('heading', { name: 'Mesa de centro Fabela', exact: true }).waitFor()
    assert.equal(await selector.inputValue(), 'mesas-de-centro')
    assert.equal(await navigation.getByRole('button', { name: 'Mesas y sillas', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.getByRole('searchbox', { name: 'Buscar en el catálogo' }).inputValue(), 'fabela')

    await page.goto(new URL('#catalogo?categoria=aparadores', base).href)
    const card = page.locator('.catalog-card').filter({ has: page.getByRole('heading', { name: 'Aparador Álamos' }) })
    await card.waitFor()
    const image = card.locator('.catalog-card__photo img')
    assert.match(await card.locator('.catalog-card__price').innerText(), /100.*170/)
    const first = await image.getAttribute('src')
    await card.getByRole('button', { name: 'Foto siguiente' }).click()
    assert.equal(await image.getAttribute('src'), '/fixture/alternate-10.png')
    await card.getByRole('button', { name: 'Foto anterior' }).click()
    assert.equal(await image.getAttribute('src'), first)
    await card.getByRole('combobox', { name: 'Color' }).selectOption('nogal')
    assert.deepEqual(individualRequests, [])
    await card.getByRole('combobox', { name: 'Medida' }).selectOption('Grande')
    await card.locator('img[src="/fixture/variant-100.png"]').waitFor()
    assert.match(await card.locator('.catalog-card__price').innerText(), /170/)
    await card.getByRole('combobox', { name: 'Color' }).selectOption('blanco')
    await card.locator('.catalog-card__price').getByText(/130/).waitFor()
    assert.equal(await image.getAttribute('src'), first)
    await card.getByRole('combobox', { name: 'Color' }).selectOption('nogal')
    await card.locator('img[src="/fixture/variant-100.png"]').waitFor()
    assert.deepEqual(individualRequests, [100, 101])

    await card.getByRole('link', { name: 'Ver producto: Aparador Álamos' }).click()
    await page.locator('[data-variation-id="100"]').waitFor()
    assert.equal(await page.getByRole('combobox', { name: 'Color' }).inputValue(), 'nogal')
    assert.equal(await page.getByRole('combobox', { name: 'Medida' }).inputValue(), 'Grande')
    assert.equal(await page.getByRole('link', { name: 'Volver al catálogo' }).getAttribute('href'), '#catalogo?grupo=almacenaje&categoria=aparadores')
    await breadcrumb.getByRole('link', { name: 'Aparadores', exact: true }).click()
    await card.waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.deepEqual(errors, [])
    console.log(`PASS ${width}px: grupos, enlace del showroom, galería, caché y variante preseleccionada`)
    await page.close()
  }
} finally {
  await browser.close()
}
