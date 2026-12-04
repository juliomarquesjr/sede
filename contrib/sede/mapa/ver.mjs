#!/usr/bin/env node
// Recorta um pedaço da prévia para conferir o desenho de perto.
// Uso: node ver.mjs <x> <y> <w> <h> [zoom] [saida.png]     (x, y, w, h em LADRILHOS)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Tela, png } from "./desenho.mjs";
const AQUI = dirname(fileURLToPath(import.meta.url));
const [x, y, w, h, zoom = "1", saida = "/tmp/ver.png"] = process.argv.slice(2);
const DIST = process.env.SEDE_DIST ?? join(AQUI, "dist");
const { w: W, h: H } = JSON.parse(readFileSync(join(DIST, "previa.json")));
const tudo = new Tela(W, H); tudo.px.set(readFileSync(join(DIST, "previa.bin")));
let p = tudo.pedaco(Math.round(+x * 32), Math.round(+y * 32), Math.round(+w * 32), Math.round(+h * 32));
const z = +zoom;
if (z >= 2) p = p.ampliada(Math.round(z));
else if (z < 1) { // reduz por média (para ver o mapa inteiro)
    const n = Math.round(1 / z), o = new Tela(Math.floor(p.w / n), Math.floor(p.h / n));
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { let s = [0, 0, 0, 0]; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = ((j * n + b) * p.w + i * n + a) * 4; for (let c = 0; c < 4; c++) s[c] += p.px[k + c]; } const k = (j * o.w + i) * 4; for (let c = 0; c < 4; c++) o.px[k + c] = Math.round(s[c] / (n * n)); }
    p = o;
}
writeFileSync(saida, png(p));
console.log(`${saida}: ${p.w}×${p.h}`);
