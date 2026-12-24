// Embedded PostgreSQL runner: downloads real Postgres binaries on first run
// (into node_modules/@embedded-postgres), data under ./.pg/data, port 5433.
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
const pg = new EmbeddedPostgres({
  databaseDir: new URL("../.pg/data", import.meta.url).pathname,
  user: "shop", password: "shop_local_pw", port: 5433, persistent: true, createPostgresUser: process.getuid?.() === 0,
  onLog: () => {}, onError: (e) => console.error(String(e).slice(0, 300)),
});
if (!fs.existsSync(new URL("../.pg/data/PG_VERSION", import.meta.url).pathname)) {
  console.log("initialising postgres cluster...");
  await pg.initialise();
}
await pg.start();
try { await pg.createDatabase("shop"); console.log("database shop created"); }
catch { console.log("database shop exists"); }
console.log("POSTGRES_READY port=5433");
setInterval(() => {}, 1 << 30);
