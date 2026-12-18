# Query Optimisation

The existing primary and unique-key indexes are preserved. [database/indexes.sql](/C:/Users/aleja/.projects/sql-data-analysis/database/indexes.sql) adds indexes for foreign keys and common filtering/grouping patterns.

Run:

```powershell
py scripts/analyse_query_performance.py
py scripts/analyse_query_performance.py --apply-indexes
```

Compare plans, not only output. Representative plans depend on SQLite version, data distribution, table size, and selected indexes. A 1,026-record synthetic database is too small to prove production performance improvements. Indexes trade write cost and storage for potential read benefit.
