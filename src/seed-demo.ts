import { auth } from "./auth.js";
import { db } from "./db.js";
import { migrateAuthAndRequests } from "./migrate-auth.js";

await migrateAuthAndRequests();

const demoUsers = [
  { name: "Учебный родитель", email: "parent@ryadom.local", password: "Uchebny-roditel", role: "parent" },
  { name: "Сотрудник Рядом", email: "team@ryadom.local", password: "Uchebny-sotrudnik", role: "staff" },
];

for (const user of demoUsers) {
  const existing = db.prepare("SELECT id FROM user WHERE email = ?").get(user.email) as { id: string } | undefined;
  if (existing) {
    db.prepare("UPDATE user SET role = ? WHERE id = ?").run(user.role, existing.id);
    console.log(`Учетная запись уже есть: ${user.email}`);
    continue;
  }
  const created = await auth.api.signUpEmail({
    body: { name: user.name, email: user.email, password: user.password },
  });
  // Поле role не принимается из публичного API: назначение роли выполняется
  // только доверенной seed-командой после создания пользователя Better Auth.
  db.prepare("UPDATE user SET role = ? WHERE id = ?").run(user.role, created.user.id);
  console.log(`Создана учебная учетная запись: ${user.email}`);
}
