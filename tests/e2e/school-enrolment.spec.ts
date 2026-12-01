import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const sourcePath = '**/data/school-enrolment/records.json';

test('school enrolment is discoverable and shows only the latest academic-year counts', async ({ page }) => {
  await page.goto('?lang=zh');
  await page.locator('.catalogue-trigger').click();
  const catalogue = page.locator('#dataset-catalogue');
  const headerSearch = page.locator('.catalogue-search input');
  const search = await headerSearch.isVisible() ? headerSearch : catalogue.locator('.catalogue-popover-search input');
  await search.fill('各級學校學生數');
  await catalogue.locator('.catalogue-category button').filter({ hasText: '各級學校學生數' }).click();
  await expect(catalogue).not.toBeVisible();
  await expect(page).toHaveURL(/dataset=schoolEnrolment/);
  const module = page.locator('[data-ui-family="statistics-analysis"]').filter({ has: page.getByRole('heading', { name: '臺北市各級學校學生數', exact: true }) });
  await expect(module).toBeVisible();
  const metrics = module.locator('.summary-grid');
  await expect(metrics).toContainText('民國 114 學年度');
  await expect(metrics).toContainText('78,959');
  await expect(metrics).toContainText('68,231');
  await expect(metrics).toContainText('117,650');
  await expect(module).toContainText('未將不同學年度的學生數加總');
});

test('academic-year filtering, keyboard tabs and CSV export retain source fields', async ({ page }) => {
  await page.goto('?dataset=schoolEnrolment&lang=zh');
  await page.getByLabel('民國學年度', { exact: true }).selectOption('103');
  await expect(page.locator('.summary-grid')).toContainText('民國 103 學年度');
  const overview = page.getByRole('tab', { name: '總覽', exact: true });
  await overview.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: '學年度趨勢', exact: true })).toBeFocused();
  await expect(page.getByRole('tabpanel')).toBeVisible();
  await expect(page.getByRole('tabpanel').locator('.bar-row')).toHaveCount(3);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: '資料表', exact: true })).toBeFocused();
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(1);
  await expect(page.getByRole('table').locator('tbody th')).toHaveText('103');
  await expect(page.getByRole('table').locator('tbody td')).toHaveText(['117,928', '80,483', '121,218']);
  const pendingDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: '下載篩選後 CSV', exact: true }).click();
  const download = await pendingDownload;
  expect(download.suggestedFilename()).toBe('school-enrolment-filtered.csv');
  const csv = await readFile(await download.path(), 'utf8');
  expect(csv).toContain('\uFEFF"項次","民國年","高級中等學校學生數【人】","國民中學學生數【人】","國民小學學生數【人】"');
  const lines = csv.replace(/^\uFEFF/, '').split('\r\n');
  expect(lines).toHaveLength(2);
  expect(lines[1]).toContain('"103"');
  expect(lines[1]).toContain('"117928","80483","121218"');
  expect(lines[1]).not.toContain('"114"');
  await page.getByRole('tab', { name: '資料說明', exact: true }).click();
  await expect(page.getByRole('tabpanel')).toContainText('本資料不含個別學校或行政區明細');
});

test('English school enrolment deep links restore the dataset and language', async ({ page }) => {
  await page.goto('?dataset=schoolEnrolment&lang=en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Taipei School Enrolment', exact: true })).toBeVisible();
  await expect(page.getByLabel('ROC academic year', { exact: true })).toHaveValue('');
  await expect(page.locator('.summary-grid')).toContainText('ROC academic year 114');
  await page.getByRole('tab', { name: 'Data notes', exact: true }).click();
  await expect(page.getByRole('tabpanel')).toContainText('The source has no school-level or district-level breakdown.');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Taipei School Enrolment', exact: true })).toBeVisible();
});

test('school enrolment exposes failed and empty snapshots without inventing counts', async ({ page }) => {
  await page.route(sourcePath, (route) => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('?dataset=schoolEnrolment&lang=en');
  await expect(page.getByRole('alert')).toContainText('The local data file could not be loaded.');
  await expect(page.locator('.summary-grid')).toHaveCount(0);
  await page.unroute(sourcePath);
  await page.route(sourcePath, (route) => route.fulfill({ json: [] }));
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'No records match the selected filters.' })).toBeVisible();
  await expect(page.locator('.summary-grid strong')).toHaveText(['—', '—', '—', '—']);
  await page.getByRole('tab', { name: 'Data table', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Download filtered CSV', exact: true })).toBeDisabled();
});
