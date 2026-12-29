export type Entry = {
  id: string;
  title: string;
  amount: number;
  date: string;
  category: string;
  income: boolean;
  account: string;
  repeat: boolean;
  until?: string;
};
export type Goal = { id: string; title: string; target: number; saved: number };
export type Data = {
  entries: Entry[];
  budgets: Record<string, number>;
  goals: Goal[];
};
export const empty: Data = { entries: [], budgets: {}, goals: [] };
export const categories = [
  "Food & Dining",
  "Shopping",
  "Transport",
  "Bills & Utilities",
  "Movies",
  "Housing",
  "Medicine",
  "Education",
  "Other",
  "Groceries",
  "Entertainment",
  "Healthcare",
];
export const colors = [
  "#ff6847",
  "#8875ef",
  "#ffbd4d",
  "#39bcaa",
  "#5a9afa",
  "#e582ad",
  "#85bc55",
  "#bb8857",
  "#a6aabd",
  "#42a5dc",
  "#d35f91",
  "#347f78",
];
export const today = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export const money = (v: number) =>
  "₹" +
  (v / 100).toLocaleString("en-IN", {
    minimumFractionDigits: v % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
export function move(m: string, n: number) {
  return new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1))
    .toISOString()
    .slice(0, 7);
}
export function monthly(data: Data, m: string) {
  const end = new Date(Date.parse(move(m, 1) + "-01") - 86400000)
    .toISOString()
    .slice(0, 10);
  return data.entries
    .flatMap((e) => {
      const start = e.date.slice(0, 7);
      if (start === m) return [e];
      if (!e.repeat || start > m || (e.until && e.until < m + "-01")) return [];
      const date = m + e.date.slice(7);
      const occurrence = date > end ? end : date;
      if (e.until && occurrence > e.until) return [];
      return [{ ...e, date: occurrence }];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
export const sum = (rows: Entry[], income = false, category = "") =>
  rows.reduce(
    (v, e) =>
      v +
      (e.income === income && (!category || category === e.category)
        ? e.amount
        : 0),
    0,
  );
export function demo(m: string): Data {
  const entries: Entry[] = [];
  function add(title: string, v: number, c: number, d: number, month = m) {
    entries.push({
      id: String(entries.length),
      title,
      amount: v * 100,
      category: categories[c] || "Salary",
      income: c < 0,
      date: month + "-" + String(d).padStart(2, "0"),
      account: c < 0 ? "Bank" : "UPI",
      repeat: false,
    });
  }
  add("Swiggy", 480, 0, 28);
  add("Amazon", 2499, 1, 27);
  add("Uber", 320, 2, 26);
  add("Netflix", 649, 4, 25);
  add("Electricity", 3100, 3, 22);
  add("Groceries", 4200, 0, 19);
  add("Metro pass", 1600, 2, 16);
  add("Myntra", 3501, 1, 14);
  add("Dining out", 3720, 0, 12);
  add("Fuel", 2280, 2, 10);
  add("Cinema", 1201, 4, 8);
  add("Monthly salary", 68500, -1, 1);
  [38000, 52000, 43500, 61000, 49000, 58000].forEach((v, i) => {
    add("Salary", v, -1, 1, move(m, i - 6));
    add(
      "Living costs",
      [16500, 23500, 18500, 29500, 21000, 27800][i],
      8,
      10,
      move(m, i - 6),
    );
  });
  return {
    entries,
    budgets: {
      [m + "Food & Dining"]: 1000000,
      [m + "Shopping"]: 800000,
      [m + "Transport"]: 600000,
    },
    goals: [
      { id: "1", title: "Emergency fund", target: 10000000, saved: 4200000 },
    ],
  };
}
