#!/usr/bin/env node
// Gera o mapa da Sede: `dist/sede-tiles.png` (ladrilhos 32×32 desenhados aqui) e `dist/sede.tmj` (formato Tiled).
// Sem dependências: o PNG sai de um codificador mínimo com zlib, que já vem no Node.
//
// A planta é a mesma da proposta aprovada (artefato "Chegada à Sede", 28/11/2026): uma sala por canal
// (#plantão, #casos-clínicos, #mentoria; a recepção é o #geral), corredor, café, auditório e jardim.
// Cada sala de canal tem uma ENTRADA com o nome do canal, para a Comunidade levar a pessoa direto
// até ela: `/~/sede.wam#plantao`.
//
// Uso:  node contrib/sede/mapa/gerar.mjs

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const DIST = join(AQUI, "dist");
const T = 32; // tamanho do ladrilho exigido pelo WorkAdventure
const COLUNAS = 8;

/* ---------- desenho em memória ---------- */
const hex = (h, a = 255) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), a];
class Tela {
    constructor(w, h) { this.w = w; this.h = h; this.px = new Uint8Array(w * h * 4); }
    ponto(x, y, cor) {
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
        if (this.recorte && (x < this.recorte[0] || y < this.recorte[1] || x >= this.recorte[0] + T || y >= this.recorte[1] + T)) return;
        const i = (y * this.w + x) * 4, a = cor[3] / 255;
        if (a >= 1) { this.px.set(cor, i); return; }
        for (let k = 0; k < 3; k++) this.px[i + k] = Math.round(cor[k] * a + this.px[i + k] * (1 - a));
        this.px[i + 3] = Math.min(255, this.px[i + 3] + cor[3]);
    }
    ret(x, y, w, h, cor) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.ponto(i, j, cor); }
    disco(cx, cy, r, cor) {
        for (let j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++)
            for (let i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++)
                if ((i + .5 - cx) ** 2 + (j + .5 - cy) ** 2 <= r * r) this.ponto(i, j, cor);
    }
}

/* ---------- PNG mínimo ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function pedaco(tipo, dados) {
    const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
    const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(corpo));
    return Buffer.concat([len, corpo, crc]);
}
function png(tela) {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(tela.w, 0); ihdr.writeUInt32BE(tela.h, 4);
    ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8 bits, RGBA
    const linhas = Buffer.alloc((tela.w * 4 + 1) * tela.h);
    for (let y = 0; y < tela.h; y++) {
        linhas[y * (tela.w * 4 + 1)] = 0;
        Buffer.from(tela.px.buffer, y * tela.w * 4, tela.w * 4).copy(linhas, y * (tela.w * 4 + 1) + 1);
    }
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco("IHDR", ihdr), pedaco("IDAT", deflateSync(linhas)), pedaco("IEND", Buffer.alloc(0))]);
}

/* ---------- ladrilhos ---------- */
const LADRILHOS = []; // { nome, desenho(tela, ox, oy), props }
const ID = {};
function ladrilho(nome, desenho, props = {}) { ID[nome] = LADRILHOS.length; LADRILHOS.push({ nome, desenho, props }); }
const colide = { collides: true };

// entradas: ladrilhos transparentes que só marcam onde a pessoa aparece
ladrilho("entrada", () => {});
const ENTRADAS = ["plantao", "casos", "mentoria", "geral", "auditorio"];
for (const e of ENTRADAS) ladrilho("entrada-" + e, () => {}, { start: e });

