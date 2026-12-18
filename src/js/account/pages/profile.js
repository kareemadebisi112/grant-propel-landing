import { api } from "../api.js";
import { $, $$, el, busy, notify } from "../ui.js";
import { STATES } from "../states.js";

const REQUIRED_LABELS = { org_type: "your organization type", location_state: "your state", location_city: "your city", sectors: "what your organization does" };

export async function init({ account }) {
  const form = $("#profile-form");
  const notice = $("[data-notice]");
  const status = $("[data-status]");
  const submit = $("button[type=submit]", form);
  const next = $("[data-next]");
  const welcome = new URLSearchParams(location.search).has("welcome");

  const stateSelect = $("#location_state");
  for (const [code, name] of STATES) stateSelect.append(el("option", { value: code, text: name }));

  // ---- sectors as removable tags
  let sectors = [];
  const list = $("[data-sectors]");
  const sectorInput = $("#sector-input");
  function paintSectors() {
    list.replaceChildren(...sectors.map((s, i) => el("li", { class: "tag" }, s,
      el("button", { type: "button", "aria-label": `Remove ${s}`, onclick: () => { sectors.splice(i, 1); paintSectors(); } }, "\u00d7"))));
  }
  function addSector() {
    const parts = sectorInput.value.split(",").map((s) => s.trim()).filter(Boolean);
    for (const s of parts) {
      if (s.length > 60) { notify(notice, "error", "Each sector can be up to 60 characters.", { focus: true }); return; }
      if (sectors.length >= 30) { notify(notice, "error", "You can add up to 30 sectors."); return; }
      if (!sectors.some((x) => x.toLowerCase() === s.toLowerCase())) sectors.push(s);
    }
    sectorInput.value = "";
    paintSectors();
  }
  $("[data-add-sector]").addEventListener("click", addSector);
  sectorInput.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSector(); } });

  // ---- load
  const res = await api.profile();
  if (!res.ok) return notify(notice, "error", res.message);
  const p = res.data.data;
  const fill = (name, value) => { const f = form.elements[name]; if (f && value != null) f.value = value; };
  ["location_city", "organization_name", "years_in_operation", "annual_revenue_range", "employee_count_range", "tax_exempt_status"].forEach((n) => fill(n, p[n]));
  fill("location_state", p.location_state);
  if (p.org_type) { const r = form.querySelector(`input[name=org_type][value="${p.org_type}"]`); if (r) r.checked = true; }
  // The checkboxes manage their own keys; anything else saved on the profile (for example certifications) is kept as it is.
  const demoBoxes = $$("input[name=demographics]", form);
  const demoKeys = demoBoxes.map((b) => b.value);
  const demographics = p.demographics && typeof p.demographics === "object" ? p.demographics : {};
  demoBoxes.forEach((b) => { b.checked = demographics[b.value] === true; });
  sectors = Array.isArray(p.sectors) ? p.sectors.slice() : [];
  paintSectors();
  showState(p.is_complete, p.missing_fields);
  if (welcome && !p.is_complete) notify(notice, "info", "Email confirmed. Now tell us about your organization so we can match grants to you.");

  function showState(complete, missing) {
    next.hidden = !complete;
    status.textContent = complete ? "Your profile is complete." : "Still needed: " + (missing || []).map((m) => REQUIRED_LABELS[m] || m).join(", ") + ".";
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sectorInput.value.trim()) addSector();
    $$("[aria-invalid]", form).forEach((i) => i.removeAttribute("aria-invalid"));
    const body = {
      org_type: (form.querySelector("input[name=org_type]:checked") || {}).value || "",
      location_city: form.elements.location_city.value.trim(),
      location_state: form.elements.location_state.value,
      sectors,
      organization_name: form.elements.organization_name.value.trim(),
      annual_revenue_range: form.elements.annual_revenue_range.value || null,
      employee_count_range: form.elements.employee_count_range.value || null,
      tax_exempt_status: form.elements.tax_exempt_status.value || null,
      demographics: {
        ...Object.fromEntries(Object.entries(demographics).filter(([k]) => !demoKeys.includes(k))),
        ...Object.fromEntries(demoBoxes.filter((b) => b.checked).map((b) => [b.value, true])),
      },
      years_in_operation: form.elements.years_in_operation.value === "" ? null : Number(form.elements.years_in_operation.value),
    };
    if (body.years_in_operation !== null && !(body.years_in_operation >= 0 && body.years_in_operation <= 200)) {
      form.elements.years_in_operation.setAttribute("aria-invalid", "true");
      form.elements.years_in_operation.focus();
      return notify(notice, "error", "Enter years in operation as a number between 0 and 200.");
    }
    notify(notice, "info", "");
    busy(submit, true, "Saving");
    const saved = await api.updateProfile(body);
    busy(submit, false);
    if (!saved.ok) return notify(notice, "error", saved.message, { focus: true });
    const d = saved.data.data;
    showState(d.is_complete, d.missing_fields);
    const left = (d.missing_fields || []).map((m) => REQUIRED_LABELS[m] || m);
    const text = d.is_complete ? "Saved. Your profile is complete."
      : left.length === 4 ? "Nothing saved yet. We still need your organization type, state, city, and what your organization does."
      : "Saved. Still needed before we can match grants: " + left.join(", ") + ".";
    notify(notice, d.is_complete || left.length < 4 ? "ok" : "warn", text, { focus: true });
  });
}
