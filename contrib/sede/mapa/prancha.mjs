#!/usr/bin/env node
// PRANCHA: põe as peças lado a lado sobre um piso, com um personagem ao lado para dar a escala.
// Uso: node prancha.mjs <pacote | nome,nome,…> [saida.png] [--piso=carvalho] [--zoom=3] [--decor]
//   pacote    nome de um arquivo em moveis/ (mostra todas as peças dele)
//   --decor   mostra só as peças marcadas como decoração (as que vão para o catálogo da pessoa)
import { writeFileSync } from "node:fs";
import { Tela, png, escrever, hex } from "./desenho.mjs";
import { Mundo, catalogo } from "./mundo.mjs";
import { PERSONAGENS, folhaDoPersonagem } from "./personagens.mjs";
import "./enfeites.mjs";
import "./moveis/comuns.mjs";
const args = process.argv.slice(2), opc = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v ?? true]; }));
const [alvo, saida = "/tmp/prancha.png"] = args.filter(a => !a.startsWith("--"));
const antes = new Set(catalogo().map(p => p.nome));
let pecas;
try { await import(`./moveis/${alvo}.mjs`); pecas = catalogo().filter(p => alvo === "comuns" || !antes.has(p.nome)); }
catch (e) {
    if (e.code !== "ERR_MODULE_NOT_FOUND" || !String(e.message).includes(`/${alvo}.mjs`)) throw e;
    for (const pac of ["escritorio", "decoracao", "salas", "convivio", "jardim"]) await import(`./moveis/${pac}.mjs`).catch(() => {});
    const nomes = alvo.split(","); pecas = nomes.map(n => catalogo().find(p => p.nome === n) ?? (() => { throw new Error(`peça desconhecida: ${n}`); })());
}
if (opc.decor) pecas = pecas.filter(p => p.decor);
const T = 32, zoom = +(opc.zoom ?? 3), LARG = +(opc.larg ?? 30);
// distribui em fileiras
let cx = 1, cy = 3, altDaFila = 0; const pos = [];
for (const p of pecas) {
    const folgaCima = Math.ceil((p.alt + 14) / T), larg = Math.max(p.w + 2, Math.ceil((p.nome.length * 6 + 8) / T));
    if (cx + larg > LARG) { cx = 1; cy += altDaFila + 2; altDaFila = 0; }
    pos.push({ p, x: cx, y: cy + folgaCima });
    altDaFila = Math.max(altDaFila, folgaCima + p.h);
    cx += larg + 1;
}
const H = cy + altDaFila + 3, m = new Mundo(LARG, H);
m.chao(0, 0, LARG - 1, H - 1, opc.piso ?? "carvalho");
for (const { p, x, y } of pos) m.por(p.nome, x, y);
const { baixo, alto } = m.pintarTudo(+(opc.quadro ?? 0));
const boneco = folhaDoPersonagem(PERSONAGENS[0]);
for (const { p, x, y } of pos) baixo.colar(boneco, (x + p.w) * T + 2, (y + p.h - 1) * T - 4, 32, 0, 32, 32);
baixo.colar(alto, 0, 0);
for (const { p, x, y } of pos) { baixo.ret(x * T - 2, (y + p.h) * T + 9, p.nome.length * 6 + 4, 11, [20, 16, 12, 200]); escrever(baixo, x * T, (y + p.h) * T + 11, p.nome, hex("#F3D98A")); }
const f = zoom > 1 ? baixo.ampliada(zoom) : baixo;
writeFileSync(saida, png(f));
console.log(`${saida}: ${f.w}×${f.h}, ${pecas.length} peças`);
