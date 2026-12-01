import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseCsv } from './convertCivicGroups';
import { decodeHealthcareCsv } from './healthcareDirectoryConversion';
import { SCHOOL_ENROLMENT_FIELDS, parseAcademicYear, parseEnrolmentCount, type SchoolEnrolmentRecord } from '../src/lib/schoolEnrolment';

export function convertSchoolEnrolment(bytes: Uint8Array) {
  const { text, encoding } = decodeHealthcareCsv(bytes);
  const [headers, ...rows] = parseCsv(text);
  if (!headers || headers.length !== SCHOOL_ENROLMENT_FIELDS.length || headers.some((field, index) => field !== SCHOOL_ENROLMENT_FIELDS[index])) {
    throw new Error('Unexpected school-enrolment source headers');
  }
  if (!rows.length) throw new Error('Empty school-enrolment source');
  const duplicateYears: string[] = [], invalidYears: string[] = [], invalidCounts: string[] = [], missingCounts: string[] = [];
  const seenYears = new Set<string>();
  const records: SchoolEnrolmentRecord[] = rows.map((row, index) => {
    if (row.length !== headers.length) throw new Error(`Unexpected school-enrolment column count at row ${index + 1}`);
    const sourceValues = Object.fromEntries(headers.map((header, column) => [header, row[column]]));
    const rocYear = sourceValues['民國年'];
    const academicYear = parseAcademicYear(rocYear);
    if (academicYear === null) invalidYears.push(rocYear);
    const yearKey = String(academicYear ?? rocYear);
    if (seenYears.has(yearKey)) duplicateYears.push(rocYear);
    seenYears.add(yearKey);
    const counts = headers.slice(2).map(header => {
      const value = sourceValues[header];
      const count = parseEnrolmentCount(value);
      if (!value.trim()) missingCounts.push(`${index + 1}:${header}`);
      else if (count === null) invalidCounts.push(`${index + 1}:${header}:${value}`);
      return count;
    });
    return { id: `school-enrolment-${index + 1}`, sourceValues, rocYear, academicYear, seniorHigh: counts[0], juniorHigh: counts[1], elementary: counts[2] };
  });
  if (duplicateYears.length) throw new Error(`Duplicate school-enrolment academic years: ${duplicateYears.join(', ')}`);
  return {
    records,
    report: {
      source: '臺北市各級學校學生數', encoding, sourceFields: headers,
      inputRows: rows.length, outputRecords: records.length,
      sourceSha256: createHash('sha256').update(bytes).digest('hex'),
      duplicateYears, invalidYears, invalidCounts, missingCounts,
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const raw = join(process.cwd(), 'data/raw/school-enrolment');
  const result = convertSchoolEnrolment(await readFile(join(raw, 'source.csv')));
  const provenance = JSON.parse(await readFile(join(raw, 'fetch-metadata.json'), 'utf8')) as { sha256?: string; sourceFileUpdatedAt?: string };
  const output = join(process.cwd(), 'public/data/school-enrolment');
  await mkdir(output, { recursive: true });
  await writeFile(join(output, 'records.json'), JSON.stringify(result.records, null, 2) + '\n');
  await writeFile(join(output, 'conversion-report.json'), JSON.stringify(result.report, null, 2) + '\n');
  await writeFile(join(output, 'metadata.json'), JSON.stringify({
    source: result.report.source,
    sourceUrl: 'https://data.taipei/dataset/detail?id=f439f682-99d9-4054-b1c7-abecc998de10',
    resourceUrl: 'https://data.taipei/api/frontstage/tpeod/dataset/resource.download?rid=2972a479-9aae-4704-bbe2-fb057e5f6f0e',
    sourceFileUpdatedAt: provenance.sha256 === result.report.sourceSha256 ? provenance.sourceFileUpdatedAt : undefined,
    sourceFields: result.report.sourceFields, encoding: result.report.encoding, recordCount: result.records.length,
    periodType: 'academic_year', yearSystem: 'ROC', unit: 'persons', geographicScope: 'Taipei citywide',
  }, null, 2) + '\n');
  console.log(`Converted ${result.records.length} school-enrolment academic years (${result.report.encoding}).`);
}
