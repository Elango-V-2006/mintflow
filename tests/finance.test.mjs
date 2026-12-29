import test from "node:test";
import assert from "node:assert/strict";
import { monthly, demo, sum, move, money, empty } from "../app/finance.ts";
const ledger = {
  ...empty,
  entries: [
    {
      date: "2024-01-31",
      repeat: true,
      until: "2025-03-25",
      amount: 501,
      income: false,
      category: "Transport",
    },
  ],
};
test("recurrence clamps dates and preserves the original day", () => {
  for (const [month, day] of [
    ["2024-02", "29"],
    ["2025-02", "28"],
    ["2024-03", "31"],
  ])
    assert.equal(monthly(ledger, month)[0].date, month + "-" + day);
});
test("excludes dates before start and after cutoff within the end month", () => {
  for (const month of ["2023-12", "2025-03", "2025-04"])
    assert.deepEqual(monthly(ledger, month), []);
});
test("monthly totals are integer paise and sample data stays isolated", () => {
  const rows = monthly(demo("2026-12"), "2026-12");
  assert.equal(sum(rows, true), 6850000);
  assert.equal(sum(rows), 2355000);
  assert.equal(sum(rows, false, "Food & Dining"), 840000);
  assert.equal(money(sum(ledger.entries)), "₹5.01");
  assert.equal(empty.entries.length, 0);
});
test("year boundaries", () => assert.equal(move("2026-01", -1), "2025-12"));
