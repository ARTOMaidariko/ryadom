import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { db, initializeRequestsTable } from "./db.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(currentDir, "../public");

initializeRequestsTable();
app.use(express.json());
app.use(express.static(publicDir));

const requestSchema = z.object({
  childAge: z.coerce.number().int().min(4, "Возраст ребёнка — от 4 лет.").max(12, "Возраст ребёнка — до 12 лет."),
  district: z.string().trim().min(2, "Укажите район или школу."),
  convenientTime: z.string().trim().min(2, "Укажите удобные дни или время."),
  contactMethod: z.enum(["Телефон", "Telegram", "Электронная почта"]),
  contact: z.string().trim().min(3, "Укажите контакт для ответа."),
  direction: z.string().trim().max(100).optional().default(""),
  budget: z.string().trim().max(100).optional().default(""),
});

app.post("/api/requests", (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    const labels: Record<string, string> = {
      childAge: "Выберите возраст ребёнка от 4 до 12 лет.",
      district: "Укажите район или школу.",
      convenientTime: "Укажите удобные дни или время.",
      contactMethod: "Выберите способ связи.",
      contact: "Укажите контакт для ответа.",
    };
    const errors = parsed.error.issues.map((issue) => {
      const field = String(issue.path[0] ?? "");
      return labels[field] ?? "Проверьте заполнение формы.";
    });
    return res.status(400).json({ message: errors[0] ?? "Проверьте заполнение формы.", errors });
  }

  const value = parsed.data;
  const result = db.prepare(`
    INSERT INTO requests (child_age, district, convenient_time, contact_method, contact, direction, budget)
    VALUES (@childAge, @district, @convenientTime, @contactMethod, @contact, @direction, @budget)
  `).run(value);

  return res.status(201).json({ id: Number(result.lastInsertRowid), message: "Заявка принята." });
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.get("/", (_req, res) => res.sendFile(path.join(publicDir, "index.html")));

app.listen(port, () => {
  console.log(`Рядом is running at http://localhost:${port}`);
});
