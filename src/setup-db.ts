import { migrateAuthAndRequests } from "./migrate-auth.js";

await migrateAuthAndRequests();
console.log("SQLite database and Better Auth tables are ready.");
