import { api, signOut } from "../api.js";
import { $, el, busy, notify, formValues, initPasswordToggles, formatDate, clearInvalid, passwordProblem } from "../ui.js";
import { SUPPORT_EMAIL } from "../config.js";

export async function init({ account }) {
  initPasswordToggles();
  $("[data-email]").textContent = account.email;

  // ---- name
  const nameForm = $("#name-form");
  nameForm.elements.first_name.value = account.first_name || "";
  nameForm.elements.last_name.value = account.last_name || "";
  const nameNotice = $("[data-notice-name]");
  nameForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = formValues(nameForm);
    if (!v.first_name || !v.last_name) return notify(nameNotice, "error", "Enter your first and last name.");
    const btn = $("button[type=submit]", nameForm);
    busy(btn, true, "Saving");
    const res = await api.updateAccount({ first_name: v.first_name, last_name: v.last_name });
    busy(btn, false);
    notify(nameNotice, res.ok ? "ok" : "error", res.ok ? "Saved." : res.message);
  });

  // ---- news and offers (marketing): its own choice, saved as soon as it is changed
  const marketing = $("#marketing");
  const marketingNotice = $("[data-notice-marketing]");
  marketing.checked = Boolean(account.marketing_enabled);
  marketing.disabled = false;
  marketing.addEventListener("change", async () => {
    const wanted = marketing.checked;
    marketing.disabled = true;
    const res = await api.updateAccount({ marketing_enabled: wanted });
    marketing.disabled = false;
    if (!res.ok) { marketing.checked = !wanted; return notify(marketingNotice, "error", res.message, { focus: true }); }
    notify(marketingNotice, "ok", wanted ? "Saved. You'll get occasional news and offers." : "Saved. We won't send you news and offers.");
  });

  // ---- monthly email
  const emailText = $("[data-email-status]");
  const emailActions = $("[data-email-actions]");
  const emailNotice = $("[data-notice-email]");
  const unsubDialog = $("[data-dialog-unsub]");
  let billing = (await api.billingStatus()).data?.data;

  function paintEmail(a) {
    emailActions.replaceChildren();
    if (a.newsletter_enabled) {
      emailText.textContent = billing && billing.is_subscribed
        ? "You're subscribed. Your grants email goes out on the first Thursday of each month."
        : "You haven't subscribed yet, so no issues are being sent.";
      if (billing && billing.is_subscribed && !billing.cancel_at_period_end) {
        emailActions.append(el("button", { class: "btn btn--secondary", type: "button", text: "Unsubscribe", onclick: openUnsub }));
      } else if (!billing || !billing.is_subscribed) {
        emailActions.append(el("a", { class: "btn btn--primary", href: "/account/billing/", text: "Subscribe" }));
      } else {
        emailText.textContent = `You're unsubscribed. Your issues continue until ${formatDate(billing.current_period_end)}.`;
        emailActions.append(el("a", { class: "btn btn--secondary", href: "/account/billing/", text: "Resume on the billing page" }));
      }
    } else {
      emailText.textContent = "You're unsubscribed from the monthly email.";
      emailActions.append(el("a", { class: "btn btn--secondary", href: "/account/billing/", text: "Subscribe again" }));
    }
  }
  paintEmail(account);

  function openUnsub() {
    const end = billing && billing.current_period_end ? ` Billing ends after the period you've already paid for (${formatDate(billing.current_period_end)}), and you won't be charged again.` : "";
    $("[data-unsub-text]").textContent = "This also cancels your paid subscription." + end;
    notify($("[data-notice-unsub]"), "info", "");
    unsubDialog.showModal();
  }
  $("[data-confirm-unsub]").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    busy(btn, true, "Unsubscribing");
    const res = await api.updateAccount({ newsletter_enabled: false });
    busy(btn, false);
    if (!res.ok) return notify($("[data-notice-unsub]"), "error", res.message);
    unsubDialog.close();
    account = res.data.data;
    billing = (await api.billingStatus()).data?.data;
    paintEmail(account);
    if (res.data.data.billing === "failed") {
      // Emails stopped, but Stripe could not be told. Never claim billing ended when it did not.
      notify(emailNotice, "warn", "Your emails have stopped, but we couldn't cancel your billing automatically. We've been alerted. Write to us and we'll sort it out.", { link: { href: `mailto:${SUPPORT_EMAIL}`, text: SUPPORT_EMAIL } });
    } else {
      notify(emailNotice, "ok", "You're unsubscribed. We've emailed you a confirmation.");
    }
  });

  // ---- password
  const pwForm = $("#password-form");
  const pwNotice = $("[data-notice-password]");
  pwForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearInvalid(pwForm);
    const v = formValues(pwForm);
    if (!v.current_password || !v.new_password) return notify(pwNotice, "error", "Enter your current password and a new one.");
    const weak = passwordProblem(v.new_password);
    if (weak) { $("#new_password").setAttribute("aria-invalid", "true"); return notify(pwNotice, "error", weak.replace("Your password", "Your new password")); }
    const btn = $("button[type=submit]", pwForm);
    busy(btn, true, "Changing");
    const res = await api.changePassword(v.current_password, v.new_password);
    if (!res.ok) { busy(btn, false); $("#current_password").setAttribute("aria-invalid", "true"); return notify(pwNotice, "error", res.message, { focus: true }); }
    // Every session is signed out when the password changes, this one included.
    await signOut();
    location.assign("/account/signin/?pw=1");
  });

  // ---- delete
  const delDialog = $("[data-dialog-delete]");
  const delForm = $("#delete-form");
  const delNotice = $("[data-notice-delete]");
  $("[data-delete]").addEventListener("click", () => { delForm.reset(); notify(delNotice, "info", ""); delDialog.showModal(); });
  for (const close of document.querySelectorAll("dialog [data-close]")) close.addEventListener("click", () => close.closest("dialog").close());
  delForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { password } = formValues(delForm);
    if (!password) return notify(delNotice, "error", "Enter your password to confirm.");
    const btn = $("button[type=submit]", delForm);
    busy(btn, true, "Deleting");
    const res = await api.deleteAccount(password);
    if (!res.ok) { busy(btn, false); return notify(delNotice, "error", res.message, { focus: true }); }
    await signOut().catch(() => {});
    location.assign("/account/signin/?deleted=1");
  });
}
