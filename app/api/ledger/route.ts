import { getChatGPTUser } from "../../chatgpt-auth";
import { env } from "cloudflare:workers";
import { z } from "zod";
export const dynamic = "force-dynamic";
const name = z.string().trim().min(1).max(90),
  money = z.number().int().min(1).max(99999999999);
const schema = z.object({
  revision: z.number().int().nonnegative(),
  data: z.object({
    entries: z.array(
      z.object({
        id: name,
        title: name,
        amount: money,
        date: z.string().date(),
        category: name,
        account: name,
        income: z.boolean(),
        repeat: z.boolean(),
        until: z.string().date().optional(),
      }),
    ),
    budgets: z.record(name, money),
    goals: z.array(
      z.object({
        id: name,
        title: name,
        target: money,
        saved: money.or(z.literal(0)),
      }),
    ),
  }),
});
function send(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return send(null, 401);
  const row = await env
    .DB!.prepare("SELECT revision,payload FROM ledgers WHERE owner=?")
    .bind(user.userId)
    .first<{ revision: number; payload: string }>();
  return send(
    row
      ? { revision: row.revision, data: JSON.parse(row.payload) }
      : { revision: 0, data: null },
  );
}
export async function POST(req: Request) {
  const user = await getChatGPTUser();
  if (!user) return send(null, 401);
  if (
    req.headers.get("x-mintflow") !== "1" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return send(null, 403);
  const result = schema.safeParse(await req.json().catch(() => null));
  if (!result.success) return send(null, 400);
  const { revision, data } = result.data,
    payload = JSON.stringify(data);
  if (new TextEncoder().encode(payload).length > 1800000)
    return send(null, 413);
  const query = revision
    ? env
        .DB!.prepare(
          "UPDATE ledgers SET payload=?,revision=revision+1 WHERE owner=? AND revision=?",
        )
        .bind(payload, user.userId, revision)
    : env
        .DB!.prepare(
          "INSERT OR IGNORE INTO ledgers(payload,owner,revision) VALUES(?,?,1)",
        )
        .bind(payload, user.userId);
  const saved = await query.run();
  return saved.meta.changes
    ? send({ revision: revision + 1, data })
    : send(null, 409);
}
