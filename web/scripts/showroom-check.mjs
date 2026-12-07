import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { PerspectiveCamera, Vector3 } from 'three'

const url = process.env.URL ?? 'http://127.0.0.1:5173/'
const nodes = {
  'sala-centro': { eye: [1.7, 1.58, 1.65], look: [.25, .85, -.75] },
  'sala-detalle': { eye: [-.92, 1.58, -1.05], look: [1.32, 1.05, -1.75] },
  'puerta-sala-comedor': { eye: [2.65, 1.58, 1.5], look: [5.45, .75, 1.05] },
  'comedor-centro': { eye: [7.18, 1.58, 1.64], look: [5.05, .95, -.2] },
  'puerta-comedor-dormitorio': { eye: [7.13, 1.58, -2.05], look: [6.1, .85, -4.4] },
  'dormitorio-centro': { eye: [6.65, 1.58, -2.5], look: [5.25, .85, -4.65] },
  'puerta-dormitorio-bano': { eye: [7.95, 1.58, -2.6], look: [10.83, .9, -4.85] },
  'bano-centro': { eye: [10.12, 1.58, -3.62], look: [10.51, .91, -5.55] },
}
const route = [
  'sala-centro', 'sala-detalle', 'sala-centro', 'puerta-sala-comedor', 'comedor-centro',
  'puerta-comedor-dormitorio', 'dormitorio-centro', 'puerta-dormitorio-bano', 'bano-centro',
]
const products = [
  ['sala-centro', [360, 580], 'mesas-de-centro', 'fabela'],
  ['sala-centro', [820, 469], 'mesas-de-tv', 'kevin'],
  ['sala-centro', [1172, 272], 'repisas', 'carla'],
  ['comedor-centro', [740, 349], 'aparadores', 'escanor'],
  ['comedor-centro', [671, 531], 'mesas-de-comedor', 'irene'],
  ['dormitorio-centro', [350, 530], 'soportes-de-cama', 'alferez'],
  ['dormitorio-centro', [900, 320], 'roperos', 'runa'],
  ['bano-centro', [708, 311], 'muebles-de-bano', 'anastacio'],
]

const turn = Math.PI / 15
const heading = vector => Math.atan2(vector.x, -vector.z)
const tilt = vector => Math.atan2(vector.y, Math.hypot(vector.x, vector.z))
const repeatKey = async (canvas, key, count) => canvas.evaluate((element, { key, count }) => {
  for (let i = 0; i < count; i++) {
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  }
}, { key, count })

async function clickFloorRing(canvas, current, next) {
  const { eye, look } = nodes[current]
  const [x, , z] = nodes[next].eye
  const position = new Vector3(...eye)
  const ring = new Vector3(x, .015, z)
  const direction = new Vector3(...look).sub(position)
  const destination = ring.clone().sub(position)
  const difference = heading(destination) - heading(direction)
  const horizontalSteps = Math.round(Math.atan2(Math.sin(difference), Math.cos(difference)) / turn)
  const verticalSteps = Math.round((tilt(destination) - tilt(direction)) / turn)
  const yaw = heading(direction) + horizontalSteps * turn
  const pitch = tilt(direction) + verticalSteps * turn
  await repeatKey(canvas, horizontalSteps < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(horizontalSteps))
  await repeatKey(canvas, verticalSteps < 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(verticalSteps))

  const { width, height } = await canvas.boundingBox()
  const camera = new PerspectiveCamera(60, width / height, .025, 28)
  camera.position.copy(position)
  camera.lookAt(position.clone().add(new Vector3(
    Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch),
  )))
  camera.updateMatrixWorld()
  const point = ring.project(camera)
  assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, `${next} debe quedar visible`)
  await canvas.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await canvas.click({ position: { x: (point.x + 1) * width / 2, y: (1 - point.y) * height / 2 } })
}

async function checkEntry(page) {
  const items = [
    page.locator('#showroom h2'),
    page.getByRole('link', { name: 'Entrar al showroom 3D' }),
    page.getByRole('link', { name: 'Explorar el catálogo', exact: true }),
  ]
  const boxes = await Promise.all(items.map(item => item.boundingBox()))
  const [heading, button, link] = boxes.map(box => box.x + box.width / 2)
  assert.ok(Math.abs(button - heading) < 1 && Math.abs(button - link) < 1, 'Las acciones deben quedar centradas bajo el título')
  assert.ok(boxes[1].y < boxes[2].y, 'El botón debe aparecer encima del enlace al catálogo')
  assert.equal(await page.locator('#showroom p').textContent(), 'Explora la sala, el comedor, el dormitorio y el baño a tu ritmo.')
}

