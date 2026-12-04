#!/usr/bin/env node
// O MAPA DA SEDE — gera tudo a partir da planta (planta.mjs), para o que se aprova ser o que sobe:
//   dist/sede.tmj, dist/sede-tiles-N.png   o mapa (formato Tiled) e as folhas de ladrilhos
//   dist/sede.wam                          as áreas mapeadas (mesas pessoais, reunião, palco, silêncio…)
//   dist/decoracao/…                       o catálogo de decoração que a pessoa usa na própria mesa
//   dist/wokas/*.png, dist/wokas.json      os personagens próprios
//   dist/previa-mapa.png                   o mapa inteiro montado, com gente (para o artefato)
//   dist/planta.json                       nomes e retângulos das regiões e das áreas
//
// Uso:  node contrib/sede/mapa/gerar.mjs [--rapido]     (--rapido: sem animação, para conferir desenho)

import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Tela, png } from "./desenho.mjs";
import { T } from "./arte.mjs";
import { construir, W, H, R } from "./planta.mjs";
import { fatiar } from "./fatiar.mjs";
import { PERSONAGENS, folhaDoPersonagem } from "./personagens.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
// SEDE_DIST: outra pasta de saída (para duas pessoas gerarem ao mesmo tempo sem uma pisar na outra)
const DIST = process.env.SEDE_DIST ?? join(AQUI, "dist");
const OFICIAL = !process.env.SEDE_DIST;
const WOKAS_DA_PONTE = join(AQUI, "..", "ponte", "marca", "wokas");
const RAPIDO = process.argv.includes("--rapido");
const QUADROS = RAPIDO ? 1 : 4;
const relogio = Date.now();
const passo = txt => console.log(`  ${((Date.now() - relogio) / 1000).toFixed(1).padStart(5)}s  ${txt}`);

const m = construir();
passo(`planta: ${W}×${H}, ${m.itens.length} móveis, ${m.paredes.length} paredes, ${m.areas.length} áreas`);

// ninguém pode ficar preso: todo ladrilho livre tem de ser alcançável a partir da porta da rua
const presos = m.ilhados(50, 44);
if (presos.length) {
    const caixas = new Map();
    for (const [x, y] of presos) { const k = `${Math.floor(x / 8)},${Math.floor(y / 8)}`; caixas.set(k, (caixas.get(k) ?? 0) + 1); }
    console.warn(`  ⚠ ${presos.length} ladrilhos livres sem acesso a pé. Exemplos: ${presos.slice(0, 12).map(p => `(${p})`).join(" ")}${presos.length > 12 ? " …" : ""}`);
}

/* ---------- pintura ---------- */
const quadros = [];
for (let q = 0; q < QUADROS; q++) { quadros.push(m.pintarTudo(q)); passo(`pintado o quadro ${q}`); }

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "wokas"), { recursive: true });

/* ---------- ladrilhos e mapa ---------- */
const { camadas, folhas, gidDaColisao, total, animados } = fatiar(quadros, W, H);
folhas.forEach((f, i) => writeFileSync(join(DIST, `sede-tiles-${i + 1}.png`), png(f.tela)));
passo(`fatiado: ${total} ladrilhos (${animados} de animação) em ${folhas.length} folha(s)`);

const camadaTmj = (id, name, data, props) => ({ id, name, type: "tilelayer", width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data, ...(props ? { properties: props } : {}) });
const colisao = Array.from(m.bloq, b => b ? gidDaColisao : 0);
const mapa = {
    compressionlevel: -1, type: "map", version: "1.10", tiledversion: "1.10.2", orientation: "orthogonal", renderorder: "right-down",
    infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 10, nextobjectid: 1,
    properties: [
        { name: "mapName", type: "string", value: "Sede" },
        { name: "mapDescription", type: "string", value: "Escritório virtual da comunidade: salão aberto, salas de reunião, auditório, café, jardim e quadra." },
        { name: "mapCopyright", type: "string", value: "Pisos, paredes, móveis e personagens desenhados por código para a Sede (contrib/sede/mapa)." }
    ],
    layers: [
        camadaTmj(1, "chao", camadas.baixo),
        camadaTmj(2, "colisao", colisao),
        { id: 3, name: "floorLayer", type: "objectgroup", draworder: "topdown", opacity: 1, visible: true, x: 0, y: 0, objects: [] },
        camadaTmj(4, "acima", camadas.alto)
    ],
    tilesets: folhas.map(f => f.desc)
};
writeFileSync(join(DIST, "sede.tmj"), JSON.stringify(mapa));

/* ---------- personagens ---------- */
const folhasDeGente = {};
if (OFICIAL) { rmSync(WOKAS_DA_PONTE, { recursive: true, force: true }); mkdirSync(WOKAS_DA_PONTE, { recursive: true }); }
for (const p of PERSONAGENS) {
    folhasDeGente[p.id] = folhaDoPersonagem(p);
    const bytes = png(folhasDeGente[p.id]);
    writeFileSync(join(DIST, "wokas", `${p.id}.png`), bytes);
    if (OFICIAL) writeFileSync(join(WOKAS_DA_PONTE, `${p.id}.png`), bytes);
}
const listaDeWokas = JSON.stringify(PERSONAGENS.map(({ id, nome }) => ({ id, nome })), null, 2);
writeFileSync(join(DIST, "wokas.json"), listaDeWokas);
if (OFICIAL) writeFileSync(join(WOKAS_DA_PONTE, "wokas.json"), listaDeWokas);

/* ---------- prévia ---------- */
// a prévia mostra o mapa COM VIDA: gente e mesas já decoradas (exemplos que não vão para o mapa)
const comExemplos = m.exemplos.length ? m.pintarTudo(0, { exemplos: true }) : quadros[0];
const previa = new Tela(W * T, H * T);
previa.px.set(comExemplos.baixo.px);
const ids = PERSONAGENS.map(p => p.id);
[...m.gente].map((g, n) => ({ ...g, quem: g.quem && folhasDeGente[g.quem] ? g.quem : ids[(n * 7 + 3) % ids.length] })).sort((a, b) => a.y - b.y)
    .forEach(g => previa.colar(folhasDeGente[g.quem], Math.round(g.x * T), Math.round(g.y * T) - 8, 32, g.dir * 32, 32, 32));
previa.colar(comExemplos.alto, 0, 0);
writeFileSync(join(DIST, "previa-mapa.png"), png(previa));
// a prévia crua, para o ver.mjs recortar pedaços sem pintar tudo de novo
writeFileSync(join(DIST, "previa.bin"), Buffer.from(previa.px.buffer));
writeFileSync(join(DIST, "previa.json"), JSON.stringify({ w: previa.w, h: previa.h }));
passo("prévia escrita");

writeFileSync(join(DIST, "planta.json"), JSON.stringify({
    largura: W, altura: H, ladrilho: T,
    regioes: Object.entries(R).map(([id, r]) => ({ id, nome: r.nome, x: r.x0, y: r.y0, w: r.x1 - r.x0 + 1, h: r.y1 - r.y0 + 1 })),
    moveis: m.itens.length, ladrilhos: total, animados
}, null, 2));
console.log(`ok: mapa ${W}×${H}, ${total} ladrilhos, ${m.itens.length} móveis → ${DIST}`);
