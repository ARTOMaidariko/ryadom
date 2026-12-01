const form = document.querySelector("#request-form");
const message = document.querySelector("#form-message");
const submitButton = form.querySelector("button[type=submit]");
fetch("/api/me")
  .then(async (response) => {
    if (!response.ok) return;
    const data = await response.json();
    const authNote = document.querySelector("#request-auth-note");
    if (authNote && data.user.role === "parent") authNote.hidden = true;
    if (authNote && data.user.role === "staff") {
      authNote.textContent = "Вы вошли как сотрудник. Отправить заявку можно только из аккаунта родителя.";
    }
    const link = document.querySelector("#account-link");
    if (link) {
      link.href = data.user.role === "staff" ? "/staff/requests" : "/my-requests";
      link.textContent = data.user.role === "staff" ? "Входящие заявки" : "Мои заявки";
    }
  })
  .catch(() => {});

function showMessage(text, kind) {
  message.textContent = text;
  message.className = `form-message ${kind}`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.className = "form-message";
  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());
  payload.childAge = Number(payload.childAge);

  submitButton.disabled = true;
  submitButton.textContent = "Отправляем…";
  try {
    const response = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401) {
        showMessage("Чтобы отправить заявку, войдите как родитель. ", "error");
        const link = document.createElement("a");
        link.href = "/login.html?next=%2F#request";
        link.textContent = "Войти";
        message.append(link);
      } else {
        showMessage(data.message || "Проверьте заполнение формы.", "error");
      }
      return;
    }
    form.reset();
    showMessage("Спасибо! Заявка принята. Мы свяжемся с вами указанным способом.", "success");
  } catch {
    showMessage("Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Отправить заявку <span aria-hidden="true">→</span>';
  }
});
