# Testing strategy

Python tests cover database integrity, synthetic-data counts and determinism, SQL catalogue integrity and execution, analytical calculations, browser assets and SQL Lab policies.

Run:

```powershell
py -m unittest discover -s tests -v
node --test tests/test_browser_export.mjs
```

Browser scripts under `scripts/` are manual/remote-debugging aids and require a locally served demo plus browser setup. Automated test counts should be reported per runner rather than combined.

Browser tests should not claim production behavior unless the relevant interactive flows are actually executed.
