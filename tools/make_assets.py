#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) a partir da saída
REAL de `./bin/ara957 demo` — waypoints e placar parseados na hora.
Cena: vista aérea do bairro fictício, quadricóptero sobre a trilha."""
import math
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460
FD = "/usr/share/fonts/truetype/dejavu/"
SERIF_B = lambda t: ImageFont.truetype(FD + "DejaVuSerif-Bold.ttf", t)  # noqa: E731
SERIF_I = lambda t: ImageFont.truetype(FD + "DejaVuSerif.ttf", t)  # noqa: E731
MONO = lambda t: ImageFont.truetype(FD + "DejaVuSansMono.ttf", t)  # noqa: E731

ZONAS = [(240, 400, 70, "Obra (fictícia)"), (470, 430, 100, "Torre (fictícia)")]


def ler_demo():
    saida = subprocess.run([str(RAIZ / "bin" / "ara957"), "demo"],
                           capture_output=True, text=True, check=True, cwd=RAIZ).stdout
    rota = [(m.group(1), m.group(2), int(m.group(3)), int(m.group(4)))
            for m in re.finditer(r"\[(\w+)\] (.+?) \((\d+), (\d+)\)", saida)]
    dist = re.search(r"distancia_total_m: ([\d.]+)", saida).group(1)
    bat = re.search(r"bateria: (\d+)% → ([\d.]+)%", saida)
    if len(rota) < 6 or not bat:
        sys.exit("demo inesperada: não parseei rota/bateria")
    return rota, dist, bat.group(1), bat.group(2)


def X(x): return 30 + (x / 760) * 560
def Y(y): return 420 - (y / 620) * 340


def cena(rota, dist, bat0, bat1, progresso=0.55):
    img = Image.new("RGB", (L, A), (93, 132, 64))
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([18, 64, 610, 436], fill=(127, 174, 90), outline=(65, 96, 42), width=5)
    for qx in range(5):
        for qy in range(4):
            x, y = 34 + qx * 114, 80 + qy * 86
            d.rectangle([x, y, x + 98, y + 72], fill=(143, 188, 104), outline=(93, 132, 64), width=2)
            d.rectangle([x + 10, y + 8, x + 42, y + 32], fill=(201, 111, 74))
            d.rectangle([x + 56, y + 38, x + 88, y + 62], fill=(217, 160, 91))
            d.ellipse([x + 74, y + 8, x + 92, y + 26], fill=(78, 125, 52))
    for zx, zy, raio, nome in ZONAS:
        r = raio / 760 * 560
        d.ellipse([X(zx) - r, Y(zy) - r, X(zx) + r, Y(zy) + r],
                  fill=(192, 57, 43, 70), outline=(192, 57, 43), width=3)
        d.text((X(zx), Y(zy)), nome, font=MONO(11), fill=(123, 29, 18), anchor="mm")
    pontos = [(X(x), Y(y)) for _, _, x, y in rota]
    d.line(pontos, fill=(255, 255, 255), width=6, joint="curve")
    for i in range(len(pontos) - 1):  # trilha tracejada
        a, b = pontos[i], pontos[i + 1]
        seg = math.hypot(b[0] - a[0], b[1] - a[1])
        for s in range(0, int(seg), 16):
            t0, t1 = s / seg, min(1, (s + 9) / seg)
            d.line([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0,
                    a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1],
                   fill=(23, 58, 94), width=3)
    cores = {"base": (23, 58, 94), "retorno": (23, 58, 94),
             "desvio": (230, 126, 34), "entrega": (192, 57, 43)}
    for (tipo, nome, x, y), (px, py) in zip(rota, pontos):
        d.ellipse([px - 8, py - 8, px + 8, py + 8], fill=cores[tipo], outline=(255, 255, 255), width=2)
        d.text((px + 11, py - 14), nome.split(": ")[-1], font=SERIF_I(12), fill=(23, 48, 15))
    # Quadricóptero no ponto do progresso ao longo da rota.
    trechos = [math.hypot(pontos[i][0] - pontos[i - 1][0],
                          pontos[i][1] - pontos[i - 1][1]) for i in range(1, len(pontos))]
    alvo = progresso * sum(trechos)
    px, py = pontos[-1]
    for i, seg in enumerate(trechos):
        if alvo <= seg:
            f = alvo / seg if seg else 0
            px = pontos[i][0] + (pontos[i + 1][0] - pontos[i][0]) * f
            py = pontos[i][1] + (pontos[i + 1][1] - pontos[i][1]) * f
            break
        alvo -= seg
    d.ellipse([px - 20, py - 6, px + 20, py + 14], fill=(0, 0, 0, 60))
    for dx, dy in [(-16, -16), (16, -16), (-16, 16), (16, 16)]:
        d.line([px, py, px + dx, py + dy], fill=(34, 34, 34), width=4)
        d.ellipse([px + dx - 9, py + dy - 9, px + dx + 9, py + dy + 9],
                  outline=(51, 51, 51), width=2)
    d.rounded_rectangle([px - 9, py - 7, px + 9, py + 7], 3, fill=(23, 58, 94))
    d.ellipse([px - 3, py - 3, px + 3, py + 3], fill=(255, 211, 77))
    d.text((26, 14), "ARA 957 · Vista Aérea do Bairro", font=SERIF_B(24), fill=(242, 247, 228))
    d.text((26, 44), "Drones Inteligentes — rota SIMULADA, bairro e zonas fictícios",
           font=SERIF_I(13), fill=(220, 235, 196))
    d.rectangle([626, 64, 796, 436], fill=(247, 243, 223), outline=(201, 180, 138), width=2)
    d.text((642, 80), "TORRE DE BRINQUEDO", font=MONO(12), fill=(65, 96, 42))
    linhas = [f"distância  {dist} m", f"bateria    {bat0}% → {bat1}%",
              "reserva    20%", "entregas   4", "desvios    2", "",
              "ordem:", "Mercadinho", "Padaria", "Farmácia", "Escola", "",
              "veredito:", "VIÁVEL", "(simulado)"]
    for i, linha in enumerate(linhas):
        d.text((642, 112 + i * 21), linha, font=MONO(13), fill=(23, 48, 15))
    return img


def main():
    rota, dist, bat0, bat1 = ler_demo()
    cena(rota, dist, bat0, bat1).save(RAIZ / "assets" / "print.png")
    quadros = [cena(rota, dist, bat0, bat1, p / 23) for p in range(24)]
    quadros[0].save(RAIZ / "assets" / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=110, loop=0)
    print("assets gerados: print.png + demo.gif (24 quadros)")


if __name__ == "__main__":
    main()
