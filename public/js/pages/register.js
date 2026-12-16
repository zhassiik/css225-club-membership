import { api } from "../api.js";
import { isLoggedIn, safeNext, saveSession } from "../auth.js";
import { initLayout } from "../layout.js";
import { clearFieldErrors, flash, param, setFieldError, showFormError, withBusy } from "../ui.js";

const next = safeNext(param("next"));

/** Same rules as the backend, checked first in the browser for quick feedback. */
function validate(values) {
  if (values.full_name.length < 2) return ["full_name", "Name must be at least 2 characters."];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return ["email", "Enter a valid e-mail."];
  if (values.password.length < 8) return ["password", "Password must be at least 8 characters."];
  if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    return ["password", "Password must contain a letter and a digit."];
  }
  if (values.password !== values.confirm) return ["confirm", "Passwords do not match."];
  return null;
}

if (isLoggedIn()) {
  location.replace(next);
} else {
  initLayout({ active: null });

  const form = document.getElementById("register-form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    const values = {
      full_name: form.full_name.value.trim(),
      email: form.email.value.trim(),
      password: form.password.value,
      confirm: form.confirm.value,
    };

    const problem = validate(values);
    if (problem) return setFieldError(form, ...problem);

    const button = form.querySelector('button[type="submit"]');
    try {
      await withBusy(button, "Creating account…", async () => {
        const { full_name, email, password } = values;
        await api("/auth/register", { method: "POST", body: { full_name, email, password }, auth: false });
        // Log in right away so the user does not have to type the password twice.
        const session = await api("/auth/login", {
          method: "POST", body: { email, password }, auth: false,
        });
        saveSession(session);
        flash(`Welcome to ClubHub, ${session.user.full_name}!`);
        location.assign(next);
      });
    } catch (error) {
      if (error.status === 409) {
        setFieldError(form, "email", "An account with this e-mail already exists.");
      } else {
        showFormError(form, error); // 422 → messages under the fields
      }
    }
  });
}
