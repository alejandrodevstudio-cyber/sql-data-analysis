# Development Decisions

The existing schema is preserved. Monetary values remain integer cents and basis points remain integers. The 100 examples use a single authoritative implementation in each module SQL file and catalogue metadata. Mutation examples are isolated and transaction-safe. No future dashboard or public deployment is included.

The browser application uses pinned locally vendored sql.js and Chart.js assets. Demo SQLite and catalogue generation derive only from repository schema, seed and catalogue sources. The browser SQL Lab uses isolated disposable databases for mutation statements.
