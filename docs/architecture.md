# Architecture

NEXORA is a static portfolio application. Authoritative SQL and Python utilities build and validate a SQLite database; static demo assets are prepared for browser execution.

- `database/schema.sql` defines the authoritative schema.
- `data/seed.sql` contains deterministic synthetic seed data.
- `queries/` contains SQL modules and catalogue metadata.
- `demo/` contains the static application and locally vendored browser libraries.
- `scripts/prepare_demo_assets.py` generates demo SQLite and catalogue assets.
- `demo/js/sql-worker.js` executes SQL Lab work in a browser worker.

Browser data loading uses sql.js WebAssembly and Chart.js. CodeMirror provides SQL editing. GitHub Pages requires no backend.

## Third-party licences

Locally distributed components include sql.js (bundled notice), SQLite, Chart.js and CodeMirror; applicable notices are in `demo/assets/` and `demo/vendor/codemirror/LICENSE`. The repository has no project licence file; owner approval is required.
