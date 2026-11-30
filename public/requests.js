const list = document.querySelector("#request-list");
const pageType = window.location.pathname === "/staff/requests" ? "staff" : "parent";
const apiUrl = pageType === "staff" ? "/api/requests/inbox" : "/api/requests/me";
const labels = { childAge: "Возраст", district: "Район / школа", convenientTime: "Удобное время", contactMethod: "Связь", contact: "Контакт", direction: "Направление", budget: "Бюджет", ownerName: "Родитель", ownerEmail: "Почта", createdAt: "Создана" };

function formatDate(value) {
  return new Date(`${value.replace(" ", "T")}Z`).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });
}

function cardFor(request) {
  const card = document.createElement("article");
  card.className = "request-card";
  const title = document.createElement("h2");
  title.textContent = `Заявка №${request.id}`;
  card.append(title);
  const details = document.createElement("dl");
  for (const [key, label] of Object.entries(labels)) {
    if (request[key] === undefined || request[key] === null || request[key] === "") continue;
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = key === "createdAt" ? formatDate(request[key]) : String(request[key]);
    details.append(dt, dd);
  }
  card.append(details);
  return card;
}

fetch(apiUrl, { credentials: "same-origin" }).then(async (response) => {
  if (!response.ok) throw new Error("Не удалось загрузить заявки. Проверьте, что вы вошли под нужной ролью.");
  const data = await response.json();
  const requests = data.requests ?? [];
  list.replaceChildren();
  if (!requests.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Пока заявок нет.";
    list.append(empty);
    return;
  }
  for (const request of requests) list.append(cardFor(request));
}).catch((error) => {
  const empty = document.createElement("p");
  empty.className = "empty-state error-state";
  empty.textContent = error.message;
  list.replaceChildren(empty);
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  await fetch("/api/auth/sign-out", { method: "POST", credentials: "same-origin" });
  window.location.assign("/login.html");
});
