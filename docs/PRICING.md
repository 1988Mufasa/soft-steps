# Soft Steps — pricing

**Model:** one-time paid download  
**Price:** **$9.99 USD**  
**Not used:** subscriptions, monthly/yearly plans, free trials, freemium unlocks, or in-app purchases (IAP)

## What this repo documents

Soft Steps has **no pricing config, billing SDK, or payment network code** in the app. The product is offline-first AAC: no accounts, no analytics/telemetry, no Soft Steps cloud.

Store list price is metadata for App Store Connect and Google Play Console. Listing copy and privacy text in this repo should say **one-time $9.99 (USD)** and **no IAP / no subscriptions**.

## What Daniel must set in the store consoles

Agents and this repository **cannot** change the live store price.

1. **App Store Connect** → Soft Steps → Pricing and Availability → set price tier to **$9.99 USD** (one-time paid app; no IAP products).  
2. **Google Play Console** → Soft Steps → Monetize / App pricing → set default price to **$9.99 USD** (paid app; no in-app products or subscriptions).

Until those consoles are updated, storefronts may still show a different price (or Free).

## Related copy

- Store listings: `store/listing/apple-app-store.md`, `store/listing/google-play.md`  
- Privacy: `store/privacy/privacy-policy.md`, in-app `/privacy`  
- Packaging notes: `docs/STORE_PACKAGING.md`  
- Submission checklist: `store/SUBMISSION_CHECKLIST.md`
