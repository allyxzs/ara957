// ARA 957 — Drones Inteligentes: núcleo de planejamento de rota SIMULADA.
// Waypoints, bateria, vento e zonas proibidas fictícias, com retorno
// seguro. Nada aqui comanda um drone real: é um modelo de brinquedo
// rotulado, 100% local, para estudar a geometria e a energia da missão.

export interface Ponto { x: number; y: number }
export interface Entrega extends Ponto { nome: string; cargaKg: number }
export interface Zona { nome: string; x: number; y: number; raio: number }

export interface Missao {
  base: Ponto & { nome: string };
  entregas: Entrega[];
  zonasProibidas: Zona[];
  vento: { vx: number; vy: number }; // m/s; +x = para leste, +y = para norte
  bateriaPct: number;
  velocidadeMs: number;
  consumoPctPorKm: number;
  reservaPct: number; // margem intocável para o retorno seguro
}

export interface Waypoint extends Ponto {
  tipo: "base" | "entrega" | "desvio" | "retorno";
  nome: string;
}

export interface Trecho {
  de: string; para: string;
  distanciaM: number; tempoS: number;
  ventoDeFrenteMs: number; // positivo = vento contra
  bateriaRestantePct: number;
}

export interface Plano {
  simulacao: true;
  aviso: string;
  dataReferencia: string;
  rota: Waypoint[];
  trechos: Trecho[];
  ordemEntregas: string[];
  distanciaTotalM: number;
  tempoTotalS: number;
  bateriaInicialPct: number;
  bateriaFinalPct: number;
  reservaPct: number;
  viavel: boolean;
  veredito: string;
  avisos: string[];
  zonasProibidas: Zona[];
  vento: { vx: number; vy: number };
  base: Ponto & { nome: string };
}

export const AVISO =
  "SIMULAÇÃO rotulada: bairro, entregas e zonas proibidas fictícios. " +
  "Não comanda drone real, não consulta espaço aéreo e não substitui " +
  "planejamento de voo, autorização nem regras de aviação.";

export const MISSAO_DEMO: Missao = {
  base: { nome: "Base do telhado", x: 80, y: 90 },
  entregas: [
    { nome: "Padaria da esquina", x: 300, y: 520, cargaKg: 0.8 },
    { nome: "Farmácia do bairro", x: 640, y: 470, cargaKg: 0.4 },
    { nome: "Escola municipal", x: 560, y: 150, cargaKg: 1.2 },
    { nome: "Mercadinho Central", x: 210, y: 250, cargaKg: 1.5 },
  ],
  zonasProibidas: [
    { nome: "Torre de antena (fictícia)", x: 470, y: 430, raio: 100 },
    { nome: "Obra com guindaste (fictícia)", x: 240, y: 400, raio: 70 },
  ],
  vento: { vx: -2.5, vy: 1.0 },
  bateriaPct: 92,
  velocidadeMs: 12,
  consumoPctPorKm: 9,
  reservaPct: 20,
};

const dist = (a: Ponto, b: Ponto): number => Math.hypot(b.x - a.x, b.y - a.y);

