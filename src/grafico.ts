import { resultadoDemo } from "./voo.ts";

// Mapa SVG determinístico da demo: quadras do bairro fictício, zonas
// proibidas hachuradas e a rota tracejada do quadricóptero.
export function graficoSvg(): string {
  const p = resultadoDemo();
  const L = 820, A = 640;
  const escala = (v: number, max: number, tam: number) => 40 + (v / max) * (tam - 80);
  const X = (x: number) => escala(x, 760, L);
  const Y = (y: number) => A - escala(y, 620, A);
  const linhas: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}" viewBox="0 0 ${L} ${A}">`,
    `<rect width="100%" height="100%" fill="#7fae5a"/>`,
    `<text x="24" y="34" font-family="Georgia,serif" font-size="21" fill="#17300f">ARA 957 · Rota simulada sobre o bairro fictício</text>`,
    `<text x="24" y="56" font-family="monospace" font-size="12" fill="#274a18">distância ${p.distanciaTotalM} m · tempo ${p.tempoTotalS} s · bateria ${p.bateriaInicialPct}% → ${p.bateriaFinalPct}% · SIMULAÇÃO, sem drone real</text>`,
  ];
  // Quadras e ruas.
  for (let qx = 0; qx < 6; qx++)
    for (let qy = 0; qy < 5; qy++) {
      const x = 52 + qx * 122, y = 84 + qy * 104;
      linhas.push(`<rect x="${x}" y="${y}" width="104" height="86" fill="#8fbc68" stroke="#5d8440" stroke-width="2"/>`);
      linhas.push(`<rect x="${x + 12}" y="${y + 10}" width="34" height="26" fill="#c96f4a"/>`);
      linhas.push(`<rect x="${x + 58}" y="${y + 44}" width="34" height="26" fill="#d9a05b"/>`);
      linhas.push(`<circle cx="${x + 82}" cy="${y + 18}" r="9" fill="#4e7d34"/>`);
    }
  // Zonas proibidas fictícias.
  for (const z of p.zonasProibidas) {
    const r = (z.raio / 760) * (L - 80);
    linhas.push(
      `<circle cx="${X(z.x).toFixed(1)}" cy="${Y(z.y).toFixed(1)}" r="${r.toFixed(1)}" fill="#c0392b" fill-opacity="0.28" stroke="#c0392b" stroke-width="2.5" stroke-dasharray="7 5"/>`,
      `<text x="${X(z.x).toFixed(1)}" y="${(Y(z.y) + 4).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="11" fill="#7b1d12">${z.nome}</text>`,
    );
  }
  // Rota tracejada e waypoints.
  const pontos = p.rota.map((w) => `${X(w.x).toFixed(1)},${Y(w.y).toFixed(1)}`).join(" ");
  linhas.push(`<polyline points="${pontos}" fill="none" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/>`);
  linhas.push(`<polyline points="${pontos}" fill="none" stroke="#173a5e" stroke-width="2.5" stroke-dasharray="9 6" stroke-linejoin="round"/>`);
  p.rota.forEach((w, i) => {
    const cor = w.tipo === "base" || w.tipo === "retorno" ? "#173a5e"
      : w.tipo === "desvio" ? "#e67e22" : "#c0392b";
    linhas.push(
      `<circle cx="${X(w.x).toFixed(1)}" cy="${Y(w.y).toFixed(1)}" r="8" fill="${cor}" stroke="#fff" stroke-width="2"/>`,
      `<text x="${X(w.x).toFixed(1)}" y="${(Y(w.y) + 4).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="10" fill="#fff">${i}</text>`,
      `<text x="${(X(w.x) + 12).toFixed(1)}" y="${(Y(w.y) - 10).toFixed(1)}" font-family="Georgia,serif" font-size="12" fill="#17300f">${w.nome}</text>`,
    );
  });
  linhas.push(
    `<text x="24" y="${A - 16}" font-family="monospace" font-size="11" fill="#274a18">vento fictício (${p.vento.vx}, ${p.vento.vy}) m/s · reserva de retorno ${p.reservaPct}% · modelo de brinquedo rotulado</text>`,
    `</svg>`,
  );
  return linhas.join("\n") + "\n";
}
