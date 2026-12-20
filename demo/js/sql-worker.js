importScripts("../assets/sql-wasm.js");

let SQL;
let database;
let workerMode;

async function initialise(payload) {
  workerMode = payload.mode ?? "analytics";
  if (!["analytics", "practice"].includes(workerMode)) throw new Error("Invalid worker mode.");
  SQL = await initSqlJs({ locateFile: file => "../assets/" + file });
  database = payload.database
    ? new SQL.Database(new Uint8Array(payload.database))
    : new SQL.Database();
  database.run(workerMode === "analytics" ? "PRAGMA query_only=ON" : "PRAGMA query_only=OFF");
  postMessage({ type: "ready" });
}

onmessage = async event => {
  const message = event.data;
  if (message.type === "init") {
    try { await initialise(message); } catch (error) { postMessage({ type: "init-error", error: error.message }); }
    return;
  }
  if (message.type === "execute") {
    if (!database) {
      postMessage({ type: "error", id: message.id, error: "Worker database is not initialized." });
      return;
    }
    if (message.mode !== workerMode) {
      postMessage({ type: "error", id: message.id, error: "Worker mode mismatch." });
      return;
    }
    const started = performance.now();
    const statement = String(message.sql || "").trim();
    if (/\b(ATTACH|DETACH|load_extension|readfile|writefile)\b/i.test(statement)) {
      postMessage({ type: "error", id: message.id, error: "Unsupported or unsafe SQL statement." });
      return;
    }
    if (message.mode === "analytics") {
      const withoutTrailing = statement.replace(/;\s*$/, "");
      const statementCount = withoutTrailing.split(";").filter(part => part.trim()).length;
      const conservative = /^\s*(SELECT|WITH|EXPLAIN|PRAGMA\s+(table_info|table_xinfo|foreign_key_list|index_list|index_info|index_xinfo|integrity_check|foreign_key_check)|SHOW)\b/i;
      const mutationTokens = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|VACUUM|ATTACH|DETACH)\b/i;
      if (statementCount !== 1 || !conservative.test(statement) || (mutationTokens.test(statement) && !/^\s*EXPLAIN\b/i.test(statement)) || /^\s*PRAGMA\s+(query_only\s*=\s*(off|0)|foreign_keys\s*=\s*(on|1)|load_extension)/i.test(statement)) {
        postMessage({ type: "error", id: message.id, error: "Read-only analytics mode supports SELECT, WITH, EXPLAIN and safe metadata/inspection statements only." });
        return;
      }
    }
    try {
      if (workerMode === "analytics") database.run("PRAGMA query_only=ON");
      const result = database.exec(message.sql);
      postMessage({ type: "result", id: message.id, duration: performance.now() - started, result });
    } catch (error) {
      postMessage({ type: "error", id: message.id, error: error.message });
    }
  }
  if (message.type === "reset") {
    try {
      database.close();
      database = new SQL.Database(new Uint8Array(message.database));
      database.run(workerMode === "analytics" ? "PRAGMA query_only=ON" : "PRAGMA query_only=OFF");
      postMessage({ type: "reset-result", id: message.id });
    } catch (error) {
      postMessage({ type: "error", id: message.id, error: error.message });
    }
  }
};
