#!/usr/bin/env node
// O MAPA DA SEDE — o escritório virtual de uma comunidade da Império Médico (planta de 28/11/2026).
//
// Pedido do Julio: escritório para umas 100 pessoas, separado por DEPARTAMENTOS (Diretoria,
// Tecnologia, Financeiro, CS, Comercial, Marketing), com área de mesas, café, jogos, 4 salas de
// reunião privadas e algo divertido, com bastante detalhe: mesas, cadeiras, plantas, estantes.
// A Sede é da COMUNIDADE: a entrada é a recepção, e não uma sala por canal.
//
// Este script gera TUDO a partir do mesmo desenho, para o que se aprova ser o que sobe:
//   dist/sede.tmj, dist/sede-tiles.png     o mapa (formato Tiled) e os ladrilhos, para o WorkAdventure
//   dist/sede.wam                          as áreas de áudio: salas de reunião e palco/plateia do auditório
//   dist/wokas/*.png, dist/wokas.json      os personagens próprios
//   dist/previa-mapa.png                   o mapa inteiro montado, com gente sentada (para o artefato)
//   dist/previa-personagens.png            a galeria de personagens
//   dist/planta.json                       nomes e retângulos das áreas (para as legendas)
//
// Uso:  node contrib/sede/mapa/gerar.mjs

import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
// os personagens também vão para a ponte (versionados): é ela que os serve à Sede
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Tela, png } from "./desenho.mjs";
import { T, PISOS, PAREDES, DEPTO, catalogo, letreiro } from "./pecas.mjs";
import { PERSONAGENS, folhaDoPersonagem } from "./personagens.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const DIST = join(AQUI, "dist");
const WOKAS_DA_PONTE = join(AQUI, "..", "ponte", "marca", "wokas");
const W = 62, H = 46;

/* ==================== A PLANTA ==================== */
// Cada área é um retângulo de CHÃO (inclusive). Tudo o que não é chão nem porta é parede.
const AREAS = {
    diretoria: { x0: 1, y0: 2, x1: 15, y1: 12, nome: "Diretoria", piso: "carpete-diretoria", depto: "diretoria" },
    hipocrates: { x0: 17, y0: 2, x1: 23, y1: 12, nome: "Sala Hipócrates", piso: "reuniao", reuniao: true },
    galeno: { x0: 25, y0: 2, x1: 31, y1: 12, nome: "Sala Galeno", piso: "reuniao", reuniao: true },
    auditorio: { x0: 33, y0: 2, x1: 47, y1: 12, nome: "Auditório", piso: "auditorio", auditorio: true },
    marketing: { x0: 49, y0: 2, x1: 60, y1: 12, nome: "Marketing", piso: "carpete-marketing", depto: "marketing" },
    corredorNorte: { x0: 1, y0: 14, x1: 60, y1: 15, nome: "Corredor", piso: "pedra", corredor: true },
    tecnologia: { x0: 1, y0: 17, x1: 17, y1: 29, nome: "Tecnologia", piso: "carpete-tecnologia", depto: "tecnologia" },
    passagemOeste: { x0: 19, y0: 16, x1: 20, y1: 30, nome: "Passagem", piso: "pedra", corredor: true },
    cafe: { x0: 22, y0: 17, x1: 30, y1: 29, nome: "Café", piso: "cafe" },
    jogos: { x0: 32, y0: 17, x1: 40, y1: 29, nome: "Jogos", piso: "jogos" },
    passagemLeste: { x0: 42, y0: 16, x1: 43, y1: 30, nome: "Passagem", piso: "pedra", corredor: true },
    comercial: { x0: 45, y0: 17, x1: 60, y1: 29, nome: "Comercial", piso: "carpete-comercial", depto: "comercial" },
    corredorSul: { x0: 1, y0: 31, x1: 60, y1: 32, nome: "Corredor", piso: "pedra", corredor: true },
    financeiro: { x0: 1, y0: 34, x1: 13, y1: 44, nome: "Financeiro", piso: "carpete-financeiro", depto: "financeiro" },
    cs: { x0: 15, y0: 34, x1: 31, y1: 44, nome: "CS · Sucesso do Cliente", piso: "carpete-cs", depto: "cs" },
    recepcao: { x0: 33, y0: 34, x1: 44, y1: 44, nome: "Recepção", piso: "marmore" },
    jardim: { x0: 46, y0: 34, x1: 60, y1: 44, nome: "Jardim", piso: "grama" }
};
// Portas: aberturas nas paredes (viram chão de pedra).
const PORTAS = [
    [7, 13], [8, 13], [20, 13], [28, 13], [33, 13], [40, 13], [47, 13], [54, 13], [55, 13],      // norte → corredor
    [9, 16], [10, 16], [29, 16], [30, 16], [36, 16], [37, 16], [51, 16], [52, 16],               // corredor → meio
    [18, 22], [18, 23], [21, 22], [21, 23], [41, 22], [41, 23], [44, 22], [44, 23],              // laterais → passagens
    [9, 30], [10, 30], [25, 30], [26, 30], [27, 30], [36, 30], [37, 30], [51, 30], [52, 30],     // meio → corredor sul
    [6, 33], [7, 33], [24, 33], [25, 33], [37, 33], [38, 33], [39, 33], [40, 33],                 // corredor sul → baixo
    [50, 33], [51, 33], [52, 33], [53, 33], [54, 33], [55, 33]
];
const ENTRADA = [[38, 45], [39, 45]]; // portas de vidro da rua (na parede de baixo)

