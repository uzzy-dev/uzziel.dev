import { test, expect } from '@playwright/test';

const latest = [
  'kabsarap', 'spinroot', 'rimegard', 'cozy-party-steam', 'foodtogo', 'mao-bay', 'think-5', 'through-his-eyes', 'monte-carlo-laguna',
  'the-last-moon', 'jelly-rune-rush', 'what-if-series', 'bible-story-animations', 'night-market',
  'fitpace', 'eco-man', 'comtus-ai', 'unaccounted', 'bookdesk', 'project-nero',
];

test('recent projects have working case studies and artwork', async ({ page, request }) => {
  for (const slug of latest) {
    const response = await page.goto(`/work/${slug}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    const image = page.locator('#case-cover-img');
    await expect(image).toBeVisible();
    const src = await image.getAttribute('src');
    expect(src).toBeTruthy();
    expect((await request.get(src!)).status()).toBe(200);
  }
});

test('Eco-Man leads the homepage and the archive, with real logos loaded', async ({ page }) => {
  await page.goto('/');
  const highlight = page.locator('#highlight');
  await expect(highlight.getByRole('heading', { level: 2 })).toContainText('Then it counts.');
  await expect(highlight.locator('a[href="/work/eco-man"]')).toBeVisible();
  await expect(page.locator('.hero-artifact-app')).toHaveAttribute('href', '/work/eco-man');

  await page.goto('/work/');
  const first = page.locator('#project-work-grid [data-work-card]').first();
  await expect(first).toHaveAttribute('href', '/work/eco-man');
  await expect(first).toContainText('Highlight');
  const logos = page.locator('#project-work-grid img.app-logo');
  expect(await logos.count()).toBeGreaterThanOrEqual(7);
  for (const logo of await logos.all()) {
    await logo.scrollIntoViewIfNeeded();
    await expect.poll(() => logo.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
});

test('Apps and Games filters survive rapid changes and navigation', async ({ page }) => {
  await page.goto('/work/');
  const grid = page.locator('#project-work-grid');
  const all = grid.locator('[data-work-card]');
  const total = await all.count();
  await page.getByRole('button', { name: /^Apps:/ }).click();
  await expect(grid.locator('a[href="/work/fitpace"]')).toBeVisible();
  await expect(grid.locator('a[href="/work/eco-man"]')).toBeVisible();
  await expect(grid.locator('a[href="/work/bookdesk"]')).toBeVisible();
  await expect(grid.locator('a[href="/work/unaccounted"]')).toBeHidden();
  expect(await grid.locator('[hidden]').evaluateAll(cards => cards.every(card => card instanceof HTMLElement && card.inert))).toBe(true);

  for (const category of [/^Games:/, /^Apps:/, /^All work:/, /^Games:/]) {
    await page.getByRole('button', { name: category }).click();
  }
  await expect(grid.locator('a[href="/work/unaccounted"]')).toBeVisible();
  await expect(grid.locator('a[href="/work/project-nero"]')).toBeVisible();
  await expect(grid.locator('a[href="/work/fitpace"]')).toBeHidden();
  await page.getByRole('button', { name: /^All work:/ }).click();
  await expect(grid.locator('[data-work-card]:not([hidden])')).toHaveCount(total);
  await grid.locator('a[href="/work/fitpace"]').click();
  await expect(page.locator('h1')).toHaveText('Fitness Pace');
  await page.goBack();
  await page.getByRole('button', { name: /^Apps:/ }).click();
  await expect(page.locator('#project-work-grid a[href="/work/eco-man"]')).toBeVisible();
});

test('motion preference changes keep the hero and filters static', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('.hero-artifact-game')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.hero-artifact-game')).toHaveCSS('transform', 'none');
  await page.locator('a[href="/work"]:visible').first().click();
  await page.getByRole('button', { name: /^Apps:/ }).click();
  await page.getByRole('button', { name: /^All work:/ }).click();
  expect(await page.locator('#project-work-grid').evaluate(grid => grid.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running').length)).toBe(0);
});

test('small screens, menu and enlarged text remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'I design, build, and ship.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.locator('#mobile-overlay')).toHaveAttribute('data-open', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
  await page.goto('/work/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.getByRole('button', { name: /^Apps:/ }).click();
  await expect(page.locator('#project-work-grid a[href="/work/eco-man"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('without JavaScript the homepage and archive stay readable', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'I design, build, and ship.' })).toBeVisible();
  await page.locator('#selected-work').scrollIntoViewIfNeeded();
  await expect(page.locator('#featured-grid a[href="/work/the-last-moon"]')).toBeVisible();
  await page.goto('/work/');
  await expect(page.locator('#project-work-grid a[href="/work/unaccounted"]')).toBeVisible();
  await context.close();
});

test('Google Play apps are promoted on home, catalog, and case study pages', async ({ page, request }) => {
  await page.goto('/');
  const playSection = page.locator('#google-play');
  await playSection.scrollIntoViewIfNeeded();
  await expect(playSection).toBeVisible();
  await expect(playSection.locator('a[href="https://play.google.com/store/apps/details?id=com.fitpace.app"]')).toBeVisible();
  await expect(playSection.locator('a[href="https://play.google.com/store/apps/details?id=com.needsvswants.app"]')).toBeVisible();

  for (const img of await playSection.locator('img').all()) {
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }

  for (const slug of ['fitpace', 'needs-vs-wants']) {
    const res = await page.goto(`/work/${slug}/`);
    expect(res?.status()).toBe(200);
    await expect(page.locator('a[href^="https://play.google.com/store/apps/details?id="]').first()).toBeVisible();
  }
});

test('The Last Moon embeds the 3D preview MP4 and updated cases load cleanly', async ({ page, request }) => {
  const res = await page.goto('/work/the-last-moon/');
  expect(res?.status()).toBe(200);
  const video = page.locator('article.prose-case video');
  await expect(video).toBeVisible();
  const sourceSrc = await video.locator('source').getAttribute('src');
  expect(sourceSrc).toBe('/work/project-screenshots/the-last-moon/lore-preview-3d.mp4');
  const videoRes = await request.head(sourceSrc!);
  expect(videoRes.status()).toBe(200);

  for (const slug of ['life-with-sophia', 'cozy-party-game']) {
    const r = await page.goto(`/work/${slug}/`);
    expect(r?.status()).toBe(200);
    await expect(page.locator('#case-cover-img')).toBeVisible();
    await expect.poll(() => page.locator('#case-cover-img').evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
});

test('Long Way Around renders updated screenshots on hero and case study', async ({ page }) => {
  await page.goto('/');
  const heroGameImg = page.locator('.hero-artifact-game img');
  await expect(heroGameImg).toHaveAttribute('src', '/work/project-screenshots/long-way-around/village.png');
  await expect.poll(() => heroGameImg.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBe(1152);

  const res = await page.goto('/work/long-way-around/');
  expect(res?.status()).toBe(200);
  const imgs = page.locator('article.prose-case img');
  await expect(imgs).toHaveCount(6);
  for (const img of await imgs.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBe(1152);
  }
});

test('latest Nov 2026 projects, Comtus demo video, and motion chrome render cleanly', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('#site-scroll-bar')).toBeAttached();
  await expect(page.locator('.marquee')).toBeVisible();
  await expect(page.locator('#featured-grid a[href="/work/spinroot"]')).toBeVisible();
  await expect(page.locator('#featured-grid a[href="/work/rimegard"]')).toBeVisible();
  await expect(page.locator('#featured-grid a[href="/work/mao-bay"]')).toBeVisible();

  const comtusRes = await page.goto('/work/comtus-ai/');
  expect(comtusRes?.status()).toBe(200);
  const comtusVideo = page.locator('article.prose-case video');
  await expect(comtusVideo).toBeVisible();
  const comtusSrc = await comtusVideo.locator('source').getAttribute('src');
  expect(comtusSrc).toBe('/work/project-screenshots/comtus-ai/how-it-works.mp4');
  expect((await request.head(comtusSrc!)).status()).toBe(200);

  for (const slug of ['kabsarap', 'spinroot', 'rimegard', 'cozy-party-steam', 'foodtogo', 'mao-bay', 'think-5', 'through-his-eyes', 'monte-carlo-laguna', 'project-nero']) {
    const res = await page.goto(`/work/${slug}/`);
    expect(res?.status()).toBe(200);
    await expect(page.locator('#case-cover-img')).toBeVisible();
    await expect.poll(() => page.locator('#case-cover-img').evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
});

test('Paid Social prototypes work end to end on desktop and mobile', async ({ page }) => {
  await page.goto('/');
  const toolsSection = page.locator('#live-tools');
  await toolsSection.scrollIntoViewIfNeeded();
  await expect(toolsSection.locator('a[href="/tools/roas-calculator"]')).toBeVisible();
  await expect(toolsSection.locator('a[href="/tools/ad-remixer"]')).toBeVisible();

  await page.goto('/tools/roas-calculator/');
  await expect(page.locator('h1')).toContainText('ROAS');
  await page.getByRole('button', { name: 'PH COD Store' }).click();
  await expect(page.locator('#roas-aov')).toHaveValue('1299');
  await expect(page.getByText('Media-Buyer Decision')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll('main section, main .border')).every(
        (el) => el.getBoundingClientRect().right <= window.innerWidth + 1,
      ),
    ),
  ).toBe(true);

  await page.goto('/tools/ad-remixer/');
  await expect(page.locator('h1')).toContainText('Angle Remixer');
  await page.getByRole('button', { name: 'Local Food (PH)' }).click();
  await expect(page.locator('#remix-brand')).toHaveValue('Kabsarap Chicken Kabsa');
  await page.getByRole('tab', { name: /Us vs. Old Way/i }).click();
  await expect(page.getByText('Split-screen status quo contrast')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll('main section, main .border')).every(
        (el) => el.getBoundingClientRect().right <= window.innerWidth + 1,
      ),
    ),
  ).toBe(true);
});