async function waitAt(page, node) {
  await page.locator(`#recorrido-3d canvas[data-node="${node}"][data-camera-moving="false"]`).waitFor()
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(new URL('#showroom', url).href)
  assert.equal(await page.locator('canvas').count(), 0)
  await checkEntry(page)
  await page.getByRole('link', { name: 'Entrar al showroom 3D' }).click()
  await waitAt(page, route[0])
  const stage = page.locator('#recorrido-3d')
  const canvas = stage.locator('canvas')
  const bounds = await canvas.boundingBox()
  assert.equal(bounds.width, 1280)
  assert.equal(bounds.y, 0)
  assert.ok(bounds.height >= 770)
  assert.equal(await stage.locator('button, a, h1, h2, p').count(), 0)
  assert.equal(await page.locator('html').evaluate(element => getComputedStyle(element).overflow), 'hidden')
  assert.equal(await canvas.evaluate(element => getComputedStyle(element).touchAction), 'none')

  for (let index = 1; index < route.length; index++) {
    await clickFloorRing(canvas, route[index - 1], route[index])
    await waitAt(page, route[index])
  }
  const beforeWheel = await canvas.screenshot()
  await page.mouse.move(bounds.width / 2, bounds.height / 2)
  await page.mouse.wheel(0, -2000)
  const zoomed = await canvas.screenshot()
  assert.notDeepEqual(zoomed, beforeWheel, 'La rueda debe ajustar el encuadre')
  await page.mouse.wheel(0, -2000)
  assert.deepEqual(await canvas.screenshot(), zoomed, 'El zoom de la rueda tiene un límite')
  assert.equal(await page.evaluate(() => window.scrollY), 0)
  await page.keyboard.press('Escape')
  await page.waitForURL('**/#showroom')
  await page.getByRole('link', { name: 'Entrar al showroom 3D' }).waitFor()

  const toBedroom = ['Paso entre la sala y el comedor', 'Centro del comedor', 'Paso entre el comedor y el dormitorio', 'Centro del dormitorio']
  const paths = {
    'sala-centro': [],
    'comedor-centro': ['Paso entre la sala y el comedor', 'Centro del comedor'],
    'dormitorio-centro': toBedroom,
    'bano-centro': [...toBedroom, 'Paso entre el dormitorio y el baño', 'Centro del baño'],
  }
  for (const [node, [x, y], category, query] of products) {
    const destination = new URL('#recorrido-3d', url).href
    await page.goto(destination)
    await waitAt(page, route[0])
    if (paths[node].length) {
      const controls = page.getByText('Controles del recorrido', { exact: true })
      await controls.click()
      for (const label of paths[node]) await page.getByRole('button', { name: label, exact: true }).click()
      await controls.click()
    }
    await waitAt(page, node)
    await page.waitForFunction(height => document.querySelector('#recorrido-3d canvas')?.clientHeight === height, bounds.height)
    await canvas.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await canvas.click({ position: { x, y } })
    await page.waitForURL(address => {
      const [path, rawQuery] = address.hash.split('?')
      const params = new URLSearchParams(rawQuery)
      return path === '#catalogo' && params.get('categoria') === category && params.get('q') === query
    })
    await page.getByRole('heading', { name: 'Catálogo de muebles', exact: true }).waitFor()
    assert.equal(await page.locator('#catalog-search').inputValue(), query)
    assert.notEqual(await page.locator('html').evaluate(element => getComputedStyle(element).overflow), 'hidden')
  }

  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'reduce',
  })
  phone.on('pageerror', error => errors.push(error.message))
  await phone.goto(new URL('#showroom', url).href)
  await checkEntry(phone)
  await phone.getByRole('link', { name: 'Entrar al showroom 3D' }).click()
  await waitAt(phone, route[0])
  const phoneCanvas = phone.locator('#recorrido-3d canvas')
  assert.equal((await phoneCanvas.boundingBox()).width, 390)
  const beforeDrag = await phoneCanvas.screenshot()
  const touch = await phone.context().newCDPSession(phone)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 190, y: 350 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 260, y: 370 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const beforePinch = await phoneCanvas.screenshot()
  assert.notDeepEqual(beforePinch, beforeDrag, 'El arrastre táctil debe girar la cámara')
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 100, y: 340 }, { x: 290, y: 340 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 35, y: 340 }, { x: 355, y: 340 }] })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.notDeepEqual(await phoneCanvas.screenshot(), beforePinch, 'El gesto de pellizco debe ajustar el encuadre')
  assert.equal(await phone.evaluate(() => window.scrollY), 0)
  const animated = await browser.newPage({ viewport: { width: 720, height: 520 }, reducedMotion: 'no-preference' })
  animated.on('pageerror', error => errors.push(error.message))
  await animated.goto(new URL('#recorrido-3d', url).href)
  await waitAt(animated, route[0])
  await animated.getByText('Controles del recorrido', { exact: true }).click()
  await animated.getByRole('button', { name: 'Junto a la repisa y al mueble de TV', exact: true }).click()
  await animated.locator('canvas[data-node="sala-detalle"][data-camera-moving="true"]').waitFor()
  await waitAt(animated, route[1])
  await animated.locator('canvas').evaluate(element => element.dispatchEvent(new Event('webglcontextlost')))
  await animated.getByRole('status').filter({ hasText: 'El recorrido 3D no está disponible' }).waitFor()
  assert.equal(await animated.getByRole('list', { name: 'Muebles del showroom' }).getByRole('link').count(), 8)

  assert.deepEqual(errors, [])
  console.log('PASS showroom: ocho nodos, ocho muebles, transiciones, rueda y gestos táctiles')
} finally {
  await browser.close()
}
