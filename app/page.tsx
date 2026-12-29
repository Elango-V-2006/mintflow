"use client";
import { useState, useEffect, useRef } from "react";
import {
  LayoutGrid,
  ArrowLeftRight,
  ChartPie,
  Target,
  ChartColumn,
  Bell,
  Plus,
  CalendarDays,
  ChevronDown,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  ArrowRight,
  Utensils,
  ShoppingBag,
  Car,
  Zap,
  Film,
  House,
  Heart,
  Pill,
  ShoppingCart,
  Music,
  Settings,
  Book,
  Shapes,
  Briefcase,
  Download,
  X,
  Trash2,
  Repeat2,
  ChevronRight,
} from "lucide-react";
import {
  type Entry,
  type Goal,
  type Data,
  empty,
  monthly,
  money,
  sum,
  move,
  today,
  categories,
  colors,
} from "./finance";
const tabs = ["Overview", "Transactions", "Budgets", "Goals", "Reports"],
  icons = [LayoutGrid, ArrowLeftRight, ChartPie, Target, ChartColumn],
  cats = [
    Utensils,
    ShoppingBag,
    Car,
    Zap,
    Film,
    House,
    Pill,
    Book,
    Shapes,
    ShoppingCart,
    Music,
    Heart,
  ];
const monthName = (m: string, short = false) =>
  new Date(m + "-01T12:00Z").toLocaleDateString("en-IN", {
    month: short ? "short" : "long",
    year: short ? undefined : "numeric",
    timeZone: "UTC",
  });
