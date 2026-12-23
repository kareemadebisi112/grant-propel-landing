// Turns the survey dates in config.js into what the survey page needs. Change dates there, not here.
const { survey } = require("./config.js");

const ZONE = "America/New_York";

function day(value, hoursAfterUtcMidnight) {
  const utc = Date.parse(value + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(utc) || new Date(utc).toISOString().slice(0, 10) !== value) {
    throw new Error(`config.js: survey date "${value}" is not a real YYYY-MM-DD date`);
  }
  // Eastern is -05:00 or -04:00 depending on the time of year.
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, timeZoneName: "longOffset" })
    .formatToParts(utc + hoursAfterUtcMidnight * 3600000)
    .find((part) => part.type === "timeZoneName").value.replace("GMT", "");
  const format = (options) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(utc);
  const short = format({ month: "short", day: "numeric" });
  return { offset, short, weekday: `${format({ weekday: "short" })} ${short}`, year: value.slice(0, 4) };
}

const opens = day(survey.opens, 5);
const closes = day(survey.closes, 28);
if (survey.closes < survey.opens) throw new Error("config.js: survey closes before it opens");

module.exports = {
  opensAt: `${survey.opens}T00:00:00${opens.offset}`,
  closesAt: `${survey.closes}T23:59:59${closes.offset}`,
  opensShort: opens.short, // Dec 9
  opensWeekday: opens.weekday, // Wed Dec 9
  closesShort: closes.short,
  // "Dec 9 to Dec 23, 2026", with both years when the run crosses New Year.
  ranFromTo: opens.year === closes.year
    ? `${opens.short} to ${closes.short}, ${closes.year}`
    : `${opens.short}, ${opens.year} to ${closes.short}, ${closes.year}`,
};