/** Distância mínima do centro `c` ao segmento a→b. */
export function distanciaSegmentoPonto(a: Ponto, b: Ponto, c: Ponto): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(a, c);
  let t = ((c.x - a.x) * dx + (c.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(c.x - (a.x + t * dx), c.y - (a.y + t * dy));
}

function cruzaZona(a: Ponto, b: Ponto, z: Zona): boolean {
  return distanciaSegmentoPonto(a, b, z) < z.raio;
}

function validar(m: Missao): void {
  if (!m || typeof m !== "object") throw new Error("missão precisa ser um objeto JSON");
  if (!m.base || !Number.isFinite(m.base.x) || !Number.isFinite(m.base.y))
    throw new Error("campo 'base' com x/y numéricos é obrigatório");
  if (!Array.isArray(m.entregas) || m.entregas.length === 0)
    throw new Error("campo 'entregas' precisa ter ao menos uma entrega");
  if (m.entregas.length > 20) throw new Error("máximo de 20 entregas por missão simulada");
  for (const e of m.entregas) {
    if (!e.nome || !Number.isFinite(e.x) || !Number.isFinite(e.y))
      throw new Error("cada entrega precisa de nome, x e y numéricos");
    if (!(e.cargaKg >= 0 && e.cargaKg <= 5))
      throw new Error(`cargaKg de '${e.nome}' fora de 0–5 kg (limite do modelo)`);
  }
  for (const z of m.zonasProibidas ?? []) {
    if (!z.nome || !(z.raio > 0)) throw new Error("cada zona proibida precisa de nome e raio > 0");
    if (dist(m.base, z) < z.raio) throw new Error(`base dentro da zona proibida '${z.nome}'`);
    for (const e of m.entregas)
      if (dist(e, z) < z.raio)
        throw new Error(`entrega '${e.nome}' dentro da zona proibida '${z.nome}'`);
  }
  if (!(m.bateriaPct > 0 && m.bateriaPct <= 100)) throw new Error("bateriaPct fora de 0–100");
  if (!(m.velocidadeMs >= 3 && m.velocidadeMs <= 25)) throw new Error("velocidadeMs fora de 3–25");
  if (!(m.consumoPctPorKm > 0 && m.consumoPctPorKm <= 60))
    throw new Error("consumoPctPorKm fora de 0–60");
  if (!(m.reservaPct >= 0 && m.reservaPct < 80)) throw new Error("reservaPct fora de 0–80");
  const vento = Math.hypot(m.vento?.vx ?? 0, m.vento?.vy ?? 0);
  if (vento > 15) throw new Error("vento acima de 15 m/s: fora do modelo simulado");
}

/** Insere desvios tangentes até o trecho a→b não cruzar nenhuma zona. */
function desviar(a: Waypoint, b: Waypoint, zonas: Zona[], avisos: string[]): Waypoint[] {
  const meio: Waypoint[] = [];
  let atual: Ponto = a;
  for (let guarda = 0; guarda < 12; guarda++) {
    const zona = zonas.find((z) => cruzaZona(atual, b, z));
    if (!zona) return meio;
    // Dois pontos de contorno, perpendiculares ao rumo, a raio+60 m do centro.
    const dx = b.x - atual.x, dy = b.y - atual.y;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len, py = dx / len;
    const folga = zona.raio + 60;
    const candidatos: Ponto[] = [
      { x: zona.x + px * folga, y: zona.y + py * folga },
      { x: zona.x - px * folga, y: zona.y - py * folga },
    ].filter((c) => zonas.every((z) => dist(c, z) >= z.raio));
    if (candidatos.length === 0)
      throw new Error(`sem contorno livre para a zona '${zona.nome}' neste modelo simples`);
    candidatos.sort((c1, c2) =>
      dist(atual, c1) + dist(c1, b) - (dist(atual, c2) + dist(c2, b)));
    const escolhido = candidatos[0];
    const wp: Waypoint = {
      x: Math.round(escolhido.x), y: Math.round(escolhido.y),
      tipo: "desvio", nome: `Contorno de ${zona.nome}`,
    };
    avisos.push(`desvio inserido para não cruzar '${zona.nome}'`);
    meio.push(wp);
    atual = wp;
  }
  throw new Error("desvios demais: missão fora do modelo simples");
}

const arred = (v: number, casas = 1): number => {
  const f = 10 ** casas;
  return Math.round(v * f) / f;
};

/** Planeja a missão simulada: vizinho mais próximo + desvios + energia. */
export function planejar(entrada: Partial<Missao> = {}): Plano {
  const m: Missao = {
    ...MISSAO_DEMO,
    ...entrada,
    vento: { ...MISSAO_DEMO.vento, ...(entrada.vento ?? {}) },
    zonasProibidas: entrada.zonasProibidas ?? MISSAO_DEMO.zonasProibidas,
  };
  validar(m);
  const avisos: string[] = [];

  // Ordem das entregas: vizinho mais próximo a partir da base.
  const restantes = [...m.entregas];
  const ordem: Entrega[] = [];
  let cursor: Ponto = m.base;
  while (restantes.length) {
    restantes.sort((a, b) => dist(cursor, a) - dist(cursor, b));
    const prox = restantes.shift()!;
    ordem.push(prox);
    cursor = prox;
  }

  const paradas: Waypoint[] = [
    { x: m.base.x, y: m.base.y, tipo: "base", nome: m.base.nome },
    ...ordem.map((e): Waypoint => ({ x: e.x, y: e.y, tipo: "entrega", nome: e.nome })),
    { x: m.base.x, y: m.base.y, tipo: "retorno", nome: `Retorno: ${m.base.nome}` },
  ];
  const rota: Waypoint[] = [paradas[0]];
  for (let i = 1; i < paradas.length; i++) {
    rota.push(...desviar(rota[rota.length - 1], paradas[i], m.zonasProibidas, avisos));
    rota.push(paradas[i]);
  }

  // Energia e tempo trecho a trecho, com vento de frente/a favor.
  const trechos: Trecho[] = [];
  let bateria = m.bateriaPct;
  let distanciaTotal = 0, tempoTotal = 0;
  const cargaPorNome = new Map(ordem.map((e) => [e.nome, e.cargaKg]));
  let cargaAtual = ordem.reduce((s, e) => s + e.cargaKg, 0);
  for (let i = 1; i < rota.length; i++) {
    const a = rota[i - 1], b = rota[i];
    const d = dist(a, b);
    const ux = d ? (b.x - a.x) / d : 0, uy = d ? (b.y - a.y) / d : 0;
    const ventoAFavor = m.vento.vx * ux + m.vento.vy * uy;
    const velocidadeSolo = Math.max(3, m.velocidadeMs + ventoAFavor);
    const tempo = d / velocidadeSolo;
    const fatorCarga = 1 + 0.12 * cargaAtual;
    const fatorVento = 1 + Math.max(0, -ventoAFavor) * 0.04;
    bateria -= (d / 1000) * m.consumoPctPorKm * fatorCarga * fatorVento;
    if (b.tipo === "entrega") {
      bateria -= 0.6; // pairar e soltar o pacote, no modelo
      cargaAtual -= cargaPorNome.get(b.nome) ?? 0;
    }
    distanciaTotal += d;
    tempoTotal += tempo;
    trechos.push({
      de: a.nome, para: b.nome,
      distanciaM: arred(d), tempoS: arred(tempo),
      ventoDeFrenteMs: arred(-ventoAFavor),
      bateriaRestantePct: arred(bateria),
    });
  }

  const viavel = bateria >= m.reservaPct;
  if (!viavel)
    avisos.push(
      `bateria final ${arred(bateria)}% abaixo da reserva de ${m.reservaPct}%: ` +
      "retorno seguro comprometido no modelo — reduza entregas ou recarregue");
  const ventoTotal = Math.hypot(m.vento.vx, m.vento.vy);
  if (ventoTotal >= 8) avisos.push(`vento forte no modelo (${arred(ventoTotal)} m/s)`);

  return {
    simulacao: true,
    aviso: AVISO,
    dataReferencia: "2026-12-16",
    rota, trechos,
    ordemEntregas: ordem.map((e) => e.nome),
    distanciaTotalM: arred(distanciaTotal),
    tempoTotalS: arred(tempoTotal),
    bateriaInicialPct: m.bateriaPct,
    bateriaFinalPct: arred(bateria),
    reservaPct: m.reservaPct,
    viavel,
    veredito: viavel
      ? `Missão simulada viável: pousa com ${arred(bateria)}% (reserva de ${m.reservaPct}% intacta).`
      : `Missão simulada INVIÁVEL: pousaria com ${arred(bateria)}%, abaixo da reserva de ${m.reservaPct}%.`,
    avisos,
    zonasProibidas: m.zonasProibidas,
    vento: m.vento,
    base: m.base,
  };
}

export function resultadoDemo(): Plano {
  return planejar();
}

export function imprimirPlano(p: Plano): void {
  console.log("ARA 957 — Drones Inteligentes (vista aérea do bairro)");
  console.log(p.aviso);
  console.log(`data_referencia: ${p.dataReferencia} (fixa, demo determinística)`);
  console.log(`ordem_entregas: ${p.ordemEntregas.join(" → ")}`);
  console.log("rota (waypoints, coordenadas fictícias em metros):");
  for (const w of p.rota)
    console.log(`  [${w.tipo}] ${w.nome} (${w.x}, ${w.y})`);
  console.log("trechos:");
  for (const t of p.trechos)
    console.log(
      `  ${t.de} → ${t.para}: ${t.distanciaM} m, ${t.tempoS} s, ` +
      `vento_de_frente ${t.ventoDeFrenteMs} m/s, bateria ${t.bateriaRestantePct}%`);
  console.log(`distancia_total_m: ${p.distanciaTotalM}`);
  console.log(`tempo_total_s: ${p.tempoTotalS}`);
  console.log(`bateria: ${p.bateriaInicialPct}% → ${p.bateriaFinalPct}% (reserva ${p.reservaPct}%)`);
  for (const a of p.avisos) console.log(`aviso: ${a}`);
  console.log(`veredito: ${p.veredito}`);
}
