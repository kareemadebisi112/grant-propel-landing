import { api } from "../api.js";
import { $, busy, formValues, notify } from "../ui.js";

export function init() {
  const form = $("#forgot-form");
  const notice = $("[data-notice]");
  const submit = $("button[type=submit]", form);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { email } = formValues(form);
    if (!email) { $("#email").setAttribute("aria-invalid", "true"); $("#email").focus(); return notify(notice, "error", "Enter your email address."); }
    busy(submit, true, "Sending");
    const res = await api.forgotPassword(email);
    busy(submit, false);
    if (!res.ok) return notify(notice, "error", res.message, { focus: true });
    // The same answer for every address, so nobody can use this page to find out who has an account.
    notify(notice, "ok", "If an account exists for that email, a reset link is on its way. It can take a few minutes. Check your spam folder too.", { focus: true });
    form.reset();
  });
}
