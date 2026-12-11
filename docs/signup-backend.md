# Signup form: backend changes needed

The redesigned homepage has two signup forms (hero and "Get started"). They replace the old waitlist form,
so the request the backend receives has changed slightly.

## What the site sends now

`POST https://api.grantpropel.com/api/waitlist/`
`Content-Type: application/x-www-form-urlencoded` (same transport as before), `Accept: application/json`

| Field      | Example                | Notes |
|------------|------------------------|-------|
| `email`    | `a@b.org`              | Required. Validated client side only. |
| `org_type` | `small_business`       | Required. One of `small_business`, `nonprofit` (unchanged values). |
| `state`    | `Texas`                | **New.** Full state name, including `District of Columbia`. Defaults to `Texas` in the UI, so it is always present. |
| `source`   | `hero-signup`          | **New.** Which form: `hero-signup` or `signup`. |

## What the site no longer sends

- `name` — the new form has no name field. **If the endpoint currently requires `name`, signups will be rejected (4xx)
  and the form will show an error.** Make `name` optional (or drop it) before this goes live.

## Expected response

Same as today. Success: any `2xx`. Failure: non-`2xx`; if the body is JSON with a string `message`, that text is shown to
the visitor, otherwise a generic "Something went wrong" message is shown. CORS must allow the site origin
(`https://grantpropel.com`) for `POST`.

## Datamodel change

Add to the waitlist/subscriber table:

| Column   | Type               | Null | Notes |
|----------|--------------------|------|-------|
| `state`  | varchar(32)        | yes  | US state name as sent. Nullable so existing rows stay valid. |
| `source` | varchar(32)        | yes  | Form that produced the signup. |
| `name`   | (existing column)  | yes  | Change to nullable if it is currently `NOT NULL`. |

Suggested validation: `org_type` in the two allowed values; `state` in the 50 states + DC (or free text, if you
want to be lenient); trim and lowercase `email` and de-duplicate on it.

## Where to change things on the site side

- Endpoint and field names: top of `src/js/home.js` (`SIGNUP_ENDPOINT`) and the `URLSearchParams` block in the submit handler.
- State list: `src/_data/home.json` (`states`).
- Analytics: on success the site calls `AhrefsAnalytics.sendEvent('waitlist_signup', { props: { org_type, state } })`.
