import { api, session, safeNext } from "../api.js";
import { $, busy, formValues, initPasswordToggles, notify, clearInvalid } from "../ui.js";

const FLAGS = [
  ["expired", "info", "Your session ended. Please sign in again."],
  ["verified", "ok", "Email verified. Sign in to continue."],
  ["pw", "ok", "Password changed. Sign in with your new password."],
  ["deleted", "ok", "Your account has been deleted."],
  ["wait", "info", "Your account is ready, but we couldn't sign you in just now because of too many tries. Wait a minute, then sign in with the same email and password to verify your email."],
  ["created", "info", "Your account is ready. Sign in to verify your email."],
  ["reset", "ok", "Password updated. Sign in with your new password."],
];

export function init() {
  initPasswordToggles();
  const params = new URLSearchParams(location.search);
  const form = $("#signin-form");
  const flash = $("[data-notice]");
  for (const [key, kind, text] of FLAGS) if (params.has(key)) { notify(flash, kind, text); break; }
  if (params.has("created") && session.pendingEmail) $("#email").value = session.pendingEmail; // they just typed it on sign-up
  const submit = $("button[type=submit]", form);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearInvalid(form);
    const { email, password } = formValues(form);
    if (!email || !password) {
      (email ? $("#password") : $("#email")).setAttribute("aria-invalid", "true");
      (email ? $("#password") : $("#email")).focus();
      return notify(flash, "error", "Enter your email address and password.");
    }
    busy(submit, true, "Signing in");
    const res = await api.signIn(email, password);
    if (!res.ok) {
      busy(submit, false);
      return notify(flash, "error", res.status === 401 ? "That email and password don't match. Try again, or reset your password." : res.message, { focus: true });
    }
    const { access, refresh, user } = res.data.data;
    session.set(access, refresh);
    if (!user.email_verified) {
      session.pendingEmail = user.email;
      return location.assign("/account/verify/");
    }
    location.assign(safeNext(params.get("next")));
  });
}
