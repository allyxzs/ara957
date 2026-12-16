import { readFileSync, writeFileSync } from "node:fs";
import { imprimirPlano, planejar, resultadoDemo, type Missao } from "./voo.ts";
import { graficoSvg } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

const VERSAO = "1.0.0";
const AJUDA = `ARA 957 — Drones Inteligentes (vista aérea do bairro)
Voo autônomo, mapeamento e entrega aérea em SIMULAÇÃO rotulada:
waypoints, bateria, vento, zonas proibidas fictícias e retorno
seguro. Não comanda drone real nem consulta espaço aéreo.

Uso:
  ./bin/ara957 demo                        missão simulada da demo
  ./bin/ara957 planejar [missao.json]      planeja a sua missão (JSON)
  ./bin/ara957 grafico [arquivo]           mapa SVG da demo (padrão: stdout)
  ./bin/ara957 serve [--porta N]           vista aérea em 127.0.0.1:9570
  ./bin/ara957 --version                   versão
  ./bin/ara957 --help                      esta ajuda

Formato da missão (veja exemplo/missao.json): base, entregas com
cargaKg, zonasProibidas, vento, bateriaPct, velocidadeMs,
consumoPctPorKm e reservaPct. Campos omitidos usam os da demo.
`;

function main(args: string[]): number {
  const [comando, ...resto] = args;
  try {
    switch (comando) {
      case undefined:
      case "--help":
      case "-h":
      case "help":
      case "ajuda":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "version":
        console.log(`ara957 ${VERSAO}`);
        return 0;
      case "demo":
        imprimirPlano(resultadoDemo());
        return 0;
      case "planejar": {
        const missao = resto[0]
          ? (JSON.parse(readFileSync(resto[0], "utf-8")) as Partial<Missao>)
          : {};
        imprimirPlano(planejar(missao));
        return 0;
      }
      case "grafico": {
        const svg = graficoSvg();
        if (resto[0]) writeFileSync(resto[0], svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        let porta = PORTA_PADRAO;
        for (let i = 0; i < resto.length; i++) {
          if (resto[i] === "--porta" && resto[i + 1]) {
            porta = Number(resto[i + 1]);
            if (!Number.isInteger(porta) || porta <= 0)
              throw new Error(`porta inválida: ${resto[i + 1]}`);
            i++;
          } else {
            throw new Error(`argumento desconhecido: ${resto[i]}`);
          }
        }
        servir(porta);
        return 0;
      }
      default:
        throw new Error(`comando desconhecido: ${comando} (tente --help)`);
    }
  } catch (e) {
    console.error(`erro: ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
