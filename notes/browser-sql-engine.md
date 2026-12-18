# Browser SQL Engine

sql.js `1.11.0` executes SQLite in the browser. `nexora.sqlite` is fetched locally and loaded into WebAssembly memory. The SQL Lab uses the in-memory analytics copy. Mutation statements are sent to an isolated disposable database copy. The UI limits result display and blocks attachment, load-extension, filesystem and attachment-like operations. This is defence in depth, not a sandbox guarantee.