import { readLedger, writeLedger, parseBackup } from "./storage";
export default function Home() {
  const [now, setNow] = useState(""),
    [month, setMonth] = useState(""),
    [record, set] = useState<{ revision: number; data: Data | null }>({
      revision: 0,
      data: null,
    }),
    [status, msg] = useState(""),
    [busy, lock] = useState(false),
    [page, go] = useState(0),
    [modal, open] = useState(""),
    [edit, select] = useState<any>({}),
    [query, search] = useState(""),
    [filter, filterBy] = useState(""),
    [range, span] = useState(6),
    [hide, mask] = useState(false),
    [all, showAll] = useState(false),
    [kind, type] = useState("Expense"),
    [error, warn] = useState("");
  const version = useRef(0),
    writing = useRef(false);
  useEffect(() => {
    setMonth(today().slice(0, 7));
    function refresh() {
      setNow(today());
      try {
        set(readLedger(localStorage));
        msg("");
      } catch {
        msg("Storage unavailable. Enable browser storage to save changes.");
      }
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  if (!now || !month) return <main>Opening Mintflow…</main>;
  const data = record.data || empty,
    base = data;
  const rows = monthly(data, month),
    inc = sum(rows, true),
    out = sum(rows),
    net = inc - out;
  const months = Array.from({ length: range }, (_, i) =>
      move(month, i - range + 1),
    ),
    series = months.map((m) => {
      const r = monthly(data, m);
      return [sum(r, true), sum(r)];
    });
  const max = Math.max(...series.flat()) || 2000000,
    step = 10 ** Math.floor(Math.log10(max / 4)),
    cap = Math.ceil(max / 4 / step) * step * 4;
  const spend = categories
    .map((c, i) => ({ c, i, v: sum(rows, false, c) }))
    .filter((x) => x.v)
    .sort((a, b) => b.v - a.v);
  const budgets = categories
    .filter((c) => data.budgets[month + c])
    .map((c) => ({
      title: c,
      saved: sum(rows, false, c),
      target: data.budgets[month + c],
      id: month + c,
    }));
  const alerts = budgets.filter((b) => b.saved >= b.target * 0.8);
  const fmt = (n: number) => (hide ? "••••" : money(n));
  const list = (
    all
      ? data.entries.slice().sort((a, b) => b.date.localeCompare(a.date))
      : rows
  ).filter(
    (e) =>
      (!filter ||
        filter === e.category ||
        filter === (e.income ? "Income" : "Expense") ||
        (filter === "Recurring" && e.repeat)) &&
      [e.title, e.account, e.category, e.date]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  function navigate(i: number) {
    go(i);
    search("");
    filterBy("");
    showAll(false);
    open("");
    window.scrollTo(0, 0);
  }
  function dialog(s: string, item: any = {}) {
    version.current = record.revision;
    select(item);
    type(item.income ? "Income" : "Expense");
    warn("");
    open(s);
  }
  async function save(d: Data) {
    if (writing.current) return;
    writing.current = true;
    lock(true);
    warn("");
    try {
      const commit = () => writeLedger(localStorage, version.current, d);
      const next = navigator.locks
        ? await navigator.locks.request("mintflow-save", commit)
        : commit();
      set(next);
      msg("");
      open("");
      return true;
    } catch (e: any) {
      warn("Not saved. " + e.message);
    } finally {
      lock(false);
      writing.current = false;
    }
  }
  function remove() {
    if (
      !confirm(
        "Remove this " +
          modal.toLowerCase() +
          (edit.repeat ? " and its entire series" : "") +
          "?",
      )
    )
      return;
    const d = structuredClone(base);
    if (modal === "Transaction")
      d.entries = d.entries.filter((e) => e.id !== edit.id);
    if (modal === "Budget") delete d.budgets[edit.id];
    if (modal === "Goal") d.goals = d.goals.filter((g) => g.id !== edit.id);
    save(d);
  }
  async function submit(event: any) {
    event.preventDefault();
    const f = new FormData(event.currentTarget),
      str = (k: string) => String(f.get(k) || "").trim(),
      v = (k: string) => Math.round(Number(str(k)) * 100);
    const d = structuredClone(base),
      id = edit.id || crypto.randomUUID(),
      title = str("title") || str("category"),
      category = str("category");
    if (modal === "Transaction") {
      const date = str("date"),
        repeat = f.has("repeat"),
        until = str("until");
      if (repeat && until && until < date)
        return warn("End date must follow the start date.");
      d.entries = [
        {
          id,
          title,
          category,
          amount: v("amount"),
          date,
          income: kind === "Income",
          account: str("account"),
          repeat,
          until: (repeat && until) || undefined,
        },
        ...d.entries.filter((e) => e.id !== id),
      ];
      if (await save(d)) {
        setMonth(date.slice(0, 7));
        search("");
        filterBy("");
      }
      return;
    }
    if (modal === "Goal")
      d.goals = [
        { id, title, target: v("target"), saved: v("saved") },
        ...d.goals.filter((g) => g.id !== id),
      ];
    if (modal === "Budget") d.budgets[month + category] = v("target");
    save(d);
  }
  function exportCSV() {
    const csv = [
      [
        "Date",
        "Description",
        "Category",
        "Account",
        "Type",
        "INR",
        "Monthly",
        "Through",
      ],
      ...list.map((e) => [
        e.date,
        e.title,
        e.category,
        e.account,
        e.income ? "Income" : "Expense",
        (e.amount / 100).toFixed(2),
        String(e.repeat),
        e.until || "",
      ]),
    ]
      .map((r) =>
        r
          .map(
            (x) =>
              '"' +
              (/^[=+@-]/.test(x) ? "'" : "") +
              x.replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv" }),
    );
    a.download = "Mintflow-" + (all ? "all" : month) + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const more = (i: number) => (
    <button className="link" onClick={() => navigate(i)}>
      View all <ArrowRight />
    </button>
  );
  function progress(b: Goal, goal = false) {
    const i = categories.indexOf(b.title),
      Icon = goal ? Target : cats[i],
      color = goal ? "#8875ef" : colors[i],
      p = Math.round((b.saved / b.target) * 100);
    return (
      <button
        className="progress"
        key={b.id}
        onClick={() => dialog(goal ? "Goal" : "Budget", b)}
      >
        <span className="badge" style={{ color, background: color + "19" }}>
          <Icon />
        </span>
        <div>
          <div className="between">
            <strong>{b.title}</strong>
            <small>
              {fmt(b.saved)} / {fmt(b.target)}
            </small>
          </div>
          <div className="track">
            <div style={{ width: Math.min(100, p) + "%", background: color }} />
          </div>
          {page !== 0 && (
            <small>
              {p}% · {fmt(Math.abs(b.target - b.saved))}{" "}
              {p > 100 ? "above target" : "remaining"}
            </small>
          )}
        </div>
      </button>
    );
  }
  const field = (label: string, k: string) => (
    <label>
      {label} (₹)
      <input
        required
        name={k}
        type="number"
        min={k === "saved" ? 0 : 0.01}
        max="999999999.99"
        step="0.01"
        defaultValue={edit[k] != null ? edit[k] / 100 : undefined}
        placeholder="0.00"
      />
    </label>
  );
  const overview = page === 0 || page === 4;
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => navigate(0)}>
            <img src="/favicon.svg" width="36" alt="" />
            Mintflow
          </button>
          <nav>
            {tabs.map((t, i) => {
              const I = icons[i];
              return (
                <button
                  key={t}
                  className={page === i ? "active" : ""}
                  onClick={() => navigate(i)}
                >
                  <I />
                  {t}
                </button>
              );
            })}
          </nav>
          <div className="tools">
            <button
              title="Notifications"
              onClick={() => dialog("Notifications")}
            >
              <Bell />
              {alerts.length > 0 && <i />}
            </button>
            <button
              className="avatar"
              title="Data & backup"
              onClick={() => dialog("Data & backup")}
            >
              <Settings />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="heading between">
          <div>
            <h1>{page === 0 ? "Financial overview" : tabs[page]}</h1>
            <div className="sub">{status || "Saved in this browser · INR"}</div>
          </div>
          <div className="actions">
            {page !== 3 && (
              <button className="date" onClick={() => dialog("Select month")}>
                <CalendarDays />
                {monthName(month)}
                <ChevronDown />
              </button>
            )}
            {page !== 2 && page !== 3 && (
              <button
                className="income"
                onClick={() => dialog("Transaction", { income: true })}
              >
                <Plus />
                Add income
              </button>
            )}
            <button
              className="primary"
              onClick={() =>
                dialog(
                  page === 2 ? "Budget" : page === 3 ? "Goal" : "Transaction",
                )
              }
            >
              <Plus />
              Add {page === 2 ? "budget" : page === 3 ? "goal" : "expense"}
            </button>
          </div>
        </div>
        {overview && (
          <>
            <div className="metrics">
              {[net, inc, out].map((v, i) => {
                const I = [Wallet, ArrowDownLeft, ArrowUpRight][i],
                  prev = series.at(-2)!,
                  before = i ? prev[i - 1] : prev[0] - prev[1],
                  change = before ? ((v - before) / Math.abs(before)) * 100 : 0;
                const pts = series.map((s, j) => [
                  (j * 100) / (range - 1),
                  40 - (s[i - 1] / cap) * 37,
                ]);
                return (
                  <section key={i} className={"metric m" + i}>
                    <div className="label">
                      <span className="badge">
                        <I />
                      </span>
                      {
                        ["Monthly balance", "Total income", "Spent this month"][
                          i
                        ]
                      }
                      {!i && (
                        <button
                          title="Toggle amounts"
                          onClick={() => mask(!hide)}
                        >
                          {hide ? <EyeOff /> : <Eye />}
                        </button>
                      )}
                    </div>
                    <h2>{fmt(v)}</h2>
                    <small>
                      {before ? (
                        <b
                          className={change < 0 === (i === 2) ? "good" : "bad"}
                        >
                          {change < 0 ? "↘" : "↗"} {Math.abs(change).toFixed(1)}
                          %
                        </b>
                      ) : (
                        "—"
                      )}{" "}
                      vs last month
                    </small>
                    {!i ? (
                      <svg
                        className="wave"
                        viewBox="0 0 380 170"
                        preserveAspectRatio="none"
                      >
                        {Array.from({ length: 38 }, (_, j) => (
                          <path
                            key={j}
                            d={
                              "M 35 210 C 180 " +
                              (105 + j * 4) +
                              " 225 " +
                              (250 - j * 7) +
                              " 410 " +
                              (j * 5 - 55)
                            }
                            fill="none"
                            stroke="#ffffff55"
                            strokeWidth=".9"
                          />
                        ))}
                      </svg>
                    ) : (
                      <svg className="spark" viewBox="0 0 100 44">
                        <defs>
                          <linearGradient id={"g" + i} x2="0" y2="1">
                            <stop stopColor="currentColor" stopOpacity=".24" />
                            <stop
                              offset="1"
                              stopColor="currentColor"
                              stopOpacity="0"
                            />
                          </linearGradient>
                        </defs>
                        {[0, 1].map((k) => (
                          <path
                            key={k}
                            d={
                              "M" +
                              pts
                                .map(([x, y], j) =>
                                  j
                                    ? "C" +
                                      (x - 55 / (range - 1)) +
                                      " " +
                                      pts[j - 1][1] +
                                      " " +
                                      (x - 45 / (range - 1)) +
                                      " " +
                                      y +
                                      " " +
                                      x +
                                      " " +
                                      y
                                    : x + " " + y,
                                )
                                .join(" ") +
                              (k ? " L100 44 H0Z" : "")
                            }
                            stroke={k ? "none" : "currentColor"}
                            fill={k ? "url(#g" + i + ")" : "none"}
                            strokeWidth="2.3"
                          />
                        ))}
                      </svg>
                    )}
                  </section>
                );
              })}
            </div>
            <div className="grid">
              <section>
                <div className="between">
                  <h3>Cash flow</h3>
                  <select
                    aria-label="Cash flow period"
                    value={range}
                    onChange={(e) => span(+e.target.value)}
                  >
                    {[3, 6, 12].map((n) => (
                      <option key={n} value={n}>
                        Last {n} months
                      </option>
                    ))}
                  </select>
                </div>
                <div className="legend">
                  <i />
                  Income
                  <i />
                  Expenses
                </div>
                <div className="plot">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="line"
                      style={{ bottom: n * 25 + "%" }}
                    >
                      <small>
                        {cap * n >= 400000
                          ? "₹" + (cap * n) / 400000 + "k"
                          : money((cap * n) / 4)}
                      </small>
                    </div>
                  ))}
                  {series.map((pair, j) => (
                    <button
                      key={j}
                      className="bars"
                      onClick={() => setMonth(months[j])}
                    >
                      {pair.map((v, k) => (
                        <div
                          key={k}
                          style={{ height: (v / cap) * 100 + "%" }}
                        />
                      ))}
                      <small>{monthName(months[j], true)}</small>
                      <span>
                        {monthName(months[j])}
                        <br />
                        {fmt(pair[0])} in
                        <br />
                        {fmt(pair[1])} out
                      </span>
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <div className="between">
                  <h3>Spending by category</h3>
                  <button title="Category details" onClick={() => navigate(1)}>
                    <ArrowUpRight />
                  </button>
                </div>
                <div className="breakdown">
                  <div className="ring">
                    <svg viewBox="0 0 120 120">
                      {!out && (
                        <circle
                          cx="60"
                          cy="60"
                          r="51"
                          stroke="#eee"
                          fill="none"
                          strokeWidth="16"
                        />
                      )}
                      {spend.map(({ i, v }, j) => (
                        <circle
                          key={i}
                          cx="60"
                          cy="60"
                          r="51"
                          pathLength="100"
                          fill="none"
                          stroke={colors[i]}
                          strokeWidth="16"
                          strokeDasharray={
                            Math.max(
                              0.1,
                              (100 * v) / out - (spend.length > 1 ? 1 : 0),
                            ) + " 100"
                          }
                          strokeDashoffset={
                            (-100 *
                              spend.slice(0, j).reduce((s, b) => s + b.v, 0)) /
                            out
                          }
                          transform="rotate(-90 60 60)"
                        />
                      ))}
                    </svg>
                    <div>
                      <small>Total spent</small>
                      <strong>{fmt(out)}</strong>
                    </div>
                  </div>
                  <div className="key">
                    {spend.map(({ c, i, v }) => (
                      <button
                        key={c}
                        onClick={() => {
                          navigate(1);
                          filterBy(c);
                        }}
                      >
                        <i style={{ background: colors[i] }} />
                        {c}
                        <b>{Math.round((v / out) * 100)}%</b>
                      </button>
                    ))}
                    {!out && (
                      <>
                        <small>Quick add</small>
                        {[0, 4, 6, 2, 1].map((i) => {
                          const I = cats[i];
                          return (
                            <button
                              key={i}
                              onClick={() =>
                                dialog("Transaction", {
                                  category: categories[i],
                                })
                              }
                            >
                              <I style={{ color: colors[i] }} />
                              {categories[i]}
                              <b>+</b>
                            </button>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
        <div className={page === 0 ? "grid" : ""}>
          {(page === 0 || page === 1 || page === 4) && (
            <section>
              <div className="between">
                <h3>
                  {page === 0
                    ? "Recent transactions"
                    : page === 4
                      ? "Monthly statement"
                      : "Transaction history"}
                </h3>
                {page === 0 ? (
                  more(1)
                ) : (
                  <button className="link" onClick={exportCSV}>
                    <Download />
                    Export CSV
                  </button>
                )}
              </div>
              {page === 1 && (
                <div className="filters">
                  <input
                    placeholder="Search transactions"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  <select
                    value={filter}
                    onChange={(e) => filterBy(e.target.value)}
                  >
                    <option value="">All types</option>
                    {[
                      "Expense",
                      "Income",
                      "Recurring",
                      ...categories,
                      "Salary",
                      "Freelance",
                      "Interest",
                      "Allowance",
                      "Business",
                      "Gift",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <label>
                    <input
                      type="checkbox"
                      checked={all}
                      onChange={(e) => showAll(e.target.checked)}
                    />
                    All dates (originals)
                  </label>
                </div>
              )}
              {!list.length && <p>{data.entries.length ? "No matching transactions." : "Add your first income or expense to see it here."}</p>}
              {list.slice(0, page === 0 ? 5 : undefined).map((e) => {
                const i = categories.indexOf(e.category),
                  Icon = cats[i] || Briefcase,
                  color = colors[i] || "#15ac86";
                return (
                  <button
                    key={e.id}
                    className="row"
                    onClick={() =>
                      dialog(
                        "Transaction",
                        data.entries.find((x) => x.id === e.id),
                      )
                    }
                  >
                    <span
                      className="badge"
                      style={{ color, background: color + "18" }}
                    >
                      <Icon />
                    </span>
                    <div>
                      <strong>
                        {e.title} {e.repeat && <Repeat2 size={13} />}
                      </strong>
                      <small>
                        {e.category} · {e.account}
                        <span className="mobileDate"> · {e.date}</span>
                      </small>
                    </div>
                    <small>
                      {new Date(e.date).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      })}
                    </small>
                    <strong style={{ color: e.income ? "#119c77" : "" }}>
                      {e.income ? "+" : "−"}
                      {fmt(e.amount)}
                    </strong>
                    <ChevronRight />
                  </button>
                );
              })}
            </section>
          )}
          {(page === 0 || page === 2) && (
            <section>
              <div className="between">
                <h3>Monthly budgets</h3>
                {page === 0 && more(2)}
              </div>
              {budgets.slice(0, page ? undefined : 3).map((b) => progress(b))}
              {!budgets.length && (
                <p>Set a category limit to track your spending.</p>
              )}
              <button className="link" onClick={() => dialog("Budget")}>
                <Plus />
                Set budget
              </button>
            </section>
          )}
          {page === 3 && (
            <section>
              <h3>Savings goals</h3>
              <p>
                Update your saved amounts here. Goals are tracked separately
                from transactions.
              </p>
              {data.goals.map((g) => progress(g, true))}
            </section>
          )}
        </div>
      </main>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) open("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !busy) open("");
          }}
        >
          <section role="dialog" aria-modal="true" aria-label={modal}>
            <div className="between">
              <h3>
                {["Transaction", "Goal", "Budget"].includes(modal)
                  ? (edit.id ? "Edit " : "Add ") + modal.toLowerCase()
                  : modal}
              </h3>
              <button disabled={busy} title="Close" onClick={() => open("")}>
                <X />
              </button>
            </div>
            {modal === "Select month" ? (
              <>
                <input
                  aria-label="Month"
                  type="month"
                  value={month}
                  min="1901-01"
                  max="9998-12"
                  onChange={(e) => {
                    if (e.target.value && e.target.validity.valid)
                      setMonth(e.target.value);
                  }}
                />
                <div className="between">
                  <button
                    disabled={month <= "1901-01"}
                    onClick={() => setMonth(move(month, -1))}
                  >
                    Previous
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      setMonth(now.slice(0, 7));
                      open("");
                    }}
                  >
                    This month
                  </button>
                  <button
                    disabled={month >= "9998-12"}
                    onClick={() => setMonth(move(month, 1))}
                  >
                    Next
                  </button>
                </div>
                <button className="primary" onClick={() => open("")}>
                  Done
                </button>
              </>
            ) : modal === "Data & backup" ? (
              <>
                <p>
                  Records stay in this browser profile. Anyone using this
                  profile can see them. Download a backup before clearing site
                  data or changing devices.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(
                      new Blob([JSON.stringify({ mintflow: 1, data })], {
                        type: "application/json",
                      }),
                    );
                    a.download = "Mintflow-" + today() + ".json";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                  }}
                >
                  <Download />
                  Download backup
                </button>
                <label>
                  Restore a Mintflow backup
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      try {
                        if (f.size > 10000000) throw Error();
                        const d = parseBackup(await f.text());
                        if (
                          confirm(
                            "Replace all records in this browser with the backup containing " +
                              d.entries.length +
                              " transactions?",
                          )
                        )
                          await save(d);
                      } catch {
                        warn(
                          "Invalid Mintflow backup. Your records have not changed.",
                        );
                      }
                    }}
                  />
                </label>
                <button className="link" onClick={() => navigate(4)}>
                  Open reports <ArrowRight />
                </button>
              </>
            ) : modal === "Notifications" ? (
              <>
                {!alerts.length && (
                  <p>No budget alerts for {monthName(month)}.</p>
                )}
                {alerts.map((b) => (
                  <p key={b.id}>
                    {b.title} · {Math.round((b.saved / b.target) * 100)}% of
                    budget spent
                  </p>
                ))}
                <button className="link" onClick={() => navigate(2)}>
                  Manage budgets <ArrowRight />
                </button>
              </>
            ) : (
              <form onSubmit={submit}>
                {modal === "Transaction" && (
                  <>
                    <select
                      aria-label="Type"
                      value={kind}
                      onChange={(e) => type(e.target.value)}
                    >
                      <option>Expense</option>
                      <option>Income</option>
                    </select>
                    {field("Amount", "amount")}
                  </>
                )}
                {modal !== "Budget" && (
                  <label>
                    {modal === "Goal" ? "Goal name" : "Description"}
                    <input
                      name="title"
                      required={modal === "Goal"}
                      placeholder={
                        modal === "Goal"
                          ? "e.g. New laptop"
                          : "Optional, defaults to category"
                      }
                      pattern=".*\S.*"
                      maxLength={90}
                      defaultValue={edit.title}
                    />
                  </label>
                )}
                {modal !== "Goal" && (
                  <label>
                    Category
                    <select
                      key={kind}
                      name="category"
                      defaultValue={
                        modal === "Budget" ? edit.title : edit.category
                      }
                    >
                      {(kind === "Income"
                        ? [
                            "Salary",
                            "Freelance",
                            "Interest",
                            "Allowance",
                            "Business",
                            "Gift",
                            "Other",
                          ]
                        : categories
                      )
                        .filter(
                          (c) =>
                            modal !== "Budget" || !edit.id || c === edit.title,
                        )
                        .map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                    </select>
                  </label>
                )}
                {modal === "Transaction" ? (
                  <>
                    <div className="actions">
                      <label>
                        Date
                        <input
                          type="date"
                          name="date"
                          min="1901-01-01"
                          max="9998-12-31"
                          required
                          defaultValue={
                            edit.date ||
                            (month === now.slice(0, 7) ? now : month + "-01")
                          }
                        />
                      </label>
                      <label>
                        Payment method
                        <select name="account" defaultValue={edit.account}>
                          {[
                            "UPI",
                            "Cash",
                            "Bank",
                            "Credit card",
                            "Debit card",
                            "Wallet",
                          ].map((a) => (
                            <option key={a}>{a}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label>
                      <input
                        type="checkbox"
                        name="repeat"
                        defaultChecked={edit.repeat}
                      />
                      Repeat monthly
                    </label>
                    <label>
                      Repeat through (optional)
                      <input
                        type="date"
                        name="until"
                        defaultValue={edit.until}
                      />
                    </label>
                    <small>
                      Monthly totals include planned entries. Editing a
                      recurring item changes the entire series.
                    </small>
                  </>
                ) : (
                  <>
                    {modal === "Budget" && (
                      <small>
                        Sets or replaces the category limit for{" "}
                        {monthName(month)}.
                      </small>
                    )}
                    {field(
                      modal === "Budget" ? "Monthly limit" : "Target",
                      "target",
                    )}
                    {modal === "Goal" && field("Saved", "saved")}
                  </>
                )}
                <div className="actions">
                  {edit.id && (
                    <button
                      disabled={busy}
                      title="Delete"
                      type="button"
                      onClick={remove}
                    >
                      <Trash2 />
                      Delete
                    </button>
                  )}
                  <button disabled={busy} className="primary">
                    {busy ? "Saving…" : "Save " + modal.toLowerCase()}
                  </button>
                </div>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </section>
        </div>
      )}
    </>
  );
}
