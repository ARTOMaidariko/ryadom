import "dotenv/config";
import { betterAuth } from "better-auth";
import { db } from "./db.js";

const secret = process.env.BETTER_AUTH_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("replace-with")) {
  throw new Error("Set a unique BETTER_AUTH_SECRET with at least 32 characters in .env");
}

export const auth = betterAuth({
  database: db,
  secret,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  trustedOrigins: [process.env.BETTER_AUTH_URL ?? "http://localhost:3000"],
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "parent",
        // Роль меняется только доверенными серверными скриптами, не API пользователя.
        input: false,
      },
    },
  },
});
