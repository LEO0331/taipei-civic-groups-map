import { useEffect, useMemo, useState } from 'react';
import AccessibleTabs, { AccessibleTabPanel } from './AccessibleTabs';
import { DatasetFamilyFrame, DatasetFamilyHeading } from './DatasetFamilyFrame';
import { loadLocalJson } from './lib/loadLocalJson';
import { csvExportCell } from './lib/csvExport';
import { UI_FAMILIES } from './lib/uiFamilies';
import type { SchoolEnrolmentRecord } from './lib/schoolEnrolment';

type View = 'overview' | 'trend' | 'table' | 'notes';
type SchoolLevel = 'seniorHigh' | 'juniorHigh' | 'elementary';
const sourceUrl = 'https://data.taipei/dataset/detail?id=f439f682-99d9-4054-b1c7-abecc998de10';
const formatCount = (value: number | null | undefined) => value == null ? '—' : value.toLocaleString();

export default function SchoolEnrolmentModule({ language }: { language: 'zh' | 'en' }) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en;
  const [records, setRecords] = useState<SchoolEnrolmentRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [view, setView] = useState<View>('overview');
  const [year, setYear] = useState('');

  useEffect(() => {
    let active = true;
    loadLocalJson<SchoolEnrolmentRecord[]>('data/school-enrolment/records.json')
      .then((data) => {
        if (!Array.isArray(data) || data.some((row) => !row || typeof row.id !== 'string' || typeof row.rocYear !== 'string' || !row.sourceValues || typeof row.sourceValues !== 'object'
          || Object.values(row.sourceValues).some((value) => typeof value !== 'string')
          || [row.academicYear, row.seniorHigh, row.juniorHigh, row.elementary].some((value) => value !== null && (!Number.isSafeInteger(value) || value < 0)))) {
          throw new Error('Invalid school enrolment records');
        }
        if (active) { setRecords(data); setStatus('ready'); }
      })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);

  const sorted = useMemo(() => [...records].sort((a, b) => (a.academicYear ?? -1) - (b.academicYear ?? -1)), [records]);
  const filtered = useMemo(() => sorted.filter((record) => !year || record.rocYear === year), [sorted, year]);
  const latest = [...filtered].reverse().find((record) => record.academicYear !== null);
  const years = [...new Set(sorted.map((record) => record.rocYear).filter(Boolean))].reverse();
  const levels: readonly [SchoolLevel, string][] = [
    ['seniorHigh', t('高級中等學校', 'Senior high schools')],
    ['juniorHigh', t('國民中學', 'Junior high schools')],
    ['elementary', t('國民小學', 'Elementary schools')],
  ];
  const tabs = [
    ['overview', t('總覽', 'Overview')],
    ['trend', t('學年度趨勢', 'Academic-year trends')],
    ['table', t('資料表', 'Data table')],
    ['notes', t('資料說明', 'Data notes')],
  ] as const;
  const academicYearLabel = (record: SchoolEnrolmentRecord) => record.rocYear
    ? t(`民國 ${record.rocYear} 學年度`, `ROC academic year ${record.rocYear}`)
    : t('學年度未載明', 'Academic year not specified');

  const download = () => {
    const fields = [...new Set(records.flatMap((record) => Object.keys(record.sourceValues)))];
    const csv = [fields, ...filtered.map((record) => fields.map((field) => record.sourceValues[field] ?? ''))]
      .map((row) => row.map(csvExportCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'school-enrolment-filtered.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return <DatasetFamilyFrame family={UI_FAMILIES.statisticsAnalysis}>
    <DatasetFamilyHeading
      eyebrow="EDUCATION / SCHOOL ENROLMENT STATISTICS"
      title={t('臺北市各級學校學生數', 'Taipei School Enrolment')}
      description={t('依學年度呈現全市各教育階段學生數，單位為人。', 'Citywide student counts by education level and academic year, in persons.')}
    />
    {status === 'loading' && <p role="status">{t('資料載入中…', 'Loading data…')}</p>}
    {status === 'error' && <p className="notice" role="alert">{t('無法載入本機資料檔，請重新整理後再試。', 'The local data file could not be loaded. Refresh the page to try again.')}</p>}
    {status === 'ready' && <>
      <AccessibleTabs tabs={tabs} value={view} onChange={setView} ariaLabel={t('學生數資料檢視', 'School enrolment views')} idPrefix="school-enrolment" controlsPanel />
      <aside className="filters">
        <div className="filter-grid">
          <div><label htmlFor="school-enrolment-year">{t('民國學年度', 'ROC academic year')}</label>
            <select id="school-enrolment-year" value={year} onChange={(event) => setYear(event.target.value)}>
              <option value="">{t('全部學年度', 'All academic years')}</option>
              {years.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>
        </div>
      </aside>
      <p className="notice subtle">{t('學年度與檔案更新日期不同。本資料為全市歷年學生數，不代表個別學校招生名額、即時在學人數或教育品質。', 'Academic years differ from the file update date. These historical citywide counts do not establish school admission capacity, live enrolment or education quality.')}</p>
      {!filtered.length && <p role="status">{t('目前沒有符合條件的資料。', 'No records match the selected filters.')}</p>}
      <AccessibleTabPanel idPrefix="school-enrolment" value={view}>
        {view === 'overview' && <>
          <p>{t('以下為篩選範圍內最新可辨識學年度的來源數值。', 'The following source counts describe the latest identifiable academic year in the selected range.')}</p>
          <div className="summary-grid">
            <article><span>{t('最新學年度', 'Latest academic year')}</span><strong>{latest ? academicYearLabel(latest) : '—'}</strong></article>
            {levels.map(([field, label]) => <article key={field}><span>{label} · {t('人', 'persons')}</span><strong>{formatCount(latest?.[field])}</strong></article>)}
          </div>
          <p>{t('未將不同學年度的學生數加總；同一人可能出現在多個學年度。', 'Counts are not added across academic years; a student may appear in more than one year.')}</p>
        </>}
        {view === 'trend' && levels.map(([field, label]) => {
          const max = Math.max(1, ...filtered.map((record) => record[field] ?? 0));
          return <section className="chart" key={field}>
            <h3>{label} · {t('學生數（人）', 'Students (persons)')}</h3>
            <div className="bars">{filtered.map((record) => <div className="bar-row wide-label" key={record.id}>
              <span>{academicYearLabel(record)}</span>
              <div>{record[field] !== null && <i style={{ width: `${record[field] / max * 100}%` }} />}</div>
              <b>{formatCount(record[field])}</b>
            </div>)}</div>
          </section>;
        })}
        {view === 'table' && <>
          <div className="section-heading inline"><p>{t(`符合條件 ${filtered.length} 筆`, `${filtered.length} matching records`)}</p><button type="button" onClick={download} disabled={!filtered.length}>{t('下載篩選後 CSV', 'Download filtered CSV')}</button></div>
          <div className="comparison-scroll procurement-table">
            <table>
              <caption>{t('各學年度全市學生數；— 表示缺少或無法辨識的數值。', 'Citywide student counts by academic year; — means missing or unrecognized values.')}</caption>
              <thead><tr><th scope="col">{t('民國學年度', 'ROC academic year')}</th>{levels.map(([field, label]) => <th scope="col" key={field}>{label} · {t('人', 'persons')}</th>)}</tr></thead>
              <tbody>{filtered.map((record) => <tr key={record.id}><th scope="row">{record.rocYear || '—'}</th>{levels.map(([field]) => <td key={field}>{formatCount(record[field])}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <details><summary>{t('來源原始欄位', 'Original source fields')}</summary><p>{t('CSV 匯出保留來源欄名與原始值。', 'CSV export preserves the source column names and original values.')}</p>{filtered.map((record) => <article key={record.id}><h3>{academicYearLabel(record)}</h3><dl>{Object.entries(record.sourceValues).map(([field, value]) => <div key={field}><dt>{field}</dt><dd>{value || t('未載明', 'Not specified')}</dd></div>)}</dl></article>)}</details>
        </>}
        {view === 'notes' && <div className="notes-grid"><article>
          <h3>{t('資料來源與解讀', 'Source and interpretation')}</h3>
          <p><a href={sourceUrl} target="_blank" rel="noreferrer">{t('臺北市資料大平臺：臺北市各級學校學生數', 'Taipei Data Platform: school student counts')} ↗</a></p>
          <p>{t('提供機關為臺北市政府教育局。來源描述涵蓋民國 103 至 114 學年度；學年度起始西元年可由民國年加 1911 換算，但不應解讀為曆年或檔案更新當日的觀測值。', 'Provided by the Taipei Department of Education. The source describes ROC academic years 103–114. Adding 1911 gives the academic year’s starting Gregorian year, not a calendar-year observation or a count measured on the file update date.')}</p>
          <p>{t('本資料不含個別學校或行政區明細，不用於比較學校品質、入學機會、班級規模或即時容額。缺少或無法辨識的值顯示為 —，不補為零。', 'The source has no school-level or district-level breakdown. It does not support comparisons of school quality, admission chances, class size or current vacancies. Missing or unrecognized values appear as — and are not replaced with zero.')}</p>
        </article></div>}
      </AccessibleTabPanel>
    </>}
  </DatasetFamilyFrame>;
}
