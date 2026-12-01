# School enrolment — 2026-12-01

Adds only the Taipei school-enrolment dataset to the existing dashboard. No sibling dashboard is changed.

## Source and snapshot

- [Official Taipei Data Platform dataset](https://data.taipei/dataset/detail?id=f439f682-99d9-4054-b1c7-abecc998de10), provided by the Department of Education.
- Resource ID: `2972a479-9aae-4704-bbe2-fb057e5f6f0e`.
- Official downloadable-file update: **2026-11-16 15:57:00 +08:00**, distinct from metadata-edit time and acquisition time.
- Reviewed CSV: **399 bytes**, CP950/Big5-compatible; SHA-256 `e4979f468ec59433e5bd291558c58fdc778a5724d548ce4d46701969cebd3caa`.
- Actual headers: `項次`, `民國年`, `高級中等學校學生數【人】`, `國民中學學生數【人】`, `國民小學學生數【人】`. The CSV brackets differ from the portal's declared-field typography; conversion validates the actual CSV contract.
- **12 source rows / 12 output records**, ROC academic years **103–114**. Latest source counts: senior high **78,959**, junior high **68,231**, elementary **117,650** persons.
- No missing/invalid counts, invalid years or duplicate years. Every original source string is retained in `sourceValues`; raw acquisition bytes are preserved by `.gitattributes`.
- The fetcher reuses bounded HTTPS download handling. The reviewed file date is bound to this exact hash; changed bytes receive no invented source date and require renewed source review.

## Existing-format integration

- Catalogue: `schoolEnrolment` under Education, Culture and Travel, with bilingual labels and conservative enrolment/student-count aliases. Existing catalogue IDs, labels and ordering are retained; the new entry is appended.
- Uses the existing statistics-analysis family, heading, accessible tabs, summary cards, bars and scrollable table. No new dependencies or global styling changes.
- Views: latest selected academic-year overview, per-level academic-year trends, table/original source fields, and source/interpretation notes. Year filtering and original-field CSV download use existing patterns and the shared spreadsheet-cell protection helper.
- Academic-year counts are not added across years. These citywide historical records do not describe individual schools, districts, admissions, vacancies, current enrolment or educational quality. Missing/unrecognized values remain unknown.
- Focused fetch and conversion commands are included in the existing release pipelines. Data Trust now tracks **120 directories / 69 dated / 51 unknown / 0 fallback**; catalogue count is **158**.
- The September 22 freshness report remains historical. Its reproducibility test excludes this December addition rather than injecting a November timestamp into a September audit.

## Acquisition and verification

Only this source was fetched. After inspecting the downloaded candidate bytes in temporary storage, the reviewed new CSV was admitted to the raw-data baseline. Before the focused fetch, ran `data:schema:capture` and `data:release:capture`. After fetch and before conversion:

- `data:schema:check`: passed, **206 CSV files / 147 CSV directories**.
- `data:release:changes`: **0 content changes / 1 source-timestamp change / 148 unchanged directories** against the reviewed admission baseline.
- `data:quality:check`: **0 blockers / 0 warnings**, 149 comparable raw-data directories.
- Conversion and initial four data tests passed.
- Windows focused Playwright: **8/8 passed**, desktop and mobile, covering catalogue discovery, latest counts, year filtering, keyboard tabs, original-field CSV export, English deep links, HTTP failure and empty data.
- Node **22.23.5**: `npm run typecheck`, **231 unit tests**, production build and performance budget passed. Entry bundle **402.94 kB raw / 116.98 kB gzip**, below **450 / 130 kB**.
- Full pinned Linux Playwright **1.62.1 Noble** run: **201 passed / 1 expected skip / 0 failures**, including all **12 canonical visual baselines**, in 7.6 minutes. That container's bundled Node is **24.18.1**; the separate Node 22 checks above verify the documented runtime. No runtime/dependency pins were changed.
- Additional visual inspection and browser geometry checks: overview, trends and table fit **1440px** and **390px** viewports without page-level horizontal overflow.
- Independent read-only review found no actionable source-fidelity, UI-integration, provenance or export issues.
- `git diff --check` and feature JSON parsing passed. The original 119 Data Trust entries are semantically unchanged; only the school-enrolment entry and aggregate counts are added.

The guard reports and execution logs are retained locally under ignored `.tmp/`; future Pages releases generate their own release evidence. No bulk fetch was performed locally.

## Delivery scope

Implemented from `origin/main@f78b47a` in isolated branch/worktree `codex/school-enrolment`, because the original checkout remains on an older baseline with local research notes. The original working tree and unrelated notes are preserved. Implementation is limited to this dataset, its generated snapshot, catalogue/source-trust registration, tests and associated state/documentation.

Delivery is a commit and fast-forward push to `main`, as requested. This note establishes implementation verification; it does not claim a completed GitHub Pages deployment.
