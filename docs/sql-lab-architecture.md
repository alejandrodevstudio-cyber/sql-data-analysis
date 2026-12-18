# SQL Lab architecture

SQL Lab uses CodeMirror for editing and a Web Worker to isolate SQL execution where worker support is available. Worker-ready and execution-result messages are distinct. Read-only and practice modes load separate database copies.

Read-only mode permits conservative SELECT, WITH, EXPLAIN and metadata/inspection statements. Practice mode permits disposable mutations according to the worker policy. Reset recreates the practice database from the authoritative browser copy.

The execution lifecycle includes initialization, timeout/cancellation handling, result/error delivery and worker recovery. Keyword guards and worker isolation are defence-in-depth and do not provide production-grade security against arbitrary malicious code or browser-host compromise.
