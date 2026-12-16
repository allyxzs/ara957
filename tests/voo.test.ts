import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MISSAO_DEMO, distanciaSegmentoPonto, planejar, resultadoDemo,
} from "../src/voo.ts";
import { graficoSvg } from "../src/grafico.ts";

test("demo é viável, rotulada e determinística", () => {
  const a = resultadoDemo();
  const b = resultadoDemo();
  assert.deepEqual(a, b);
  assert.equal(a.simulacao, true);
  assert.match(a.aviso, /SIMULAÇÃO/);
  assert.equal(a.viavel, true);
  assert.ok(a.bateriaFinalPct >= a.reservaPct);
  assert.equal(a.dataReferencia, "2026-12-16");
});

test("rota começa e termina na base e visita todas as entregas", () => {
  const p = resultadoDemo();
  assert.equal(p.rota[0].tipo, "base");
  assert.equal(p.rota[p.rota.length - 1].tipo, "retorno");
  assert.equal(p.ordemEntregas.length, MISSAO_DEMO.entregas.length);
  for (const e of MISSAO_DEMO.entregas) assert.ok(p.ordemEntregas.includes(e.nome));
});

test("nenhum trecho cruza zona proibida (desvios funcionam)", () => {
  const p = resultadoDemo();
  assert.ok(p.rota.some((w) => w.tipo === "desvio"), "demo deve inserir ao menos um desvio");
  for (let i = 1; i < p.rota.length; i++)
    for (const z of p.zonasProibidas)
      assert.ok(
        distanciaSegmentoPonto(p.rota[i - 1], p.rota[i], z) >= z.raio - 1,
        `trecho ${i} cruza ${z.nome}`,
      );
});

test("bateria baixa torna a missão inviável com aviso de retorno", () => {
  const p = planejar({ bateriaPct: 30 });
  assert.equal(p.viavel, false);
  assert.match(p.veredito, /INVIÁVEL/);
  assert.ok(p.avisos.some((a) => a.includes("retorno seguro")));
});

test("vento de frente aumenta tempo e consumo", () => {
  const calmo = planejar({ vento: { vx: 0, vy: 0 } });
  const ventania = planejar({ vento: { vx: -9, vy: 0 } });
  assert.ok(ventania.tempoTotalS > calmo.tempoTotalS);
  assert.ok(ventania.bateriaFinalPct < calmo.bateriaFinalPct);
  assert.ok(ventania.avisos.some((a) => a.includes("vento forte")));
});

test("validações rejeitam missão impossível no modelo", () => {
  assert.throws(() => planejar({ entregas: [] }), /ao menos uma entrega/);
  assert.throws(() => planejar({ bateriaPct: 140 }), /bateriaPct/);
  assert.throws(
    () => planejar({ entregas: [{ nome: "X", x: 470, y: 430, cargaKg: 1 }] }),
    /dentro da zona proibida/,
  );
  assert.throws(() => planejar({ vento: { vx: 20, vy: 0 } }), /vento acima/);
});

test("gráfico SVG é determinístico e mostra rota e zonas", () => {
  const svg = graficoSvg();
  assert.equal(svg, graficoSvg());
  assert.match(svg, /<svg/);
  assert.match(svg, /SIMULAÇÃO/);
  assert.match(svg, /stroke-dasharray="9 6"/);
});
