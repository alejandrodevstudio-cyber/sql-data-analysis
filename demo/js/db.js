const assets = "./assets/";

let SQL;
let database;
let sourceBytes;

export async function initialiseDatabase() {
  if (!database) {
    const [engine, bytes] = await Promise.all([
      window.initSqlJs({locateFile: file => assets + file}),
      fetch(assets + "nexora.sqlite").then(response => {
        if (!response.ok) throw new Error(`Could not load nexora.sqlite (${response.status})`);
        return response.arrayBuffer();
      })
    ]);
    SQL = engine;
    sourceBytes = new Uint8Array(bytes);
    database = new SQL.Database(sourceBytes);
  }
  return database;
}

export function resetDatabase() {
  if (!SQL || !sourceBytes) throw new Error("Database is not initialised");
  database.close();
  database = new SQL.Database(sourceBytes);
  return database;
}

export function getDatabase() { return database; }

export function createIsolatedDatabase() {
  return new SQL.Database(sourceBytes);
}

export function exportDatabaseBytes() {
  return database.export();
}

export function getSourceBytes() {
  return sourceBytes;
}

export function query(sql) {
  const started = performance.now();
  const result = database.exec(sql);
  return { result, duration: performance.now() - started };
}

export function single(sql, parameters) {
  const result = parameters ? database.exec(sql, parameters) : database.exec(sql);
  if (!result.length) return null;
  return Object.fromEntries(result[0].columns.map((column, i) => [column, result[0].values[0]?.[i] ?? null]));
}

export function rows(sql, parameters) {
  const result = parameters ? database.exec(sql, parameters) : database.exec(sql);
  if (!result.length) return [];
  return result[0].values.map(values => Object.fromEntries(result[0].columns.map((column, i) => [column, values[i]])));
}