const PISOS = {
    corredor: ["#DCCDAE", "#D5C5A4"], recepcao: ["#E8DDC4", "#E1D4B7"], cafe: ["#C69C6D", "#BB915F"],
    plantao: ["#CFE0D6", "#C6D9CD"], casos: ["#D6DCEB", "#CDD4E5"], mentoria: ["#EAD9C2", "#E2CFB5"],
    auditorio: ["#8E3B2F", "#86362B"], jardim: ["#9DBF7A", "#95B871"]
};
for (const [sala, [a, b]] of Object.entries(PISOS)) {
    for (const [i, cor] of [[0, a], [1, b]]) {
        ladrilho(`piso-${sala}-${i}`, (t, x, y) => {
            t.ret(x, y, T, T, hex(cor));
            if (sala === "cafe") t.ret(x, y + 15, T, 2, hex("#50321A", 46));
            if (sala === "jardim" && i === 1) { t.ret(x + 8, y + 12, 4, 4, hex("#7FA65C")); t.ret(x + 20, y + 22, 4, 4, hex("#7FA65C")); }
            if (sala === "auditorio") t.ret(x, y, T, 1, hex("#000000", 20));
        });
    }
}
ladrilho("parede-topo", (t, x, y) => { t.ret(x, y, T, T, hex("#3E352A")); t.ret(x, y, T, 2, hex("#4A4033")); }, colide);
ladrilho("parede-frente", (t, x, y) => {
    t.ret(x, y, T, T, hex("#3E352A")); t.ret(x, y + 14, T, 18, hex("#6B5D49")); t.ret(x, y + 14, T, 2, hex("#7C6C55"));
    t.ret(x, y + 30, T, 2, hex("#4A4033"));
}, colide);
ladrilho("soleira", (t, x, y) => { t.ret(x, y, T, T, hex(PISOS.corredor[0])); t.ret(x, y, T, 4, hex("#3C2D19", 64)); });
ladrilho("capacho", (t, x, y) => { t.ret(x, y, T, T, hex(PISOS.corredor[1])); t.ret(x + 2, y + 6, T - 4, 20, hex("#9A6F1F")); t.ret(x + 6, y + 10, T - 12, 12, hex("#B8893A")); });
ladrilho("mesa", (t, x, y) => { t.ret(x, y + 6, T, 24, hex("#6E4B2E")); t.ret(x, y + 4, T, 18, hex("#8B5E3C")); t.ret(x, y + 4, T, 2, hex("#A0714A")); }, colide);
ladrilho("balcao", (t, x, y) => { t.ret(x, y + 4, T, 26, hex("#5A3D25")); t.ret(x, y + 4, T, 6, hex("#9A6F1F")); }, colide);
ladrilho("cadeira", (t, x, y) => { t.ret(x + 6, y + 8, 20, 18, hex("#5A1F18")); t.ret(x + 6, y + 8, 20, 6, hex("#6E2A20")); }, colide);
ladrilho("palco", (t, x, y) => { t.ret(x, y, T, T, hex("#B8893A")); t.ret(x, y + 26, T, 6, hex("#9A6F1F")); });
ladrilho("sofa", (t, x, y) => { t.ret(x + 4, y + 2, 24, 28, hex("#4F6F75")); t.ret(x + 8, y + 2, 20, 28, hex("#5C7F86")); }, colide);
ladrilho("planta", (t, x, y) => {
    t.ret(x + 10, y + 20, 12, 10, hex("#9A6F1F")); t.ret(x + 10, y + 20, 12, 2, hex("#B8893A"));
    t.disco(x + 16, y + 13, 10, hex("#4E8A4A")); t.disco(x + 12, y + 10, 5, hex("#62A05C"));
}, colide);
for (const [i, nome] of ["fonte-ne", "fonte-nd", "fonte-se", "fonte-sd"].entries()) {
    ladrilho(nome, (t, x, y) => {
        const cx = i % 2 === 0 ? x + T : x, cy = i < 2 ? y + T : y;
        t.disco(cx, cy, 26, hex("#B9AE98")); t.disco(cx, cy, 21, hex("#7FB3C8")); t.disco(cx - 5, cy - 5, 7, hex("#A9D2E0"));
    }, colide);
}
for (let i = 0; i < 6; i++) {
    ladrilho("telao-" + i, (t, x, y) => {
        t.ret(x, y, T, T, hex("#3E352A")); t.ret(x, y + 6, T, 22, hex("#1D2A3A"));
        t.ret(x, y + 26, T, 2, hex("#E4C270")); if (i === 0) t.ret(x, y + 6, 2, 22, hex("#E4C270")); if (i === 5) t.ret(x + T - 2, y + 6, 2, 22, hex("#E4C270"));
    }, colide);
}

