// Settings for the account pages. The API address is read at build time; `eleventy --serve` points at a local API.
module.exports = {
  apiBase: process.env.GP_API_BASE
    || (process.env.ELEVENTY_RUN_MODE === "serve" ? "http://localhost:8000" : "https://api.grantpropel.com"),
  planName: "Grants That Fit",
  priceLabel: "$8 a month",
  // GP_ENV=staging marks a test copy: a visible badge, and kept out of search engines. Leave unset for the live site.
  isStaging: process.env.GP_ENV === "staging",
  supportEmail: "hello@grantpropel.com",
  postalAddress: "7661 Arundel Mills Blvd, Ste 1084, Hanover, MD 21076",
};
