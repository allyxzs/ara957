import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

const servidor = criarServidor();
let base = "";

before(async () => {
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
after(() => servidor.close());

test("GET /api/health responde ok com agente e porta", async () => {
  const r = await fetch(`${base}/api/health`);
  assert.equal(r.status, 200);
  const corpo = await r.json() as Record<string, unknown>;
  assert.equal(corpo.ok, true);
  assert.equal(corpo.agente, "ara957");
  assert.equal(corpo.porta, 9570);
  assert.equal(corpo.simulacao, true);
});

test("GET /api/demo traz plano viável rotulado", async () => {
  const corpo = await (await fetch(`${base}/api/demo`)).json() as Record<string, unknown>;
  assert.equal(corpo.simulacao, true);
  assert.equal(corpo.viavel, true);
  assert.ok(Array.isArray(corpo.rota));
});

test("POST /api/planejar recalcula com bateria baixa", async () => {
  const r = await fetch(`${base}/api/planejar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bateriaPct: 30 }),
  });
  assert.equal(r.status, 200);
  const corpo = await r.json() as Record<string, unknown>;
  assert.equal(corpo.viavel, false);
});

test("POST inválido vira 400 e rota desconhecida vira 404", async () => {
  const r = await fetch(`${base}/api/planejar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bateriaPct: 999 }),
  });
  assert.equal(r.status, 400);
  assert.equal((await fetch(`${base}/api/nada`)).status, 404);
  assert.equal((await fetch(`${base}/api/demo`, { method: "POST" })).status, 405);
});

test("página é a vista aérea com quadricóptero e ressalva", async () => {
  const html = await (await fetch(`${base}/`)).text();
  assert.match(html, /Vista Aérea/);
  assert.match(html, /quadricóptero/);
  assert.match(html, /SIMULAÇÃO/);
  assert.match(html, /127\.0\.0\.1:9570/);
});
