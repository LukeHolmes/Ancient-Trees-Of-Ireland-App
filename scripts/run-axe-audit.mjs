#!/usr/bin/env node
/**
 * Run axe on the home page at mobile and desktop viewports (production server on :3000).
 * Usage: node scripts/run-axe-audit.mjs [output-json-path]
 */
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { writeFileSync } from 'fs'

const outPath = process.argv[2] || '/opt/cursor/artifacts/axe-audit.json'
const baseURL = process.env.AUDIT_BASE_URL || 'http://127.0.0.1:3000'

const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
]

const report = { baseURL, viewports: {} }

const browser = await chromium.launch({ headless: true })
for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
  })
  const page = await context.newPage()
  await page.goto(baseURL, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.waitForResponse(
    (res) => res.url().includes('/data/trees.json') && res.ok(),
    { timeout: 30_000 }
  )
  await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 30_000 })
  const map = page.locator('.leaflet-container')
  if (vp.name === 'mobile') {
    const browse = page.getByRole('button', { name: /Browse trees/i })
    if (await browse.isVisible().catch(() => false)) {
      await browse.click()
    }
  }
  await map.waitFor({ state: 'attached', timeout: 60_000 })
  const results = await new AxeBuilder({ page }).analyze()
  report.viewports[vp.name] = {
    violations: results.violations.length,
    violationSummaries: results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.length,
    })),
    incomplete: results.incomplete.length,
  }
  await context.close()
}
await browser.close()
writeFileSync(outPath, JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))