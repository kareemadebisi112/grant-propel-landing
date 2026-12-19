import { api, session, signOut } from "../api.js";
import { $, busy, notify } from "../ui.js";

const COOLDOWN = 60;

export function init({ account }) {
  const email = (account && account.email) || session.pendingEmail;
  if (!email) return location.replace("/account/signin/");
  session.pendingEmail = email;
  $("[data-email]").textContent = email;

  const form = $("#verify-form");
  const input = $("#otp");
  const notice = $("[data-notice]");
  const submit = $("button[type=submit]", form);
  const resend = $("[data-resend]");
  const wait = $("[data-wait]");
  input.focus();

  input.addEventListener("input", () => { input.value = input.value.replace(/\D/g, "").slice(0, 6); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = input.value.trim();
    if (!/^\d{6}$/.test(code)) { input.setAttribute("aria-invalid", "true"); input.focus(); return notify(notice, "error", "Enter the 6-digit code from your email."); }
    input.removeAttribute("aria-invalid");
    busy(submit, true, "Checking");
    const res = await api.verifyEmail(email, code);
    if (!res.ok) {
      busy(submit, false);
      input.setAttribute("aria-invalid", "true");
      const text = res.status === 404 ? "That code isn't right, or it has expired. Check the latest email, or send a new code." : res.message;
      return notify(notice, "error", text, { focus: true });
    }
    session.pendingEmail = null;
    // Signed in already (the usual case after sign-up): go set up the profile. Otherwise sign in first.
    location.assign(session.signedIn ? "/account/profile/?welcome=1" : "/account/signin/?verified=1");
  });

  let timer = null;
  function cooldown(seconds) {
    resend.disabled = true;
    let left = seconds;
    wait.textContent = `You can ask again in ${left} seconds.`;
    clearInterval(timer);
    timer = setInterval(() => {
      left -= 1;
      if (left <= 0) { clearInterval(timer); resend.disabled = false; wait.textContent = ""; }
      else wait.textContent = `You can ask again in ${left} seconds.`;
    }, 1000);
  }
  cooldown(COOLDOWN); // a code was just sent at sign-up or sign-in

  resend.addEventListener("click", async () => {
    resend.disabled = true;
    const res = await api.verifyEmail(email);
    if (!res.ok) { resend.disabled = false; return notify(notice, "error", res.message, { focus: true }); }
    notify(notice, "ok", "A new code is on its way. The old one no longer works.", { focus: true });
    cooldown(COOLDOWN);
  });

  $("[data-restart]").addEventListener("click", async () => {
    await signOut();
    location.assign("/account/signup/");
  });
}
