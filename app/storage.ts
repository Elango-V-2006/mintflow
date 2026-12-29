import { z } from "zod";
import { categories, empty, type Data } from "./finance.ts";
const key = "mintflow.local.v1";
const name = z.string().trim().min(1).max(90);
const amount = z.number().int().min(1).max(99999999999);
const date = z
  .string()
  .date()
  .refine((d) => d >= "1901-01-01" && d <= "9998-12-31");
const dataSchema = z
  .object({
    entries: z.array(
      z
        .object({
          id: name,
          title: name,
          amount,
          date,
          category: name,
          account: name,
          income: z.boolean(),
          repeat: z.boolean(),
          until: z.string().date().optional(),
        })
        .refine(
          (e) =>
            (e.income || categories.includes(e.category)) &&
            (!e.until || e.until >= e.date),
        ),
    ),
    goals: z.array(
      z.object({
        id: name,
        title: name,
        target: amount,
        saved: amount.or(z.literal(0)),
      }),
    ),
    budgets: z.record(
      z
        .string()
        .refine(
          (k) =>
            /^\d{4}-(0[1-9]|1[0-2])/.test(k) && categories.includes(k.slice(7)),
        ),
      amount,
    ),
  })
  .refine((d) =>
    [d.entries, d.goals].every(
      (a) => new Set(a.map((e) => e.id)).size === a.length,
    ),
  );
const stored = z.object({
  revision: z.number().int().nonnegative(),
  data: dataSchema,
});
export function parseBackup(text: string) {
  return z
    .object({ mintflow: z.literal(1), data: dataSchema })
    .parse(JSON.parse(text)).data;
}
export function readLedger(storage: Storage) {
  const raw = storage.getItem(key);
  return raw === null
    ? { revision: 0, data: empty }
    : stored.parse(JSON.parse(raw));
}
export function writeLedger(storage: Storage, revision: number, data: Data) {
  if (readLedger(storage).revision !== revision)
    throw Error("Another tab changed this ledger. Close and reopen the form.");
  const next = stored.parse({ revision: revision + 1, data });
  storage.setItem(key, JSON.stringify(next));
  return next;
}
