# Testing Strategy

The baseline database tests use isolated in-memory databases. SQL portfolio tests validate catalogue integrity and execute all 100 examples in isolated databases. Mutation examples run in memory and transaction rollback or isolated fixture handling protects the persistent database.

Tests include independently calculated count, join, finance, window, CTE, and runner checks where practical. Persistent database bytes are checked around mutation demonstrations.

Demo asset tests prepare the browser database and verify its counts, integrity, foreign keys, browser catalogue parity and vendored dependency presence. JavaScript syntax was checked locally. Browser UI interactions require a manual browser session and have not been claimed as executed from the Python suite.
