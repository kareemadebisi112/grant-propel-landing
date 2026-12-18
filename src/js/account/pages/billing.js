import { api } from "../api.js";
import { $, el, busy, notify, formatDate, go } from "../ui.js";

const STATUS_TEXT = {
  active: "Active", trialing: "Active", past_due: "Payment failed", canceled: "Ended", unpaid: "Unpaid",
  incomplete: "Not finished", incomplete_expired: "Expired", paused: "Paused", none: "Not subscribed",
};

export async function init({ account }) {
  const notice = $("[data-notice]");
  const facts = $("[data-facts]");
  const actions = $("[data-actions]");
  const inter = $("[data-interstitial]");

  async function render() {
    const res = await api.billingStatus();
    if (!res.ok) return notify(notice, "error", res.message);
    const b = res.data.data;
    facts.replaceChildren();
    actions.replaceChildren();
    const row = (k, v) => facts.append(el("div", {}, el("dt", { text: k }), el("dd", {}, v)));
    const on = b.is_subscribed && !b.cancel_at_period_end && b.status !== "past_due";
    row("Status", el("span", { class: "pill" + (on ? " pill--on" : "") }, STATUS_TEXT[b.status] || b.status));
    if (b.is_subscribed && b.current_period_end) row(b.cancel_at_period_end ? "Ends on" : "Renews on", document.createTextNode(formatDate(b.current_period_end)));

    if (b.is_subscribed && b.cancel_at_period_end) {
      notify(notice, "info", `Your subscription is cancelled. You'll keep getting issues until ${formatDate(b.current_period_end)}.`);
      actions.append(button("Resume subscription", "primary", resume), button("Manage billing", "secondary", openPortal));
    } else if (b.is_subscribed) {
      if (b.status === "past_due") notify(notice, "warn", "Your last payment didn't go through. Update your card to keep your emails coming.");
      actions.append(button("Manage billing", "primary", openPortal));
    } else {
      actions.append(button("Subscribe", "primary", subscribe));
      if (b.can_manage) actions.append(button("Manage billing", "secondary", openPortal));
    }
  }

  function button(label, kind, handler) {
    const b = el("button", { class: "btn btn--" + kind, type: "button", text: label });
    b.addEventListener("click", () => handler(b));
    return b;
  }

  async function openPortal(btn) {
    busy(btn, true, "Opening");
    const res = await api.portal();
    if (!res.ok) { busy(btn, false); return notify(notice, "error", res.message, { focus: true }); }
    go(res.data.data.url);
  }

  async function resume(btn) {
    busy(btn, true, "Resuming");
    const res = await api.resume();
    busy(btn, false);
    if (!res.ok) return notify(notice, "error", res.message, { focus: true });
    notify(notice, "ok", "Welcome back. Your subscription will keep renewing and your emails continue.");
    await render();
  }

  // Checkout never blocks on the profile or the match check: it warns, and the person decides.
  async function subscribe(btn) {
    busy(btn, true, "Preparing checkout");
    const res = await api.checkout();
    if (!res.ok) { busy(btn, false); return notify(notice, "error", res.message, { focus: true }); }
    const { url, profile_complete, has_matches } = res.data.data;
    if (profile_complete && has_matches !== false) return go(url);
    busy(btn, false);
    $("[data-plan]").hidden = true;
    inter.hidden = false;
    const title = $("[data-i-title]");
    const text = $("[data-i-text]");
    const acts = $("[data-i-actions]");
    acts.replaceChildren();
    if (!profile_complete) {
      title.textContent = "Your profile isn't finished";
      text.textContent = "We can't match grants to you until it is, so your first email would have nothing in it. You can finish it now (it takes a couple of minutes) or subscribe anyway and finish later.";
      acts.append(el("a", { class: "btn btn--primary", href: "/account/profile/", text: "Finish my profile" }), el("a", { class: "btn btn--secondary", href: url, text: "Continue to payment" }));
    } else {
      title.textContent = "Nothing in our list fits your profile right now";
      text.textContent = "New grants are added all the time. If you subscribe, we'll check every month, and we'll tell you when nothing fits. You can also update your profile first.";
      acts.append(el("a", { class: "btn btn--primary", href: url, text: "Continue to payment" }), el("a", { class: "btn btn--secondary", href: "/account/profile/", text: "Review my profile" }));
    }
    title.focus?.();
  }

  await render();
}