const chao = [...Array(H)].map(() => Array(W).fill(null));
for (const [k, a] of Object.entries(AREAS)) for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) chao[y][x] = k;
const porta = new Set(PORTAS.map(([x, y]) => `${x},${y}`));
const anda = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (chao[y][x] !== null || porta.has(`${x},${y}`));
const areaEm = (x, y) => chao[y]?.[x] ?? null;

/* ==================== MÓVEIS ==================== */
const PECA = Object.fromEntries(catalogo().map(p => [p.nome, p]));
const colocados = []; // { peca, x, y }
const ocupado = new Map();
const camadaDoLadrilho = (p, m) => m === "a" ? "acima" : p.camada === "parede" ? "parede" : p.camada === "tapete" ? "tapete" : "moveis";
function por(nome, x, y) {
    const p = typeof nome === "object" ? nome : PECA[nome];
    if (!p) throw new Error(`peça desconhecida: ${nome}`);
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
        const cx = x + i, cy = y + j, c = camadaDoLadrilho(p, p.mascara[j * p.w + i]);
        const chave = `${c}:${cx},${cy}`;
        if (ocupado.has(chave)) throw new Error(`${p.nome} em (${x},${y}) bate em ${ocupado.get(chave)} no ladrilho (${cx},${cy})`);
        // o que bloqueia não pode cair em porta nem fora do chão (a não ser enfeite de parede)
        if (c === "moveis" && p.mascara[j * p.w + i] === "x" && !areaEm(cx, cy)) throw new Error(`${p.nome} em (${x},${y}) sai do chão no ladrilho (${cx},${cy})`);
        if (c === "parede" && anda(cx, cy)) throw new Error(`${p.nome} em (${x},${y}) não está numa parede (${cx},${cy})`);
        ocupado.set(chave, p.nome);
    }
    colocados.push({ peca: p, x, y });
}
const ilha = (dep, x, y) => { por(`posto-cima-${dep}`, x, y); por(`posto-${dep}`, x, y + 2); };
const letreiroDe = (texto, cor, x, y) => por(letreiro(texto, cor), x, y);

// --- Diretoria ---
letreiroDe("DIRETORIA", DEPTO.diretoria.letreiro, 3, 1);
por("quadro-arte", 11, 1); por("relogio", 13, 1);
por("estante", 1, 2); por("mesa-diretor", 6, 3); por("estante", 13, 2);
por("cofre", 10, 3);
ilha("diretoria", 2, 6); ilha("diretoria", 5, 6);
por("tapete", 10, 7); por("poltrona", 10, 7); por("poltrona", 12, 7); por("mesa-centro", 10, 8); por("sofa-ouro", 10, 9);
por("planta", 15, 4); por("planta", 1, 10); por("planta", 15, 10); por("arquivo", 8, 11); por("arquivo", 9, 11);

// --- As 2 salas de reunião ---
for (const k of ["hipocrates", "galeno"]) {
    const a = AREAS[k], x = a.x0;
    const nome = a.nome.replace("Sala ", "").toUpperCase();
    const larg = Math.ceil((nome.length * 6 - 1 + 14) / T);
    letreiroDe(nome, "#F0D58C", x + Math.floor((7 - larg) / 2), 1);
    por("mesa-reuniao", x + 1, 6);
    for (let i = 1; i <= 4; i++) { por("cadeira-n", x + i, 5); por("cadeira-s", x + i, 8); }
    por("cadeira-o", x, 6); por("cadeira-o", x, 7); por("cadeira-l", x + 5, 6); por("cadeira-l", x + 5, 7);
    por("planta", x + 6, 2); por("planta-pequena", x, 2);
    por("sofa-verde", x + 1, 11); por("lixeira", x + 6, 11);
}

