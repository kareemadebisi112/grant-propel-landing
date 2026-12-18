// The only file that talks to the Grant Propel API. Pages call the named functions below.
// Every call resolves to { ok, status, data, message }; nothing here throws for an HTTP error.
// To move the account pages to their own site, copy this folder and change API_BASE in config.js.
import { API_BASE } from "./config.js";

const ACCESS = "gp_access";
const REFRESH = "gp_refresh";
const PENDING_EMAIL = "gp_pending_email";

function store(kind) { try { return kind === "session" ? sessionStorage : localStorage; } catch (e) { return null; } }
function read(kind, key) { const s = store(kind); return s ? s.getItem(key) : null; }
function write(kind, key, value) { const s = store(kind); if (s) { if (value == null) s.removeItem(key); else s.setItem(key, value); } }

export const session = {
  get access() { return read("local", ACCESS); },
  get refresh() { return read("local", REFRESH); },
  get signedIn() { return Boolean(read("local", ACCESS) && read("local", REFRESH)); },
  set(access, refresh) { write("local", ACCESS, access); if (refresh) write("local", REFRESH, refresh); },
  clear() { write("local", ACCESS, null); write("local", REFRESH, null); write("session", PENDING_EMAIL, null); },
  get pendingEmail() { return read("session", PENDING_EMAIL); },
  set pendingEmail(v) { write("session", PENDING_EMAIL, v); },
};

const NETWORK = "We couldn't reach Grant Propel. Check your connection and try again.";

// Server messages come in two shapes ({message} and {detail}); some start with "field: ".
function messageFrom(status, data) {
  if (status === 429) return "Too many tries. Please wait a minute and try again.";
  let text = data && (data.message || data.detail);
  if (Array.isArray(text)) text = text.join(" ");
  if (typeof text !== "string" || !text) return status >= 500 ? "Something went wrong on our side. Please try again." : "Something went wrong. Please try again.";
  return text.replace(/^[a-z_0-9]+:\s+/i, "");
}

let refreshing = null;
async function refreshTokens() {
  if (!session.refresh) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(API_BASE + "/auth/refresh/", {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ refresh: session.refresh }),
        });
        if (!res.ok) return false;
        const body = await res.json();
        if (!body.access) return false;
        session.set(body.access, body.refresh);
        return true;
      } catch (e) { return false; } finally { refreshing = null; }
    })();
  }
  return refreshing;
}

export function signedOutRedirect(reason) {
  session.clear();
  const next = encodeURIComponent(location.pathname + location.search);
  location.assign("/account/signin/?" + (reason ? reason + "=1&" : "") + "next=" + next);
}

async function request(path, { method = "GET", body, auth = true, retry = true, quiet = false } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && session.access) headers.Authorization = "Bearer " + session.access;
  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) {
    return { ok: false, status: 0, data: null, message: NETWORK };
  }
  if (res.status === 401 && auth) {
    if (retry && await refreshTokens()) return request(path, { method, body, auth, retry: false, quiet });
    if (quiet) return { ok: false, status: 401, data: null, message: "" };
    signedOutRedirect("expired");
    return { ok: false, status: 401, data: null, message: "Your session ended. Please sign in again." };
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* 204 or non-JSON */ }
  return { ok: res.ok, status: res.status, data, message: res.ok ? (data && data.message) || "" : messageFrom(res.status, data) };
}

export const api = {
  // Public
  signUp: (b) => request("/auth/sign-up/", { method: "POST", body: b, auth: false }),
  signIn: (email, password) => request("/auth/sign-in/", { method: "POST", body: { email, password }, auth: false }),
  verifyEmail: (email, otp) => request("/auth/verify-email/", { method: "POST", body: otp ? { email, otp } : { email }, auth: false }),
  resetConfirm: (body) => request("/auth/custom-password/reset/confirm/", { method: "POST", body, auth: false }),
  forgotPassword: (email) => request("/auth/custom-password/reset/", { method: "POST", body: { email }, auth: false }),
  // Signed in
  account: () => request("/auth/account/"),
  updateAccount: (b) => request("/auth/account/", { method: "PATCH", body: b }),
  profile: () => request("/get-profile/"),
  updateProfile: (b) => request("/auth/edit-profile/", { method: "PATCH", body: b }),
  changePassword: (current_password, new_password) => request("/auth/change-password/", { method: "POST", body: { current_password, new_password } }),
  deleteAccount: (password) => request("/auth/delete-me/", { method: "DELETE", body: { password } }),
  billingStatus: () => request("/api/billing/status/"),
  checkout: () => request("/api/billing/checkout/", { method: "POST" }),
  portal: () => request("/api/billing/portal/", { method: "POST" }),
  resume: () => request("/api/billing/resume/", { method: "POST" }),
};

export async function signOut() {
  const refresh = session.refresh;
  if (refresh) { try { await request("/auth/logout/", { method: "POST", body: { refresh }, auth: true, retry: false, quiet: true }); } catch (e) { /* best effort */ } }
  session.clear();
}

// Only same-site account paths are allowed as a "next" target (no open redirects).
export function safeNext(value) {
  return typeof value === "string" && /^\/account\/[A-Za-z0-9\/_\-?=&%]*$/.test(value) && !value.startsWith("//") ? value : "/account/";
}
