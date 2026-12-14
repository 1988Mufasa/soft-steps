# Soft Steps — pricing

**Source of truth:** [`config/PricingConfig.json`](../config/PricingConfig.json)

| Field | Value |
|-------|-------|
| Model | `one-time` paid download |
| Price | **9.99** |
| Currency | **USD** |
| Subscription | `false` |
| In-app purchases | `false` |
| Trial | `null` (none) |

**Not used:** subscriptions, monthly/yearly plans, free trials, freemium unlocks, or in-app purchases (IAP).

## What this repo documents

Soft Steps has **no billing SDK or payment network code** in the app. `PricingConfig.json` is static metadata only — it is **not** fetched at runtime and does not drive a checkout. The product is offline-first AAC: no accounts, no analytics/telemetry, no Soft Steps cloud.

Listing copy and privacy text in this repo should match `config/PricingConfig.json` (**one-time $9.99 USD**, no IAP / no subscriptions).

## What Daniel must set in the store consoles

Agents and this repository **cannot** change the live store price. The `note` field in `PricingConfig.json` says the same:

1. **App Store Connect** → Soft Steps → Pricing and Availability → set price tier to **$9.99 USD** (one-time paid app; no IAP products).  
2. **Google Play Console** → Soft Steps → Monetize / App pricing → set default price to **$9.99 USD** (paid app; no in-app products or subscriptions).

Until those consoles are updated, storefronts may still show a different price (or Free).

## Related copy

- Store listings: `store/listing/apple-app-store.md`, `store/listing/google-play.md`  
- Privacy: `store/privacy/privacy-policy.md`, in-app `/privacy`  
- Packaging notes: `docs/STORE_PACKAGING.md`  
- Submission checklist: `store/SUBMISSION_CHECKLIST.md`