// --- Auditório (84 poltronas viradas para o palco, telão e púlpito) ---
// Pedido do Julio (28/11/2026): duas salas de reunião viraram um auditório "para um número grande
// de pessoas". Corredores nas laterais e no meio (x 33, 40 e 47), alinhados com as três portas.
letreiroDe("AUDITÓRIO", "#F0D58C", 35, 13);
por("telao", 36, 1);
por("caixa-de-som", 34, 2); por("caixa-de-som", 46, 2);
por("pulpito", 40, 3); por("planta", 35, 2); por("planta", 45, 2);
for (let y = 6; y <= 12; y++) for (let x = 34; x <= 46; x++) if (x !== 40) por("poltrona-auditorio", x, y);

// --- Marketing ---
letreiroDe("MARKETING", DEPTO.marketing.letreiro, 49, 1);
por("mural-ideias", 53, 1); por("quadro-branco", 55, 1); por("relogio", 58, 1);
for (const x of [49, 52]) { ilha("marketing", x, 3); ilha("marketing", x, 8); }
por("ring-light", 59, 3); por("camera-tripe", 57, 5); por("sofa-azul", 56, 3);
por("tapete", 56, 8); por("pufe-ouro", 56, 8); por("pufe-vinho", 58, 8); por("mesa-centro", 56, 9); por("pufe-azul", 56, 10); por("pufe-verde", 58, 10);
por("planta", 60, 6); por("planta", 60, 10);

// --- Corredores: plantas, bebedouro, quadros ---
for (const x of [3, 12, 24, 32, 48, 58]) por("quadro-arte", x, 13);
por("planta", 1, 14); por("planta", 60, 14); por("bebedouro", 16, 14); por("planta-pequena", 46, 15);
for (const x of [3, 14, 33, 47, 57]) por("quadro-arte", x, 30);
por("planta", 1, 31); por("planta", 60, 31); por("bebedouro", 30, 31); por("impressora", 13, 32);

// --- Tecnologia (20 postos, rack, área de daily) ---
letreiroDe("TECNOLOGIA", DEPTO.tecnologia.letreiro, 2, 16);
por("kanban", 12, 16); por("quadro-branco", 14, 16);
for (const x of [2, 5, 8]) ilha("tecnologia", x, 18);
for (const x of [2, 5]) ilha("tecnologia", x, 24);
por("rack-servidor", 15, 18); por("rack-servidor", 16, 18); por("rack-servidor", 17, 18);
por("tapete", 11, 24); por("pufe-azul", 11, 24); por("pufe-ouro", 13, 24); por("mesa-centro", 11, 25); por("pufe-verde", 11, 26); por("pufe-vinho", 13, 26);
por("sofa-azul", 15, 28); por("planta", 1, 22); por("planta", 1, 28); por("planta-pequena", 12, 28); por("lixeira", 17, 25);
por("estante", 12, 19);

// --- Café ---
letreiroDe("CAFÉ", "#F0D58C", 23, 16); por("relogio", 27, 16);
por("cafeteira", 22, 17); por("micro-ondas", 23, 17); por("pia", 24, 17);
for (const x of [25, 26, 27]) por("balcao", x, 17);
por("geladeira", 28, 17);
for (const [mx, my] of [[23, 20], [27, 20], [23, 23], [27, 23]]) { por("mesa-bistro", mx, my); por("banqueta", mx - 1, my); por("banqueta", mx + 1, my); }
por("tapete", 22, 26); por("sofa-ouro-cima", 22, 28); por("mesa-centro", 23, 26); por("sofa-ouro-cima", 28, 28);
por("bebedouro", 30, 19); por("planta", 30, 25); por("lixeira", 30, 22); por("planta-pequena", 22, 25);

// --- Jogos ---
letreiroDe("JOGOS", "#F0D58C", 32, 16); por("alvo-dardos", 35, 16); por("tv-videogame", 38, 16);
por("sinuca", 33, 19); por("pingue-pongue", 33, 24);
por("sofa-ouro-cima", 38, 21); por("pufe-azul", 40, 21); por("pufe-vinho", 37, 21);
por("fliperama", 39, 24); por("fliperama", 40, 24); por("pebolim", 38, 28);
por("planta", 32, 27); por("planta-pequena", 40, 27);

// --- Comercial (24 postos, cabines, placar e o gongo da venda) ---
letreiroDe("COMERCIAL", DEPTO.comercial.letreiro, 46, 16); por("placar-metas", 55, 16);
por("gongo", 60, 17);
for (const x of [46, 49, 52]) { ilha("comercial", x, 18); ilha("comercial", x, 24); }
por("cabine-fone", 57, 18); por("cabine-fone", 58, 18); por("cabine-fone", 59, 18);
por("tapete", 56, 23); por("sofa-verde", 56, 23); por("mesa-centro", 56, 24); por("poltrona", 58, 25);
por("bebedouro", 60, 22); por("planta", 60, 27); por("planta", 55, 27); por("arquivo", 57, 28);

