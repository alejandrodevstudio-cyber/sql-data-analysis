# Security and Limitations

The application is educational and processes synthetic data. It has no backend, account system or API. SQL Lab keyword and statement guards supplement, but do not replace, SQLite-level isolation. Browsers can still execute expensive operations; result limits and practical timeout/cancellation controls are required for production use. The current interface reports synchronous execution and does not use a Web Worker.

Browser interactions were not claimed unless manually executed. Manual verification is required for visual layout, chart rendering, navigation, clipboard, CSV download and all SQL Lab flows.
