# NEXORA Analytics browser demo

Application version: v3.0.0

SQL Lab uses local pinned CodeMirror 5.65.16 assets and Web Worker SQLite execution. Read-only and practice modes are isolated copies; practice mutations persist only in its worker until reset/recreation.

The demo is a static, local-only browser BI application. It loads synthetic SQLite data through sql.js and renders charts with Chart.js.

## Prepare

From the repository root:

```powershell
py scripts/prepare_demo_assets.py
py -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/demo/>.

Preparation recreates `demo/assets/nexora.sqlite` and `demo/assets/catalogue.json` from the authoritative schema, seed and query catalogue. It does not modify `database/nexora.db`.

## Dependencies

Pinned, locally vendored assets:

- sql.js `1.11.0`
- Chart.js `4.4.7`

Licences are in `demo/assets/sql-js-license.txt` and `demo/assets/chartjs-license.md`.

## Browser usage

All seven navigation sections are available. The SQL Lab uses the browser database copy. Mutation statements are executed in a disposable in-memory copy. A reset restores the authoritative loaded demo copy. Dangerous extension, attachment and filesystem functions are blocked and custom SQL should remain read-only for normal analysis.

Arbitrary SQL Lab statements run in a Web Worker when supported, with a three-second execution limit and cancellation control. Read-only analytics mode and disposable practice mode are labelled separately. Worker isolation and keyword guards are defence-in-depth measures, not a security guarantee.

Sales Intelligence includes date, status, payment, country and category filters, six KPI cards, analytical charts, searchable sortable paginated transactions, CSV export and order details. Category filtering selects complete orders containing a matching category; financial KPIs use complete matching orders, with recognised revenue limited to completed orders. Chart canvases use IDs separate from filter controls.
