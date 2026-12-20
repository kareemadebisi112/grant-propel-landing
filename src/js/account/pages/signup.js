import { api, session } from "../api.js";
import { $, busy, formValues, initPasswordToggles, notify, clearInvalid, passwordProblem } from "../ui.js";

export function init() {
  initPasswordToggles();
  const form = $("#signup-form");
  const notice = $("[data-notice]", form);
  const submit = $("button[type=submit]", form);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearInvalid(form);
    const v = formValues(form);
    const missing = ["first_name", "last_name", "email", "password"].find((k) => !v[k]);
    if (missing) {
      $("#" + missing).setAttribute("aria-invalid", "true");
      $("#" + missing).focus();
      return notify(notice, "error", "Please fill in every field.");
    }
    const weak = passwordProblem(v.password);
    if (weak) {
      $("#password").setAttribute("aria-invalid", "true");
      return notify(notice, "error", weak, { focus: true });
    }
    if (!form.elements.agree.checked) {
      form.elements.agree.setAttribute("aria-invalid", "true");
      form.elements.agree.focus();
      return notify(notice, "error", "Please tick the box to agree to the Terms of Service and Privacy Policy.", { focus: true });
    }
    notify(notice, "info", "");
    busy(submit, true, "Creating your account");
    const created = await api.signUp({ email: v.email, password: v.password, first_name: v.first_name, last_name: v.last_name, accept_terms: true, marketing_opt_in: form.elements.marketing.checked });
    if (!created.ok) {
      busy(submit, false);
      const exists = /already registered/i.test(created.message);
      return notify(notice, "error", created.message, { focus: true, link: exists ? { href: "/account/signin/", text: "Sign in instead." } : undefined });
    }
    // Sign-up returns no tokens, so sign in with the same details. The verification code is already on its way.
    session.pendingEmail = v.email.toLowerCase();
    const signedIn = await api.signIn(v.email, v.password);
    if (signedIn.ok) {
      const { access, refresh } = signedIn.data.data;
      session.set(access, refresh);
      location.assign("/account/verify/");
    } else {
      // The account exists but the automatic sign-in failed. Say why when it was the rate limit.
      location.assign("/account/signin/?created=1" + (signedIn.status === 429 ? "&wait=1" : ""));
    }
  });
}
