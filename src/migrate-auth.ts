import { getMigrations } from "better-auth/db/migration";
import { auth } from "./auth.js";
import { db, initializeRequestsTable } from "./db.js";

export async function migrateAuthAndRequests() {
  initializeRequestsTable();
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();

  const columns = db.prepare("PRAGMA table_info(requests)").all() as Array<{ name: string }>;
  if (!columns.some((column) => column.name === "owner_id")) {
    db.exec("ALTER TABLE requests ADD COLUMN owner_id TEXT REFERENCES user(id)");
  }
  db.exec("CREATE INDEX IF NOT EXISTS requests_owner_created ON requests(owner_id, created_at DESC, id DESC)");
}
