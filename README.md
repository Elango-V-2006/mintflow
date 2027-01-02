# Mintflow

[Open Mintflow](https://mintflow-elango.olivepesto32.chatgpt.site/)

A personal INR expense tracker for anyone. Open the dashboard without registering and start with ₹0.

- Add income or expenses. Choose categories such as Food & Dining, Movies, Medicine, Transport or Groceries. A description is optional.
- Choose a month to see income, spending, balance and category shares. Cash flow covers 3, 6 or 12 months.
- Review budgets and alerts, track separate savings goals, search and edit transactions or export CSV.
- Monthly recurring entries count in the selected month, including planned dates. Edits and deletions affect the series. The **All dates** view lists each original record once.

## Check a monthly balance

In an empty month, record ₹10,000 of income and two expenses of ₹750 for groceries and ₹250 for transport. The dashboard should show ₹1,000 spent, ₹9,000 remaining and a 75% grocery share of expenses.

| Area | Implementation | Tests |
| --- | --- | --- |
| Calculations | [Finance logic](./app/finance.ts) | [Monthly totals and categories](./tests/finance.test.mjs) |
| Persistence | [Browser storage](./app/storage.ts) | [Storage behavior](./tests/storage.test.mjs) |

## Privacy and backups

Records stay in localStorage for this site in the current browser profile. Open tabs update together. Different browsers and devices have separate records. Anyone using the same profile can see its ledger. Clearing browser data or closing a private session can erase entries. Use **Settings → Download backup** and restore the JSON on another device. Keep backups private. CSV is for reporting.

The public app has no ledger API or bank connection. Historic database migrations are retained for the original private deployment. The app does not read those records.

## Development

Use Node 22.18+ and npm. Install with `npm ci`, start with `npm run dev`, and build with `npm run build`. Run `node --experimental-strip-types --test tests/*.mjs` and `npx tsc --noEmit` for verification. GitHub and Sites publication are separate.
