import { api } from "../api.js";
import { PLAN_NAME, PRICE_LABEL, SUPPORT_EMAIL } from "../config.js";
import { $, el, notify, formatDate } from "../ui.js";

const icon = (id) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#" + id);
  svg.append(use);
  return svg;
};

// First Thursday of the month: this month's if it is still ahead, otherwise next month's.
function nextIssue(now = new Date()) {
  const first = (y, m) => { const d = new Date(y, m, 1); d.setDate(1 + ((4 - d.getDay() + 7) % 7)); return d; };
  let d = first(now.getFullYear(), now.getMonth());
  if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d = first(now.getFullYear(), now.getMonth() + 1);
  return d;
}
const longDate = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

function missingFields(account, profile) {
  const p = profile || {};
  return [
    ["Organization type", p.org_type ? (p.org_type === "nonprofit" ? "Nonprofit" : "Small business") : "", "Add type"],
    ["State", p.location_state || "", "Add state"],
    ["City", p.location_city || "", "Add city"],
    ["What your organization does", (p.sectors || []).join(", "), "Add sectors"],
  ];
}

export async function init({ account }) {
  $("[data-greeting]").textContent = account.first_name ? `Welcome, ${account.first_name}` : "Your account";
  const notice = $("[data-notice]");
  const params = new URLSearchParams(location.search);

  let billing = (await api.billingStatus()).data?.data;
  if (params.get("checkout") === "success" && !(billing && billing.is_subscribed)) {
    // Stripe's webhook can land a second or two after the person returns. Check again before saying anything.
    notify(notice, "info", "Confirming your payment. This takes a few seconds.");
    for (let i = 0; i < 10 && !(billing && billing.is_subscribed); i++) {
      await new Promise((r) => setTimeout(r, 1500));
      billing = (await api.billingStatus()).data?.data;
    }
    if (billing && billing.is_subscribed) notify(notice, "ok", "You're subscribed. Welcome aboard.");
    else notify(notice, "warn", "We haven't seen your payment yet. If you were charged, it can take a minute to show up. Refresh this page, or write to us if it doesn't.", { link: { href: `mailto:${SUPPORT_EMAIL}`, text: SUPPORT_EMAIL } });
  } else if (params.get("checkout") === "canceled") {
    notify(notice, "info", "Checkout was canceled. You haven't been charged.");
  } else if (billing && billing.status === "past_due") {
    notify(notice, "warn", "Your last payment didn't go through. Update your card so your emails keep coming.", { link: { href: "/account/billing/", text: "Go to billing" } });
  }

  const subscribed = Boolean(billing && billing.is_subscribed);
  const profile = (await api.profile()).data?.data;
  const fields = missingFields(account, profile);
  const done = fields.filter((f) => f[1]).length;
  const complete = Boolean(account.profile_complete);
  const root = $("[data-overview]");

  // The one next step.
  let title, text, href, label;
  if (!complete) { title = "Finish your profile"; text = "We still need a few details about your organization. It takes about two minutes, and your matches depend on it."; href = "/account/profile/"; label = "Finish profile"; }
  else if (!subscribed) { title = `Subscribe to ${PLAN_NAME}`; text = "Your profile is ready. Subscribe to get your matched grants by email each month."; href = "/account/billing/"; label = "Subscribe"; }
  if (title) {
    const bar = el("div", { class: "progress", role: "img", "aria-label": `${done} of 4 details done` }, ...fields.map((f) => el("i", { class: f[1] ? "is-done" : "" })));
    root.append(el("section", { class: "next", "aria-labelledby": "next-title" },
      el("div", { class: "next__body" }, el("h2", { id: "next-title", text: title }), el("p", { text })),
      el("div", {}, bar, el("p", { class: "progress-text", text: `${done} of 4 details done` })),
      el("div", { class: "btn-row" }, el("a", { class: "btn btn--on-dark", href, text: label }))));
    $("[data-lede]").textContent = "Here is where things stand.";
  } else {
    $("[data-lede]").textContent = "You're all set.";
  }

  // Three facts, all from the API.
  const ends = subscribed && billing.cancel_at_period_end;
  const issue = longDate(nextIssue());
  const pill = (on, text, withIcon) => el("span", { class: "pill" + (on ? " pill--on" : "") }, ...(withIcon ? [icon(on ? "i-check" : "i-alert")] : []), text);
  root.append(el("div", { class: "fact-row" },
    el("article", { class: "card fact" }, el("p", { class: "fact__label", text: "Your profile" }), el("p", { class: "fact__figure", text: `${done} of 4` }),
      el("p", { class: "fact__detail", text: complete ? "Everything we need for matching is in." : "Needed before we can match grants." }), pill(complete, complete ? "Complete" : "Needs details", true)),
    el("article", { class: "card fact" }, el("p", { class: "fact__label", text: "Your plan" }), el("p", { class: "fact__figure", text: PLAN_NAME }),
      el("p", { class: "fact__detail", text: subscribed ? (ends ? `Ends on ${formatDate(billing.current_period_end)}.` : `Renews on ${formatDate(billing.current_period_end)}.`) : `${PRICE_LABEL}, billed by Stripe. Cancel any time.` }),
      pill(subscribed && !ends, subscribed ? (ends ? "Ending" : "Active") : "Not subscribed", subscribed && !ends)),
    el("article", { class: "card fact" }, el("p", { class: "fact__label", text: "Your next email" }), el("p", { class: "fact__figure", text: issue }),
      el("p", { class: "fact__detail", text: subscribed && !ends ? "Grants go out on the first Thursday of each month." : "Grants go out on the first Thursday of each month. Subscribe to get it." }))));

  // Detail panels.
  const list = el("ul", { class: "check" }, ...fields.map(([name, value, cta]) => {
    const li = el("li", { class: value ? "is-done" : "" },
      el("span", { class: "check__mark" }, ...(value ? [icon("i-check")] : [])),
      el("span", { class: "check__text" }, el("strong", { text: name }), el("span", { text: value || "Not added yet" })));
    if (!value) li.append(el("a", { href: "/account/profile/", text: cta }));
    return li;
  }));
  const rows = el("dl", { class: "rows" },
    el("div", {}, el("dt", { text: "Plan" }), el("dd", { text: PLAN_NAME })),
    el("div", {}, el("dt", { text: "Price" }), el("dd", { text: PRICE_LABEL })),
    el("div", {}, el("dt", { text: "Status" }), el("dd", { text: subscribed ? (ends ? "Ending" : "Active") : "Not subscribed" })));
  root.append(el("div", { class: "panels" },
    el("section", { class: "card" }, el("h2", { text: "What we use to match grants" }), list),
    el("section", { class: "card" }, el("h2", { text: "Billing" }), rows,
      el("div", { class: "btn-row" }, el("a", { class: "btn btn--secondary", href: "/account/billing/", text: subscribed ? "Manage billing" : "Subscribe" })))));
}
