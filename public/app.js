const form = document.querySelector("#request-form");
const message = document.querySelector("#form-message");
const submitButton = form.querySelector("button[type=submit]");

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
      showMessage(data.message || "Проверьте заполнение формы.", "error");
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