// --- Financeiro (12 postos, arquivos, cofre) ---
letreiroDe("FINANCEIRO", DEPTO.financeiro.letreiro, 1, 33);
por("quadro-branco", 10, 33);
for (const x of [2, 5, 8]) ilha("financeiro", x, 35);
por("cofre", 12, 35); por("estante", 11, 41);
for (const x of [1, 2, 3, 4]) por("arquivo", x, 44);
por("planta", 12, 37); por("planta", 6, 42); por("impressora", 8, 42); por("lixeira", 9, 44);

// --- CS (20 postos, mural de NPS, descompressão) ---
letreiroDe("CS · SUCESSO DO CLIENTE", DEPTO.cs.letreiro, 15, 33);
por("mural-nps", 27, 33); por("relogio", 30, 33);
for (const x of [16, 19, 22, 25, 28]) ilha("cs", x, 35);
por("tapete", 16, 41); por("sofa-verde", 16, 41); por("mesa-centro", 17, 42); por("pufe-ouro", 16, 43); por("pufe-azul", 18, 43);
por("bebedouro", 22, 41); por("planta", 15, 40); por("planta", 31, 40); por("palmeira", 25, 41); por("estante", 28, 42); por("lixeira", 24, 44);

// --- Recepção (a entrada da Sede) ---
letreiroDe("RECEPÇÃO", "#F0D58C", 34, 33); por("relogio", 42, 33);
por("balcao-recepcao", 37, 35);
por("tapete-logo", 37, 39);
por("sofa-ouro", 33, 38); por("poltrona", 33, 40); por("sofa-ouro", 43, 38); por("poltrona", 44, 40);
por("vaso-alto", 33, 34); por("vaso-alto", 44, 34); por("totem", 42, 35);
por("palmeira", 33, 43); por("palmeira", 44, 43); por("planta-pequena", 36, 44); por("planta-pequena", 41, 44);

// --- Jardim (o "algo divertido": fonte, rede, mini-golfe, deck com guarda-sol) ---
por("arvore", 46, 34); por("arvore", 59, 34); por("arvore", 46, 41);
por("fonte", 52, 37);
por("banco", 49, 37); por("banco", 55, 37);
por("mini-golfe", 49, 41);
por("guarda-sol", 56, 39); por("rede", 56, 43);
for (const [x, y] of [[50, 35], [57, 35], [53, 40], [60, 39], [59, 41], [52, 44]]) por(y % 2 ? "canteiro-flor" : "arbusto", x, y);

/* ==================== LADRILHOS (um tileset só) ==================== */
const LADRILHOS = []; // { chave, desenhar(t, x, y), props }
const ID = new Map();
function ladrilho(chave, desenhar, props = {}) {
    if (ID.has(chave)) return ID.get(chave);
    ID.set(chave, LADRILHOS.length);
    LADRILHOS.push({ chave, desenhar, props });
    return LADRILHOS.length - 1;
}
for (const p of PISOS) ladrilho(`piso:${p.nome}`, p.desenhar);
for (const p of PAREDES) ladrilho(`parede:${p.nome}`, p.desenhar, { collides: true });
for (const lado of ["e", "d"]) ladrilho(`porta-entrada-${lado}`, (t, x, y) => {
    t.ret(x, y, T, T, [42, 35, 28, 255]);
    t.ret(x + 2, y + 2, T - 4, T - 2, [191, 227, 239, 210]);
    t.ret(x + (lado === "e" ? T - 6 : 4), y + 12, 2, 9, [216, 178, 90, 255]);
}, { collides: true });
ladrilho("marca-entrada", () => {}, {});
// Cada ladrilho de cada peça: desenhado recortando a peça inteira.
const PECA_ID = new Map(); // "nome:i,j" -> id
function ladrilhosDaPeca(p) {
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
        const chave = `${p.nome}:${i},${j}`;
        if (PECA_ID.has(chave)) continue;
        const m = p.mascara[j * p.w + i];
        PECA_ID.set(chave, ladrilho(`peca:${chave}`, (t, x, y) => {
            const r = t.recorte; t.recorte = [x, y, T, T];
            p.desenhar(t, x - i * T, y - j * T);
            t.recorte = r;
        }, m === "x" ? { collides: true } : {}));
    }
}
for (const { peca } of colocados) ladrilhosDaPeca(peca);

