import "dotenv/config";
import express, { type Request, type Response, type NextFunction, type RequestHandler } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { z } from "zod";
import { auth } from "./auth.js";
import { db } from "./db.js";
import { migrateAuthAndRequests } from "./migrate-auth.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(currentDir, "..");
const publicDir = path.join(projectDir, "public");
const privateDir = path.join(projectDir, "private");

type CurrentUser = { id: string; role: string; name: string; email: string };

async function currentUser(req: Request): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!session) return null;
  return session.user as CurrentUser;
}

function requireRole(role: "parent" | "staff"): RequestHandler {
  return async (req, res, next) => {
    try {
      const user = await currentUser(req);
      if (!user) return res.status(401).json({ message: "Войдите в аккаунт, чтобы продолжить." });
      if (user.role !== role) return res.status(403).json({ message: "У вас нет доступа к этому разделу." });
      res.locals.user = user;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

await migrateAuthAndRequests();

// Публичная регистрация закрыта: демонстрационные аккаунты создаются отдельной seed-командой.
app.post("/api/auth/sign-up/email", (_req, res) => res.status(403).json({ message: "Регистрация в учебном прототипе отключена." }));
// Better Auth должен получить исходный body до express.json().
app.all("/api/auth/*", toNodeHandler(auth));
app.use(express.json());
app.use(express.static(publicDir));

const requestSchema = z.object({
  childAge: z.coerce.number().int().min(4).max(12),
  district: z.string().trim().min(2),
  convenientTime: z.string().trim().min(2),
  contactMethod: z.enum(["Телефон", "Telegram", "Электронная почта"]),
  contact: z.string().trim().min(3),
  direction: z.string().trim().max(100).optional().default(""),
  budget: z.string().trim().max(100).optional().default(""),
});

app.get("/api/me", async (req, res, next) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ message: "Войдите в аккаунт." });
    return res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/requests", requireRole("parent"), async (req, res, next) => {
  try {
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Проверьте поля формы и попробуйте ещё раз." });
    const value = parsed.data;
    const user = res.locals.user as CurrentUser;
    const result = db.prepare(`
      INSERT INTO requests (child_age, district, convenient_time, contact_method, contact, direction, budget, owner_id)
      VALUES (@childAge, @district, @convenientTime, @contactMethod, @contact, @direction, @budget, @ownerId)
    `).run({ ...value, ownerId: user.id });
    return res.status(201).json({ id: Number(result.lastInsertRowid), message: "Заявка принята." });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/requests/me", requireRole("parent"), (req, res) => {
  const user = res.locals.user as CurrentUser;
  const requests = db.prepare(`
    SELECT id, child_age AS childAge, district, convenient_time AS convenientTime,
      contact_method AS contactMethod, contact, direction, budget, created_at AS createdAt
    FROM requests WHERE owner_id = ? ORDER BY created_at DESC, id DESC
  `).all(user.id);
  return res.json({ requests });
});

app.get("/api/requests/inbox", requireRole("staff"), (req, res) => {
  const parsedPage = z.coerce.number().int().min(1).max(1_000_000).safeParse(req.query.page ?? "1");
  if (!parsedPage.success) return res.status(400).json({ message: "Номер страницы должен быть положительным числом." });
  const page = parsedPage.data;
  const pageSize = 10;
  const totalCount = (db.prepare("SELECT COUNT(*) AS count FROM requests").get() as { count: number }).count;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const requests = db.prepare(`
    SELECT r.id, r.child_age AS childAge, r.district, r.convenient_time AS convenientTime,
      r.contact_method AS contactMethod, r.contact, r.direction, r.budget,
      r.created_at AS createdAt, u.name AS ownerName, u.email AS ownerEmail
    FROM requests r LEFT JOIN user u ON u.id = r.owner_id
    ORDER BY r.created_at DESC, r.id DESC
    LIMIT ? OFFSET ?
  `).all(pageSize, (page - 1) * pageSize);
  return res.json({ requests, page, pageSize, totalCount, totalPages });
});

app.get("/my-requests", async (req, res, next) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.redirect("/login.html?next=%2Fmy-requests");
    if (user.role !== "parent") return res.status(403).send("Раздел доступен родителю.");
    return res.sendFile(path.join(privateDir, "my-requests.html"));
  } catch (error) { return next(error); }
});

app.get("/staff/requests", async (req, res, next) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.redirect("/login.html?next=%2Fstaff%2Frequests");
    if (user.role !== "staff") return res.status(403).send("Раздел доступен сотруднику.");
    return res.sendFile(path.join(privateDir, "staff-requests.html"));
  } catch (error) { return next(error); }
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.get("/", (_req, res) => res.sendFile(path.join(publicDir, "index.html")));

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  return res.status(500).json({ message: "Не удалось обработать запрос. Попробуйте позже." });
});

app.listen(port, () => console.log(`Рядом is running at http://localhost:${port}`));
