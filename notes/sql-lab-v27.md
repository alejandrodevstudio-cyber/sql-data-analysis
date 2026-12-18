# SQL Lab v2.7

## Editor

SQL Lab uses pinned local CodeMirror 5.65.16 assets for SQL highlighting, line numbers, bracket matching and autocomplete integration. SQL.js remains the local execution engine.

## Execution

Arbitrary SQL runs in a Web Worker against an isolated copy of `nexora.sqlite`. Read-only analytics mode is conservatively restricted to supported read-only statements; it is not a production security boundary. Disposable practice mode persists mutations within its worker until the worker is recreated or reset.

The worker timeout terminates or recreates execution where appropriate. Terminating a worker discards unsaved practice mutations in that worker.

## Security limitations

Browser SQL Lab is educational and local. SQL keyword and statement policy, worker isolation and disposable copies reduce risk but cannot provide a production-grade sandbox. Extension loading and attachment/filesystem access are not supported.

## History

Recent executions are stored in browser localStorage. Storage failures are handled gracefully and history remains local to the browser.