/* ==================== CAMADAS ==================== */
const camada = () => Array(W * H).fill(0);
const L = { chao: camada(), tapete: camada(), paredes: camada(), parede: camada(), moveis: camada(), acima: camada(), start: camada() };
const gid = id => id + 1;
const variante = (x, y, n) => ((x * 7 + y * 13 + ((x * y) % 5)) % n);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = areaEm(x, y);
    if (k) {
        const a = AREAS[k];
        let nome = a.piso;
        if (nome === "grama") nome = `grama-${variante(x, y, 4)}`;
        else if (nome === "pedra") nome = `pedra-${(x + y) % 2}`;
        else nome = `${nome}-${variante(x, y, 2)}`;
        if (k === "jardim" && x >= 56 && y >= 40) nome = `deck-${(x + y) % 2}`;
        if (k === "auditorio" && y <= 4 && x >= 35 && x <= 45) nome = y === 4 ? "palco-borda" : `palco-${(x + y) % 2}`;
        if (k === "jardim" && (x === 53 || x === 54) && y <= 36) nome = "caminho";
        L.chao[i] = gid(ID.get(`piso:${nome}`));
    } else if (porta.has(`${x},${y}`)) {
        L.chao[i] = gid(ID.get(`piso:pedra-${(x + y) % 2}`));
    } else if (ENTRADA.some(([ex, ey]) => ex === x && ey === y)) {
        L.paredes[i] = gid(ID.get(`porta-entrada-${x === ENTRADA[0][0] ? "e" : "d"}`));
    } else {
        const frente = anda(x, y + 1);
        let tipo = frente ? "frente" : "topo";
        // a frente das salas de reunião é de vidro: dá para ver quem está reunido
        if (frente && y === 13 && AREAS[areaEm(x, 12)]?.reuniao) tipo = "vidro";
        // janelas na fachada de cima, nos escritórios
        if (frente && y === 1 && x % 4 === 0 && !AREAS[areaEm(x, 2)]?.reuniao) tipo = "janela";
        L.paredes[i] = gid(ID.get(`parede:${tipo}`));
    }
}
for (const { peca: p, x, y } of colocados) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
    const nomeCamada = camadaDoLadrilho(p, p.mascara[j * p.w + i]);
    L[nomeCamada][(y + j) * W + x + i] = gid(PECA_ID.get(`${p.nome}:${i},${j}`));
}
// as janelas não podem ficar embaixo de um enfeite de parede
for (let i = 0; i < W * H; i++) if (L.parede[i] && L.paredes[i] === gid(ID.get("parede:janela"))) L.paredes[i] = gid(ID.get("parede:frente"));
// a pessoa chega pela porta da rua, em cima do tapete da recepção
for (const [x, y] of [[38, 43], [39, 43], [37, 43], [40, 43]]) L.start[y * W + x] = gid(ID.get("marca-entrada"));
// entradas por área, para links futuros ("…/sede#tecnologia")
const ENTRADAS_DE_AREA = {
    recepcao: [[38, 42], [39, 42]], diretoria: [[7, 12], [8, 12]], tecnologia: [[9, 17], [10, 17]], financeiro: [[6, 34], [7, 34]],
    cs: [[24, 34], [25, 34]], comercial: [[51, 17], [52, 17]], marketing: [[54, 12], [55, 12]], cafe: [[29, 18], [26, 25]],
    jogos: [[36, 22], [37, 22]], jardim: [[52, 35], [53, 35]],
    hipocrates: [[20, 10]], galeno: [[28, 10]], auditorio: [[40, 11], [40, 12]]
};

/* ==================== SAÍDA: o mapa do WorkAdventure ==================== */
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "wokas"), { recursive: true });
const COLUNAS = 16;
const linhasTs = Math.ceil(LADRILHOS.length / COLUNAS);
const ts = new Tela(COLUNAS * T, linhasTs * T);
LADRILHOS.forEach((l, i) => {
    const ox = (i % COLUNAS) * T, oy = Math.floor(i / COLUNAS) * T;
    ts.recorte = [ox, oy, T, T];
    l.desenhar(ts, ox, oy);
});
ts.recorte = null;
writeFileSync(join(DIST, "sede-tiles.png"), png(ts));

