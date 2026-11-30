import { test, expect } from '@playwright/test'
import axe from 'axe-core'

test.describe('Landing page', () => {
  test('wyświetla cel i CTA', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Mapa trudności' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Uporządkuj swoje trudności' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Potrzebuję pomocy/ })).toBeVisible()
  })

  test('nie obiecuje diagnozy ani prawdopodobieństwa', async ({ page }) => {
    await page.goto('/')
    const bodyText = await page.locator('body').textContent()
    expect(bodyText).not.toContain('diagnoza ADHD')
    expect(bodyText).not.toContain('prawdopodobieństwo')
  })

  test('blokuje indeksowanie prototypu', async ({ page, request }) => {
    const robotsResponse = await request.get('/robots.txt')
    expect(robotsResponse.ok()).toBeTruthy()
    expect(await robotsResponse.text()).toContain('Disallow: /')

    await page.goto('/')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  })
})

test.describe('Pomoc', () => {
  test('wybór Polski pokazuje 112 i zweryfikowane źródło', async ({ page }) => {
    await page.goto('/help')
    await page.getByLabel('Wybierz kraj, którego zasobów szukasz').selectOption('pl')
    await expect(page.getByRole('link', { name: /Zadzwoń na numer alarmowy 112/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'gov.pl/web/numer-alarmowy-112' })).toBeVisible()
  })

  test('nie zakłada kraju na podstawie języka', async ({ page }) => {
    await page.goto('/help')
    await expect(page.getByRole('link', { name: /112/ })).toHaveCount(0)
    await page.getByLabel('Wybierz kraj, którego zasobów szukasz').selectOption('other')
    await expect(page.getByText(/nie podano tutaj zweryfikowanego numeru/)).toBeVisible()
  })

  test('informuje że aplikacja nie jest monitorowana', async ({ page }) => {
    await page.goto('/help')
    await expect(page.getByText(/nie jest monitorowana/)).toBeVisible()
  })
})

test.describe('Raport bez danych', () => {
  test('pokazuje pusty stan zamiast błędu', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/report')
    await expect(page.getByRole('heading', { name: /Brak danych/ })).toBeVisible()
    expect(errors).toEqual([])
  })
})

test.describe('Anonimowy formularz', () => {
  test('50 pozycji, kontekst i raport działają bez wysyłania odpowiedzi', async ({ page }) => {
    const nonGetRequests: string[] = []
    page.on('request', (request) => {
      if (request.method() !== 'GET') nonGetRequests.push(`${request.method()} ${request.url()}`)
    })

    await page.goto('/onboarding')
    await page.getByRole('button', { name: 'Rozumiem, chcę kontynuować' }).click()
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Dalej', exact: true }).click()
    await page.getByRole('button', { name: /Nie zapisuj postępu/ }).click()

    for (let index = 0; index < 50; index++) {
      const radio = page.getByRole('radio').first()
      if (await radio.count()) await radio.check()
      else await page.getByRole('checkbox').first().check()

      await page.getByRole('button', {
        name: index === 49 ? 'Dalej do kontekstu' : 'Dalej →',
        exact: true,
      }).click()
    }

    await expect(page.getByRole('heading', { name: 'Co warto uwzględnić w rozmowie?' })).toBeVisible()
    await page.getByRole('button', { name: 'Zobacz raport' }).click()
    await expect(page.getByRole('heading', { name: 'Twój raport' })).toBeVisible()
    await expect(page.getByText(/Pokaż wszystkie odpowiedzi, braki i pominięcia \(50 pozycji\)/)).toBeVisible()

    const localState = await page.evaluate(() => ({
      search: window.location.search,
      localStorageItems: window.localStorage.length,
      sessionStorageItems: window.sessionStorage.length,
      cookies: window.document.cookie,
    }))
    expect(localState).toEqual({ search: '', localStorageItems: 0, sessionStorageItems: 0, cookies: '' })
    expect(nonGetRequests).toEqual([])
  })

  test('brak opt-in oznacza utratę odpowiedzi po odświeżeniu', async ({ page }) => {
    await page.goto('/onboarding')
    await page.getByRole('button', { name: 'Rozumiem, chcę kontynuować' }).click()
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Dalej', exact: true }).click()
    await page.getByRole('button', { name: /Nie zapisuj postępu/ }).click()
    await page.getByRole('radio').first().check()
    await page.reload()
    await expect(page.getByRole('link', { name: 'Zacznij od onboardingu' })).toBeVisible()
  })

  test('opt-in pozwala wznowić zgodny szkic po potwierdzeniu', async ({ page }) => {
    await page.goto('/onboarding')
    await page.getByRole('button', { name: 'Rozumiem, chcę kontynuować' }).click()
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Dalej', exact: true }).click()
    await page.getByRole('button', { name: /Zapisz postęp w tej karcie/ }).click()
    await page.getByRole('radio').first().check()
    await page.goto('/onboarding')
    await page.getByRole('button', { name: 'Rozumiem, chcę kontynuować' }).click()
    await expect(page.getByRole('heading', { name: 'Znaleziono poprzednią sesję' })).toBeVisible()
    await page.getByRole('button', { name: 'Wznów poprzednią sesję' }).click()
    await expect(page.getByRole('radio').first()).toBeChecked()
  })
})

test.describe('Responsywność', () => {
  test('brak poziomego przewijania przy 360, 390, 768 i 1440 px', async ({ page }) => {
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const dimensions = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(dimensions.scrollWidth, `szerokość ${width}px`).toBeLessThanOrEqual(dimensions.clientWidth + 2)
    }
  })
})

test.describe('Axe accessibility smoke checks', () => {
  for (const route of ['/', '/help', '/method', '/privacy', '/report', '/context']) {
    test(`${route} bez naruszeń Axe`, async ({ page }) => {
      await page.goto(route)
      await page.addScriptTag({ content: axe.source })
      const results = await page.evaluate(async () => {
        const axeApi = (window as Window & {
          axe?: {
            run: (context: Document) => Promise<{
              violations: Array<{
                id: string
                impact: string | null
                nodes: Array<{ target: string[]; failureSummary?: string }>
              }>
            }>
          }
        }).axe
        if (!axeApi) throw new Error('Axe nie został załadowany')
        return axeApi.run(document)
      })
      expect(results.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => ({ target: node.target, failureSummary: node.failureSummary })),
      })), JSON.stringify(results.violations, null, 2)).toEqual([])
    })
  }
})