/* ---------- planta ---------- */
const W = 36, H = 22;
const SALAS = {
    plantao: { x0: 1, y0: 1, x1: 7, y1: 7, nome: "#plantão", canal: "plantao" },
    casos: { x0: 9, y0: 1, x1: 15, y1: 7, nome: "#casos-clínicos", canal: "casos" },
    mentoria: { x0: 17, y0: 1, x1: 23, y1: 7, nome: "#mentoria", canal: "mentoria" },
    auditorio: { x0: 25, y0: 1, x1: 34, y1: 12, nome: "Auditório" },
    corredor: { x0: 1, y0: 9, x1: 23, y1: 10, nome: "Corredor" },
    cafe: { x0: 1, y0: 12, x1: 10, y1: 20, nome: "Café" },
    recepcao: { x0: 12, y0: 12, x1: 23, y1: 20, nome: "Recepção · #geral", canal: "geral" },
    jardim: { x0: 25, y0: 14, x1: 34, y1: 20, nome: "Jardim" }
};
const salaEm = (x, y) => Object.keys(SALAS).find(k => { const s = SALAS[k]; return x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1; });

const g = [...Array(H)].map(() => Array(W).fill("#"));
const put = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };
for (const k in SALAS) { const s = SALAS[k]; put(s.x0, s.y0, s.x1, s.y1, "."); }
[[4, 8], [12, 8], [20, 8], [24, 9], [24, 10], [5, 11], [6, 11], [17, 11], [18, 11], [24, 17]].forEach(([x, y]) => g[y][x] = "D");
g[21][17] = "E"; g[21][18] = "E";
put(3, 3, 5, 4, "T"); put(11, 3, 13, 4, "T"); put(19, 3, 21, 4, "T");
put(27, 2, 32, 2, "B");
for (const y of [5, 7, 9]) { put(26, y, 28, y, "C"); put(31, y, 33, y, "C"); }
put(2, 13, 6, 13, "K"); g[16][3] = "T"; g[16][7] = "T"; g[18][5] = "T"; g[20][1] = "P"; g[12][10] = "P";
put(16, 14, 20, 14, "K"); g[12][23] = "P"; put(13, 17, 13, 19, "S"); put(22, 18, 22, 19, "S");
g[16][29] = "F0"; g[16][30] = "F1"; g[17][29] = "F2"; g[17][30] = "F3";
g[14][25] = "P"; g[20][34] = "P"; g[14][34] = "P"; g[20][25] = "P"; g[18][27] = "P"; g[15][32] = "P";
g[1][15] = "P"; g[1][23] = "P";

const gid = nome => ID[nome] + 1;
const chao = [], paredes = [], moveis = [], inicio = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = g[y][x], sala = salaEm(x, y);
    let piso = 0, parede = 0, movel = 0;
    if (c === "#") {
        if (y === 0 && x >= 27 && x <= 32) parede = gid("telao-" + (x - 27));
        else parede = gid(y + 1 < H && g[y + 1][x] !== "#" ? "parede-frente" : "parede-topo");
    } else if (c === "D") piso = gid("soleira");
    else if (c === "E") piso = gid("capacho");
    else {
        piso = gid(`piso-${sala}-${(x + y) % 2}`);
        const m = { T: "mesa", K: "balcao", C: "cadeira", B: "palco", S: "sofa", P: "planta", F0: "fonte-ne", F1: "fonte-nd", F2: "fonte-se", F3: "fonte-sd" }[c];
        if (m) movel = gid(m);
    }
    chao.push(piso); paredes.push(parede); moveis.push(movel); inicio.push(0);
}
const marca = (camada, x, y, nome) => { camada[y * W + x] = gid(nome); };
marca(inicio, 17, 20, "entrada"); marca(inicio, 18, 20, "entrada");
// Uma camada por entrada, com o nome do canal: é o nome da camada que o WorkAdventure casa com o
// "#plantao" do endereço (StartPositionCalculator, getStartPositionFromLayerName).
const PONTOS = { plantao: [[4, 6], [3, 6], [5, 6]], casos: [[12, 6], [11, 6], [13, 6]], mentoria: [[20, 6], [19, 6], [21, 6]], geral: [[17, 12], [18, 12]], auditorio: [[29, 4], [30, 4]] };
const camadasDeEntrada = Object.entries(PONTOS).map(([nome, pts]) => {
    const data = Array(W * H).fill(0);
    for (const [x, y] of pts) marca(data, x, y, "entrada-" + nome);
    return { nome, data };
});

