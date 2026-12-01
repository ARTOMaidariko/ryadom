const form = document.querySelector("#login-form");
const message = document.querySelector("#login-message");
const params = new URLSearchParams(window.location.search);
const requestedNext = params.get("next") || "/";
const allowedNext = new Set(["/my-requests", "/staff/requests"]);
const next = allowedNext.has(requestedNext) ? requestedNext : null;

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.className = "form-message";
  const body = Object.fromEntries(new FormData(form).entries());
  try {
    const response = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) {
      message.textContent = "Не удалось войти. Проверьте почту и пароль.";
      message.className = "form-message error";
      return;
    }
    const userResponse = await fetch("/api/me", { credentials: "same-origin" });
    const current = await userResponse.json();
    const destination = current.user?.role === "staff"
      ? "/staff/requests"
      : (next === "/my-requests" ? next : "/my-requests");
    window.location.assign(destination);
  } catch {
    message.textContent = "Не удалось связаться с сервером. Попробуйте ещё раз.";
    message.className = "form-message error";
  }
});
