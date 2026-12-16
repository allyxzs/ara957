<p align="center">
  <img src="assets/demo.gif" width="820" alt="Vista aérea de bairro fictício: o quadricóptero percorre a trilha tracejada, contornando as zonas proibidas hachuradas">
</p>

<p align="center">
  <img src="assets/logo.svg" width="96" alt="Quadricóptero sobre quadras do bairro, seguindo rota tracejada entre dois pontos">
</p>

<h1 align="center">ARA 957 — Drones Inteligentes</h1>

<p align="center"><em>A rota inteira desenhada sobre o bairro — antes de qualquer hélice girar.</em></p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Vista aérea com quadras, telhados, zonas proibidas, waypoints numerados e painel da torre de brinquedo">
</p>

O **Drones Inteligentes** estuda voo autônomo, mapeamento e entrega
aérea **em simulação rotulada**: dado um bairro fictício com base,
entregas, **zonas proibidas**, **vento** e **bateria**, ele ordena as
entregas pelo vizinho mais próximo, insere **waypoints de desvio** para
não cruzar nenhuma zona, calcula distância, tempo e consumo trecho a
trecho (vento de frente custa mais) e só aprova a missão se o pouso
preservar a **reserva de retorno seguro**. Tudo **100% na sua
máquina**, em TypeScript só com a biblioteca padrão do Node 22+.

> **Honestidade científica:** é um **modelo de brinquedo rotulado**.
> Bairro, entregas e zonas são fictícios; nada aqui comanda um drone
> real, consulta espaço aéreo, verifica regulamentação ou substitui
> planejamento de voo e autorização. Serve para estudar a geometria e
> a energia de uma rota — não para voar.

É o agente **957** da família ARA (9xx — Inteligência & Pesquisa).

## A demonstração

`./bin/ara957 demo` planeja, num bairro fictício com data de
referência fixa (2026-12-16), a entrega de 4 pacotes a partir da base
do telhado, com vento de (−2,5; +1,0) m/s — sempre com os mesmos
valores:

- **Ordem das entregas:** Mercadinho Central → Padaria da esquina →
  Farmácia do bairro → Escola municipal → retorno à base.
- **Desvios inseridos:** 2 — contorno da obra com guindaste (fictícia)
  e da torre de antena (fictícia); nenhum trecho cruza zona proibida.
- **Distância total:** 1773,6 m · **tempo total:** 151,3 s.
- **Bateria:** 92% → **70,1%**, com a reserva de retorno de 20%
  intacta — **missão simulada viável**.

Baixe a bateria para 30% na página (ou via API) e o veredito vira
**INVIÁVEL**: o modelo prefere cancelar a fingir que volta.

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Mapa SVG gerado pelo próprio código: quadras, zonas proibidas, rota tracejada e waypoints da demo">
</p>

## Como rodar

Requer Node 22+ (type stripping nativo; zero dependências, sem build).

```sh
./bin/ara957 demo                          # missão simulada da demo
./bin/ara957 planejar exemplo/missao.json  # a sua missão (JSON)
./bin/ara957 grafico assets/grafico.svg    # mapa SVG da demo
./bin/ara957 serve                         # vista aérea em 127.0.0.1:9570
./bin/ara957 --version
make check                                 # testes + gráfico byte a byte
```

Na página, os controles da "torre de brinquedo" (bateria, vento e
reserva) replanejam a rota na hora e o quadricóptero percorre a nova
trilha tracejada sobre as quadras.

## Formato da missão

Veja `exemplo/missao.json`. Coordenadas são metros fictícios num plano
local; campos omitidos usam os valores da demo:

```json
{"base": {"nome": "Base do telhado", "x": 80, "y": 90},
 "entregas": [{"nome": "Padaria da esquina", "x": 300, "y": 520, "cargaKg": 0.8}],
 "zonasProibidas": [{"nome": "Torre (fictícia)", "x": 470, "y": 430, "raio": 100}],
 "vento": {"vx": -2.5, "vy": 1.0}, "bateriaPct": 92,
 "velocidadeMs": 12, "consumoPctPorKm": 9, "reservaPct": 20}
```

## API local (só 127.0.0.1:9570)

| Rota | O que devolve |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara957","porta":9570,...}` |
| `GET /api/demo` | plano completo da demo (rota, trechos, veredito) |
| `POST /api/planejar` | plano para a missão enviada (parcial ou completa) |

## Testes

```sh
node --test tests/*.test.ts   # 12 testes: núcleo, desvios, vento,
                              # bateria, validações, gráfico e servidor
```

## Privacidade

Local e privado: o servidor escuta só em `127.0.0.1`, sem rede
externa, sem CDN, sem telemetria e sem dependências. Nenhum dado sai
da sua máquina — e nenhum drone de verdade recebe ordem alguma.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja `LICENSE`.
