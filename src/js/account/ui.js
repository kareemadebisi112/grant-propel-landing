// Small DOM helpers. Text is always set with textContent, never innerHTML.
const ICONS = {
  error: '<path d="M12 8v5m0 3.5h.01M10.3 3.9L2.6 17.4A2 2 0 0 0 4.3 20.4h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5m0-8h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
const LEAD = { error: "Problem: ", ok: "", info: "", warn: "Note: " };

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) if (c != null) node.append(c);
  return node;
}

// kind: error | ok | info | warn. `target` is a container; its content is replaced.
export function notify(target, kind, text, { focus = false, link } = {}) {
  target.replaceChildren();
  if (!text) { target.hidden = true; return; }
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24"); icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = ICONS[kind === "warn" ? "error" : kind] || ICONS.info; // static markup, no user text
  const body = el("div", {});
  if (LEAD[kind]) body.append(el("strong", { text: LEAD[kind] }));
  body.append(document.createTextNode(text));
  if (link) body.append(" ", el("a", { href: link.href, text: link.text }));
  target.className = "notice notice--" + (kind === "ok" ? "ok" : kind === "error" ? "error" : kind === "warn" ? "warn" : "info");
  target.setAttribute("role", kind === "error" ? "alert" : "status");
  target.append(icon, body);
  target.hidden = false;
  if (focus) { target.tabIndex = -1; target.focus(); }
  else if (kind === "error" || kind === "ok") target.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

export function busy(button, on, label) {
  if (!button) return;
  if (on) { button.dataset.label = button.textContent; button.disabled = true; button.setAttribute("aria-busy", "true"); if (label) button.textContent = label; }
  else { button.disabled = false; button.removeAttribute("aria-busy"); if (button.dataset.label) button.textContent = button.dataset.label; }
}

export function formValues(form) {
  const out = {};
  for (const [k, v] of new FormData(form).entries()) out[k] = typeof v === "string" ? v.trim() : v;
  return out;
}

// Password show/hide toggle for inputs wrapped in .pw
export function initPasswordToggles(root = document) {
  $$(".pw", root).forEach((wrap) => {
    const input = $("input", wrap);
    const btn = $(".pw__toggle", wrap);
    if (!input || !btn) return;
    btn.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-pressed", String(show));
    });
  });
}

export function setInvalid(input, message) {
  input.setAttribute("aria-invalid", "true");
  if (message) input.setAttribute("aria-describedby", (input.getAttribute("aria-describedby") || ""));
}
export function clearInvalid(form) { $$("[aria-invalid]", form).forEach((i) => i.removeAttribute("aria-invalid")); }

export function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

// One rule, shown the same way everywhere: 10+ characters with a letter and a number. The server checks the rest.
export function passwordProblem(pw) {
  if (pw.length < 10) return "Your password needs at least 10 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Your password needs at least one letter and one number.";
  return "";
}
export const PASSWORD_HINT = "At least 10 characters, with a letter and a number. Avoid common passwords.";

export function go(url) { location.assign(url); }
