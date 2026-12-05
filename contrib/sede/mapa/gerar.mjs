#!/usr/bin/env node
// O MAPA DA SEDE — gera tudo a partir da planta (planta.mjs), para o que se aprova ser o que sobe:
//   dist/sede.<digital>.tmj, dist/sede-tiles-N.<digital>.png   o mapa (formato Tiled) e as folhas de ladrilhos
//   dist/sede.wam                          as áreas mapeadas (mesas pessoais, reunião, palco, silêncio…)
//   dist/decoracao/…                       o catálogo de decoração que a pessoa usa na própria mesa
//   dist/wokas/*.png, dist/wokas.json      os personagens próprios
//   dist/previa-mapa.png                   o mapa inteiro montado, com gente (para o artefato)
//   dist/planta.json                       nomes e retângulos das regiões e das áreas
//
// Uso:  node contrib/sede/mapa/gerar.mjs [--rapido]     (--rapido: sem animação, para conferir desenho)

import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Tela, png } from "./desenho.mjs";
import { T } from "./arte.mjs";
import { catalogo, figura } from "./mundo.mjs";
import { montarWam, montarColecao } from "./wam.mjs";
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
const { camadas, folhas, gidDaColisao, gidDaMarca, total, animados } = fatiar(quadros, W, H);
// ⚠️ O NOME DOS ARQUIVOS LEVA A DIGITAL DO CONTEÚDO. O map-storage serve o .tmj e as folhas sem prazo
// de validade, e aí o navegador (e o app desktop, que guarda cache por conta) decide sozinho por
// quanto tempo reaproveita a cópia: quem tinha aberto a Sede pouco antes de um envio continuava
// vendo o MAPA ANTIGO por horas. O sede.wam é o único com prazo curto (5 s) e é ele que aponta o
// .tmj; com nome novo a cada versão, ninguém fica com arquivo velho.
// Efeito colateral conhecido: o map-storage cria um `sede.<digital>.wam` vazio para todo .tmj que
// chega sem .wam de mesmo nome. Ninguém entra por ele (a sala usa o sede.wam) e o envio seguinte o apaga.
const digital = bytes => createHash("sha1").update(bytes).digest("hex").slice(0, 10);
folhas.forEach((f, i) => { const bytes = png(f.tela); f.desc.image = `sede-tiles-${i + 1}.${digital(bytes)}.png`; writeFileSync(join(DIST, f.desc.image), bytes); });
passo(`fatiado: ${total} ladrilhos (${animados} de animação) em ${folhas.length} folha(s)`);

const camadaTmj = (id, name, data, props) => ({ id, name, type: "tilelayer", width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data, ...(props ? { properties: props } : {}) });
const colisao = Array.from(m.bloq, b => b ? gidDaColisao : 0);
// chegada padrão também como camada do Tiled (reserva, caso o .wam não seja lido)
const chegada = new Array(W * H).fill(0);
for (const [x, y] of m.entradas.recepcao ?? [[50, 43]]) chegada[y * W + x] = gidDaMarca;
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
        camadaTmj(5, "start", chegada, [{ name: "startLayer", type: "bool", value: true }]),
        { id: 3, name: "floorLayer", type: "objectgroup", draworder: "topdown", opacity: 1, visible: true, x: 0, y: 0, objects: [] },
        camadaTmj(4, "acima", camadas.alto)
    ],
    tilesets: folhas.map(f => f.desc)
};
const textoDoMapa = JSON.stringify(mapa), arquivoDoMapa = `sede.${digital(textoDoMapa)}.tmj`;
writeFileSync(join(DIST, arquivoDoMapa), textoDoMapa);

/* ---------- o mapeamento (.wam) e o catálogo de decoração ---------- */
// As coleções ficam no endereço da própria Sede (o enviar.sh passa o .env).
// SEDE_URL (produção, https e sem porta) ganha de SEDE_DOMINIO + SEDE_PORTA (máquina).
const enderecoDaSede = process.env.SEDE_URL?.replace(/\/$/, "")
    || (process.env.SEDE_DOMINIO ? `http://${process.env.SEDE_DOMINIO}:${process.env.SEDE_PORTA ?? 80}` : null);