let proxObj = 1;
const objetos = [];
for (const [k, a] of Object.entries(AREAS)) {
    if (a.corredor) continue;
    const props = [{ name: "area", type: "string", value: k }];
    if (a.depto) props.push({ name: "departamento", type: "string", value: a.depto });
    if (a.auditorio) props.push({ name: "focusable", type: "bool", value: true }, { name: "zoom_margin", type: "float", value: 0.1 });
    if (a.reuniao) props.push({ name: "focusable", type: "bool", value: true }, { name: "zoom_margin", type: "float", value: 0.4 }, { name: "salaDeReuniao", type: "bool", value: true });
    objetos.push({ id: proxObj++, name: a.nome, type: "area", class: "area", visible: true, rotation: 0, x: a.x0 * T, y: a.y0 * T, width: (a.x1 - a.x0 + 1) * T, height: (a.y1 - a.y0 + 1) * T, properties: props });
}
const camadaTmj = (id, name, data, props) => ({ id, name, type: "tilelayer", width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data, ...(props ? { properties: props } : {}) });
const tipo = v => typeof v === "boolean" ? "bool" : typeof v === "number" ? "float" : "string";
const entradas = Object.entries(ENTRADAS_DE_AREA).map(([nome, pts], n) => {
    const data = camada();
    for (const [x, y] of pts) data[y * W + x] = gid(ID.get("marca-entrada"));
    return camadaTmj(30 + n, nome, data, [{ name: "startLayer", type: "bool", value: true }]);
});
const mapa = {
    compressionlevel: -1, type: "map", version: "1.10", tiledversion: "1.10.2", orientation: "orthogonal", renderorder: "right-down",
    infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 60, nextobjectid: proxObj,
    properties: [
        { name: "mapName", type: "string", value: "Sede" },
        { name: "mapDescription", type: "string", value: "Escritório virtual da comunidade: departamentos, salas de reunião, café, jogos e jardim." },
        { name: "mapCopyright", type: "string", value: "Ladrilhos, móveis e personagens desenhados para a Sede (contrib/sede/mapa)." }
    ],
    layers: [
        camadaTmj(1, "chao", L.chao),
        camadaTmj(2, "tapetes", L.tapete),
        camadaTmj(3, "paredes", L.paredes),
        camadaTmj(4, "enfeites-de-parede", L.parede),
        camadaTmj(5, "moveis", L.moveis),
        camadaTmj(6, "start", L.start),
        ...entradas,
        { id: 20, name: "floorLayer", type: "objectgroup", draworder: "topdown", opacity: 1, visible: true, x: 0, y: 0, objects: objetos },
        camadaTmj(21, "acima", L.acima)
    ],
    tilesets: [{
        firstgid: 1, name: "sede", image: "sede-tiles.png", imagewidth: COLUNAS * T, imageheight: linhasTs * T,
        columns: COLUNAS, tilecount: LADRILHOS.length, tilewidth: T, tileheight: T, margin: 0, spacing: 0,
        tiles: LADRILHOS.map((l, id) => ({ id, props: l.props })).filter(t => Object.keys(t.props).length)
            .map(({ id, props }) => ({ id, properties: Object.entries(props).map(([name, value]) => ({ name, type: tipo(value), value })) }))
    }]
};
writeFileSync(join(DIST, "sede.tmj"), JSON.stringify(mapa));

