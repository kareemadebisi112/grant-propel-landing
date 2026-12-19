import { api, session } from "../api.js";
import { $, busy, formValues, initPasswordToggles, notify, clearInvalid, passwordProblem, go } from "../ui.js";

// The link in the reset email lands here: /account/reset/?uid=...&token=...
export function init() {
  initPasswordToggles();
  const params = new URLSearchParams(location.search);
  const uid = params.get("uid") || "", token = params.get("token") || "";
  history.replaceState(null, "", location.pathname); // keep the one-use token out of the address bar and history

  const expired = (title = "This link has expired") => {
    $("[data-title]").textContent = title;
    $("[data-lede]").hidden = true;
    $("[data-form-card]").hidden = true;
    $("[data-expired]").hidden = false;
  };
  if (!uid || !token) return expired();

  const form = $("#reset-form");
  const notice = $("[data-notice]");
  const submit = $("button[type=submit]", form);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearInvalid(form);
    const v = formValues(form);
    const weak = passwordProblem(v.new_password1);
    if (weak) { $("#new_password1").setAttribute("aria-invalid", "true"); $("#new_password1").focus(); return notify(notice, "error", weak.replace("Your password", "Your new password"), { focus: true }); }
    if (v.new_password1 !== v.new_password2) { $("#new_password2").setAttribute("aria-invalid", "true"); return notify(notice, "error", "The two passwords don't match. Type the same password in both boxes.", { focus: true }); }
    notify(notice, "info", "");
    busy(submit, true, "Changing");
    const res = await api.resetConfirm({ uid, token, new_password1: v.new_password1, new_password2: v.new_password2 });
    if (res.ok) { session.clear(); return go("/account/signin/?reset=1"); }
    busy(submit, false);
    if (res.status === 400 && /invalid|expired|token|link/i.test(res.message || "") && !/password/i.test(res.message || "")) return expired();
    notify(notice, "error", res.message, { focus: true });
  });
}
