/**
 * Quick browser test to verify all DevMetrics pages work end-to-end.
 * Run with: npx playwright test tests/e2e/browser-test.ts
 */
import { test, expect } from '@playwright/test'

const BASE_URL = 'http://localhost:3000'

test.describe('DevMetrics Browser Tests', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`)
    await expect(page.locator('text=Welcome back')).toBeVisible()
    await expect(page.locator('text=Sign in')).toBeVisible()
    await expect(page.locator('input[name="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
  })

  test('register page renders correctly', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`)
    await expect(page.locator('text=Create an account')).toBeVisible()
    await expect(page.locator('input[name="name"]')).toBeVisible()
    await expect(page.locator('input[name="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
  })

  test('unauthenticated user is redirected to login', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard/overview`)
    await page.waitForURL('**/login**')
    expect(page.url()).toContain('/login')
  })

  test('full login flow and dashboard navigation', async ({ page }) => {
    // Go to login
    await page.goto(`${BASE_URL}/login`)

    // Fill in credentials
    await page.fill('input[name="email"]', 'demo@devmetrics.io')
    await page.fill('input[name="password"]', 'password123')

    // Submit
    await page.click('button[type="submit"]')

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard/overview', { timeout: 15000 })
    expect(page.url()).toContain('/dashboard/overview')

    // Wait for page to fully hydrate and data to load
    await page.waitForTimeout(3000)

    // Check overview page has metric cards
    const pageContent = await page.textContent('body')
    expect(pageContent).toContain('Overview')
    expect(pageContent).toContain('Total PRs')
    expect(pageContent).toContain('Avg Cycle Time')
    expect(pageContent).toContain('Deployments')
    expect(pageContent).toContain('Bug Rate')

    // Check sidebar navigation items are visible
    await expect(page.locator('text=DevMetrics')).toBeVisible()
    await expect(page.locator('a:has-text("Overview")')).toBeVisible()
    await expect(page.locator('a:has-text("Velocity")')).toBeVisible()
    await expect(page.locator('a:has-text("Quality")')).toBeVisible()
    await expect(page.locator('a:has-text("Deployments")')).toBeVisible()
    await expect(page.locator('a:has-text("Team")')).toBeVisible()

    // Check user name is displayed
    expect(pageContent).toContain('Demo User')

    // Check date range picker
    await expect(page.locator('button:has-text("7d")')).toBeVisible()
    await expect(page.locator('button:has-text("30d")')).toBeVisible()
    await expect(page.locator('button:has-text("90d")')).toBeVisible()

    // Navigate to Velocity page
    await page.click('a:has-text("Velocity")')
    await page.waitForURL('**/dashboard/velocity')
    await page.waitForTimeout(2000)
    const velocityContent = await page.textContent('body')
    expect(velocityContent).toContain('Velocity')
    expect(velocityContent).toContain('PR Throughput')
    expect(velocityContent).toContain('Commit Frequency')

    // Navigate to Quality page
    await page.click('a:has-text("Quality")')
    await page.waitForURL('**/dashboard/quality')
    await page.waitForTimeout(2000)
    const qualityContent = await page.textContent('body')
    expect(qualityContent).toContain('Quality')
    expect(qualityContent).toContain('Bug Rate')
    expect(qualityContent).toContain('Test Coverage')

    // Navigate to Deployments page
    await page.click('a:has-text("Deployments")')
    await page.waitForURL('**/dashboard/deployments')
    await page.waitForTimeout(2000)
    const deploymentsContent = await page.textContent('body')
    expect(deploymentsContent).toContain('Deployments')
    expect(deploymentsContent).toContain('Deploy Frequency Heatmap')
    expect(deploymentsContent).toContain('Recent Deployments')

    // Navigate to Team page
    await page.click('a:has-text("Team")')
    await page.waitForURL('**/dashboard/team')
    await page.waitForTimeout(2000)
    const teamContent = await page.textContent('body')
    expect(teamContent).toContain('Team')
    expect(teamContent).toContain('Member Details')
    expect(teamContent).toContain('PRs by Author')

    // Test date range picker on Team page
    await page.click('button:has-text("7d")')
    await page.waitForTimeout(2000)
    // Data should reload (page doesn't navigate)
    expect(page.url()).toContain('/dashboard/team')

    await page.click('button:has-text("90d")')
    await page.waitForTimeout(2000)
    expect(page.url()).toContain('/dashboard/team')
  })

  test('wrong password shows error', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`)
    await page.fill('input[name="email"]', 'demo@devmetrics.io')
    await page.fill('input[name="password"]', 'wrongpassword')
    await page.click('button[type="submit"]')

    // Wait for error message
    await page.waitForTimeout(2000)
    const content = await page.textContent('body')
    expect(content).toContain('Invalid email or password')
  })

  test('sign out works', async ({ page }) => {
    // Login first
    await page.goto(`${BASE_URL}/login`)
    await page.fill('input[name="email"]', 'demo@devmetrics.io')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('**/dashboard/overview', { timeout: 15000 })

    // Sign out
    await page.click('button:has-text("Sign out")')
    await page.waitForURL('**/login', { timeout: 10000 })
    expect(page.url()).toContain('/login')
  })
})