const colecao = montarColecao(catalogo(), figura, Tela);
mkdirSync(join(DIST, "decoracao"), { recursive: true });
for (const im of colecao.imagens) writeFileSync(join(DIST, "decoracao", im.arquivo), png(im.tela));
writeFileSync(join(DIST, "decoracao", "colecao.json"), JSON.stringify(colecao.json));
// uma folha só com todo o catálogo (para a página de aprovação mostrar as peças)
const folhaDecor = (() => {
    const L = 1024; let x = 2, y = 2, alt = 0; const pos = [];
    for (const im of colecao.imagens) { if (x + im.tela.w + 2 > L) { x = 2; y += alt + 2; alt = 0; } pos.push([x, y]); x += im.tela.w + 2; alt = Math.max(alt, im.tela.h); }
    const t = new Tela(L, y + alt + 2);
    colecao.imagens.forEach((im, i) => t.colar(im.tela, pos[i][0], pos[i][1]));
    return { t, pos };
})();
if (colecao.imagens.length) writeFileSync(join(DIST, "decoracao-folha.png"), png(folhaDecor.t));
const wam = montarWam(m, { enderecoDaSede, colecao: "decoracao/colecao.json", mapa: arquivoDoMapa });
writeFileSync(join(DIST, "sede.wam"), JSON.stringify(wam, null, 2));
passo(`mapeamento: ${wam.areas.length} áreas (${m.mesas.length} mesas pessoais), ${colecao.imagens.length} peças no catálogo de decoração`);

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
// versão reduzida (um terço) para a página de aprovação
{
    const n = 3, o = new Tela(Math.floor(previa.w / n), Math.floor(previa.h / n));
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const s = [0, 0, 0]; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = ((j * n + b) * previa.w + i * n + a) * 4; s[0] += previa.px[k]; s[1] += previa.px[k + 1]; s[2] += previa.px[k + 2]; } const k = (j * o.w + i) * 4; o.px[k] = Math.round(s[0] / 9); o.px[k + 1] = Math.round(s[1] / 9); o.px[k + 2] = Math.round(s[2] / 9); o.px[k + 3] = 255; }
    writeFileSync(join(DIST, "previa-pequena.png"), png(o));
}
// mesas SEM decoração, recortadas do mapa limpo: a página de aprovação deixa a pessoa decorar uma
const limpo = new Tela(W * T, H * T); limpo.px.set(quadros[0].baixo.px); limpo.colar(quadros[0].alto, 0, 0);
const mesasDeExemplo = [];
for (const tipo of [...new Set(m.mesas.map(me => me.tipo ?? "mesa"))]) {
    const i = m.mesas.findIndex(me => (me.tipo ?? "mesa") === tipo), me = m.mesas[i];
    const x = (me.x0 - 1) * T, y = Math.round((me.y0 - 1.5) * T), w = (me.x1 - me.x0 + 3) * T, h = Math.round((me.y1 - me.y0 + 3.5) * T), arquivo = `mesa-demo-${mesasDeExemplo.length}.png`;
    writeFileSync(join(DIST, arquivo), png(limpo.pedaco(x, y, w, h)));
    mesasDeExemplo.push({ i, arquivo, x, y, w, h });
}
passo("prévia escrita");

writeFileSync(join(DIST, "planta.json"), JSON.stringify({
    largura: W, altura: H, ladrilho: T,
    regioes: Object.entries(R).map(([id, r]) => ({ id, nome: r.nome, x: r.x0, y: r.y0, w: r.x1 - r.x0 + 1, h: r.y1 - r.y0 + 1 })),
    areas: m.areas.map(a => ({ tipo: a.tipo, nome: a.nome, x: a.x0, y: a.y0, w: a.x1 - a.x0 + 1, h: a.y1 - a.y0 + 1, lotacao: a.lotacao ?? null })),
    mesas: m.mesas.map(me => ({ n: me.n, bairro: me.bairro ?? null, tipo: me.tipo ?? null, face: me.face ?? null, x: me.x0, y: me.y0, w: me.x1 - me.x0 + 1, h: me.y1 - me.y0 + 1, livres: me.livres ?? [] })),
    entradas: Object.keys(m.entradas),
    mesasDeExemplo,
    decoracao: colecao.json.collection.map((c, i) => ({ id: c.id, nome: c.name, grupo: c.tags[0] ?? null, cor: c.color, arquivo: c.imagePath, w: colecao.imagens[i].tela.w, h: colecao.imagens[i].tela.h, fx: folhaDecor.pos[i][0], fy: folhaDecor.pos[i][1], chao: colecao.imagens[i].peca.decor.lugar === "chao" || !!colecao.imagens[i].peca.rasteiro })),
    moveis: m.itens.length, ladrilhos: total, animados
}, null, 2));
console.log(`ok: mapa ${W}×${H}, ${total} ladrilhos, ${m.itens.length} móveis → ${DIST}`);
