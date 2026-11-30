import { auth } from "./auth.js";
import { db } from "./db.js";
import { migrateAuthAndRequests } from "./migrate-auth.js";

await migrateAuthAndRequests();

const demoUsers = [
  { name: "Учебный родитель", email: "parent@ryadom.local", password: "Uchebny-roditel", role: "parent" },
  { name: "Сотрудник Рядом", email: "team@ryadom.local", password: "Uchebny-sotrudnik", role: "staff" },
];

for (const user of demoUsers) {
  const existing = db.prepare("SELECT id FROM user WHERE email = ?").get(user.email);
  if (existing) {
    console.log(`Учетная запись уже есть: ${user.email}`);
    continue;
  }
  await auth.api.signUpEmail({ body: user });
  console.log(`Создана учебная учетная запись: ${user.email}`);
}
