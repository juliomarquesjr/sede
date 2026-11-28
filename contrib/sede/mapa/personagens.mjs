// OS PERSONAGENS DA SEDE — desenhados por código, no formato que o WorkAdventure espera:
// uma folha de 96×128, com 3 quadros de caminhada (pé esquerdo, parado, pé direito) × 4 direções
// (linhas: baixo, esquerda, direita, cima), cada quadro com 32×32.
//
// Cada personagem é uma combinação de PELE, CABELO e ROUPA. A roupa diz o papel: jaleco com
// estetoscópio, pijama cirúrgico com touca, terno, moletom com fone, polo com headset.

import { Tela, hex, tom } from "./desenho.mjs";

const C = hex;
const PELE = { clara: "#F2C9A5", media: "#D9A27A", morena: "#B07650", negra: "#7A4B30" };
const tom3 = (h, f) => "#" + tom(h, f).slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("");

export const PERSONAGENS = [
    { id: "imperio-medica-jaleco", nome: "Médica de jaleco", pele: "clara", cabelo: ["longo", "#5A3A22"], roupa: "jaleco", camisa: "#3F5874" },
    { id: "imperio-medico-jaleco", nome: "Médico de jaleco", pele: "morena", cabelo: ["curto", "#1E1A17"], roupa: "jaleco", camisa: "#6E2E33" },
    { id: "imperio-medica-jaleco-2", nome: "Médica de jaleco (coque)", pele: "negra", cabelo: ["coque", "#1E1A17"], roupa: "jaleco", camisa: "#2F6E6C" },
    { id: "imperio-medico-jaleco-2", nome: "Médico de jaleco (grisalho)", pele: "clara", cabelo: ["curto", "#B9B4AC"], roupa: "jaleco", camisa: "#3F6B4E" },
    { id: "imperio-cirurgia-verde", nome: "Pijama cirúrgico verde", pele: "media", cabelo: ["touca", "#4F8A6A"], roupa: "pijama", cor: "#4F8A6A" },
    { id: "imperio-cirurgia-azul", nome: "Pijama cirúrgico azul", pele: "negra", cabelo: ["touca", "#3F6E9A"], roupa: "pijama", cor: "#3F6E9A" },
    { id: "imperio-cirurgia-vinho", nome: "Pijama cirúrgico vinho", pele: "clara", cabelo: ["longo", "#C28A4A"], roupa: "pijama", cor: "#7A3038" },
    { id: "imperio-diretor", nome: "Diretor de terno", pele: "media", cabelo: ["curto", "#3A2A1E"], roupa: "terno", cor: "#2A2F3A" },
    { id: "imperio-diretora", nome: "Diretora de blazer", pele: "morena", cabelo: ["longo", "#1E1A17"], roupa: "terno", cor: "#4A1C21" },
    { id: "imperio-dev", nome: "Dev de moletom", pele: "clara", cabelo: ["cacheado", "#6B3E22"], roupa: "moletom", cor: "#3F5874", fone: true },
    { id: "imperio-dev-2", nome: "Dev de moletom (fone)", pele: "negra", cabelo: ["curto", "#1E1A17"], roupa: "moletom", cor: "#2A231C", fone: true },
    { id: "imperio-cs", nome: "CS com headset", pele: "media", cabelo: ["longo", "#3A2A1E"], roupa: "polo", cor: "#2F6E6C", headset: true },
    { id: "imperio-comercial", nome: "Comercial de camisa", pele: "clara", cabelo: ["curto", "#7A5230"], roupa: "camisa", cor: "#F4EFE4", gravata: "#8A4A2E" },
    { id: "imperio-financeiro", nome: "Financeiro de colete", pele: "morena", cabelo: ["careca", "#000000"], roupa: "camisa", cor: "#DCE6EE", colete: "#3F6B4E" },
    { id: "imperio-marketing", nome: "Marketing criativa", pele: "media", cabelo: ["coque", "#8A3A6A"], roupa: "casual", cor: "#D6A6F2" },
    { id: "imperio-camiseta", nome: "Camiseta Império", pele: "negra", cabelo: ["cacheado", "#1E1A17"], roupa: "casual", cor: "#D8B25A" }
];

