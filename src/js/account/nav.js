// In-place navigation for the signed-in area (Overview, Profile, Billing, Settings).
// Clicking a link fetches the next page, fades the content out and in, and runs that page's module, so the sidebar and
// the session stay put and nothing reloads. Anything unexpected falls back to a normal page load.
import { api } from "./api.js";
import { $, $$, el } from "./ui.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const LEAVE_MS = 130;
const CACHE_MS = 5 * 60 * 1000;

const pages = new Map(); // url -> { at, promise } of the fetched, parsed page
let current = location.pathname + location.search;
let token = 0; // the newest navigation wins
let bar;

const pathOf = (url) => url.pathname + url.search;

function targetOf(a) {
  if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return null;
  if (!a.pathname.startsWith("/account/")) return null;
  if (a.pathname === location.pathname && a.search === location.search) return null; // same page, or just a #hash
  return a;
}

function fetchPage(url) {
  const hit = pages.get(url);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.promise;
  const promise = fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } })
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
    .then((html) => new DOMParser().parseFromString(html, "text/html"));
  pages.set(url, { at: Date.now(), promise });
  promise.catch(() => pages.delete(url));
  return promise;
}

function progress(on) {
  if (!bar) { bar = el("div", { class: "nav-progress", "aria-hidden": "true" }); document.body.append(bar); }
  bar.classList.toggle("is-on", on);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function go(url, { push }) {
  const mine = ++token;
  const target = new URL(url, location.origin);
  const main = $("#main");
  const slow = setTimeout(() => progress(true), 150); // only show the bar if it is taking a moment
  try {
    const leave = reduced.matches ? Promise.resolve() : (main.classList.add("is-leaving"), wait(LEAVE_MS));
    const [doc, res] = await Promise.all([fetchPage(pathOf(target)), api.account(), leave]);
    if (mine !== token) return; // a newer click took over
    const next = doc.body.dataset;
    if (next.auth !== "private" || !res.ok || !res.data.data.email_verified) throw new Error("not an in-place page");
    const account = res.data.data;

    // Swap the content, the title and the sidebar state.
    const incoming = doc.querySelector("#main");
    main.replaceChildren(...Array.from(incoming.childNodes, (n) => document.importNode(n, true)));
    document.title = doc.title;
    document.body.dataset.page = next.page;
    $("[data-user-email]").textContent = account.email;
    for (const link of $$("[data-nav-link]")) {
      if (link.dataset.navLink === next.page) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    closeMenu();
    if (push) history.pushState({ gp: 1 }, "", pathOf(target) + target.hash);
    current = pathOf(target);
    window.scrollTo(0, 0);
    main.classList.remove("is-leaving");
    if (!reduced.matches) { main.classList.remove("is-entering"); void main.offsetWidth; main.classList.add("is-entering"); }
    main.focus({ preventScroll: true });

    const mod = await import(`./pages/${next.page}.js`);
    if (mine !== token) return;
    await mod.init({ account });
  } catch (err) {
    if (mine !== token) return;
    console.warn("Falling back to a full page load:", err);
    location.assign(target.href);
  } finally {
    clearTimeout(slow);
    if (mine === token) { progress(false); main.classList.remove("is-leaving"); }
  }
}

function closeMenu() {
  $(".acct-header").classList.remove("is-open");
  $("[data-menu]").setAttribute("aria-expanded", "false");
}

export function setupNav() {
  history.scrollRestoration = "manual";
  history.replaceState({ gp: 1 }, "");

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = targetOf(e.target.closest("a[href]"));
    if (!a) return;
    e.preventDefault();
    go(pathOf(a) + a.hash, { push: true });
  });

  // Start fetching as soon as someone reaches for a link, so the click feels instant.
  const warm = (e) => { const a = targetOf(e.target.closest?.("a[href]")); if (a) fetchPage(pathOf(a)).catch(() => {}); };
  document.addEventListener("pointerover", warm, { passive: true });
  document.addEventListener("focusin", warm);
  document.addEventListener("touchstart", warm, { passive: true });

  addEventListener("popstate", () => {
    if (location.pathname + location.search === current) return; // a #hash change, not a page change
    go(location.pathname + location.search, { push: false });
  });
}
