import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { planejar, resultadoDemo, type Missao } from "./voo.ts";
import { PAGINA_HTML } from "./pagina.ts";

export const PORTA_PADRAO = 9570;

function json(res: ServerResponse, status: number, valor: unknown): void {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(valor));
}

async function lerCorpo(req: IncomingMessage): Promise<string> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of req) {
    total += (parte as Buffer).length;
    if (total > 256 * 1024) throw new Error("corpo grande demais (máx. 256 KB)");
    partes.push(parte as Buffer);
  }
  return Buffer.concat(partes).toString("utf-8");
}

export function criarServidor(): Server {
  return createServer(async (req, res) => {
    const rota = (req.url ?? "/").split("?")[0];
    try {
      if (rota === "/" && req.method === "GET") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(PAGINA_HTML);
      } else if (rota === "/api/health" && req.method === "GET") {
        json(res, 200, {
          ok: true, status: "ok", agente: "ara957",
          nome: "Drones Inteligentes", porta: PORTA_PADRAO, simulacao: true,
        });
      } else if (rota === "/api/demo" && req.method === "GET") {
        json(res, 200, resultadoDemo());
      } else if (rota === "/api/planejar" && req.method === "POST") {
        const corpo = JSON.parse((await lerCorpo(req)) || "{}") as Partial<Missao>;
        json(res, 200, planejar(corpo));
      } else if (["/", "/api/health", "/api/demo", "/api/planejar"].includes(rota)) {
        json(res, 405, { erro: "método não permitido" });
      } else {
        json(res, 404, { erro: "rota desconhecida" });
      }
    } catch (e) {
      json(res, 400, { erro: e instanceof Error ? e.message : String(e) });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 957 — vista aérea em http://127.0.0.1:${porta} (só nesta máquina)`);
    console.log("Simulação rotulada: nenhum drone real é comandado.");
  });
  return servidor;
}
