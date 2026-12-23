// The one place for facts that show up in more than one spot. Change a value here, then rebuild.
// Templates read it as `config.*`; survey dates are formatted for display in survey.js.
module.exports = {
  survey: {
    // Calendar days, US Eastern time. The survey opens at the start of `opens`
    // and closes at 11:59:59 PM on `closes`.
    opens: "2026-12-09",
    closes: "2027-01-15",
  },
  plan: {
    name: "Grants That Fit",
    priceLabel: "$8 a month",
  },
  contact: {
    supportEmail: "hello@grantpropel.com",
    privacyEmail: "privacy@grantpropel.com",
    postalAddress: "7661 Arundel Mills Blvd, Ste 1084, Hanover, MD 21076",
  },
  legal: {
    effectiveDate: "February 5, 2027", // terms and privacy policy
  },
};
