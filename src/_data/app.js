// Settings for the account pages. The API address is read at build time; `eleventy --serve` points at a local API.
const { plan, contact } = require("./config.js");

module.exports = {
  apiBase: process.env.GP_API_BASE
    || (process.env.ELEVENTY_RUN_MODE === "serve" ? "http://localhost:8000" : "https://api.grantpropel.com"),
  planName: plan.name,
  priceLabel: plan.priceLabel,
  // GP_ENV=staging marks a test copy: a visible badge, and kept out of search engines. Leave unset for the live site.
  isStaging: process.env.GP_ENV === "staging",
  supportEmail: contact.supportEmail,
  postalAddress: contact.postalAddress,
};
