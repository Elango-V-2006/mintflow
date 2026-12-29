import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";
import { createRequire } from "node:module";
const db = new DatabaseSync(":memory:");
for (const file of readdirSync("drizzle")
  .filter((x) => x.endsWith(".sql"))
  .sort())
  db.exec(readFileSync("drizzle/" + file, "utf8"));
const env = {
  DB: {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind(...args) {
          return {
            first: () => statement.get(...args),
            run: () => ({ meta: statement.run(...args) }),
          };
        },
      };
    },
  },
};
let user = null;
const modules = {
  "../../chatgpt-auth": { getChatGPTUser: async () => user },
  "cloudflare:workers": { env },
  zod: createRequire(import.meta.url)("zod"),
};
const api = {};
const js = ts.transpileModule(readFileSync("app/api/ledger/route.ts", "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
new Function("exports", "require", js)(api, (key) => modules[key]);
const data = { entries: [], budgets: {}, goals: [] };
const post = (revision, d = data, headers = { "x-mintflow": "1" }) =>
  api.POST(
    new Request("https://example.org/api/ledger", {
      method: "POST",
      headers,
      body: JSON.stringify({ revision, data: d }),
    }),
  );
test("ledger authorization, schema, persistent updates and stale write rejection", async () => {
  assert.equal((await api.GET()).status, 401);
  assert.equal((await post(0)).status, 401);
  user = { userId: "alice" };
  assert.equal((await post(0, data, {})).status, 403);
  assert.equal((await post(0, { ...data, entries: [{}] })).status, 400);
  assert.equal((await post(0)).status, 200);
  assert.equal((await post(0)).status, 409);
  const update = { ...data, budgets: { "2026-12Shopping": 50000 } };
  assert.equal((await post(1, update)).status, 200);
  assert.equal((await post(1)).status, 409);
  assert.deepEqual(await (await api.GET()).json(), {
    revision: 2,
    data: update,
  });
  user = { userId: "bob" };
  assert.deepEqual(await (await api.GET()).json(), { revision: 0, data: null });
  assert.equal((await post(2)).status, 409);
});
