import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fetchUpstream } from './fetchUpstream.ts';

const sourceUrl = 'https://data.taipei/api/frontstage/tpeod/dataset/resource.download?rid=2972a479-9aae-4704-bbe2-fb057e5f6f0e';
const sourcePage = 'https://data.taipei/dataset/detail?id=f439f682-99d9-4054-b1c7-abecc998de10';
const response = await fetchUpstream(sourceUrl, { maxBytes: 1024 * 1024 });
if (!response.ok) throw new Error(`School-enrolment source HTTP ${response.status}`);
const bytes = new Uint8Array(await response.arrayBuffer());
if (!bytes.length) throw new Error('Empty school-enrolment download');
const sha256 = createHash('sha256').update(bytes).digest('hex');
// This file timestamp was reviewed on the official detail page on 2026-12-01.
// A changed resource must not inherit a date belonging to the reviewed bytes.
const sourceFileUpdatedAt = sha256 === 'e4979f468ec59433e5bd291558c58fdc778a5724d548ce4d46701969cebd3caa'
  ? '2026-11-16T15:57:00+08:00' : undefined;
const output = join(process.cwd(), 'data/raw/school-enrolment');
await mkdir(output, { recursive: true });
await writeFile(join(output, 'source.csv'), bytes);
await writeFile(join(output, 'fetch-metadata.json'), JSON.stringify({
  resourceName: '臺北市各級學校學生數', sourcePage, sourceUrl,
  downloadedAt: new Date().toISOString(), sha256, sourceFileUpdatedAt,
}, null, 2) + '\n');
console.log(`Stored school enrolment source (${bytes.length} bytes).`);
