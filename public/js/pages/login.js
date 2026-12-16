import { api } from "../api.js";
import { isLoggedIn, safeNext, saveSession } from "../auth.js";
import { initLayout } from "../layout.js";
import { clearFieldErrors, flash, param, setFieldError, showFormError, withBusy } from "../ui.js";

const next = safeNext(param("next"));

if (isLoggedIn()) {
  location.replace(next);
} else {
  initLayout({ active: null });

  // Keep ?next= when the user switches to the sign-up page.
  const registerLink = document.getElementById("register-link");
  if (param("next")) registerLink.href = `/register.html?next=${encodeURIComponent(next)}`;

  const form = document.getElementById("login-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    const email = form.email.value.trim();
    const password = form.password.value;

    if (!email) return setFieldError(form, "email", "Enter your e-mail.");
    if (!password) return setFieldError(form, "password", "Enter your password.");

    const button = form.querySelector('button[type="submit"]');
    try {
      const session = await withBusy(button, "Logging in…", () =>
        api("/auth/login", { method: "POST", body: { email, password }, auth: false }),
      );
      saveSession(session);
      flash(`Welcome back, ${session.user.full_name}!`);
      location.assign(next);
    } catch (error) {
      // 401 (wrong e-mail or password) is shown in the banner above the form.
      showFormError(form, error);
    }
  });
}
