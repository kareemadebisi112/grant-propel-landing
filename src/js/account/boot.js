// Runs on every account page: guards by data-auth, shows the nav, then loads the page's own module.
//   data-auth="guest"   sign-up, sign-in, forgot: signed-in people are sent to the overview
//   data-auth="open"    reset password: works whether or not someone is signed in
//   data-auth="verify"  the verify screen: needs a session or a just-created account
//   data-auth="private" everything else: needs a session and a verified email
import { api, session, signOut, signedOutRedirect } from "./api.js";
import { $, $$, el } from "./ui.js";

const page = document.body.dataset.page;
const mode = document.body.dataset.auth;

function showNav(signOutOnly = false, email = "") {
  const nav = $("[data-nav]");
  $("[data-user]").hidden = false;
  $("[data-user-email]").textContent = email;
  document.body.classList.toggle("has-side", !signOutOnly);
  nav.hidden = signOutOnly;
  $("[data-site-link]").hidden = true;
  if (!signOutOnly) setupMenu();
  const current = $(`[data-nav-link="${page}"]`);
  if (current) current.setAttribute("aria-current", "page");
  $("[data-signout]").addEventListener("click", async () => {
    await signOut();
    location.assign("/account/signin/");
  });
}

// Hamburger on phones: the nav and sign out live in a panel that opens under the logo bar.
function setupMenu() {
  const btn = $("[data-menu]"), header = $(".acct-header");
  btn.hidden = false;
  const set = (open) => { header.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { set(false); btn.focus(); } });
  document.addEventListener("pointerdown", (e) => { if (!header.contains(e.target)) set(false); });
  matchMedia("(min-width: 900px)").addEventListener("change", () => set(false));
}

function loading(text = "Loading") {
  const main = $("#main");
  const box = el("div", { class: "loading", role: "status" }, el("span", { class: "spinner", "aria-hidden": "true" }), el("span", { text }));
  box.dataset.loading = "";
  main.prepend(box);
  return () => box.remove();
}

async function start() {
  if (mode === "guest" || mode === "open") {
    if (mode === "guest" && session.signedIn) { location.replace("/account/"); return; }
    return load({ account: null });
  }
  if (!session.signedIn) {
    if (mode === "verify" && session.pendingEmail) return load({ account: null });
    return signedOutRedirect();
  }
  const content = $$("#main > :not([data-loading])").filter((n) => !n.hidden); // only what is visible now
  content.forEach((n) => (n.hidden = true));
  const done = loading();
  const res = await api.account();
  done();
  if (!res.ok) { content.forEach((n) => (n.hidden = false)); return load({ account: null, error: res.message }); }
  const account = res.data.data;
  if (mode === "private" && !account.email_verified) { location.replace("/account/verify/"); return; }
  if (mode === "verify" && account.email_verified) { location.replace("/account/"); return; }
  showNav(mode === "verify", account.email);
  if (mode === "private") import("./nav.js").then((m) => m.setupNav()); // move between pages without reloading
  content.forEach((n) => (n.hidden = false));
  return load({ account });
}

async function load(ctx) {
  const mod = await import(`./pages/${page}.js`);
  await mod.init(ctx);
}

start().catch((err) => {
  console.error(err);
  const main = $("#main");
  main.replaceChildren(el("p", { class: "notice notice--error", role: "alert", text: "Something went wrong loading this page. Please refresh and try again." }));
});
