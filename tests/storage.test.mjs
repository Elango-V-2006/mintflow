import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBackup, readLedger, writeLedger } from "../app/storage.ts";
import { empty, sum, monthly } from "../app/finance.ts";
const browser = () => new Map();
function profile() {
  const b = browser();
  return { getItem: (k) => b.get(k) ?? null, setItem: (k, v) => b.set(k, v) };
}
const data = {
  ...empty,
  entries: ["Salary", "Food & Dining", "Movies", "Medicine"].map(
    (category, i) => ({
      id: String(i),
      category,
      title: category,
      date: "2026-12-28",
      amount: [3000000, 30000, 25000, 50000][i],
      account: "Cash",
      repeat: false,
      income: i === 0,
    }),
  ),
};
test("independent browser profiles retain their own monthly rupee totals", () => {
  const a = profile(),
    b = profile();
  writeLedger(a, 0, data);
  const rows = monthly(readLedger(a).data, "2026-12");
  assert.equal(sum(rows), 105000);
  assert.equal(sum(rows, true) - sum(rows), 2895000);
  assert.equal(sum(rows, false, "Movies"), 25000);
  assert.deepEqual(monthly(data, "2027-01"), []);
  assert.deepEqual(readLedger(b).data, empty);
  assert.throws(() => writeLedger(a, 0, empty));
  assert.equal(readLedger(a).revision, 1);
});
test("backup restored without changing originals, malformed data rejected", () => {
  assert.deepEqual(parseBackup(JSON.stringify({ mintflow: 1, data })), data);
  assert.throws(() => parseBackup("{}"));
  assert.throws(() =>
    parseBackup(
      JSON.stringify({
        mintflow: 1,
        data: { ...data, entries: [data.entries[0], data.entries[0]] },
      }),
    ),
  );
});
