import assert from "node:assert/strict";
import test from "node:test";
import { HORIZONTE_CSV } from "../analysis.js";

const base = new URL(process.env.TEST_BASE_URL || "http://localhost:3012");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(base.hostname), "Use apenas o D1 local descartável.");
const key = "local-fixture-key-not-a-cloud-credential";

async function request(path, status, { body, cookie, raw, headers = {} } = {}) {
  const method = body !== undefined || raw !== undefined ? "POST" : "GET";
  const response = await fetch(new URL(path, base), {
    method, redirect: "manual",
    headers: { ...(method === "POST" ? { Origin: base.origin, "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body))
  });
  assert.equal(response.status, status, method + " " + path);
  return response;
}

const read = async (...args) => (await request(...args)).json();
const cookieFor = response => {
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly; Secure; SameSite=Strict; Max-Age=\d+/);
  return cookie.split(";")[0];
};

test("Rotas públicas, negação anônima, origem e proteção de arquivos", async () => {
  await request("/", 200);
  await request("/analytics", 200);
  await request("/admin", 200);
  assert.equal((await request("/admin/workspace", 303)).headers.get("location"), "/admin");
  assert.equal((await request("/client", 303)).headers.get("location"), "/analytics");
  for (const path of ["/api/admin/leads", "/api/admin/file", "/api/client/status"]) await request(path, 401);
  for (const path of ["/schema.sql", "/_worker.js", "/tests/analysis.test.mjs"]) await request(path, 404);
  if (!process.env.TEST_BASELINE) {
    await request("/workspace.js", 401);
    await request("/analysis.js", 401);
  }
  await request("/api/admin/login", 403, { body: { key }, headers: { Origin: "https://example.invalid" } });
});

test("Cadastro, autorização, envio privado, isolamento, revogação, exclusão e logout", async () => {
  const registration = { company: "Transportadora Horizonte · fixture", contact: "Pessoa Fictícia",
    phone: "11900000000", need: "Avaliação fictícia para teste local", consent: true };
  await request("/api/register", 400, { body: { ...registration, consent: false } });
  const { id } = await read("/api/register", 201, { body: registration });
  const { id: otherId } = await read("/api/register", 201, { body: { ...registration, company: "Outro cliente fictício" } });
  await request("/api/admin/login", 401, { body: { key: "chave-incorreta" } });
  const admin = cookieFor(await request("/api/admin/login", 200, { body: { key } }));
  try {
    const approve = id => read("/api/admin/approve", 200, { cookie: admin, body: { id } });
    const { code } = await approve(id);
    await request("/api/redeem", 401, { body: { code: "f".repeat(64) } });
    const redeem = async code => cookieFor(await request("/api/redeem", 200, { body: { code } }));
    const client = await redeem(code);
    const other = await redeem((await approve(otherId)).code);
    const upload = (status, options = {}) => request("/api/client/upload", status, {
      cookie: client, raw: HORIZONTE_CSV, ...options, headers: {
        "Content-Type": "text/csv", "X-File-Name": "horizonte.csv", ...options.headers
      }
    });
    const consent = value => request("/api/client/consent", 200, { cookie: client, body: { consent: value } });
    await upload(403);
    await consent(true);
    if (!process.env.TEST_BASELINE) {
      await upload(400, { raw: 'A;B\n1;"aspas sem fim' });
      await upload(400, { raw: new Uint8Array([255, 254, 0]) });
      await upload(400, { raw: "x".repeat(262_145) });
    }
    await upload(201);
    await upload(409);
    const status = await read("/api/client/status", 200, { cookie: client });
    assert.equal(status.file.name, "horizonte.csv");
    assert.equal((await read("/api/client/status", 200, { cookie: other })).file, null);
    await request("/api/admin/file?id=" + id, 401, { cookie: other });
    const options = { cookie: admin };
    const received = await read("/api/admin/file?id=" + id, 200, options);
    assert.equal(received.csv, HORIZONTE_CSV);
    if (!process.env.TEST_BASELINE) assert.equal(received.company, registration.company);
    assert.match(await (await request("/admin/workspace?lead=" + id, 200, options)).text(), /Central profissional de análise/i);
    const { leads } = await read("/api/admin/leads", 200, options);
    assert.equal(leads.find(lead => lead.id === id).file_available, 1);
    await consent(false);
    await request("/api/admin/file?id=" + id, 404, options);
    await consent(true);
    await request("/api/admin/file?id=" + id, 404, options);
    await upload(201);
    await request("/api/admin/file/delete", 200, { ...options, body: { id } });
    await request("/api/admin/file?id=" + id, 404, options);
    await request("/api/admin/revoke", 200, { ...options, body: { id } });
    await request("/api/client/status", 401, { cookie: client });
    await request("/api/redeem", 401, { body: { code } });
  } finally {
    for (const idToDelete of [id, otherId]) await request("/api/admin/delete", 200, { cookie: admin, body: { id: idToDelete } });
    await request("/api/admin/logout", 200, { cookie: admin, body: {} });
    await request("/api/admin/leads", 401, { cookie: admin });
  }
});
