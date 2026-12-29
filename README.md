# Mintflow

[Open the private dashboard](https://mintflow-elango.olivepesto32.chatgpt.site/)

A responsive INR expense tracker built with React, TypeScript, Vinext, Cloudflare Workers and D1. Choose **Start tracking** or save a first item to replace the read-only demonstration with a personal ledger.

- Record income and expenses by category, date and payment method. Search, filter and edit entries.
- Set monthly spending limits with alerts at 80%, track savings goals separately and explore 3, 6 or 12 months of cash flow.
- Export filtered CSV statements. The all-dates view lists original entries once. Monthly views include scheduled occurrences, including future dates. A series edit or deletion affects every occurrence.
- Amounts use integer paise. Default dates follow India time. Active tabs check for updates every five seconds. This is manual entry without bank integration.

## Development

Use Node 22.18+ and npm. Run `npm ci`, `node --experimental-strip-types --test tests/*.mjs`, `npx tsc --noEmit` and `npm run build`. For a local D1 preview, apply the initial SQL migration once:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file "$(ls drizzle/0000*.sql)"
npm run dev
```

The unauthenticated local preview shows sample data. Storage tests exercise the actual route with simulated identities and SQLite. Production requires a private Sites deployment with the DB binding and trusted identity headers. Never expose this Worker directly to requests with spoofable identity headers. Each user has a separate versioned ledger capped at 1.8 MB. Stale writes return HTTP 409. Export CSV periodically for independent records.

GitHub stores the source. Site publication is separate from GitHub pushes. No transaction data or credentials belong in source control.
