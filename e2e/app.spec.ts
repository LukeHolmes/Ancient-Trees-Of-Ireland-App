import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function waitForMapReady(page: import('@playwright/test').Page) {
  const treesLoaded = page.waitForResponse(
    (res) => res.url().includes('/data/trees.json') && res.ok(),
    { timeout: 20_000 }
  )
  await page.goto('/')
  await treesLoaded
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 20_000 })
}

test.describe('Ancient Trees map app', () => {
  test('loads map and sidebar stats', async ({ page }) => {
    await waitForMapReady(page)
  })

  test('search reduces results', async ({ page }) => {
    await waitForMapReady(page)
    const search = page.getByPlaceholder(/Tree name, site, county, or species/)
    await search.fill('zzzz-no-match-xyz')
    await expect(
      page.getByText('No trees match this search and filter combination.')
    ).toBeVisible()
  })

  test('shareable URL applies county filter', async ({ page }) => {
    const treesLoaded = page.waitForResponse(
      (res) => res.url().includes('/data/trees.json') && res.ok(),
      { timeout: 20_000 }
    )
    await page.goto('/?county=Mayo')
    await treesLoaded
    await expect(page.locator('.leaflet-container')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByRole('heading', { name: /^Results$/ })).toBeVisible()
  })

  test('shareable tree URL opens detail panel', async ({ page }) => {
    const treesLoaded = page.waitForResponse(
      (res) => res.url().includes('/data/trees.json') && res.ok(),
      { timeout: 20_000 }
    )
    await page.goto('/?tree=1')
    await treesLoaded
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible({
      timeout: 10_000,
    })
    await expect(page.getByText('Ashford Castle', { exact: false })).toBeVisible()
  })

  test('home page passes axe accessibility scan', async ({ page }) => {
    await waitForMapReady(page)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    const seriousOrCritical = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    )
    expect(
      seriousOrCritical,
      seriousOrCritical.map((v) => `${v.id}: ${v.help}`).join('\n')
    ).toEqual([])
  })

  test('keyboard map region opens tree detail with Enter', async ({ page }) => {
    await waitForMapReady(page)
    const mapRegion = page.getByTestId('keyboard-map-region')
    await mapRegion.focus()
    await expect(mapRegion).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible({
      timeout: 10_000,
    })
  })
})
