# Dashboard Architecture

The browser application is organised as a static ES-module SPA under `demo/`. `db.js` owns sql.js initialisation and database copies. `metrics.js` owns derived analytical calculations. `charts.js` owns Chart.js lifecycle. `app.js` owns navigation and interface state. Generated assets come from `scripts/prepare_demo_assets.py`.