/* um quadro 32×32: direção 0 baixo, 1 esquerda, 2 direita, 3 cima; passo -1, 0, 1 */
function quadro(t, ox, oy, p, dir, passo) {
    const pele = PELE[p.pele], [estilo, corCabelo] = p.cabelo;
    const sobe = passo === 0 ? 0 : -1;
    const y0 = oy + sobe;
    const lado = dir === 1 || dir === 2, espelho = dir === 1 ? -1 : 1;
    const contorno = C("#1E1A17", 200);

    // sombra
    t.elipse(ox + 16, oy + 30, 8, 2.5, C("#000000", 60));

    // pernas
    const corCalca = p.roupa === "pijama" ? tom3(p.cor, -.1) : p.roupa === "terno" ? tom3(p.cor, -.15) : "#2F3E57";
    const sapato = p.roupa === "pijama" ? "#E9E5DC" : "#2A231C";
    if (!lado) {
        const dl = passo === -1 ? 1 : 0, dr = passo === 1 ? 1 : 0;
        t.ret(ox + 11, y0 + 24, 4, 5 - dl, C(corCalca)); t.ret(ox + 17, y0 + 24, 4, 5 - dr, C(corCalca));
        t.ret(ox + 11, y0 + 29 - dl, 4, 2, C(sapato)); t.ret(ox + 17, y0 + 29 - dr, 4, 2, C(sapato));
    } else {
        const a = passo * 2;
        t.ret(ox + 14 + a, y0 + 24, 4, 5, C(corCalca)); t.ret(ox + 14 - a, y0 + 24, 4, 5, C(tom3(corCalca, -.2)));
        t.ret(ox + 14 + a + (espelho > 0 ? 1 : -1), y0 + 29, 4, 2, C(sapato)); t.ret(ox + 14 - a, y0 + 29, 4, 2, C(tom3(sapato, .1)));
    }

    // tronco
    const larg = lado ? 9 : 13, x0 = ox + 16 - Math.floor(larg / 2);
    const corTronco = { jaleco: "#F7F5F0", pijama: p.cor, terno: p.cor, moletom: p.cor, polo: p.cor, camisa: p.cor, casual: p.cor }[p.roupa];
    t.ret(x0 - 1, y0 + 15, larg + 2, 11, contorno);
    t.ret(x0, y0 + 16, larg, 9, C(corTronco));
    t.ret(x0, y0 + 16, larg, 1, C(tom3(corTronco, .15)));
    if (dir === 0) {
        if (p.roupa === "jaleco") {
            t.ret(ox + 15, y0 + 16, 2, 7, C(p.camisa)); t.ret(ox + 15, y0 + 16, 2, 2, C(tom3(p.camisa, .2)));
            t.ret(x0 + 1, y0 + 20, 3, 2, C("#D9D4C8"));  // bolso
            // estetoscópio
            t.ponto(ox + 12, y0 + 17, C("#2A2A2A")); t.ponto(ox + 12, y0 + 18, C("#2A2A2A")); t.ponto(ox + 13, y0 + 19, C("#2A2A2A"));
            t.ponto(ox + 19, y0 + 17, C("#2A2A2A")); t.ponto(ox + 19, y0 + 18, C("#2A2A2A")); t.ponto(ox + 18, y0 + 19, C("#2A2A2A"));
            t.ret(ox + 14, y0 + 20, 4, 1, C("#2A2A2A")); t.ponto(ox + 16, y0 + 21, C("#B9C3C9"));
        }
        if (p.roupa === "pijama") { t.ret(ox + 14, y0 + 16, 4, 2, C(pele)); t.ponto(ox + 15, y0 + 18, C(pele)); t.ret(x0 + 2, y0 + 19, 3, 3, C(tom3(p.cor, -.15))); }
        if (p.roupa === "terno") { t.ret(ox + 14, y0 + 16, 4, 4, C("#F4EFE4")); t.ret(ox + 15, y0 + 17, 2, 5, C("#D8B25A")); t.ret(ox + 16, y0 + 16, 1, 9, C(tom3(p.cor, -.3))); }
        if (p.roupa === "moletom") { t.ret(x0 + 3, y0 + 21, larg - 6, 3, C(tom3(p.cor, -.15))); t.ponto(ox + 14, y0 + 17, C("#F4EFE4")); t.ponto(ox + 18, y0 + 17, C("#F4EFE4")); }
        if (p.roupa === "polo") { t.ret(ox + 14, y0 + 16, 4, 2, C(tom3(p.cor, .3))); t.ret(ox + 16, y0 + 17, 1, 3, C(tom3(p.cor, -.3))); t.ret(x0 + 8, y0 + 18, 3, 2, C("#D8B25A")); }
        if (p.roupa === "camisa") {
            t.ret(ox + 16, y0 + 16, 1, 9, C(tom3(p.cor, -.15)));
            if (p.gravata) t.ret(ox + 15, y0 + 16, 2, 6, C(p.gravata));
            if (p.colete) { t.ret(x0, y0 + 17, 4, 8, C(p.colete)); t.ret(x0 + larg - 4, y0 + 17, 4, 8, C(p.colete)); }
        }
        if (p.roupa === "casual") { t.ret(ox + 14, y0 + 16, 4, 1, C(pele)); t.ret(ox + 14, y0 + 19, 4, 3, C(tom3(p.cor, -.25))); }
    }
    if (dir === 3 && p.roupa === "moletom") t.ret(ox + 12, y0 + 15, 8, 4, C(tom3(p.cor, -.15)));

    // braços (balançam no passo)
    const corManga = p.roupa === "pijama" || p.roupa === "polo" || p.roupa === "casual" ? null : corTronco;
    if (!lado) {
        const b = passo;
        for (const [ax, d] of [[x0 - 3, b], [x0 + larg, -b]]) {
            t.ret(ax, y0 + 16 + d, 3, 8, contorno);
            t.ret(ax, y0 + 16 + d, 3, 6, C(corManga ?? pele));
            t.ret(ax, y0 + 22 + d, 3, 2, C(pele));
            if (!corManga) t.ret(ax, y0 + 16 + d, 3, 2, C(corTronco));
        }
    } else {
        const ax = ox + 15 - passo * 2;
        t.ret(ax, y0 + 17, 3, 7, contorno);
        t.ret(ax, y0 + 17, 3, 5, C(corManga ?? pele)); t.ret(ax, y0 + 22, 3, 2, C(pele));
        if (!corManga) t.ret(ax, y0 + 17, 3, 2, C(corTronco));
    }

    // cabeça
    const hx = ox + 10, hy = y0 + 3;
    t.ret(hx - 1, hy, 14, 14, contorno);
    t.ret(hx, hy + 1, 12, 12, C(pele));
    if (dir === 0) {
        t.ret(hx + 3, hy + 7, 2, 2, C("#1E1A17")); t.ret(hx + 7, hy + 7, 2, 2, C("#1E1A17"));
        t.ponto(hx + 3, hy + 7, C("#FFFFFF", 180)); t.ponto(hx + 7, hy + 7, C("#FFFFFF", 180));
        t.ret(hx + 5, hy + 10, 2, 1, C(tom3(pele, -.3)));
        t.ret(hx + 1, hy + 9, 2, 1, C("#E88A7A", 120)); t.ret(hx + 9, hy + 9, 2, 1, C("#E88A7A", 120));
    } else if (lado) {
        const ex = dir === 2 ? hx + 8 : hx + 2;
        t.ret(ex, hy + 7, 2, 2, C("#1E1A17"));
        t.ponto(dir === 2 ? hx + 12 : hx - 1, hy + 8, C(pele));
    }

    // cabelo
    const cab = C(corCabelo), cabEsc = C(tom3(corCabelo, -.25));
    if (estilo === "touca") {
        t.ret(hx - 1, hy - 1, 14, 6, C(corCabelo)); t.ret(hx - 1, hy + 4, 14, 1, C(tom3(corCabelo, -.2)));
        for (let k = 0; k < 4; k++) t.ponto(hx + 1 + k * 3, hy + 1, C(tom3(corCabelo, .25)));
        if (dir === 3) t.ret(hx, hy + 5, 12, 6, C(corCabelo));
    } else if (estilo !== "careca") {
        t.ret(hx - 1, hy - 1, 14, 5, cab);
        t.ret(hx + 1, hy - 1, 10, 1, C(tom3(corCabelo, .2)));
        if (dir === 0) { t.ret(hx - 1, hy + 3, 2, estilo === "longo" ? 10 : 4, cab); t.ret(hx + 11, hy + 3, 2, estilo === "longo" ? 10 : 4, cab); t.ret(hx + 2, hy + 3, 5, 2, cabEsc); }
        if (dir === 3) t.ret(hx - 1, hy + 2, 14, estilo === "longo" ? 13 : 9, cab);
        if (lado) {
            const atras = dir === 2 ? hx - 1 : hx + 7;
            t.ret(atras, hy + 2, 6, estilo === "longo" ? 13 : 8, cab);
            t.ret(dir === 2 ? hx + 5 : hx, hy + 3, 7, 2, cabEsc);
        }
        if (estilo === "coque") t.disco(dir === 1 ? hx + 10 : dir === 2 ? hx + 1 : hx + 6, hy - 2, 3.2, cab);
        if (estilo === "cacheado") for (const [dx, dy] of [[-1, 1], [12, 1], [2, -2], [9, -2], [5, -2]]) t.disco(hx + dx, hy + dy, 2.2, cab);
    } else {
        t.ret(hx + 2, hy + 1, 8, 1, C(tom3(pele, .2)));
    }

    // fone (dev) e headset (CS)
    if (p.fone) {
        t.ret(hx - 1, hy - 2, 14, 2, C("#2A2A2A"));
        if (!lado) { t.ret(hx - 2, hy + 4, 3, 5, C("#2A2A2A")); t.ret(hx + 11, hy + 4, 3, 5, C("#2A2A2A")); t.ponto(hx - 1, hy + 5, C("#E46B9B")); }
        else t.ret(dir === 2 ? hx + 2 : hx + 7, hy + 4, 4, 5, C("#2A2A2A"));
    }
    if (p.headset && dir !== 3) {
        t.ret(hx - 1, hy - 1, 14, 1, C("#2A2A2A"));
        const ladoMic = dir === 1 ? hx + 10 : hx;
        t.ret(ladoMic - 1, hy + 4, 3, 4, C("#2A2A2A"));
        t.linha(ladoMic + 1, hy + 8, dir === 1 ? hx + 7 : hx + 4, hy + 11, C("#2A2A2A"));
        t.ponto(dir === 1 ? hx + 7 : hx + 4, hy + 11, C("#D8B25A"));
    }
}

export function folhaDoPersonagem(p) {
    const t = new Tela(96, 128);
    for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 3; f++) {
        t.recorte = [f * 32, dir * 32, 32, 32];
        quadro(t, f * 32, dir * 32, p, dir, f - 1);
    }
    t.recorte = null;
    return t;
}
