import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { getCatalogueItems } from './catalogueItems';
import { buildDatasetCatalogue } from './datasetCatalogue';
import { uiFamilyForDataset } from './datasetUiFamily';
import { convertSchoolEnrolment } from '../../scripts/convertSchoolEnrolment';
import { SCHOOL_ENROLMENT_FIELDS, parseAcademicYear, parseEnrolmentCount } from './schoolEnrolment';

const csv = (rows: string[]) => new TextEncoder().encode(`${SCHOOL_ENROLMENT_FIELDS.join(',')}\n${rows.join('\n')}\n`);

test('school enrolment retains raw fields and treats ROC academic years separately from calendar dates', () => {
  const result = convertSchoolEnrolment(csv(['1,114,78959,68231,117650']));
  assert.deepEqual(result.records[0], {
    id: 'school-enrolment-1', rocYear: '114', academicYear: 114,
    seniorHigh: 78959, juniorHigh: 68231, elementary: 117650,
    sourceValues: { '項次': '1', '民國年': '114', '高級中等學校學生數【人】': '78959', '國民中學學生數【人】': '68231', '國民小學學生數【人】': '117650' },
  });
});

test('school enrolment preserves missing and invalid counts as unknown rather than zero', () => {
  const result = convertSchoolEnrolment(csv(['1,114,,unknown,0']));
  assert.equal(result.records[0].seniorHigh, null);
  assert.equal(result.records[0].juniorHigh, null);
  assert.equal(result.records[0].elementary, 0);
  assert.equal(result.records[0].sourceValues['國民中學學生數【人】'], 'unknown');
  assert.equal(result.report.missingCounts.length, 1);
  assert.equal(result.report.invalidCounts.length, 1);
  for (const value of ['-1', '1.5', '1,000', '', '9007199254740992']) assert.equal(parseEnrolmentCount(value), null);
  assert.equal(parseAcademicYear('0'), null);
  assert.equal(parseAcademicYear('2026'), null);
});

test('school enrolment rejects schema drift, malformed rows, duplicate years and empty data', () => {
  assert.throws(() => convertSchoolEnrolment(new TextEncoder().encode('year,count\n114,5')), /headers/);
  assert.throws(() => convertSchoolEnrolment(csv([])), /Empty/);
  assert.throws(() => convertSchoolEnrolment(csv(['1,114,1,2'])), /column count/);
  assert.throws(() => convertSchoolEnrolment(csv(['1,114,1,2,3', '2,114,4,5,6'])), /Duplicate/);
});

test('official Big5 school-enrolment snapshot reproduces all twelve published academic years', async () => {
  const result = convertSchoolEnrolment(await readFile('data/raw/school-enrolment/source.csv'));
  assert.equal(result.report.encoding, 'CP950 / Big5-compatible');
  assert.equal(result.records.length, 12);
  assert.deepEqual(result.records.map(record => record.academicYear), Array.from({ length: 12 }, (_, index) => index + 103));
  assert.equal(result.records[0].seniorHigh, 117928);
  assert.equal(result.records.at(-1)?.elementary, 117650);
  assert.deepEqual(result.records, JSON.parse(await readFile('public/data/school-enrolment/records.json', 'utf8')));
  assert.deepEqual(result.report.invalidYears, []);
  assert.deepEqual(result.report.invalidCounts, []);
  assert.deepEqual(result.report.missingCounts, []);
});

test('school enrolment is discoverable in both languages with dated source provenance', async () => {
  for (const language of ['zh', 'en'] as const) {
    const groups = buildDatasetCatalogue(getCatalogueItems(language), language, 'school enrollment');
    assert.equal(groups.length, 1);
    assert.equal(groups[0].id, 'learning');
    assert.equal(groups[0].items[0][0], 'schoolEnrolment');
  }
  assert.equal(uiFamilyForDataset('schoolEnrolment'), 'statistics-analysis');
  const manifest = JSON.parse(await readFile('public/data/data-trust-manifest.json', 'utf8'));
  const entry = manifest.entries.find((item: { id: string }) => item.id === 'school-enrolment');
  assert.equal(entry.sourceUpdatedAt, '2026-11-16T15:57:00+08:00');
  assert.equal(entry.fetchStatus, 'current');
});