/* ---------- objetos: áreas das salas e rótulos ---------- */
let proxObj = 1;
const objetos = [];
for (const [k, s] of Object.entries(SALAS)) {
    const props = [{ name: "sala", type: "string", value: k }];
    if (s.canal) props.push({ name: "canal", type: "string", value: s.canal });
    objetos.push({
        id: proxObj++, name: s.nome, type: "area", class: "area", visible: true, rotation: 0,
        x: s.x0 * T, y: s.y0 * T, width: (s.x1 - s.x0 + 1) * T, height: (s.y1 - s.y0 + 1) * T, properties: props
    });
    if (k === "corredor") continue;
    const ly = (k === "auditorio" ? 3 : s.y0) * T + 6;
    objetos.push({
        id: proxObj++, name: "rotulo-" + k, type: "", visible: true, rotation: 0,
        x: s.x0 * T + 6, y: ly, width: 300, height: 16,
        text: { text: s.nome, pixelsize: 8, color: k === "auditorio" ? "#f4eedf" : "#3e352a", wrap: false }
    });
}

/* ---------- saída ---------- */
mkdirSync(DIST, { recursive: true });
const linhasTs = Math.ceil(LADRILHOS.length / COLUNAS);
const tela = new Tela(COLUNAS * T, linhasTs * T);
LADRILHOS.forEach((l, i) => {
    const ox = (i % COLUNAS) * T, oy = Math.floor(i / COLUNAS) * T;
    tela.recorte = [ox, oy]; // cada ladrilho só pinta dentro do próprio quadrado
    l.desenho(tela, ox, oy);
});
writeFileSync(join(DIST, "sede-tiles.png"), png(tela));

const tipo = v => typeof v === "boolean" ? "bool" : "string";
const camada = (id, name, data, props) => ({ id, name, type: "tilelayer", width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data, ...(props ? { properties: props } : {}) });
const mapa = {
    compressionlevel: -1, type: "map", version: "1.10", tiledversion: "1.10.2", orientation: "orthogonal", renderorder: "right-down",
    infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 20, nextobjectid: proxObj,
    properties: [
        { name: "mapName", type: "string", value: "Sede" },
        { name: "mapDescription", type: "string", value: "Escritório virtual da Império Médico: uma sala por canal da comunidade." },
        { name: "mapCopyright", type: "string", value: "Ladrilhos desenhados para a Sede (gerar.mjs)." }
    ],
    layers: [
        camada(1, "chao", chao),
        camada(2, "paredes", paredes),
        camada(3, "moveis", moveis),
        camada(4, "start", inicio),
        ...camadasDeEntrada.map((c, i) => camada(10 + i, c.nome, c.data, [{ name: "startLayer", type: "bool", value: true }])),
        { id: 6, name: "floorLayer", type: "objectgroup", draworder: "topdown", opacity: 1, visible: true, x: 0, y: 0, objects: objetos }
    ],
    tilesets: [{
        firstgid: 1, name: "sede", image: "sede-tiles.png", imagewidth: COLUNAS * T, imageheight: linhasTs * T,
        columns: COLUNAS, tilecount: LADRILHOS.length, tilewidth: T, tileheight: T, margin: 0, spacing: 0,
        tiles: LADRILHOS.map((l, id) => ({ id, props: l.props })).filter(t => Object.keys(t.props).length)
            .map(({ id, props }) => ({ id, properties: Object.entries(props).map(([name, value]) => ({ name, type: tipo(value), value })) }))
    }]
};
writeFileSync(join(DIST, "sede.tmj"), JSON.stringify(mapa));
console.log(`ok: ${LADRILHOS.length} ladrilhos, mapa ${W}×${H}, ${objetos.length} objetos → ${DIST}`);