/* ==================== SAÍDA: as áreas de áudio (sede.wam) ==================== */
// O áudio que respeita parede só existe nas áreas do formato do editor de mapa do WorkAdventure
// (WAM), e não nas do Tiled. Por isso o gerador também escreve o sede.wam, que sobe junto e
// SUBSTITUI o que estiver no map-storage. O que alguém mudar pelo editor dentro da Sede se perde
// no próximo envio: mude aqui.
//   - Salas de reunião: "livekitRoomProperty". Quem entra fala só com quem está dentro, e a roda
//     de proximidade fecha. Até MAX_USERS_FOR_WEBRTC pessoas vai de navegador a navegador; acima
//     disso, pelo LiveKit.
//   - Auditório: megafone. Quem sobe no PALCO ("speakerMegaphone") é ouvido e visto por toda a
//     PLATEIA ("listenerMegaphone"). A plateia não fala, mas pode levantar a mão e usar o chat.
// Ids fixos (derivados do nome), para o mesmo mapa gerar o mesmo arquivo.
const idFixo = nome => {
    const h = createHash("sha1").update(`sede:${nome}`).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const retPx = (x0, y0, x1, y1) => ({ x: x0 * T, y: y0 * T, width: (x1 - x0 + 1) * T, height: (y1 - y0 + 1) * T });
const areasWam = [];
for (const k of ["hipocrates", "galeno"]) {
    const a = AREAS[k];
    areasWam.push({
        id: idFixo(`area:${k}`), name: a.nome, visible: true, ...retPx(a.x0, a.y0, a.x1, a.y1),
        properties: [
            {
                id: idFixo(`prop:${k}:sala`), type: "livekitRoomProperty", roomName: `sede-${k}`,
                livekitRoomConfig: { startWithAudioMuted: false, startWithVideoMuted: false, disableChat: false, raiseHandEnabled: true }
            },
            { id: idFixo(`prop:${k}:descricao`), type: "areaDescriptionProperties", description: `${a.nome}: o áudio fica dentro da sala.`, searchable: true }
        ]
    });
}
// o palco é o tablado (x 35–45, y 2–4); a plateia, das poltronas até as portas (y 5–12)
const PALCO = { x0: 35, y0: 2, x1: 45, y1: 4 }, PLATEIA = { x0: 33, y0: 5, x1: 47, y1: 12 };
const idDoPalco = idFixo("area:auditorio:palco");
areasWam.push({
    id: idDoPalco, name: "Palco do Auditório", visible: true, ...retPx(PALCO.x0, PALCO.y0, PALCO.x1, PALCO.y1),
    properties: [
        { id: idFixo("prop:palco:megafone"), type: "speakerMegaphone", name: "Auditório", chatEnabled: true, seeAttendees: false },
        { id: idFixo("prop:palco:descricao"), type: "areaDescriptionProperties", description: "Quem sobe no palco é ouvido pelo auditório inteiro.", searchable: true }
    ]
}, {
    id: idFixo("area:auditorio:plateia"), name: "Plateia do Auditório", visible: true, ...retPx(PLATEIA.x0, PLATEIA.y0, PLATEIA.x1, PLATEIA.y1),
    properties: [
        { id: idFixo("prop:plateia:megafone"), type: "listenerMegaphone", speakerZoneName: idDoPalco, chatEnabled: true, allowTalking: false, raiseHandEnabled: true }
    ]
});
// As coleções de móveis do editor ficam no endereço da própria Sede (o enviar.sh passa o .env).
// SEDE_URL (produção, https e sem porta) ganha de SEDE_DOMINIO + SEDE_PORTA (máquina).
const enderecoDaSede = process.env.SEDE_URL?.replace(/\/$/, "")
    || (process.env.SEDE_DOMINIO ? `http://${process.env.SEDE_DOMINIO}:${process.env.SEDE_PORTA ?? 80}` : null);
const wam = {
    version: "2.1.0",
    mapUrl: "./sede.tmj",
    entities: {},
    areas: areasWam,
    entityCollections: enderecoDaSede
        ? ["FurnitureCollection", "OfficeCollection"].map(c => ({ url: `${enderecoDaSede}/collections/${c}.json`, type: "file" }))
        : [],
    metadata: {
        name: "Sede",
        description: "Escritório virtual da comunidade: departamentos, salas de reunião, auditório, café, jogos e jardim.",
        copyright: "Ladrilhos, móveis e personagens desenhados para a Sede (contrib/sede/mapa)."
    }
};
writeFileSync(join(DIST, "sede.wam"), JSON.stringify(wam, null, 2));

/* ==================== SAÍDA: personagens ==================== */
const folhas = {};
rmSync(WOKAS_DA_PONTE, { recursive: true, force: true });
mkdirSync(WOKAS_DA_PONTE, { recursive: true });
for (const p of PERSONAGENS) {
    folhas[p.id] = folhaDoPersonagem(p);
    const bytes = png(folhas[p.id]);
    writeFileSync(join(DIST, "wokas", `${p.id}.png`), bytes);
    writeFileSync(join(WOKAS_DA_PONTE, `${p.id}.png`), bytes);
}
const listaDeWokas = JSON.stringify(PERSONAGENS.map(({ id, nome }) => ({ id, nome })), null, 2);
writeFileSync(join(DIST, "wokas.json"), listaDeWokas);
writeFileSync(join(WOKAS_DA_PONTE, "wokas.json"), listaDeWokas);

/* ==================== SAÍDA: as prévias para o artefato ==================== */
const previa = new Tela(W * T, H * T);
const pintar = dados => dados.forEach((g, i) => {
    if (!g) return;
    const id = g - 1, x = (i % W) * T, y = Math.floor(i / W) * T;
    previa.colar(ts, x, y, (id % COLUNAS) * T, Math.floor(id / COLUNAS) * T, T, T);
});
for (const nome of ["chao", "tapete", "paredes", "parede", "moveis"]) pintar(L[nome]);
// gente: sentada nos postos (de costas nos de baixo, de frente nos de cima) e circulando
const ids = PERSONAGENS.map(p => p.id);
let n = 0;
const gente = [];
const pessoa = (x, y, dir, quem) => gente.push({ x, y, dir, quem: quem ?? ids[(n++ * 5) % ids.length] });
const DEP_PESSOA = { tecnologia: ["imperio-dev", "imperio-dev-2"], cs: ["imperio-cs"], diretoria: ["imperio-diretor", "imperio-diretora"], comercial: ["imperio-comercial"], financeiro: ["imperio-financeiro"], marketing: ["imperio-marketing", "imperio-camiseta"] };
colocados.forEach(({ peca, x, y }, k) => {
    if (!peca.nome.startsWith("posto-") || k % 3 === 1) return; // alguns postos vazios
    const dep = peca.nome.split("-").pop(), opcoes = DEP_PESSOA[dep];
    for (const lado of [0, 1]) {
        if ((k + lado) % 5 === 2) continue;
        const q = (k + lado) % 4 === 0 ? undefined : opcoes ? opcoes[(k + lado) % opcoes.length] : undefined;
        if (peca.nome.startsWith("posto-cima-")) pessoa(x + lado, y, 0, q);
        else pessoa(x + lado, y + 1, 3, q);
    }
});
// uma palestra no auditório, uma reunião acontecendo, gente no café, nos jogos, na recepção e no jardim
for (let i = 1; i <= 4; i++) { pessoa(AREAS.galeno.x0 + i, 5, 0, ids[(i * 3) % ids.length]); if (i % 2) pessoa(AREAS.galeno.x0 + i, 8, 3, ids[(i * 7) % ids.length]); }
pessoa(40, 2, 0, "imperio-diretor");
for (const [x, y] of [[35, 6], [36, 6], [38, 6], [42, 6], [43, 6], [45, 6], [34, 7], [37, 7], [39, 7], [41, 7], [44, 7], [36, 8], [38, 8], [43, 8], [46, 8], [35, 9], [41, 9], [42, 9], [37, 10], [44, 10], [39, 11]]) pessoa(x, y, 3);
pessoa(22, 20, 2, "imperio-medica-jaleco"); pessoa(24, 20, 1, "imperio-cirurgia-verde"); pessoa(26, 19, 3, "imperio-camiseta");
pessoa(36, 21, 1, "imperio-dev"); pessoa(32, 20, 2, "imperio-cirurgia-azul"); pessoa(38, 22, 3, "imperio-comercial");
pessoa(38, 41, 3, "imperio-medico-jaleco"); pessoa(39, 37, 0, "imperio-cs");
pessoa(51, 39, 0, "imperio-cirurgia-vinho"); pessoa(57, 42, 0, "imperio-medica-jaleco-2");
pessoa(20, 24, 0, "imperio-medico-jaleco-2"); pessoa(30, 14, 2, "imperio-diretora");
gente.sort((a, b) => a.y - b.y);
for (const g of gente) previa.colar(folhas[g.quem], g.x * T, g.y * T - 10, 32, g.dir * 32, 32, 32);
pintar(L.acima);
writeFileSync(join(DIST, "previa-mapa.png"), png(previa));

// galeria de personagens: cada um de frente, de lado e de costas, em escala 3×
const ESC = 3, celW = 3 * 30 + 6, celH = 36, POR_LINHA = 6;
const galeria = new Tela(POR_LINHA * celW * ESC, Math.ceil(PERSONAGENS.length / POR_LINHA) * celH * ESC);
PERSONAGENS.forEach((p, k) => {
    const peq = new Tela(celW, celH);
    [[0, 0], [2, 1], [3, 2]].forEach(([dir, pos]) => peq.colar(folhas[p.id], 3 + pos * 30, 2, 32, dir * 32, 32, 32));
    const gx = (k % POR_LINHA) * celW * ESC, gy = Math.floor(k / POR_LINHA) * celH * ESC;
    for (let j = 0; j < celH; j++) for (let i = 0; i < celW; i++) {
        const q = (j * celW + i) * 4;
        if (peq.px[q + 3]) galeria.ret(gx + i * ESC, gy + j * ESC, ESC, ESC, [peq.px[q], peq.px[q + 1], peq.px[q + 2], peq.px[q + 3]]);
    }
});
writeFileSync(join(DIST, "previa-personagens.png"), png(galeria));

// cada mesa de posto tem 2 lugares
const postosPorDepto = colocados.filter(c => c.peca.nome.startsWith("posto-")).reduce((s, c) => { const d = c.peca.nome.split("-").pop(); s[d] = (s[d] ?? 0) + 2; return s; }, {});
writeFileSync(join(DIST, "planta.json"), JSON.stringify({
    largura: W, altura: H, ladrilho: T,
    areas: Object.entries(AREAS).filter(([, a]) => !a.corredor).map(([id, a]) => ({ id, nome: a.nome, x: a.x0, y: a.y0, w: a.x1 - a.x0 + 1, h: a.y1 - a.y0 + 1, depto: a.depto ?? null, reuniao: !!a.reuniao, auditorio: !!a.auditorio })),
    poltronasDoAuditorio: colocados.filter(c => c.peca.nome === "poltrona-auditorio").length,
    postos: postosPorDepto, pecas: colocados.length, ladrilhos: LADRILHOS.length,
    personagens: PERSONAGENS.map(({ id, nome }) => ({ id, nome }))
}, null, 2));

const postos = Object.values(postosPorDepto).reduce((s, v) => s + v, 0);
console.log(`ok: mapa ${W}×${H}, ${LADRILHOS.length} ladrilhos, ${colocados.length} peças, ${postos} lugares de trabalho ${JSON.stringify(postosPorDepto)}, ${PERSONAGENS.length} personagens → ${DIST}`);
