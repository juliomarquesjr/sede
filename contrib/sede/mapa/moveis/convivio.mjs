// CONVÍVIO: a praça central do salão, o café, a sala de jogos e o terraço.
//
// São os lugares onde ninguém "trabalha": a gente se encontra, toma café e joga. Por isso quase
// todo assento aqui deixa passar (máscara "."): a pessoa anda até ele e fica "sentada".
// Convenção dos assentos: o nome diz PARA ONDE a pessoa olha.
//   -frente  olha para nós (sul): o encosto fica atrás dela
//   -costas  olha para o norte: o encosto passa POR CIMA dela (vai na `frente` da peça)
//   -dir     olha para a direita (leste): o encosto fica à esquerda
//   -esq     olha para a esquerda (oeste)

import { movel, enfeite } from "../mundo.mjs";
import { Tela, hex, escrever, larguraDoTexto } from "../desenho.mjs";
import { T, rampa, P, h2, sorteio, mistura, limita, caixa3, painel, esfera, cilindro, madeira, vidro, telaAcesa, folhagem, emblema, alturaDoEmblema, poligono } from "../arte.mjs";

const C = rampa;
/** Retângulo com os 4 cantos comidos em 1px (almofada, tampo). */
const rr = (t, x, y, w, h, c) => { t.ret(x + 1, y, w - 2, h, c); t.ret(x, y + 1, w, h - 2, c); };
/** Desenha `fn` espelhado na horizontal em torno do trecho [x, x+w). */
function espelhar(t, x, w, fn) {
    const tmp = new Tela(t.w, t.h);
    fn(tmp);
    for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) { const k = (j * t.w + i) * 4; if (tmp.px[k + 3]) t.ponto(2 * x + w - 1 - i, j, [tmp.px[k], tmp.px[k + 1], tmp.px[k + 2], tmp.px[k + 3]]); }
}
const ESTOFADO = { ouro: "#C29A45", vinho: "#7E3540", petroleo: "#2F6E6C", azul: "#3F5C7E", verde: "#4F7359", cinza: "#716C70", creme: "#D6C9AF", terracota: "#B5694A", carvao: "#3A3533" };
const corDe = (o, padrao) => ESTOFADO[o?.cor] ?? o?.cor ?? ESTOFADO[padrao] ?? padrao;
/** Vapor que sobe (quadro 0 a 3): três fiapos que ondulam. */
function vapor(t, x, y, q, n = 2) {
    for (let f = 0; f < n; f++) for (let k = 0; k < 7; k++) {
        const fase = (k + q * 2 + f * 3) * .9, px = x + f * 5 + Math.round(Math.sin(fase) * 1.6), py = y - k * 2 - ((q + f) & 1);
        t.ponto(px, py, [255, 255, 255, 170 - k * 22]); if (k < 4) t.ponto(px + 1, py, [255, 255, 255, 70 - k * 12]);
    }
}
/** Brilho quente em volta de uma lâmpada. */
function halo(t, cx, cy, r, cor = [255, 214, 140], forca = 90) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r; if (d <= 1) t.ponto(cx + i, cy + j, [cor[0], cor[1], cor[2], Math.round(forca * (1 - d) ** 1.5)]); }
}
/** Xícara branca vista de cima-frente, com café dentro. */
function xicara(t, x, y, cheia = true) {
    const b = C("#F4F0E8");
    t.ret(x, y + 1, 5, 3, b[3]); t.ret(x, y, 5, 1, b[5]); t.ret(x + 1, y + 1, 3, 1, cheia ? hex("#5A3A26") : b[2]); t.ponto(x + 5, y + 2, b[2]); t.ret(x, y + 3, 5, 1, b[1]);
}
function pires(t, x, y) { const b = C("#F4F0E8"); t.ret(x - 1, y + 3, 7, 2, b[4]); t.ret(x - 1, y + 4, 7, 1, b[1]); xicara(t, x, y); }

/* ==================== ESTOFADOS ==================== */
function almofada(t, x, y, w, h, r) {
    rr(t, x, y, w, h, r[4]); t.ret(x + 1, y, w - 2, 1, r[5]); t.ret(x, y + 1, 1, h - 2, r[5]);
    t.ret(x + 1, y + h - 1, w - 2, 1, r[2]); t.ret(x + w - 1, y + 1, 1, h - 2, r[3]);
    t.ret(x + 2, y + h - 2, w - 4, 1, r[3]);
}
function pesDeSofa(t, x, y, W) { const pe = C(P.ebano); for (const px of [x + 3, x + W - 6]) { t.ret(px, y + 27, 3, 3, pe[2]); t.ret(px, y + 27, 1, 3, pe[4]); } }
/** Sofá de frente para nós, com n lugares. */
function sofaFrente(t, x, y, n, cor, o = {}) {
    const r = C(cor), W = n * T, lw = (W - 16) / n;
    pesDeSofa(t, x, y, W);
    // encosto: topo claro e a frente dele
    rr(t, x + 4, y - 14, W - 8, 24, r[3]);
    t.ret(x + 5, y - 14, W - 10, 3, r[4]); t.ret(x + 5, y - 14, W - 10, 1, r[5]); t.ret(x + 5, y - 11, W - 10, 1, r[2]);
    for (let k = 0; k < n; k++) {
        const cx = Math.round(x + 8 + k * lw), cw = Math.round(lw) - 1;
        rr(t, cx, y - 9, cw, 16, r[3]); t.ret(cx + 1, y - 9, cw - 2, 1, r[4]); t.ret(cx, y - 8, 1, 13, r[4]); t.ret(cx + cw - 1, y - 8, 1, 14, r[2]); t.ret(cx + 1, y + 6, cw - 2, 1, r[1]);
        // capitonê
        for (const bx of [cx + Math.round(cw * .3), cx + Math.round(cw * .7)]) { t.ponto(bx, y - 2, r[1]); t.ponto(bx - 1, y - 3, r[5]); }
        almofada(t, cx, y + 8, cw, 13, r);
    }
    t.ret(x + 7, y + 7, W - 14, 1, r[0]);
    // saia do assento
    t.ret(x + 7, y + 21, W - 14, 6, r[2]); t.ret(x + 7, y + 21, W - 14, 1, r[3]); t.ret(x + 7, y + 26, W - 14, 1, r[0]);
    // braços: o tampo (de trás até a frente) e a testa
    for (const ax of [x + 1, x + W - 8]) {
        rr(t, ax, y - 8, 7, 24, r[4]); t.ret(ax + 1, y - 8, 5, 1, r[5]); t.ret(ax, y - 7, 1, 21, r[5]); t.ret(ax + 6, y - 7, 1, 21, r[3]);
        t.ret(ax, y + 15, 7, 12, r[2]); t.ret(ax, y + 15, 7, 1, r[3]); t.ret(ax, y + 26, 7, 1, r[0]); t.ret(ax + 6, y + 16, 1, 10, r[1]);
    }
    if (o.almofada !== false) {
        const a = C(o.almofada ?? (cor === ESTOFADO.ouro ? ESTOFADO.vinho : P.ouro)), ax = x + W - 20;
        rr(t, ax, y + 1, 11, 10, a[3]); t.ret(ax + 1, y + 1, 9, 1, a[5]); t.ret(ax, y + 2, 1, 8, a[4]); t.ret(ax + 1, y + 10, 9, 1, a[1]); t.ret(ax + 10, y + 2, 1, 8, a[2]);
        t.ret(ax + 3, y + 4, 5, 1, a[5]); t.ret(ax + 3, y + 7, 5, 1, a[5]);
    }
}
/** Sofá de costas para nós: a base é o assento; o encosto vem na `frente` (cobre quem senta). */
function sofaCostasBase(t, x, y, n, cor) {
    const r = C(cor), W = n * T, lw = (W - 16) / n;
    for (let k = 0; k < n; k++) almofada(t, Math.round(x + 8 + k * lw), y + 1, Math.round(lw) - 1, 13, r);
    for (const ax of [x + 1, x + W - 8]) { rr(t, ax, y - 1, 7, 16, r[4]); t.ret(ax + 1, y - 1, 5, 1, r[5]); t.ret(ax, y, 1, 14, r[5]); t.ret(ax + 6, y, 1, 14, r[3]); }
}
function sofaCostasFrente(t, x, y, n, cor, o = {}) {
    const r = C(cor), W = n * T;
    pesDeSofa(t, x, y, W);
    rr(t, x + 1, y + 9, W - 2, 19, r[2]);
    t.ret(x + 2, y + 9, W - 4, 3, r[4]); t.ret(x + 2, y + 9, W - 4, 1, r[5]); t.ret(x + 2, y + 12, W - 4, 1, r[3]);
    t.ret(x + 1, y + 10, 1, 17, r[3]); t.ret(x + W - 3, y + 13, 2, 14, r[1]); t.ret(x + 2, y + 27, W - 4, 1, r[0]);
    for (let k = 1; k < n; k++) { const sx = Math.round(x + k * W / n); t.ret(sx, y + 13, 1, 14, r[1]); t.ret(sx + 1, y + 13, 1, 14, r[3]); }
    // costura horizontal e vinco do tecido
    t.ret(x + 3, y + 22, W - 6, 1, r[1]);
    if (o.manta) {
        const a = C(o.manta), mx = x + W - 24;
        t.ret(mx, y + 8, 14, 14, a[3]); t.ret(mx, y + 8, 14, 2, a[5]); t.ret(mx + 13, y + 10, 1, 12, a[1]);
        for (let i = 0; i < 14; i += 3) { t.ret(mx + i, y + 10, 1, 12, a[2]); t.ret(mx + i + 1, y + 22, 1, 2, a[4]); }
        t.ret(mx, y + 15, 14, 1, a[5]);
    }
}
/** Sofá que olha para a direita: encosto alto a oeste. n = lugares (1 ladrilho cada). */
function sofaDir(t, x, y, n, cor) {
    const r = C(cor), H = n * T, pe = C(P.ebano), bn = n === 1 ? 5 : 8, bs = n === 1 ? 4 : 6, y0 = y + bn + 1, y1 = y + H - 9 - bs, lh = (y1 - y0) / n;
    t.ret(x + 3, y + H - 3, 3, 3, pe[2]); t.ret(x + 24, y + H - 3, 3, 3, pe[2]);
    // encosto: tampo comprido e a testa dele no pé
    rr(t, x + 1, y - 6, 9, H - 6, r[4]); t.ret(x + 2, y - 6, 7, 1, r[5]); t.ret(x + 1, y - 5, 1, H - 9, r[5]); t.ret(x + 9, y - 4, 1, H - 10, r[2]); t.ret(x + 8, y - 4, 1, H - 10, r[3]);
    t.ret(x + 1, y + H - 13, 9, 10, r[2]); t.ret(x + 1, y + H - 13, 9, 1, r[3]); t.ret(x + 1, y + H - 4, 9, 1, r[0]);
    // braço do norte
    rr(t, x + 10, y, 19, bn, r[4]); t.ret(x + 11, y, 17, 1, r[5]); t.ret(x + 11, y + bn - 1, 17, 1, r[2]); t.ret(x + 28, y + 1, 1, bn - 2, r[3]);
    // assentos
    for (let k = 0; k < n; k++) almofada(t, x + 10, Math.round(y0 + k * lh), 18, Math.round(lh) - (n > 1 ? 1 : 0), r);
    t.ret(x + 28, y0, 1, y1 - y0, r[2]);
    // braço do sul: tampo e testa
    rr(t, x + 10, y1, 19, bs + 1, r[4]); t.ret(x + 11, y1, 17, 1, r[5]); t.ret(x + 28, y1 + 1, 1, bs - 1, r[3]);
    t.ret(x + 10, y + H - 9, 19, 6, r[2]); t.ret(x + 10, y + H - 9, 19, 1, r[3]); t.ret(x + 10, y + H - 4, 19, 1, r[0]); t.ret(x + 28, y + H - 9, 1, 6, r[1]);
}
const CORES_SOFA = ["ouro", "vinho", "petroleo"];
for (const n of [2, 3]) {
    movel(`lounge-sofa-frente-${n}`, { w: n, h: 1, alt: 16, mascara: ".".repeat(n) }, (t, x, y, o) => sofaFrente(t, x, y, n, corDe(o, "ouro"), o));
    movel(`lounge-sofa-costas-${n}`, { w: n, h: 1, alt: 4, mascara: ".".repeat(n) }, (t, x, y, o) => sofaCostasBase(t, x, y, n, corDe(o, "ouro")), (t, x, y, o) => sofaCostasFrente(t, x, y, n, corDe(o, "ouro"), o));
    movel(`lounge-sofa-dir-${n}`, { w: 1, h: n, alt: 8, mascara: ".".repeat(n) }, (t, x, y, o) => sofaDir(t, x, y, n, corDe(o, "ouro")));
    movel(`lounge-sofa-esq-${n}`, { w: 1, h: n, alt: 8, mascara: ".".repeat(n) }, (t, x, y, o) => espelhar(t, x, T, tt => sofaDir(tt, x, y, n, corDe(o, "ouro"))));
}
movel("lounge-poltrona-frente", { alt: 16, mascara: "." }, (t, x, y, o) => sofaFrente(t, x, y, 1, corDe(o, "vinho"), { almofada: false }));
movel("lounge-poltrona-costas", { alt: 4, mascara: "." }, (t, x, y, o) => sofaCostasBase(t, x, y, 1, corDe(o, "vinho")), (t, x, y, o) => sofaCostasFrente(t, x, y, 1, corDe(o, "vinho"), o));
movel("lounge-poltrona-dir", { alt: 8, mascara: "." }, (t, x, y, o) => sofaDir(t, x, y, 1, corDe(o, "vinho")));
movel("lounge-poltrona-esq", { alt: 8, mascara: "." }, (t, x, y, o) => espelhar(t, x, T, tt => sofaDir(tt, x, y, 1, corDe(o, "vinho"))));
/* pufe redondo: senta-se nele */
movel("lounge-pufe", { mascara: ".", margem: 4 }, (t, x, y, o) => {
    const cor = corDe(o, "ouro"), r = C(cor);
    t.elipse(x + 16, y + 21, 11, 7, r[1]);
    esfera(t, x + 16, y + 16, 11, 9, cor);
    t.ret(x + 6, y + 17, 20, 1, r[1]); t.ponto(x + 16, y + 11, r[1]); t.ponto(x + 15, y + 10, r[5]);
});

/* ==================== TAPETES (rasteiros: ficam embaixo de tudo) ==================== */
function tapeteRet(t, x, y, w, h, o = {}) {
    const W = w * T - 6, H = h * T - 8, X = x + 3, Y = y + 4, s = o.s ?? 0;
    const a = C(o.cor ?? "#7A2E38", .6), b = C(o.cor2 ?? "#C9A14E", .6), c = C(o.cor3 ?? "#E9DDC4", .6), estilo = o.estilo ?? "persa";
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const bx = Math.min(i, W - 1 - i), by = Math.min(j, H - 1 - j), bd = Math.min(bx, by);
        let cor;
        if (estilo === "persa") {
            if (bd < 1) cor = a[0];
            else if (bd < 4) cor = b[3];
            else if (bd < 5) cor = a[1];
            else if (bd < 12) { // barra de losangos
                const u = (bx < by ? j : i) % 10, v = bd - 5;
                cor = Math.abs(u - 5) + Math.abs(v - 3) < 3 ? b[4] : Math.abs(u - 5) + Math.abs(v - 3) < 4 ? a[1] : c[3];
            } else if (bd < 13) cor = a[1];
            else {
                // campo: treliça de losangos e um medalhão no meio
                const u = (i + j) % 18, v = (i - j + 1800) % 18, dx = Math.abs(i - W / 2) / (W * .2), dy = Math.abs(j - H / 2) / (H * .3), med = dx + dy;
                cor = a[3];
                if (u === 0 || v === 0) cor = a[2];
                if ((u === 9 && v === 9) || (u === 8 && v === 9) || (u === 9 && v === 8) || (u === 10 && v === 9) || (u === 9 && v === 10)) cor = b[3];
                if (med < 1) cor = med > .86 ? b[3] : med > .74 ? a[1] : med > .34 ? c[3] : med > .26 ? b[3] : a[3];
                if (med < .74 && med > .34 && ((i + j) % 6 === 0 || (i - j + 600) % 6 === 0)) cor = c[2];
            }
        } else if (estilo === "kilim") {
            const faixa = Math.floor(j / 9), dentro = j % 9, zig = (i + (faixa & 1) * 4) % 8, tri = Math.abs(zig - 4);
            const paleta = [a[3], c[3], b[3], a[2], c[3]];
            cor = paleta[faixa % paleta.length];
            if (dentro >= 2 && dentro <= 6 && tri === dentro - 2) cor = (faixa % 5 === 1 || faixa % 5 === 4) ? a[2] : c[4];
            if (dentro === 0) cor = a[1];
            if (bd < 2) cor = a[1];
        } else { // moderno: liso com moldura fina e um bloco de cor deslocado
            cor = a[3];
            if (bd < 1) cor = a[1]; else if (bd >= 5 && bd < 7) cor = b[3];
            if (i > W * .58 && i < W * .86 && j > H * .2 && j < H * .7 && bd >= 9) cor = c[3];
            if (Math.hypot(i - W * .3, (j - H * .55) * 1.1) < H * .26 && bd >= 9) cor = b[3];
        }
        // a lã: pontinhos mais claros e mais escuros
        const n = h2(X + i, Y + j, 500 + s);
        if (n < .1) cor = mistura(cor, [0, 0, 0, 255], .1); else if (n > .9) cor = mistura(cor, [255, 255, 255, 255], .1);
        t.ponto(X + i, Y + j, cor);
    }
    // franjas nas pontas
    for (let j = 1; j < H - 1; j += 2) { t.ret(X - 3, Y + j, 3, 1, c[4]); t.ret(X + W, Y + j, 3, 1, c[4]); t.ponto(X - 1, Y + j, c[2]); t.ponto(X + W, Y + j, c[2]); }
}
for (const [w, h] of [[5, 5], [6, 3], [4, 3], [5, 4], [3, 2]]) movel(`lounge-tapete-${w}x${h}`, { w, h, mascara: ".".repeat(w * h), rasteiro: true, sombra: false, contorno: false, margem: 4 }, (t, x, y, o) => tapeteRet(t, x, y, w, h, o));
movel("lounge-tapete-redondo", { w: 5, h: 5, mascara: ".".repeat(25), rasteiro: true, sombra: false, contorno: false, margem: 2 }, (t, x, y, o) => {
    const a = C(o.cor ?? "#2F6E6C", .6), b = C(o.cor2 ?? "#C9A14E", .6), c = C(o.cor3 ?? "#E9DDC4", .6), cx = x + 80, cy = y + 80, R = 76;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        const d = Math.hypot(i + .5, (j + .5) * 1.04), ang = Math.atan2(j, i);
        if (d > R) continue;
        let cor;
        if (d > R - 1.5) cor = a[0];
        else if (d > R - 5) cor = b[3];
        else if (d > R - 16) { const p = ((ang + Math.PI) / (Math.PI * 2) * 36) % 1, f = Math.abs(p - .5) * 2, v = (R - 5 - d) / 11; cor = f < v ? c[3] : a[2]; }
        else if (d > R - 18) cor = b[3];
        else if (d > 34) { cor = a[3]; const p = ((ang + Math.PI) / (Math.PI * 2) * 12) % 1; if (Math.abs(p - .5) < .035 * (60 / d)) cor = a[2]; if (Math.abs(d - 48) < 1) cor = b[3]; }
        else if (d > 31) cor = b[3];
        else if (d > 12) { const p = ((ang + Math.PI) / (Math.PI * 2) * 8) % 1; cor = Math.abs(p - .5) * 2 > (d - 12) / 19 ? c[3] : a[2]; }
        else cor = d > 9 ? b[3] : a[3];
        const n = h2(cx + i, cy + j, 520);
        if (n < .1) cor = mistura(cor, [0, 0, 0, 255], .1); else if (n > .9) cor = mistura(cor, [255, 255, 255, 255], .1);
        t.ponto(cx + i, cy + j, cor);
    }
});

/* ==================== MESAS DE APOIO ==================== */
/* mesa de centro redonda, baixa: tampo de madeira com bandeja */
movel("lounge-mesa-centro", { alt: 2, margem: 4 }, (t, x, y, o) => {
    const m = C(o.cor ?? P.nogueira), lat = C(P.ouro);
    for (const px of [x + 8, x + 22]) t.ret(px, y + 20, 2, 8, C(P.ebano)[2]);
    t.elipse(x + 16, y + 17, 14, 9, m[1]);
    t.elipse(x + 16, y + 14, 14, 9, m[4]); t.elipse(x + 15, y + 13, 11, 6, m[5]); t.elipse(x + 16, y + 14, 11, 6, m[4]);
    for (let i = -12; i <= 12; i += 4) t.ret(x + 16 + i, y + 9 + Math.abs(i) / 3, 1, 10 - Math.abs(i) / 2, m[3]);
    if ((o.item ?? "bandeja") === "bandeja") {
        t.elipse(x + 14, y + 14, 7, 4, lat[2]); t.elipse(x + 14, y + 13, 6, 3, lat[4]);
        xicara(t, x + 10, y + 10); xicara(t, x + 16, y + 12, false);
        t.ret(x + 21, y + 10, 5, 6, hex("#3F6FA8")); t.ret(x + 21, y + 10, 5, 1, hex("#9CC3EE")); t.ret(x + 22, y + 12, 3, 1, hex("#F3D98A"));
    } else {
        // vasinho de suculenta e revistas
        t.ret(x + 8, y + 11, 9, 6, hex("#F1EBDD")); t.ret(x + 8, y + 16, 9, 1, hex("#B7AE9B")); t.ret(x + 9, y + 12, 7, 1, hex("#C24A3F")); t.ret(x + 9, y + 14, 5, 1, hex("#8E9299"));
        cilindro(t, x + 19, y + 9, 7, 7, "#E9E6E0", { boca: false }); folhagem(t, x + 22, y + 7, 4, "#5FA36A", 3, 4);
    }
});
/* mesa de centro comprida (2 ladrilhos), com revistas e planta */
movel("lounge-mesa-centro-2", { w: 2, alt: 2, margem: 4 }, (t, x, y, o) => {
    const m = C(o.cor ?? P.nogueira);
    for (const px of [x + 7, x + 54]) { t.ret(px, y + 22, 3, 6, C(P.grafite)[2]); }
    caixa3(t, x + 5, y + 5, 54, 14, 4, o.cor ?? P.nogueira);
    for (let i = 0; i < 54; i++) if (h2(i >> 2, 3, 531) < .3) t.ret(x + 5 + i, y + 7 + (i % 5), 1, 4, m[3]);
    t.ret(x + 7, y + 23, 50, 1, C(P.grafite)[2]);
    // revistas, controle e vaso
    t.ret(x + 10, y + 8, 12, 8, hex("#F1EBDD")); t.ret(x + 10, y + 15, 12, 1, hex("#B7AE9B")); t.ret(x + 11, y + 9, 10, 3, hex("#C24A3F")); t.ret(x + 12, y + 13, 7, 1, hex("#8E9299"));
    t.ret(x + 13, y + 6, 11, 7, hex("#27496D")); t.ret(x + 13, y + 6, 11, 1, hex("#7FB7E6")); t.ret(x + 15, y + 8, 6, 1, hex("#F3D98A"));
    xicara(t, x + 30, y + 10);
    cilindro(t, x + 43, y + 6, 9, 9, "#D9D4CA", { boca: false }); folhagem(t, x + 47, y + 3, 6, "#4F9A5E", 5, 5);
});
/* mesa lateral redonda com abajur */
movel("lounge-mesa-lateral", { alt: 22, margem: 6 }, (t, x, y, o) => {
    const m = C(P.ebano), lat = C(P.ouro), cup = C(o.cor ?? "#EFE3C8");
    t.ret(x + 15, y + 14, 2, 13, m[2]); t.elipse(x + 16, y + 27, 6, 2, m[1]);
    t.elipse(x + 16, y + 13, 10, 6, m[1]); t.elipse(x + 16, y + 11, 10, 6, m[3]); t.elipse(x + 15, y + 10, 7, 3, m[4]);
    // abajur: pé de latão e cúpula de tecido, acesa
    t.ret(x + 15, y - 4, 2, 13, lat[3]); t.ret(x + 15, y - 4, 1, 13, lat[5]); t.elipse(x + 16, y + 9, 4, 2, lat[2]);
    halo(t, x + 16, y - 8, 14);
    poligono(t, [[x + 11, y - 18], [x + 21, y - 18], [x + 24, y - 5], [x + 8, y - 5]], cup[4]);
    t.ret(x + 11, y - 18, 10, 1, cup[5]); t.ret(x + 8, y - 6, 16, 1, cup[2]); for (let j = 0; j < 12; j++) t.ponto(x + 21 + Math.round(j / 4), y - 17 + j, cup[2]);
    t.ret(x + 12, y - 15, 3, 8, [255, 248, 220, 200]);
});
/* mesa alta de apoio (de pé): tampo redondo num pé de aço */
movel("lounge-mesa-alta", { alt: 14, margem: 4 }, (t, x, y, o) => {
    const m = C(o.cor ?? P.carvalho), a = C(P.grafite);
    t.elipse(x + 16, y + 26, 8, 3, a[1]); t.elipse(x + 16, y + 25, 7, 2, a[3]);
    t.ret(x + 15, y + 4, 3, 21, a[2]); t.ret(x + 15, y + 4, 1, 21, a[4]);
    t.elipse(x + 16, y + 1, 13, 8, m[1]); t.elipse(x + 16, y - 2, 13, 8, m[4]); t.elipse(x + 15, y - 3, 10, 5, m[5]); t.elipse(x + 16, y - 2, 10, 5, m[4]);
    pires(t, x + 8, y - 6); xicara(t, x + 19, y - 2, false);
    if (o.item === "notebook") { t.ret(x + 12, y - 12, 11, 7, hex("#2A2D33")); telaAcesa(t, x + 13, y - 11, 9, 5, "codigo", 3); t.ret(x + 11, y - 5, 13, 3, hex("#C3C7CC")); t.ret(x + 11, y - 3, 13, 1, hex("#8E9299")); }
});
/* banqueta: assento redondo de couro em quatro pés */
movel("cafe-banqueta", { mascara: ".", margem: 3 }, (t, x, y, o) => {
    const r = C(corDe(o, "vinho")), a = C(P.grafite);
    for (const [px, py] of [[10, 18], [21, 18], [12, 15], [19, 15]]) { t.ret(x + px, y + py, 1, 28 - py, a[2]); }
    t.elipse(x + 16, y + 24, 6, 2, [0, 0, 0, 0]); t.ret(x + 10, y + 23, 12, 1, a[4]);
    t.elipse(x + 16, y + 15, 8, 5, r[1]); t.elipse(x + 16, y + 13, 8, 5, r[3]); t.elipse(x + 15, y + 12, 5, 3, r[4]); t.ponto(x + 13, y + 11, r[5]); t.ponto(x + 14, y + 11, r[5]);
});
/* luminária de piso em arco: base de mármore, haste de latão e cúpula sobre o sofá */
movel("lounge-luminaria", { alt: 50, margem: 20 }, (t, x, y) => {
    const lat = C(P.ouro), marm = C("#E6E0D2"), cup = C(P.carvao);
    caixa3(t, x + 9, y + 15, 14, 6, 7, "#E6E0D2"); t.ret(x + 12, y + 17, 5, 1, marm[2]);
    // a haste sobe e curva para a direita
    let px = x + 15, py = y + 16;
    for (let k = 0; k <= 60; k++) { const a = k / 60, cxh = x + 15 + Math.round(26 * (a * a)), cyh = y + 16 - Math.round(60 * Math.sin(a * Math.PI * .58)); t.linha(px, py, cxh, cyh, lat[3]); t.ponto(cxh - 1, cyh, lat[5]); px = cxh; py = cyh; }
    // cúpula: semiesfera escura com o dourado por dentro
    halo(t, px + 1, py + 12, 15);
    t.elipse(px + 1, py + 5, 9, 6, cup[3]); t.ret(px - 8, py + 5, 18, 3, cup[2]); t.elipse(px + 1, py + 8, 9, 3, lat[4]); t.elipse(px + 1, py + 8, 6, 2, [255, 244, 200, 255]);
    t.ret(px - 5, py + 1, 4, 1, cup[5]); t.ret(px - 7, py + 3, 2, 1, cup[5]);
});

/* ==================== A PRAÇA ==================== */
/* a árvore da praça: canteiro redondo de pedra com banco de madeira em anel, tronco e copa larga */
movel("arvore-praca", { w: 3, h: 3, alt: 108, margem: 46, corte: 36, sombra: { teto: 22, forca: 46 } }, (t, x, y) => {
    const cx = x + 48, cy = y + 50, ped = C("#B9B1A2"), mad = C("#B98A58"), ter = C("#5A3E2C"), tr = C("#6E4E37");
    // o muro de pedra (aparece como uma faixa embaixo do banco)
    t.elipse(cx, cy + 14, 46, 33, ped[1]);
    t.elipse(cx, cy + 13, 46, 33, ped[2]);
    for (let a = .12; a < Math.PI - .1; a += .19) { const px = cx + Math.cos(a) * 45.5, py = cy + Math.sin(a) * 32.5; t.ret(Math.round(px), Math.round(py) + 3, 1, 10, ped[1]); t.ret(Math.round(px) + 1, Math.round(py) + 3, 1, 10, ped[4]); }
    for (let i = -44; i <= 44; i++) { const py = cy + Math.sqrt(Math.max(0, 1 - (i / 46) ** 2)) * 33; if (h2(i, 2, 541) < .5) t.ponto(cx + i, Math.round(py) + 8, ped[1]); }
    // o banco de ripas em anel e a terra
    for (let j = -34; j <= 34; j++) for (let i = -47; i <= 47; i++) {
        const d = (i / 46) ** 2 + (j / 33) ** 2;
        if (d > 1) continue;
        const di = (i / 34) ** 2 + (j / 23) ** 2;
        if (di > 1) {
            const v = (Math.atan2(j / 33, i / 46) + Math.PI) / (Math.PI * 2) * 30, ripa = Math.floor(v), frac = v - ripa;
            let k = 3 + (h2(ripa, 1, 542) < .3 ? 1 : h2(ripa, 1, 542) > .8 ? -1 : 0);
            if (i + j * 1.3 < -18) k++;
            if (frac < .09) k = 1;
            if (d > .95 && j > 0) k = Math.max(1, k - 1);
            if (di < 1.1) k = 0;
            else if (di < 1.2) k = Math.max(1, k - 1);
            t.ponto(cx + i, cy + j, mad[limita(k, 0, 5)]);
        } else {
            const n = h2(cx + i, cy + j, 543);
            t.ponto(cx + i, cy + j, ter[n < .18 ? 4 : n > .84 ? 2 : 3]);
            if (di > .86) t.escurecer(cx + i, cy + j, j < 0 ? .3 : .08);
        }
    }
    // forração: maços baixos, samambaia e flor
    for (const [dx, dy, r, c, s] of [[-22, 5, 8, "#4F9A5E", 1], [21, 7, 8, "#3F8A52", 2], [-9, 14, 7, "#5FA552", 3], [9, 15, 6, "#4F9A5E", 4], [-20, -9, 6, "#3F8A52", 5], [22, -7, 6, "#5FA552", 6], [0, -15, 6, "#4F9A5E", 7]]) folhagem(t, cx + dx, cy + dy, r, c, s);
    for (const [dx, dy, c] of [[-24, 3, P.florAmarela], [-18, 8, "#FFFFFF"], [19, 4, P.flor], [25, 9, P.florAmarela], [-7, 12, P.lavanda], [11, 13, "#FFFFFF"], [3, -16, P.flor], [-16, -10, P.florAmarela]]) { t.ponto(cx + dx, cy + dy, hex(c)); t.ponto(cx + dx + 1, cy + dy, hex(c)); t.ponto(cx + dx, cy + dy - 1, hex(c)); }
    // o tronco, com as raízes abrindo no pé
    for (let j = 0; j < 100; j++) {
        const yy = cy + 6 - j, larg = j < 7 ? 18 - j : j < 40 ? 11 : 10 - Math.floor((j - 40) / 30), x0 = cx - larg / 2 + Math.sin(j / 11) * 1.6;
        for (let i = 0; i < larg; i++) {
            const u = i / (larg - 1); let k = u < .12 ? 3 : u < .34 ? 5 : u < .55 ? 4 : u < .8 ? 2 : 1;
            if (h2(Math.round(i * 1.3) + (j >> 3) * 5, j >> 4, 544) < .28) k--;
            if (h2(i, j, 545) < .05) k++;
            t.ponto(Math.round(x0 + i), yy, tr[limita(k, 0, 5)]);
        }
    }
    const galho = (x0, y0, x1, y1, g) => { for (let k = 0; k < g; k++) { t.linha(x0 + k, y0, x1 + k * .5, y1, tr[k === 0 ? 4 : k === g - 1 ? 1 : 2]); } };
    galho(cx - 3, cy - 62, cx - 30, cy - 86, 4); galho(cx, cy - 66, cx + 28, cy - 90, 4); galho(cx - 2, cy - 80, cx - 4, cy - 110, 3); galho(cx - 2, cy - 44, cx - 34, cy - 56, 3); galho(cx + 3, cy - 48, cx + 36, cy - 58, 3);
    // a copa: maços grandes, de trás para a frente
    const copa = [[-8, -122, 21, "#3F8548", 11], [20, -114, 21, "#3F8548", 12], [-34, -100, 22, "#458E4C", 13], [36, -98, 22, "#3F8548", 14], [0, -98, 30, "#4F9A52", 15], [-44, -72, 19, "#458E4C", 16], [46, -74, 19, "#3F8548", 17], [-22, -78, 24, "#55A257", 18], [22, -76, 24, "#4F9A52", 19], [0, -70, 22, "#5BA85A", 20], [-48, -52, 13, "#458E4C", 21], [50, -54, 13, "#3F8548", 22]];
    for (const [dx, dy, r, c, s] of copa) folhagem(t, cx + dx, cy + dy, r, c, s);
    // florada dourada: é o ipê da casa
    const rnd = sorteio(5461), ouro = C(P.florAmarela);
    for (let k = 0; k < 70; k++) {
        const [dx, dy, r] = copa[Math.floor(rnd() * copa.length)], a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r * .8, px = Math.round(cx + dx + Math.cos(a) * d), py = Math.round(cy + dy + Math.sin(a) * d * .8);
        t.ponto(px, py, ouro[4]); t.ponto(px + 1, py, ouro[3]); if (rnd() < .5) t.ponto(px, py - 1, ouro[5]);
    }
});
/* o quiosque de café: carrinho de madeira com toldo listrado e máquina de espresso */
function maquinaEspresso(t, x, y, q, larg = 34) {
    const a = C(P.aco), p = C(P.preto), v = C(P.vermelho);
    // aquecedor de xícaras em cima
    t.ret(x, y, larg, 4, a[5]); t.ret(x, y + 3, larg, 1, a[2]);
    for (let i = 3; i + 5 < larg; i += 7) { t.ret(x + i, y - 3, 5, 3, hex("#F4F0E8")); t.ret(x + i, y - 1, 5, 1, hex("#B7AE9B")); }
    // corpo
    t.ret(x, y + 4, larg, 17, a[3]); t.ret(x, y + 4, 2, 17, a[5]); t.ret(x + larg - 3, y + 4, 3, 17, a[1]); t.ret(x, y + 4, larg, 1, v[3]);
    t.ret(x + 3, y + 6, larg - 6, 5, p[3]);
    for (let i = 5; i + 4 < larg - 4; i += 9) { t.disco(x + i + 1.5, y + 8.5, 2, hex("#EDE7DA")); t.ponto(x + i + 1, y + 8, v[3]); }
    t.ponto(x + larg - 6, y + 7, hex(P.led)); t.ponto(x + larg - 6, y + 9, hex(P.laranja));
    // grupos e porta-filtros
    for (let i = 6; i + 6 < larg; i += Math.max(10, (larg - 12) >> 1)) {
        t.ret(x + i, y + 11, 6, 3, a[1]); t.ret(x + i + 1, y + 14, 4, 2, p[2]); t.ret(x + i + 2, y + 16, 2, 4, p[4]);
        t.ret(x + i, y + 18, 5, 3, hex("#F4F0E8")); t.ret(x + i + 1, y + 18, 3, 1, hex("#5A3A26"));
        vapor(t, x + i + 1, y + 16, q + i, 1);
    }
    // bandeja e bico de vapor
    t.ret(x + 1, y + 21, larg - 2, 2, a[1]); t.ret(x + larg - 4, y + 11, 1, 8, a[5]);
}
movel("quiosque-cafe", { w: 3, h: 1, alt: 70, margem: 8, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, mad = C(P.nogueira), marm = C("#EDE7DA"), lat = C(P.ouro), l1 = C("#F1E7D2"), l2 = C("#7E3540"), a = C(P.grafite);
    // rodas raiadas
    for (const [rx, ry, r] of [[x + 17, y + 22, 8], [x + 79, y + 24, 6]]) {
        t.disco(rx, ry, r, a[1]); t.disco(rx, ry, r - 2, mad[4]); t.disco(rx, ry, r - 3, [0, 0, 0, 0]);
        for (let k = 0; k < 4; k++) { const an = k * Math.PI / 4; t.linha(rx - Math.cos(an) * (r - 2), ry - Math.sin(an) * (r - 2), rx + Math.cos(an) * (r - 2), ry + Math.sin(an) * (r - 2), mad[2]); }
        t.disco(rx, ry, 1.6, lat[4]);
    }
    // corpo e tampo de mármore
    caixa3(t, x + 6, y - 5, 84, 9, 23, P.nogueira);
    for (let i = 2; i < 82; i++) { const m = i % 6; if (m === 5) t.ret(x + 6 + i, y + 6, 1, 20, mad[0]); else if (m === 0) t.ret(x + 6 + i, y + 6, 1, 20, mad[4]); }
    t.ret(x + 4, y - 6, 88, 9, marm[4]); t.ret(x + 4, y - 6, 88, 1, marm[5]); t.ret(x + 4, y + 2, 88, 2, marm[2]); t.ret(x + 4, y + 3, 88, 1, marm[1]);
    for (const vx of [18, 47, 70]) t.linha(x + vx, y - 5, x + vx + 7, y + 1, marm[2]);
    // a placa da casa
    t.ret(x + 37, y + 7, 22, 16, C(P.carvao)[3]); t.ret(x + 37, y + 7, 22, 1, lat[3]); t.ret(x + 37, y + 22, 22, 1, lat[2]); t.ret(x + 37, y + 7, 1, 16, lat[3]); t.ret(x + 58, y + 7, 1, 16, lat[2]);
    emblema(t, x + 43, y + 9, 10, P.ouro);
    // alça de empurrar
    t.ret(x + 90, y + 2, 5, 2, lat[3]); t.ret(x + 94, y + 2, 2, 12, lat[2]); t.ret(x + 90, y + 12, 5, 2, lat[2]);
    // os postes e o toldo listrado
    for (const px of [x + 8, x + 86]) { t.ret(px, y - 52, 2, 47, lat[3]); t.ret(px, y - 52, 1, 47, lat[5]); }
    for (let i = 0; i < 96; i++) {
        const r = (Math.floor(i / 8) & 1) ? l2 : l1, m = i % 8;
        t.ret(x + i, y - 68, 1, 6, r[4]); t.ret(x + i, y - 68, 1, 1, r[5]);
        t.ret(x + i, y - 62, 1, 10, r[3]); t.ret(x + i, y - 62, 1, 1, r[2]);
        t.ret(x + i, y - 52, 1, m === 0 || m === 7 ? 2 : m === 1 || m === 6 ? 4 : 5, r[2]);
    }
    t.ret(x + 95, y - 68, 1, 16, l1[1]);
    // em cima do tampo: máquina, copos, redoma de doces e a plaquinha
    maquinaEspresso(t, x + 12, y - 28, q, 30);
    for (let k = 0; k < 4; k++) { t.ret(x + 46, y - 9 - k * 3, 6, 3, hex("#F4F0E8")); t.ret(x + 46, y - 7 - k * 3, 6, 1, hex("#C9BFA9")); }
    t.ret(x + 54, y - 6, 5, 6, hex("#C9A14E")); t.ret(x + 54, y - 6, 5, 1, hex("#F3D98A"));
    // redoma
    t.ret(x + 62, y - 3, 16, 3, lat[3]); t.ret(x + 62, y - 1, 16, 1, lat[1]);
    for (const [dx, c] of [[64, "#D9A45B"], [69, "#B9783E"], [73, "#E7C27A"]]) { t.ret(x + dx, y - 7, 4, 4, hex(c)); t.ret(x + dx, y - 7, 4, 1, hex("#F3DFA8")); }
    for (let j = 0; j < 11; j++) { const lw = j < 3 ? 8 + j * 2 : 14; t.ret(x + 70 - lw / 2, y - 14 + j, 1, 1, [255, 255, 255, 170]); t.ret(x + 70 + lw / 2, y - 14 + j, 1, 1, [255, 255, 255, 110]); }
    t.ret(x + 66, y - 15, 8, 1, [255, 255, 255, 170]); t.ret(x + 69, y - 17, 2, 2, lat[4]);
    // lousinha pendurada no toldo
    t.ret(x + 60, y - 50, 1, 5, lat[2]); t.ret(x + 74, y - 50, 1, 5, lat[2]);
    t.ret(x + 56, y - 45, 24, 12, hex("#26302C")); t.ret(x + 56, y - 45, 24, 1, mad[4]); t.ret(x + 56, y - 34, 24, 1, mad[1]); t.ret(x + 56, y - 45, 1, 12, mad[4]); t.ret(x + 79, y - 45, 1, 12, mad[1]);
    escrever(t, x + 59, y - 42, "CAFÉ", hex("#F4F0E8"));
});

/* ==================== O CAFÉ ==================== */
/* a bancada de trás (rente à parede): armários, mármore, máquina de espresso, moedor, pia, micro-ondas */
movel("cafe-bancada", { w: 7, h: 1, alt: 36, margem: 6, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, W = 7 * T, corpo = "#2D4F4C", marm = C("#EDE7DA"), a = C(P.aco), p = C(P.preto), lat = C(P.ouro), b = C("#F4F0E8");
    caixa3(t, x + 1, y - 4, W - 2, 10, 24, corpo);
    t.ret(x + 3, y + 28, W - 6, 2, C(P.carvao)[1]);
    // portas e gavetas
    for (let k = 0; k < 8; k++) {
        const px = x + 4 + k * 27;
        if (k === 3) { // lava-louças de aço
            t.ret(px, y + 8, 25, 19, a[2]); t.ret(px + 1, y + 9, 23, 17, a[4]); t.ret(px + 1, y + 9, 23, 3, a[1]); t.ret(px + 3, y + 10, 8, 1, hex(P.led)); t.ret(px + 4, y + 14, 17, 1, a[5]); t.ret(px + 4, y + 15, 17, 1, a[2]);
        } else if (k === 6) { // nicho aberto com sacos de café
            t.ret(px, y + 8, 25, 19, C(corpo)[0]); t.ret(px + 1, y + 17, 23, 1, C(P.nogueira)[3]);
            for (const [dx, c] of [[2, "#B5694A"], [9, "#C9A14E"], [16, "#7E3540"]]) { t.ret(px + dx, y + 10, 6, 7, hex(c)); t.ret(px + dx, y + 10, 6, 1, hex("#F1E7D2")); t.ret(px + dx + 1, y + 13, 4, 2, hex("#F1E7D2")); t.ret(px + dx, y + 19, 6, 7, hex(c)); t.ret(px + dx + 1, y + 21, 4, 2, hex("#F1E7D2")); }
        } else { painel(t, px, y + 8, 12, 19, corpo, "v"); painel(t, px + 13, y + 8, 12, 19, corpo, "h"); t.ret(px + 10, y + 15, 1, 5, lat[4]); }
    }
    // tampo de mármore
    t.ret(x, y - 5, W, 10, marm[4]); t.ret(x, y - 5, W, 1, marm[5]); t.ret(x, y + 4, W, 2, marm[2]); t.ret(x, y + 5, W, 1, marm[1]);
    for (let i = 10; i < W - 10; i += 37) t.linha(x + i, y - 4, x + i + 9, y + 3, marm[2]);
    // --- máquina de espresso de dois grupos ---
    maquinaEspresso(t, x + 6, y - 27, q, 42);
    // --- moedor: funil de vidro com grãos ---
    poligono(t, [[x + 53, y - 32], [x + 65, y - 32], [x + 62, y - 20], [x + 56, y - 20]], [200, 220, 230, 150]);
    poligono(t, [[x + 55, y - 27], [x + 63, y - 27], [x + 62, y - 20], [x + 56, y - 20]], hex("#5A3A26"));
    t.ret(x + 52, y - 33, 14, 2, p[3]); for (const [dx, dy] of [[57, -25], [60, -23], [58, -22]]) t.ponto(x + dx, y + dy, hex("#8A5A3A"));
    t.ret(x + 54, y - 20, 10, 16, p[3]); t.ret(x + 54, y - 20, 2, 16, p[5]); t.ret(x + 62, y - 20, 2, 16, p[1]); t.ret(x + 56, y - 12, 6, 2, a[4]); t.ponto(x + 59, y - 16, hex(P.led)); t.ret(x + 53, y - 4, 12, 2, p[2]);
    // --- caixa de borra e tamper ---
    t.ret(x + 68, y - 6, 9, 6, a[2]); t.ret(x + 68, y - 6, 9, 1, a[5]); t.ret(x + 69, y - 5, 7, 1, hex("#3A2618"));
    t.ret(x + 79, y - 8, 4, 3, C(P.nogueira)[3]); t.ret(x + 78, y - 5, 6, 3, a[4]); t.ret(x + 78, y - 3, 6, 1, a[1]);
    // --- pilhas de xícaras e pires ---
    for (let k = 0; k < 3; k++) { t.ret(x + 88, y - 6 - k * 4, 7, 4, b[4]); t.ret(x + 88, y - 3 - k * 4, 7, 1, b[1]); t.ponto(x + 95, y - 5 - k * 4, b[2]); }
    for (let k = 0; k < 5; k++) { t.ret(x + 98, y - 3 - k * 2, 9, 2, b[4]); t.ret(x + 98, y - 2 - k * 2, 9, 1, b[1]); }
    // --- pia de embutir com torneira de bica alta ---
    t.ret(x + 112, y - 4, 30, 8, a[4]); t.ret(x + 114, y - 3, 26, 6, a[1]); t.ret(x + 115, y - 2, 24, 5, a[2]); t.ret(x + 115, y + 2, 24, 1, a[3]); t.ponto(x + 127, y, a[0]);
    t.ret(x + 126, y - 16, 2, 13, a[5]); t.ret(x + 127, y - 16, 1, 13, a[2]); t.ret(x + 126, y - 18, 7, 2, a[5]); t.ret(x + 132, y - 16, 2, 4, a[4]); t.ret(x + 121, y - 7, 3, 3, a[4]);
    t.ret(x + 144, y - 9, 4, 8, hex("#7BE38B")); t.ret(x + 144, y - 11, 2, 2, hex("#F4F0E8")); t.ret(x + 149, y - 5, 6, 4, hex("#F4D35E"));
    // --- micro-ondas ---
    t.ret(x + 160, y - 24, 32, 20, a[1]); t.ret(x + 161, y - 23, 30, 18, a[4]); t.ret(x + 161, y - 23, 30, 1, a[5]);
    t.ret(x + 163, y - 21, 19, 14, p[2]); t.ret(x + 164, y - 20, 17, 12, hex("#2B3138")); t.linha(x + 166, y - 10, x + 172, y - 19, [255, 255, 255, 70]); t.ret(x + 181, y - 21, 1, 14, a[2]);
    t.ret(x + 184, y - 21, 6, 3, hex("#12301A")); t.ret(x + 185, y - 20, 4, 1, hex(P.led));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) t.ret(x + 184 + i * 3, y - 16 + j * 3, 2, 2, a[2]);
    // --- potes de biscoito e plantinha ---
    for (const [dx, c] of [[196, "#C9A14E"], [205, "#8A5A3A"]]) { cilindro(t, x + dx, y - 14, 8, 12, "#DCE8EC", { boca: false }); t.ret(x + dx + 1, y - 9, 6, 6, hex(c)); t.ret(x + dx, y - 16, 8, 3, C(P.nogueira)[3]); t.ret(x + dx, y - 16, 8, 1, C(P.nogueira)[5]); t.ret(x + dx + 1, y - 13, 1, 9, [255, 255, 255, 150]); }
    cilindro(t, x + 214, y - 8, 7, 7, P.terracota, { boca: false }); folhagem(t, x + 217, y - 12, 5, "#5FA36A", 9, 5);
});
/* o balcão de atendimento: vitrine de doces e salgados, caixa, redoma de bolo */
movel("cafe-balcao", { w: 6, h: 1, alt: 30, margem: 6 }, (t, x, y) => {
    const W = 6 * T, mad = C(P.nogueira), marm = C("#EDE7DA"), lat = C(P.ouro), a = C(P.grafite), b = C("#F4F0E8");
    caixa3(t, x + 1, y - 4, W - 2, 10, 24, P.nogueira);
    for (let i = 3; i < W - 3; i++) { const m = i % 6; if (m === 5) t.ret(x + i, y + 7, 1, 21, mad[0]); else if (m === 0) t.ret(x + i, y + 7, 1, 21, mad[4]); else if (h2(Math.floor(i / 6), 1, 551) < .3) t.ret(x + i, y + 7, 1, 21, mad[3]); }
    // apoio de pés de latão
    t.ret(x + 4, y + 24, W - 8, 2, lat[4]); t.ret(x + 4, y + 25, W - 8, 1, lat[1]); for (let i = 10; i < W; i += 42) { t.ret(x + i, y + 22, 2, 6, lat[2]); }
    t.ret(x + 3, y + 28, W - 6, 2, C(P.carvao)[1]);
    // placa da casa
    t.ret(x + 84, y + 8, 26, 14, C(P.carvao)[3]); t.ret(x + 84, y + 8, 26, 1, lat[3]); t.ret(x + 84, y + 21, 26, 1, lat[2]); t.ret(x + 84, y + 8, 1, 14, lat[3]); t.ret(x + 109, y + 8, 1, 14, lat[2]);
    emblema(t, x + 93, y + 9, 9, P.ouro);
    // tampo de mármore
    t.ret(x, y - 5, W, 10, marm[4]); t.ret(x, y - 5, W, 1, marm[5]); t.ret(x, y + 4, W, 2, marm[2]); t.ret(x, y + 5, W, 1, marm[1]);
    for (let i = 20; i < W - 10; i += 41) t.linha(x + i, y - 4, x + i + 8, y + 3, marm[2]);
    // --- vitrine: duas prateleiras de doces e salgados atrás do vidro ---
    const vx = x + 5, vy = y - 27, vw = 74, vh = 28;
    t.ret(vx, vy + vh - 4, vw, 4, a[2]); t.ret(vx, vy + vh - 4, vw, 1, a[4]);
    t.ret(vx + 1, vy + 1, vw - 2, vh - 5, hex("#F7EFD9"));
    t.ret(vx + 1, vy + 12, vw - 2, 1, [200, 225, 235, 255]); t.ret(vx + 1, vy + 13, vw - 2, 1, hex("#C9BFA9"));
    // em cima: croissants, pães de queijo, sonhos
    for (let k = 0; k < 4; k++) { const cx = vx + 5 + k * 6; t.ret(cx, vy + 8, 5, 3, hex("#D9A45B")); t.ret(cx + 1, vy + 7, 3, 1, hex("#EFC987")); t.ponto(cx + 2, vy + 9, hex("#B9783E")); }
    for (let k = 0; k < 5; k++) { t.disco(vx + 33 + k * 5, vy + 9.5, 2.2, hex("#E9C870")); t.ponto(vx + 32 + k * 5, vy + 8, hex("#F7E3A0")); }
    for (let k = 0; k < 3; k++) { t.disco(vx + 60 + k * 5, vy + 9, 2.3, hex("#C98A4B")); t.ponto(vx + 60 + k * 5, vy + 8, hex("#FFFFFF")); t.ponto(vx + 61 + k * 5, vy + 9, hex("#C24A3F")); }
    // embaixo: fatias de bolo, brigadeiros, tortinhas
    for (let k = 0; k < 3; k++) { const cx = vx + 5 + k * 8; poligono(t, [[cx, vy + 22], [cx + 7, vy + 22], [cx + 7, vy + 16]], hex(["#F1B6C4", "#F3E3B0", "#8A5A3A"][k])); t.ret(cx, vy + 22, 7, 1, hex("#F4F0E8")); t.ponto(cx + 6, vy + 16, hex("#C24A3F")); }
    for (let k = 0; k < 6; k++) { t.ret(vx + 31 + k * 4, vy + 20, 3, 3, hex("#4A2C1C")); t.ponto(vx + 31 + k * 4, vy + 20, hex("#8A5A3A")); t.ret(vx + 31 + k * 4, vy + 23, 3, 1, hex("#F1B6C4")); }
    for (let k = 0; k < 3; k++) { t.disco(vx + 59 + k * 5, vy + 21, 2.2, hex("#E7C27A")); t.ponto(vx + 59 + k * 5, vy + 20, hex(["#C24A3F", "#7BE38B", "#F4D35E"][k])); }
    // etiquetas de preço e a luz da vitrine
    for (const dx of [9, 39, 64]) { t.ret(vx + dx, vy + 11, 4, 2, b[5]); t.ret(vx + dx, vy + 24, 4, 1, b[5]); }
    t.ret(vx + 1, vy + 1, vw - 2, 1, [255, 244, 200, 255]);
    vidro(t, vx + 1, vy + 1, vw - 2, vh - 5, { a: 34 });
    t.ret(vx, vy, vw, 1, a[4]); t.ret(vx, vy, 1, vh - 4, a[3]); t.ret(vx + vw - 1, vy, 1, vh - 4, a[1]);
    // --- caixa: tablet no pedestal, maquininha e pote de gorjeta ---
    t.ret(x + 91, y - 8, 2, 6, a[3]); t.ret(x + 87, y - 3, 10, 2, a[2]);
    t.ret(x + 85, y - 19, 14, 11, C(P.preto)[3]); telaAcesa(t, x + 86, y - 18, 12, 9, "planilha", 4);
    t.ret(x + 102, y - 8, 6, 8, a[2]); t.ret(x + 103, y - 7, 4, 3, hex("#9CE0B0")); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) t.ponto(x + 103 + i * 2, y - 3 + j * 2, a[5]);
    cilindro(t, x + 111, y - 11, 8, 11, "#DCE8EC", { boca: false }); t.ret(x + 112, y - 5, 6, 4, lat[3]); t.ponto(x + 113, y - 6, lat[5]); t.ponto(x + 116, y - 5, lat[5]); t.ret(x + 112, y - 9, 1, 8, [255, 255, 255, 150]);
    // --- redoma com bolo no prato de pé ---
    t.ret(x + 131, y - 5, 4, 4, b[2]); t.ret(x + 124, y - 7, 18, 2, b[4]); t.ret(x + 124, y - 6, 18, 1, b[1]);
    t.ret(x + 127, y - 15, 12, 8, hex("#8A5A3A")); t.ret(x + 127, y - 15, 12, 2, hex("#F1B6C4")); t.ret(x + 127, y - 11, 12, 1, hex("#F3E3B0")); t.ponto(x + 130, y - 16, hex("#C24A3F")); t.ponto(x + 135, y - 16, hex("#C24A3F"));
    for (let j = 0; j < 13; j++) { const lw = j < 4 ? 10 + j * 2 : 18; t.ponto(x + 133 - lw / 2, y - 20 + j, [255, 255, 255, 180]); t.ponto(x + 133 + lw / 2, y - 20 + j, [255, 255, 255, 110]); }
    t.ret(x + 129, y - 21, 8, 1, [255, 255, 255, 180]); t.ret(x + 132, y - 23, 2, 2, lat[4]);
    // --- copos para viagem, canudos e vaso de flores ---
    for (let k = 0; k < 5; k++) { t.ret(x + 150, y - 5 - k * 3, 7, 3, hex("#F1E7D2")); t.ret(x + 150, y - 3 - k * 3, 7, 1, hex("#B5694A")); }
    for (let k = 0; k < 3; k++) { t.ret(x + 159, y - 4 - k * 3, 7, 3, hex("#3A3533")); t.ret(x + 159, y - 4 - k * 3, 7, 1, hex("#6E6A6E")); }
    cilindro(t, x + 173, y - 9, 9, 10, "#2F6E6C", { boca: false });
    for (const [dx, dy, c] of [[-4, -7, P.flor], [1, -10, P.florAmarela], [5, -6, "#FFFFFF"], [-1, -4, P.lavanda], [4, -11, P.flor]]) { t.linha(x + 177, y - 9, x + 177 + dx, y - 9 + dy, C(P.folha)[2]); t.disco(x + 177.5 + dx, y - 9.5 + dy, 2, hex(c)); t.ponto(x + 177 + dx, y - 10 + dy, hex(P.florAmarela)); }
});
/* geladeira de bebidas com porta de vidro */
movel("cafe-geladeira", { alt: 44, margem: 4 }, (t, x, y) => {
    const p = C("#2A2A2E"), lat = C(P.ouro);
    t.ret(x + 3, y - 42, 26, 70, p[3]); t.ret(x + 3, y - 42, 2, 70, p[5]); t.ret(x + 26, y - 42, 3, 70, p[1]);
    t.ret(x + 3, y - 42, 26, 8, p[2]); t.ret(x + 5, y - 40, 22, 5, lat[3]); t.ret(x + 5, y - 40, 22, 1, lat[5]); escrever(t, x + 7, y - 39, "GELO", hex("#3A2E26"));
    t.ret(x + 5, y - 33, 21, 52, hex("#EAF4F6"));
    const cores = ["#C24A3F", "#3F6FA8", "#7BE38B", "#F4D35E", "#E08B45", "#F4F0E8", "#6A4A8A"];
    for (let pr = 0; pr < 5; pr++) {
        const py = y - 31 + pr * 10;
        t.ret(x + 5, py + 8, 21, 1, hex("#9FB4BC")); t.ret(x + 5, py + 9, 21, 1, hex("#C9D8DC"));
        for (let k = 0; k < 5; k++) { const c = hex(cores[(k + pr * 3) % cores.length]), garrafa = pr % 2 === 0; t.ret(x + 6 + k * 4, py + (garrafa ? 1 : 3), 3, garrafa ? 7 : 5, c); if (garrafa) t.ret(x + 7 + k * 4, py - 1, 1, 2, c); t.ponto(x + 6 + k * 4, py + (garrafa ? 2 : 3), [255, 255, 255, 190]); t.ret(x + 6 + k * 4, py + 5, 3, 1, [255, 255, 255, 120]); }
    }
    vidro(t, x + 5, y - 33, 21, 52, { a: 40 });
    t.ret(x + 24, y - 20, 1, 22, C(P.aco)[5]); t.ret(x + 3, y + 19, 26, 9, p[2]); for (let i = 6; i < 26; i += 3) t.ret(x + i, y + 22, 2, 4, p[0]);
});
/* máquina de salgadinhos */
movel("cafe-snacks", { alt: 46, margem: 4 }, (t, x, y) => {
    const v = C("#7E3540"), p = C(P.preto), a = C(P.aco);
    t.ret(x + 2, y - 44, 28, 72, v[3]); t.ret(x + 2, y - 44, 2, 72, v[5]); t.ret(x + 27, y - 44, 3, 72, v[1]); t.ret(x + 2, y - 44, 28, 2, v[5]);
    t.ret(x + 4, y - 40, 17, 46, p[2]); t.ret(x + 5, y - 39, 15, 44, hex("#EDF3F0"));
    const cores = ["#F4D35E", "#C24A3F", "#3F6FA8", "#7BE38B", "#E08B45", "#6A4A8A"];
    for (let pr = 0; pr < 6; pr++) { const py = y - 38 + pr * 7; t.ret(x + 5, py + 6, 15, 1, a[2]); for (let k = 0; k < 4; k++) { const c = cores[(k * 2 + pr) % 6]; t.ret(x + 6 + k * 4, py + 1, 3, 5, hex(c)); t.ponto(x + 6 + k * 4, py + 1, [255, 255, 255, 180]); t.ponto(x + 7 + k * 4, py + 3, [255, 255, 255, 120]); } }
    vidro(t, x + 5, y - 39, 15, 44, { a: 36 });
    // teclado, moedeiro e a boca de saída
    t.ret(x + 22, y - 38, 6, 8, p[3]); t.ret(x + 23, y - 37, 4, 2, hex(P.led));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) t.ret(x + 23 + i * 2, y - 28 + j * 2, 1, 1, a[4]);
    t.ret(x + 23, y - 17, 4, 1, p[0]); t.ret(x + 22, y - 13, 6, 4, a[2]); t.ret(x + 23, y - 12, 4, 1, p[1]);
    t.ret(x + 4, y + 10, 17, 9, p[2]); t.ret(x + 5, y + 11, 15, 6, p[0]); t.ret(x + 5, y + 11, 15, 1, a[2]);
    emblema(t, x + 21, y + 4, 7, P.ouro);
    t.ret(x + 2, y + 24, 28, 4, v[1]);
});
/* lixeiras de reciclagem: três cestos coloridos de tampa basculante */
movel("cafe-reciclagem", { alt: 8, margem: 3 }, (t, x, y) => {
    [["#3F6FA8", 0], ["#D9A93A", 10], ["#4F8E4A", 20]].forEach(([c, dx], k) => {
        const r = C(c), px = x + 1 + dx;
        t.ret(px, y + 2, 9, 26, r[3]); t.ret(px, y + 2, 2, 26, r[5]); t.ret(px + 7, y + 2, 2, 26, r[1]); t.ret(px, y + 27, 9, 1, r[0]);
        t.ret(px - 1, y - 3, 11, 6, r[4]); t.ret(px - 1, y - 3, 11, 1, r[5]); t.ret(px - 1, y + 2, 11, 1, r[1]);
        t.ret(px + 2, y - 1, 5, 2, C(P.preto)[2]);
        // etiqueta branca com o símbolo
        t.ret(px + 2, y + 9, 5, 6, hex("#F4F0E8"));
        if (k === 0) { t.ret(px + 3, y + 10, 3, 4, r[3]); } else if (k === 1) { t.ret(px + 3, y + 10, 3, 1, r[2]); t.ret(px + 4, y + 11, 1, 3, r[2]); } else { t.ponto(px + 4, y + 10, r[2]); t.ret(px + 3, y + 11, 3, 2, r[2]); t.ponto(px + 4, y + 13, r[2]); }
    });
});
/* mesa redonda de bistrô: tampo de mármore em pé de ferro */
movel("cafe-mesa", { alt: 6, margem: 4 }, (t, x, y, o) => {
    const marm = C("#EDE7DA"), a = C(P.preto), s = o.s ?? 0;
    t.elipse(x + 16, y + 27, 8, 3, a[1]); t.elipse(x + 16, y + 26, 6, 2, a[3]); t.ret(x + 15, y + 10, 3, 16, a[2]); t.ret(x + 15, y + 10, 1, 16, a[4]);
    t.elipse(x + 16, y + 9, 14, 10, a[1]); t.elipse(x + 16, y + 6, 14, 10, marm[4]); t.elipse(x + 15, y + 5, 11, 7, marm[5]); t.elipse(x + 16, y + 6, 11, 7, marm[4]);
    t.linha(x + 8, y + 4, x + 14, y + 10, marm[2]); t.linha(x + 19, y + 1, x + 24, y + 7, marm[2]);
    if (s % 3 === 0) { pires(t, x + 8, y + 1); pires(t, x + 19, y + 6); t.ret(x + 14, y - 2, 4, 5, hex("#F4D35E")); t.ret(x + 14, y - 2, 4, 1, hex("#FFFFFF")); }
    else if (s % 3 === 1) { pires(t, x + 10, y + 6); t.ret(x + 17, y - 1, 9, 6, hex("#C3C7CC")); t.ret(x + 17, y + 4, 9, 1, hex("#8E9299")); telaAcesa(t, x + 18, y - 6, 7, 6, "codigo", 7); }
    else { pires(t, x + 18, y + 2); t.elipse(x + 11, y + 6, 4, 3, hex("#F4F0E8")); t.ret(x + 9, y + 4, 4, 3, hex("#D9A45B")); t.ponto(x + 10, y + 4, hex("#EFC987")); cilindro(t, x + 14, y - 3, 4, 5, "#DCE8EC", { boca: false }); t.disco(x + 16, y - 5, 2, hex(P.flor)); }
});
/* cadeiras de bistrô: ferro preto, assento estofado */
function cadeiraFrente(t, x, y, cor, quadro = P.preto) {
    const r = C(cor), a = C(quadro);
    t.ret(x + 9, y + 1, 2, 24, a[3]); t.ret(x + 21, y + 1, 2, 24, a[2]);
    rr(t, x + 9, y, 14, 10, a[3]); t.ret(x + 10, y, 12, 1, a[5]);
    for (const dx of [12, 15, 18]) t.ret(x + dx, y + 2, 2, 7, a[1]);
    rr(t, x + 8, y + 12, 16, 9, r[4]); t.ret(x + 9, y + 12, 14, 1, r[5]); t.ret(x + 8, y + 20, 16, 2, r[2]); t.ret(x + 8, y + 21, 16, 1, r[1]);
    t.ret(x + 9, y + 22, 2, 6, a[2]); t.ret(x + 21, y + 22, 2, 6, a[1]);
}
function cadeiraCostasBase(t, x, y, cor) { const r = C(cor); rr(t, x + 8, y + 5, 16, 10, r[4]); t.ret(x + 9, y + 5, 14, 1, r[5]); }
function cadeiraCostasFrente(t, x, y, cor, quadro = P.preto) {
    const a = C(quadro);
    t.ret(x + 9, y + 12, 2, 16, a[3]); t.ret(x + 21, y + 12, 2, 16, a[2]);
    rr(t, x + 9, y + 12, 14, 11, a[3]); t.ret(x + 10, y + 12, 12, 1, a[5]); t.ret(x + 10, y + 22, 12, 1, a[1]);
    for (const dx of [12, 15, 18]) t.ret(x + dx, y + 14, 2, 7, a[1]);
}
function cadeiraDir(t, x, y, cor, quadro = P.preto) {
    const r = C(cor), a = C(quadro);
    t.ret(x + 8, y + 1, 3, 26, a[3]); t.ret(x + 8, y + 1, 1, 26, a[5]); t.ret(x + 7, y, 5, 3, a[4]);
    t.ret(x + 8, y + 19, 3, 2, a[1]);
    rr(t, x + 10, y + 9, 15, 10, r[4]); t.ret(x + 11, y + 9, 13, 1, r[5]); t.ret(x + 10, y + 18, 15, 2, r[2]); t.ret(x + 10, y + 19, 15, 1, r[1]);
    t.ret(x + 22, y + 20, 2, 7, a[2]); t.ret(x + 12, y + 20, 1, 4, a[1]);
}
for (const [pre, cor, quadro] of [["cafe-cadeira", "#7E3540", P.preto], ["deck-cadeira", "#E7DCC3", "#9A6E46"]]) {
    movel(`${pre}-frente`, { mascara: ".", alt: 2, margem: 3 }, (t, x, y, o) => cadeiraFrente(t, x, y, o.cor ?? cor, quadro));
    movel(`${pre}-costas`, { mascara: ".", margem: 3 }, (t, x, y, o) => cadeiraCostasBase(t, x, y, o.cor ?? cor), (t, x, y) => cadeiraCostasFrente(t, x, y, cor, quadro));
    movel(`${pre}-dir`, { mascara: ".", alt: 2, margem: 3 }, (t, x, y, o) => cadeiraDir(t, x, y, o.cor ?? cor, quadro));
    movel(`${pre}-esq`, { mascara: ".", alt: 2, margem: 3 }, (t, x, y, o) => espelhar(t, x, T, tt => cadeiraDir(tt, x, y, o.cor ?? cor, quadro)));
}
/* a cabine (booth): banco alto de couro capitonê e mesa entre dois bancos */
function boothDir(t, x, y, cor) {
    const r = C(cor), H = 64, mad = C(P.nogueira);
    // espaldar alto de madeira com estofado: tampo comprido a oeste
    t.ret(x, y - 10, 11, H + 8, mad[2]); t.ret(x, y - 10, 11, 2, mad[5]); t.ret(x, y - 10, 1, H + 8, mad[4]); t.ret(x + 10, y - 8, 1, H - 2, mad[0]);
    t.ret(x + 2, y - 7, 8, H - 6, r[3]); t.ret(x + 2, y - 7, 1, H - 6, r[5]); t.ret(x + 8, y - 7, 2, H - 6, r[2]);
    for (let j = 2; j < H - 12; j += 9) { t.ponto(x + 5, y - 4 + j, r[1]); t.ponto(x + 4, y - 5 + j, r[5]); }
    t.ret(x, y + H - 12, 11, 10, mad[1]); t.ret(x, y + H - 12, 11, 1, mad[3]); t.ret(x, y + H - 3, 11, 1, mad[0]);
    // assento corrido
    rr(t, x + 11, y + 1, 18, H - 12, r[4]); t.ret(x + 12, y + 1, 16, 1, r[5]); t.ret(x + 28, y + 2, 1, H - 14, r[2]);
    t.ret(x + 12, y + 30, 16, 1, r[2]); t.ret(x + 12, y + 31, 16, 1, r[5]);
    t.ret(x + 11, y + H - 11, 18, 8, r[2]); t.ret(x + 11, y + H - 11, 18, 1, r[3]); t.ret(x + 11, y + H - 4, 18, 1, r[0]);
    t.ret(x + 11, y + H - 3, 18, 2, mad[0]);
}
movel("cafe-booth-dir", { w: 1, h: 2, alt: 12, mascara: "..", margem: 4 }, (t, x, y, o) => boothDir(t, x, y, corDe(o, "vinho")));
movel("cafe-booth-esq", { w: 1, h: 2, alt: 12, mascara: "..", margem: 4 }, (t, x, y, o) => espelhar(t, x, T, tt => boothDir(tt, x, y, corDe(o, "vinho"))));
movel("cafe-booth-mesa", { w: 1, h: 2, alt: 4, margem: 3 }, (t, x, y, o) => {
    const mad = C(P.carvalho), a = C(P.preto), s = o.s ?? 0;
    t.ret(x + 13, y + 50, 6, 10, a[2]); t.ret(x + 9, y + 59, 14, 2, a[1]);
    t.ret(x + 2, y - 2, 28, 52, mad[4]); t.ret(x + 2, y - 2, 28, 1, mad[5]); t.ret(x + 2, y - 2, 1, 52, mad[5]); t.ret(x + 29, y - 1, 1, 51, mad[2]);
    for (let j = 6; j < 50; j += 9) t.ret(x + 3, y - 2 + j, 26, 1, mad[3]);
    t.ret(x + 2, y + 50, 28, 4, mad[2]); t.ret(x + 2, y + 53, 28, 1, mad[0]);
    // porta-guardanapo, cardápio, pratos
    t.ret(x + 13, y + 1, 6, 5, C(P.aco)[4]); t.ret(x + 14, y, 4, 2, hex("#F4F0E8")); t.ret(x + 13, y + 5, 6, 1, C(P.aco)[1]);
    t.ret(x + 20, y + 2, 3, 4, hex("#C24A3F")); t.ret(x + 9, y + 2, 3, 4, hex("#F4D35E"));
    pires(t, x + 5, y + 14); pires(t, x + 21, y + 30 - (s & 1) * 12);
    t.elipse(x + 9, y + 34, 5, 3.5, hex("#F4F0E8")); t.ret(x + 6, y + 32, 5, 3, hex(s & 1 ? "#D9A45B" : "#F1B6C4")); t.ponto(x + 7, y + 32, hex("#FFFFFF"));
    t.ret(x + 18, y + 12, 8, 10, hex("#26302C")); t.ret(x + 19, y + 14, 6, 1, hex("#F4F0E8")); t.ret(x + 19, y + 17, 4, 1, hex("#F3D98A"));
});
/* mesa comunitária alta: prancha grossa de madeira em cavaletes de ferro */
movel("cafe-mesa-comunitaria", { w: 4, h: 1, alt: 12, margem: 4 }, (t, x, y) => {
    const W = 4 * T, mad = C("#A9764A"), a = C(P.preto);
    for (const px of [x + 10, x + W - 14]) { t.ret(px, y + 14, 3, 15, a[2]); t.ret(px, y + 14, 1, 15, a[4]); t.ret(px - 4, y + 27, 11, 2, a[1]); }
    t.ret(x + 12, y + 22, W - 24, 2, a[2]);
    madeira(t, x + 2, y - 6, W - 4, 20, "#A9764A", { tabua: 7, s: 561 });
    t.ret(x + 2, y - 6, W - 4, 1, mad[5]); t.ret(x + 2, y + 14, W - 4, 4, mad[1]); t.ret(x + 2, y + 14, W - 4, 1, mad[2]); t.ret(x + 2, y + 17, W - 4, 1, mad[0]);
    // caminho de mesa, vasos, notebook, xícaras
    t.ret(x + 30, y - 1, W - 60, 8, hex("#2F6E6C")); t.ret(x + 30, y - 1, W - 60, 1, hex("#5FA39F")); for (let i = 32; i < W - 32; i += 6) t.ponto(x + i, y + 3, hex("#C9A14E"));
    for (const dx of [44, 78]) { cilindro(t, x + dx, y - 6, 8, 8, "#E9E6E0", { boca: false }); folhagem(t, x + dx + 4, y - 10, 6, "#4F9A5E", dx, 5); }
    t.ret(x + 9, y - 2, 14, 8, hex("#C3C7CC")); t.ret(x + 9, y + 5, 14, 1, hex("#8E9299")); t.ret(x + 10, y - 12, 12, 10, hex("#2A2D33")); telaAcesa(t, x + 11, y - 11, 10, 8, "grafico", 2);
    pires(t, x + 27, y + 6); pires(t, x + 98, y - 3); xicara(t, x + 108, y + 6, false);
    t.ret(x + 112, y - 2, 9, 7, hex("#F1EBDD")); t.ret(x + 112, y + 4, 9, 1, hex("#B7AE9B")); t.ret(x + 113, y - 1, 6, 1, hex("#3F6FA8")); t.ret(x + 113, y + 1, 7, 1, hex("#8E9299"));
});
/* pendente de latão sobre a mesa (fica no ar: só se põe em cima de mesa) */
movel("cafe-pendente", { mascara: ".", tudoAcima: true, sombra: false, alt: 40, margem: 10 }, (t, x, y) => {
    const lat = C(P.ouro);
    t.ret(x + 15, y - 40, 1, 26, C(P.preto)[3]);
    halo(t, x + 16, y - 4, 16);
    poligono(t, [[x + 12, y - 15], [x + 20, y - 15], [x + 24, y - 6], [x + 8, y - 6]], lat[3]);
    t.ret(x + 12, y - 15, 8, 1, lat[5]); for (let j = 0; j < 9; j++) { t.ponto(x + 12 - Math.round(j * .45), y - 15 + j, lat[5]); t.ponto(x + 19 + Math.round(j * .45), y - 15 + j, lat[1]); }
    t.elipse(x + 16, y - 6, 8, 2, lat[1]); t.elipse(x + 16, y - 6, 6, 1.5, [255, 246, 205, 255]);
});
/* planta pendente em macramê */
movel("cafe-planta-pendente", { mascara: ".", tudoAcima: true, sombra: false, alt: 44, margem: 8 }, (t, x, y, o) => {
    const corda = hex("#E9DDC4"), f = C("#4F9A5E");
    t.linha(x + 16, y - 44, x + 11, y - 22, corda); t.linha(x + 16, y - 44, x + 21, y - 22, corda); t.ret(x + 16, y - 44, 1, 20, corda);
    cilindro(t, x + 10, y - 24, 12, 9, P.terracota);
    folhagem(t, x + 16, y - 27, 7, "#5FA36A", o.s ?? 1, 6);
    // os ramos que caem
    for (const [dx, comp, s] of [[-7, 18, 1], [-3, 24, 2], [2, 16, 3], [6, 22, 4], [9, 14, 5]]) for (let k = 0; k < comp; k++) {
        const px = x + 16 + dx + Math.round(Math.sin((k + s * 3) / 4) * 1.6), py = y - 20 + k;
        t.ponto(px, py, f[2]); if (k % 3 === 0) { t.ponto(px - 1, py, f[4]); t.ponto(px + 1, py + 1, f[3]); } if (k % 6 === 0) t.ponto(px - 1, py - 1, f[5]);
    }
});
/* o neon do café na parede de tijolo: a palavra e um eletrocardiograma que pulsa */
movel("cafe-neon", { w: 4, h: 2, mascara: "x".repeat(8), animado: true, sombra: false, contorno: false, margem: 6 }, (t, x, y, o) => {
    const q = o.quadro ?? 0, rosa = [243, 111, 168], ouro = [243, 217, 138], forte = q === 2 ? .55 : 1;
    const tubo = (px, py, w, h, c, f = 1) => { for (let j = -2; j < h + 2; j++) for (let i = -2; i < w + 2; i++) { const borda = i < 0 || j < 0 || i >= w || j >= h; t.ponto(px + i, py + j, borda ? [c[0], c[1], c[2], Math.round(46 * f)] : [Math.round(c[0] + (255 - c[0]) * .55), Math.round(c[1] + (255 - c[1]) * .55), Math.round(c[2] + (255 - c[2]) * .55), Math.round(255 * Math.max(.5, f))]); } };
    // a palavra CAFÉ, em tubo (letra de pixel ampliada 3×)
    const tmp = new Tela(60, 14); escrever(tmp, 1, 3, "CAFÉ", [255, 255, 255, 255]);
    const X0 = x + 30, Y0 = y + 8;
    for (let j = 0; j < 14; j++) for (let i = 0; i < 26; i++) if (tmp.px[(j * 60 + i) * 4 + 3]) tubo(X0 + i * 3, Y0 + j * 2, 3, 2, rosa, i > 17 ? forte : 1);
    // o traçado do eletrocardiograma
    const pts = [[0, 0], [16, 0], [20, -5], [24, 0], [30, 0], [34, 5], [39, -15], [44, 9], [48, 0], [58, 0], [63, -6], [69, 0], [100, 0]];
    for (let k = 0; k < pts.length - 1; k++) {
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
        for (let s = 0; s <= n; s++) { const px = x + 14 + Math.round(ax + (bx - ax) * s / n), py = y + 46 + Math.round(ay + (by - ay) * s / n), pulso = Math.abs(((ax + (bx - ax) * s / n) - q * 25 + 100) % 100 - 50) < 9; tubo(px, py, 1, 1, pulso ? [255, 255, 255] : ouro, pulso ? 1 : .8); }
    }
    // a xicrinha ao lado
    for (const [dx, dy, w, h] of [[0, 12, 13, 1], [0, 12, 1, 9], [12, 12, 1, 9], [1, 21, 11, 1], [13, 14, 4, 1], [16, 14, 1, 4], [13, 18, 4, 1]]) tubo(x + 6 + dx, y + 4 + dy, w, h, ouro, .9);
    for (const dx of [3, 8]) for (let k = 0; k < 6; k++) tubo(x + 6 + dx + Math.round(Math.sin((k + q * 2) * .9)), y + 12 - k * 2, 1, 1, rosa, .7 - k * .06);
});
/* enfeites da parede de tijolo do café */
enfeite("cv-lousa", (t, X, Y, o) => {
    const w = o.w ?? 78, h = 36, y = Y + 8, mad = C(P.nogueira), giz = hex("#F4F0E8");
    t.ret(X - 2, y - 2, w + 4, h + 4, mad[1]); t.ret(X - 1, y - 1, w + 2, h + 2, mad[3]); t.ret(X - 1, y - 1, w + 2, 1, mad[5]);
    t.ret(X, y, w, h, hex("#26302C"));
    for (let k = 0; k < 90; k++) t.ponto(X + Math.floor(h2(k, 1, 571) * w), y + Math.floor(h2(k, 2, 571) * h), [255, 255, 255, 26]);
    escrever(t, X + 5, y + 5, "CARDÁPIO", hex(P.ouroClaro)); t.ret(X + 5, y + 14, 46, 1, hex(P.ouroClaro));
    for (let l = 0; l < 4; l++) { const larg = 16 + Math.floor(h2(l, 3, 572) * 16); t.ret(X + 5, y + 18 + l * 4, larg, 1, giz); for (let i = larg + 8; i < 44; i += 3) t.ponto(X + i, y + 18 + l * 4, [255, 255, 255, 110]); t.ret(X + 46, y + 18 + l * 4, 6, 1, hex(P.florAmarela)); }
    // xícara fumegando desenhada a giz
    t.ret(X + 59, y + 18, 11, 1, giz); t.ret(X + 59, y + 18, 1, 8, giz); t.ret(X + 69, y + 18, 1, 8, giz); t.ret(X + 60, y + 26, 9, 1, giz); t.ret(X + 70, y + 20, 3, 1, giz); t.ret(X + 72, y + 20, 1, 4, giz); t.ret(X + 70, y + 23, 3, 1, giz); t.ret(X + 57, y + 29, 15, 1, giz);
    for (const dx of [62, 66]) for (let k = 0; k < 5; k++) t.ponto(X + dx + (k & 1), y + 15 - k * 2, hex(P.flor));
    t.ret(X + 4, y + h + 1, 8, 2, hex("#F4F0E8")); t.ret(X + 14, y + h + 1, 5, 2, hex(P.flor));
});
enfeite("cv-prateleira", (t, X, Y, o) => {
    const w = o.w ?? 56, mad = C("#A9764A"), a = C(P.preto), b = C("#F4F0E8");
    for (const py of [Y + 18, Y + 34]) {
        t.ret(X, py, w, 3, mad[4]); t.ret(X, py, w, 1, mad[5]); t.ret(X, py + 2, w, 1, mad[1]); t.ret(X + 1, py + 3, w - 2, 2, [20, 12, 8, 70]);
        for (const dx of [4, w - 6]) { t.ret(X + dx, py + 3, 2, 5, a[3]); }
    }
    // em cima: xícaras penduradas e potes; embaixo: latas, planta e moedor antigo
    for (let k = 0; k < 4; k++) { const px = X + 4 + k * 8; t.ret(px, Y + 12, 6, 6, b[4]); t.ret(px, Y + 12, 6, 1, b[5]); t.ret(px, Y + 17, 6, 1, b[1]); t.ponto(px + 6, Y + 14, b[2]); t.ret(px + 1, Y + 14, 4, 1, hex(["#C24A3F", "#3F6FA8", "#C9A14E", "#2F6E6C"][k])); }
    for (const [dx, c] of [[38, "#8A5A3A"], [46, "#C9A14E"]]) { if (dx + 7 > w) continue; t.ret(X + dx, Y + 8, 7, 10, [220, 232, 236, 255]); t.ret(X + dx + 1, Y + 11, 5, 7, hex(c)); t.ret(X + dx, Y + 6, 7, 3, mad[2]); t.ponto(X + dx + 1, Y + 9, [255, 255, 255, 255]); }
    for (const [dx, c] of [[3, "#7E3540"], [11, "#2F6E6C"], [19, "#C9A14E"]]) { t.ret(X + dx, Y + 25, 7, 9, hex(c)); t.ret(X + dx, Y + 25, 7, 1, [255, 255, 255, 120]); t.ret(X + dx + 1, Y + 28, 5, 3, hex("#F1E7D2")); }
    cilindro(t, X + 30, Y + 28, 7, 6, P.terracota, { boca: false }); folhagem(t, X + 33, Y + 25, 5, "#5FA36A", 3, 5);
    for (let k = 0; k < 9; k++) { t.ponto(X + 30 + (k & 1), Y + 30 + k, C("#4F9A5E")[k % 3 + 2]); }
    if (w >= 52) { t.ret(X + 42, Y + 27, 9, 7, mad[2]); t.ret(X + 42, Y + 27, 9, 1, mad[5]); t.ret(X + 44, Y + 23, 5, 4, a[4]); t.ret(X + 46, Y + 20, 1, 3, a[5]); t.ret(X + 46, Y + 20, 4, 1, a[5]); t.ponto(X + 46, Y + 31, hex(P.ouro)); }
});

/* ==================== OS JOGOS ==================== */
/* mesa de sinuca: madeira escura, feltro verde, bolas arrumadas e o taco na beirada */
movel("jogos-sinuca", { w: 3, h: 2, alt: 6, margem: 6 }, (t, x, y) => {
    const mad = C(P.mogno), f = C("#2F7A52"), lat = C(P.ouro);
    // pés torneados
    for (const px of [x + 5, x + 83]) { t.ret(px, y + 50, 8, 12, mad[1]); t.ret(px, y + 50, 2, 12, mad[3]); t.ret(px - 1, y + 60, 10, 2, mad[0]); }
    // corpo: a saia de frente
    t.ret(x + 2, y + 42, 92, 12, mad[2]); t.ret(x + 2, y + 42, 92, 1, mad[3]); t.ret(x + 2, y + 53, 92, 1, mad[0]);
    for (const px of [x + 22, x + 48, x + 74]) { t.ret(px - 6, y + 45, 12, 6, mad[1]); t.ret(px - 5, y + 46, 10, 4, mad[3]); }
    // a tabela (o quadro de madeira) e o feltro
    rr(t, x + 1, y - 4, 94, 47, mad[4]); t.ret(x + 2, y - 4, 92, 1, mad[5]); t.ret(x + 1, y - 3, 1, 45, mad[5]); t.ret(x + 94, y - 3, 1, 45, mad[2]); t.ret(x + 2, y + 42, 92, 1, mad[1]);
    t.ret(x + 6, y + 1, 84, 37, f[1]);
    for (let j = 0; j < 33; j++) for (let i = 0; i < 80; i++) { const n = h2(x + i, y + j, 581); t.ponto(x + 8 + i, y + 3 + j, f[n < .08 ? 2 : n > .93 ? 4 : 3]); }
    t.ret(x + 8, y + 3, 80, 2, f[2]); t.ret(x + 8, y + 3, 2, 33, f[2]);
    // marcas de madrepérola e caçapas
    for (const px of [20, 34, 62, 76]) { t.ponto(x + px, y - 2, hex("#F4F0E8")); t.ponto(x + px, y + 40, hex("#F4F0E8")); }
    for (const py of [10, 28]) { t.ponto(x + 3, y + py, hex("#F4F0E8")); t.ponto(x + 92, y + py, hex("#F4F0E8")); }
    for (const [px, py] of [[7, 2], [48, 1], [89, 2], [7, 37], [48, 38], [89, 37]]) { t.disco(x + px, y + py, 3.6, C(P.preto)[2]); t.disco(x + px, y + py + .5, 2.4, C(P.preto)[0]); t.ponto(x + px - 2, y + py - 2, lat[4]); }
    // o triângulo de bolas e a branca
    const cores = ["#F4D35E", "#3F6FA8", "#C24A3F", "#6A4A8A", "#E08B45", "#3F7B55", "#7A2E38", "#17130F", "#F4D35E", "#3F6FA8"];
    let n = 0;
    for (let col = 0; col < 4; col++) for (let k = 0; k <= col; k++) { const bx = x + 60 + col * 5, by = y + 20 - col * 2.5 + k * 5; t.disco(bx, by + 1, 2.4, f[1]); t.disco(bx, by, 2.4, hex(cores[n++ % cores.length])); t.ponto(bx - 1, by - 1, [255, 255, 255, 230]); }
    t.disco(x + 26, y + 21, 2.4, f[1]); t.disco(x + 26, y + 20, 2.4, hex("#F7F3EA")); t.ponto(x + 25, y + 19, [255, 255, 255, 255]);
    // o taco apoiado e o giz
    t.linha(x + 10, y + 34, x + 46, y + 28, hex("#E3C58F")); t.linha(x + 10, y + 35, x + 46, y + 29, hex("#B98A58")); t.linha(x + 10, y + 34, x + 17, y + 33, hex("#3A2618")); t.ponto(x + 47, y + 28, hex("#7FB7E6"));
    t.ret(x + 80, y - 3, 3, 3, hex("#3F6FA8")); t.ponto(x + 81, y - 2, hex("#9CC3EE"));
});
/* mesa de pingue-pongue */
movel("jogos-pingue-pongue", { w: 3, h: 2, alt: 8, margem: 6 }, (t, x, y) => {
    const az = C("#2F6199"), a = C(P.grafite), br = hex("#F4F0E8");
    // cavaletes e rodízios
    for (const px of [x + 12, x + 78]) { t.ret(px, y + 40, 3, 20, a[2]); t.ret(px, y + 40, 1, 20, a[4]); t.ret(px - 4, y + 58, 11, 3, a[1]); t.disco(px - 3, y + 61, 1.6, a[0]); t.disco(px + 6, y + 61, 1.6, a[0]); }
    t.ret(x + 14, y + 50, 66, 2, a[2]);
    // tampo
    t.ret(x + 2, y - 2, 92, 40, az[3]);
    for (let j = 0; j < 40; j++) for (let i = 0; i < 92; i++) if (h2(x + i, y + j, 591) < .06) t.ponto(x + 2 + i, y - 2 + j, az[4]);
    t.ret(x + 2, y - 2, 92, 1, br); t.ret(x + 2, y + 37, 92, 1, br); t.ret(x + 2, y - 2, 1, 40, br); t.ret(x + 93, y - 2, 1, 40, br); t.ret(x + 3, y + 17, 90, 1, br);
    t.ret(x + 2, y + 38, 92, 4, az[1]); t.ret(x + 2, y + 38, 92, 1, az[2]); t.ret(x + 2, y + 41, 92, 1, az[0]);
    // rede com suportes
    t.ret(x + 46, y - 8, 3, 48, C(P.preto)[2]);
    for (let j = 0; j < 44; j++) t.ponto(x + 47, y - 6 + j, j % 2 ? [255, 255, 255, 220] : [200, 200, 200, 255]);
    t.ret(x + 46, y - 8, 3, 1, br); t.ret(x + 45, y - 9, 5, 3, a[3]); t.ret(x + 45, y + 37, 5, 5, a[3]);
    // raquetes e bolinha
    for (const [px, py, c] of [[16, 26, "#C24A3F"], [72, 6, "#1E1C1A"]]) { t.elipse(x + px, y + py, 5, 4, hex("#3A2618")); t.elipse(x + px, y + py - 1, 5, 4, hex(c)); t.ponto(x + px - 2, y + py - 3, [255, 255, 255, 110]); t.ret(x + px + 4, y + py + 1, 5, 2, hex("#D9B98A")); t.ret(x + px + 4, y + py + 2, 5, 1, hex("#9A6E46")); }
    t.disco(x + 30, y + 9, 1.8, hex("#F3A64A")); t.ponto(x + 29, y + 8, [255, 255, 255, 255]); t.elipse(x + 31, y + 12, 2, 1, az[1]);
});
/* pebolim */
movel("jogos-pebolim", { w: 2, h: 1, alt: 16, margem: 6 }, (t, x, y) => {
    const mad = C("#8A5A3A"), f = C("#3F8A55"), a = C(P.aco);
    for (const px of [x + 6, x + 52]) { t.ret(px, y + 18, 6, 11, mad[1]); t.ret(px, y + 18, 2, 11, mad[3]); }
    t.ret(x + 3, y + 10, 58, 12, mad[2]); t.ret(x + 3, y + 10, 58, 1, mad[3]); t.ret(x + 3, y + 21, 58, 1, mad[0]);
    t.ret(x + 24, y + 13, 16, 6, C(P.carvao)[3]); t.ret(x + 30, y + 14, 1, 4, hex(P.ouro)); t.ret(x + 33, y + 14, 1, 4, hex(P.ouro)); t.ret(x + 27, y + 15, 2, 2, hex("#C24A3F")); t.ret(x + 35, y + 15, 2, 2, hex("#3F6FA8"));
    rr(t, x + 2, y - 12, 60, 23, mad[4]); t.ret(x + 3, y - 12, 58, 1, mad[5]); t.ret(x + 2, y - 11, 1, 21, mad[5]); t.ret(x + 61, y - 11, 1, 21, mad[2]);
    t.ret(x + 6, y - 8, 52, 15, f[3]); t.ret(x + 6, y - 8, 52, 1, f[1]); t.ret(x + 6, y - 8, 1, 15, f[1]);
    t.ret(x + 31, y - 8, 1, 15, [255, 255, 255, 170]); t.disco(x + 31.5, y - .5, 4, [255, 255, 255, 60]);
    t.ret(x + 6, y - 4, 2, 7, [255, 255, 255, 170]); t.ret(x + 56, y - 4, 2, 7, [255, 255, 255, 170]);
    // as barras atravessam a mesa (saem em cima e embaixo) com os bonecos
    [[10, 1, "v"], [17, 2, "v"], [24, 3, "a"], [31, 5, "v"], [38, 5, "a"], [45, 3, "v"], [52, 2, "a"], [57, 1, "a"]].forEach(([dx, n, lado], k) => {
        const c = lado === "v" ? "#C24A3F" : "#3F6FA8", cima = k % 2 === 0;
        t.ret(x + dx, y - 16, 1, 30, a[4]); t.ret(x + dx + 1, y - 14, 1, 26, a[1]);
        t.ret(x + dx - 1, cima ? y - 19 : y + 12, 3, 5, C(P.preto)[3]);
        for (let b = 0; b < n; b++) { const by = y - 7 + Math.round((b + .5) * 14 / n) - 1 + (k % 3 === 0 ? 1 : 0); t.ret(x + dx - 1, by, 3, 3, hex(c)); t.ponto(x + dx - 1, by, [255, 255, 255, 150]); }
    });
    t.disco(x + 28, y + 2, 1.5, hex("#F7F3EA"));
});
/* fliperama: gabinete com letreiro aceso e jogo na tela */
movel("jogos-fliperama", { alt: 46, margem: 4, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, tipo = o.jogo ?? 0, cor = [P.roxo, "#2F6E6C", "#7E3540"][tipo % 3], r = C(cor), p = C(P.preto), lat = C(P.ouro);
    // laterais e corpo
    t.ret(x + 3, y - 44, 26, 72, r[2]); t.ret(x + 3, y - 44, 3, 72, r[4]); t.ret(x + 26, y - 44, 3, 72, r[1]);
    // letreiro
    t.ret(x + 5, y - 43, 22, 8, p[2]); t.ret(x + 6, y - 42, 20, 6, hex(q % 2 ? "#F3D98A" : "#F7E7B0"));
    escrever(t, x + 8, y - 42, ["JOGO", "PLAY", "GOL!"][tipo % 3].slice(0, 3), hex(cor));
    // tela
    t.ret(x + 5, y - 33, 22, 20, p[2]); t.ret(x + 6, y - 32, 20, 18, hex("#101820"));
    if (tipo % 3 === 0) { // invasores
        for (let l = 0; l < 3; l++) for (let k = 0; k < 4; k++) { const ix = x + 8 + k * 4 + ((q + l) % 2), iy = y - 30 + l * 3 + (q >> 1); t.ret(ix, iy, 3, 2, hex(["#7BE38B", "#F36FA8", "#7FD0F5"][l])); }
        t.ret(x + 13 + (q % 3) * 2, y - 17, 4, 2, hex("#F3D98A")); t.ponto(x + 15 + (q % 3) * 2, y - 20 - q, hex("#FFFFFF"));
    } else if (tipo % 3 === 1) { // corrida
        t.ret(x + 6, y - 24, 20, 10, hex("#3A3D42")); poligono(t, [[x + 14, y - 32], [x + 18, y - 32], [x + 26, y - 14], [x + 6, y - 14]], hex("#55585E"));
        for (let k = 0; k < 4; k++) { const py = y - 30 + ((k * 5 + q * 2) % 16); t.ret(x + 16, py, 1, 2, hex("#F4F0E8")); }
        t.ret(x + 6, y - 32, 20, 4, hex("#7FB7E6")); t.ret(x + 12 + (q % 2) * 2, y - 19, 5, 4, hex("#C24A3F")); t.ret(x + 13 + (q % 2) * 2, y - 18, 3, 1, hex("#7FD0F5"));
    } else { // pingue-pongue
        t.ret(x + 15, y - 32, 1, 18, [255, 255, 255, 90]); t.ret(x + 7, y - 27 + q, 1, 5, hex("#F4F0E8")); t.ret(x + 24, y - 24 - q, 1, 5, hex("#F4F0E8")); t.ret(x + 10 + q * 4, y - 22 + ((q * 3) % 5) - 2, 2, 2, hex("#7BE38B"));
        t.ret(x + 11, y - 31, 2, 3, hex("#F3D98A")); t.ret(x + 19, y - 31, 2, 3, hex("#F3D98A"));
    }
    t.linha(x + 7, y - 16, x + 12, y - 31, [255, 255, 255, 46]);
    // painel de controle inclinado
    t.ret(x + 3, y - 12, 26, 9, p[3]); t.ret(x + 3, y - 12, 26, 1, p[5]); t.ret(x + 3, y - 4, 26, 2, r[1]);
    t.ret(x + 9, y - 11, 1, 4, C(P.aco)[4]); t.disco(x + 9.5, y - 11.5, 1.8, hex("#C24A3F")); t.ponto(x + 9, y - 12, [255, 255, 255, 200]);
    for (const [dx, c] of [[15, "#F4D35E"], [19, "#7BE38B"], [23, "#7FD0F5"]]) { t.ret(x + dx, y - 9, 3, 2, hex(c)); t.ponto(x + dx, y - 9, [255, 255, 255, 200]); }
    // frente: arte lateral, moedeiro
    t.ret(x + 6, y - 2, 20, 26, r[3]); t.ret(x + 6, y - 2, 20, 1, r[4]);
    poligono(t, [[x + 8, y + 2], [x + 24, y + 2], [x + 16, y + 12]], lat[3]); t.ret(x + 11, y + 4, 10, 1, lat[5]);
    t.ret(x + 11, y + 15, 4, 6, p[2]); t.ret(x + 17, y + 15, 4, 6, p[2]); t.ret(x + 12, y + 16, 2, 1, hex(q % 2 ? "#C24A3F" : "#F36FA8")); t.ret(x + 18, y + 16, 2, 1, hex("#C24A3F"));
    t.ret(x + 3, y + 25, 26, 3, p[2]);
});
/* painel de TV: ripado de madeira, TV grande com o jogo e rack com o videogame */
movel("jogos-painel-tv", { w: 3, h: 1, alt: 54, margem: 4, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, W = 96, mad = C("#8A5A3A"), p = C(P.preto), a = C(P.grafite);
    // o painel ripado
    for (let i = 0; i < W - 4; i++) { const m = i % 5; t.ret(x + 2 + i, y - 52, 1, 62, mad[m === 4 ? 0 : m === 0 ? 5 : m === 3 ? 2 : 3]); }
    t.ret(x + 2, y - 52, W - 4, 2, mad[5]); t.ret(x + W - 3, y - 52, 1, 62, mad[1]);
    // a TV
    t.ret(x + 12, y - 46, 72, 40, p[2]); t.ret(x + 13, y - 45, 70, 38, hex("#162636"));
    // jogo de futebol: gramado, linhas, jogadores que se mexem
    t.ret(x + 13, y - 45, 70, 38, hex("#2F7A4B"));
    for (let i = 0; i < 70; i += 10) t.ret(x + 13 + i, y - 45, 5, 38, hex("#35854F"));
    t.ret(x + 47, y - 45, 1, 38, [255, 255, 255, 190]); t.disco(x + 47.5, y - 26, 7, [255, 255, 255, 190]); t.disco(x + 47.5, y - 26, 6, hex("#35854F")); t.ret(x + 47, y - 45, 1, 38, [255, 255, 255, 190]);
    t.ret(x + 13, y - 35, 8, 1, [255, 255, 255, 190]); t.ret(x + 20, y - 35, 1, 18, [255, 255, 255, 190]); t.ret(x + 13, y - 18, 8, 1, [255, 255, 255, 190]);
    t.ret(x + 75, y - 35, 8, 1, [255, 255, 255, 190]); t.ret(x + 75, y - 35, 1, 18, [255, 255, 255, 190]); t.ret(x + 75, y - 18, 8, 1, [255, 255, 255, 190]);
    [[22, 8, 0], [30, 24, 0], [40, 14, 0], [54, 20, 1], [62, 9, 1], [70, 26, 1], [44, 30, 0], [58, 31, 1]].forEach(([jx, jy, tm], k) => { const dx = ((q + k) % 4 < 2 ? 0 : 1) * (k % 2 ? 1 : -1), dy = (q + k) % 2; t.ret(x + 13 + jx + dx, y - 45 + jy + dy, 2, 3, hex(tm ? "#C24A3F" : "#F4D35E")); t.ponto(x + 13 + jx + dx, y - 46 + jy + dy, hex("#E8C39E")); });
    t.ret(x + 49 + q * 3, y - 28 + (q % 2) * 2, 2, 2, hex("#FFFFFF"));
    // placar
    t.ret(x + 15, y - 44, 22, 5, [10, 14, 20, 200]); t.ret(x + 16, y - 43, 3, 3, hex("#F4D35E")); t.ret(x + 33, y - 43, 3, 3, hex("#C24A3F")); t.ret(x + 22, y - 43, 2, 3, hex("#FFFFFF")); t.ret(x + 28, y - 43, 2, 3, hex("#FFFFFF")); t.ponto(x + 26, y - 42, hex("#FFFFFF"));
    for (let j = 0; j < 30; j++) { const i = Math.round(6 + (30 - j) * .5); t.ponto(x + 13 + i, y - 44 + j, [255, 255, 255, 34]); t.ponto(x + 14 + i, y - 44 + j, [255, 255, 255, 20]); }
    t.ret(x + 44, y - 7, 8, 1, hex(P.led));
    // o rack baixo: console, controles, caixas de som
    caixa3(t, x + 2, y - 2, W - 4, 9, 22, P.carvao);
    t.ret(x + 6, y + 10, 26, 14, p[1]); t.ret(x + 34, y + 10, 28, 14, p[1]); t.ret(x + 64, y + 10, 26, 14, p[1]);
    for (let j = 0; j < 12; j += 2) { t.ret(x + 8, y + 11 + j, 22, 1, a[2]); t.ret(x + 66, y + 11 + j, 22, 1, a[2]); }
    t.ret(x + 38, y + 14, 20, 6, hex("#EDEFF2")); t.ret(x + 38, y + 14, 20, 1, hex("#FFFFFF")); t.ret(x + 38, y + 19, 20, 1, a[3]); t.ponto(x + 55, y + 16, hex("#7FD0F5")); t.ret(x + 41, y + 16, 8, 1, a[2]);
    // em cima do rack: controles e a caixa do jogo
    for (const [dx, c] of [[10, "#EDEFF2"], [24, "#3A3D42"]]) { rr(t, x + dx, y + 1, 10, 5, hex(c)); t.ponto(x + dx + 2, y + 3, hex("#C24A3F")); t.ponto(x + dx + 7, y + 2, hex("#7FD0F5")); t.ponto(x + dx + 7, y + 4, hex("#7BE38B")); }
    t.ret(x + 70, y, 14, 6, hex("#3F6FA8")); t.ret(x + 70, y, 14, 1, hex("#9CC3EE")); t.ret(x + 72, y + 2, 6, 2, hex("#F3D98A"));
});
/* mesa de xadrez */
movel("jogos-xadrez", { alt: 8, margem: 4 }, (t, x, y) => {
    const mad = C(P.nogueira), a = C(P.preto);
    t.ret(x + 14, y + 14, 4, 12, mad[1]); t.ret(x + 9, y + 25, 14, 3, mad[0]); t.ret(x + 9, y + 25, 14, 1, mad[2]);
    t.ret(x + 3, y - 4, 26, 18, mad[4]); t.ret(x + 3, y - 4, 26, 1, mad[5]); t.ret(x + 3, y + 14, 26, 3, mad[1]); t.ret(x + 3, y + 16, 26, 1, mad[0]);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) t.ret(x + 4 + i * 3, y - 3 + j * 2, 3, 2, hex((i + j) & 1 ? "#6B4A2E" : "#EFE3C8"));
    for (const [i, j, c] of [[0, 0, "#17130F"], [2, 0, "#17130F"], [4, 1, "#17130F"], [6, 0, "#17130F"], [3, 2, "#17130F"], [1, 6, "#F7F3EA"], [3, 5, "#F7F3EA"], [5, 7, "#F7F3EA"], [6, 5, "#F7F3EA"], [4, 4, "#F7F3EA"]]) { t.ret(x + 5 + i * 3, y - 5 + j * 2, 1, 3, hex(c)); t.ponto(x + 5 + i * 3, y - 6 + j * 2, hex(c)); }
    t.ret(x + 3, y - 4, 1, 18, a[4]); t.ret(x + 28, y - 4, 1, 18, a[4]);
});
/* alvo de dardos num armário de madeira com portas abertas */
movel("jogos-dardos", { alt: 48, margem: 8 }, (t, x, y) => {
    const mad = C("#8A5A3A"), p = C(P.preto);
    // pedestal
    t.ret(x + 13, y - 6, 6, 30, mad[2]); t.ret(x + 13, y - 6, 2, 30, mad[4]); t.ret(x + 7, y + 22, 18, 5, mad[1]); t.ret(x + 7, y + 22, 18, 1, mad[3]);
    // armário e portas abertas (com o placar a giz)
    t.ret(x + 2, y - 46, 28, 40, mad[3]); t.ret(x + 2, y - 46, 28, 1, mad[5]); t.ret(x + 2, y - 7, 28, 1, mad[0]);
    for (const [px, lado] of [[x - 7, 0], [x + 30, 1]]) { t.ret(px, y - 44, 9, 36, mad[2]); t.ret(px + 1, y - 43, 7, 34, hex("#26302C")); for (let k = 0; k < 5; k++) t.ret(px + 2, y - 40 + k * 6, 3 + (k * 2 + lado) % 3, 1, hex("#F4F0E8")); t.ret(px + (lado ? 0 : 8), y - 44, 1, 36, mad[lado ? 1 : 5]); }
    t.ret(x + 3, y - 45, 26, 38, C("#2A4A3A")[2]);
    // o alvo
    const cx = x + 16, cy = y - 26;
    t.disco(cx, cy, 12, p[2]);
    for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) {
        const d = Math.hypot(i + .5, j + .5); if (d > 10.5) continue;
        const fatia = Math.floor((Math.atan2(j, i) + Math.PI) / (Math.PI * 2) * 20) & 1;
        let c = fatia ? "#1E1C1A" : "#EFE3C8";
        if ((d > 9 && d <= 10.5) || (d > 5 && d <= 6.2)) c = fatia ? "#C24A3F" : "#3F7B55";
        if (d <= 2.6) c = "#3F7B55"; if (d <= 1.3) c = "#C24A3F";
        t.ponto(cx + i, cy + j, hex(c));
    }
    // dardos cravados
    for (const [dx, dy, c] of [[-2, -1, "#F4D35E"], [4, 3, "#7FB7E6"], [-6, 5, "#F36FA8"]]) { t.linha(cx + dx, cy + dy, cx + dx + 4, cy + dy - 4, C(P.aco)[5]); t.ret(cx + dx + 4, cy + dy - 6, 2, 2, hex(c)); }
});
/* estante de jogos de tabuleiro */
movel("jogos-estante", { w: 2, h: 1, alt: 44, margem: 4 }, (t, x, y) => {
    const mad = C(P.nogueira);
    t.ret(x + 2, y - 42, 60, 70, mad[2]); t.ret(x + 2, y - 42, 60, 2, mad[5]); t.ret(x + 2, y - 42, 2, 70, mad[4]); t.ret(x + 60, y - 42, 2, 70, mad[0]); t.ret(x + 4, y - 40, 56, 66, mad[0]);
    const cores = ["#C24A3F", "#3F6FA8", "#D9A93A", "#3F7B55", "#6A4A8A", "#E08B45", "#2F6E6C", "#EFE3C8", "#7E3540"];
    for (let pr = 0; pr < 4; pr++) {
        const py = y - 39 + pr * 17;
        t.ret(x + 4, py + 14, 56, 2, mad[3]); t.ret(x + 4, py + 14, 56, 1, mad[5]);
        if (pr === 1) { // caixas deitadas, empilhadas, e um troféu
            for (let k = 0; k < 4; k++) { const c = hex(cores[(k * 2 + 1) % 9]); t.ret(x + 6 + (k % 2), py + 11 - k * 3, 22, 3, c); t.ret(x + 6 + (k % 2), py + 11 - k * 3, 22, 1, [255, 255, 255, 80]); t.ret(x + 10, py + 12 - k * 3, 8, 1, hex("#F4F0E8")); }
            const o = C(P.ouro); t.ret(x + 38, py + 3, 8, 6, o[3]); t.ret(x + 38, py + 3, 2, 6, o[5]); t.ret(x + 36, py + 4, 2, 3, o[2]); t.ret(x + 46, py + 4, 2, 3, o[2]); t.ret(x + 41, py + 9, 2, 3, o[2]); t.ret(x + 38, py + 12, 8, 2, mad[1]);
            t.ret(x + 50, py + 6, 7, 8, hex("#EFE3C8")); t.ret(x + 51, py + 7, 2, 2, hex("#17130F")); t.ret(x + 54, py + 10, 2, 2, hex("#17130F"));
        } else {
            let px = x + 5;
            for (let k = 0; px < x + 57; k++) { const w = 4 + Math.floor(h2(k, pr, 601) * 5), alt = 10 + Math.floor(h2(k, pr, 602) * 4), c = hex(cores[(k * 4 + pr * 2) % 9]); if (px + w > x + 59) break; t.ret(px, py + 14 - alt, w, alt, c); t.ret(px, py + 14 - alt, 1, alt, [255, 255, 255, 70]); t.ret(px + w - 1, py + 14 - alt, 1, alt, [0, 0, 0, 60]); t.ret(px + 1, py + 17 - alt, w - 2, 2, hex("#F4F0E8")); t.ret(px + 1, py + 10, w - 2, 1, [0, 0, 0, 50]); px += w; }
        }
    }
});
/* frigobar com latinhas em cima */
movel("jogos-frigobar", { alt: 16, margem: 4 }, (t, x, y) => {
    const r = C("#C24A3F"), a = C(P.aco);
    t.ret(x + 4, y - 6, 24, 34, r[3]); t.ret(x + 4, y - 6, 2, 34, r[5]); t.ret(x + 25, y - 6, 3, 34, r[1]); t.ret(x + 4, y - 6, 24, 2, r[5]); t.ret(x + 4, y + 26, 24, 2, r[0]);
    t.ret(x + 4, y + 4, 24, 1, r[1]); t.ret(x + 22, y - 2, 2, 5, a[5]); t.ret(x + 22, y + 8, 2, 10, a[5]);
    // adesivos
    t.disco(x + 12, y + 14, 3, hex("#F4D35E")); t.ret(x + 8, y + 20, 7, 4, hex("#F4F0E8")); t.ret(x + 9, y + 21, 5, 1, hex("#3F6FA8")); emblema(t, x + 8, y - 4, 6, P.ouroClaro);
    for (const [dx, c] of [[6, "#3F6FA8"], [11, "#7BE38B"], [16, "#F4D35E"]]) { t.ret(x + dx, y - 13, 4, 7, hex(c)); t.ret(x + dx, y - 13, 4, 1, a[5]); t.ponto(x + dx, y - 11, [255, 255, 255, 200]); }
});
/* lousa de placar no cavalete */
movel("jogos-placar", { alt: 34, margem: 4 }, (t, x, y) => {
    const mad = C("#B98A58"), giz = hex("#F4F0E8");
    t.linha(x + 7, y - 30, x + 3, y + 27, mad[2]); t.linha(x + 8, y - 30, x + 4, y + 27, mad[4]); t.linha(x + 24, y - 30, x + 28, y + 27, mad[1]); t.linha(x + 23, y - 30, x + 27, y + 27, mad[3]);
    t.ret(x + 4, y - 32, 24, 34, mad[3]); t.ret(x + 4, y - 32, 24, 1, mad[5]); t.ret(x + 4, y + 1, 24, 1, mad[0]);
    t.ret(x + 6, y - 30, 20, 30, hex("#26302C"));
    escrever(t, x + 8, y - 28, "A", giz); escrever(t, x + 19, y - 28, "B", giz); t.ret(x + 15, y - 29, 1, 28, giz); t.ret(x + 7, y - 19, 18, 1, giz);
    for (let k = 0; k < 4; k++) t.ret(x + 8 + k * 2, y - 16, 1, 6, giz); t.linha(x + 7, y - 11, x + 14, y - 16, giz);
    for (let k = 0; k < 3; k++) t.ret(x + 18 + k * 2, y - 16, 1, 6, giz);
    for (let k = 0; k < 2; k++) t.ret(x + 8 + k * 2, y - 8, 1, 6, hex(P.florAmarela));
    t.ret(x + 3, y + 2, 26, 3, mad[2]); t.ret(x + 8, y + 1, 5, 2, giz); t.ret(x + 16, y + 1, 4, 2, hex(P.flor));
});
/* taqueira: os tacos em pé num suporte */
movel("jogos-taqueira", { alt: 44, margem: 4 }, (t, x, y) => {
    const mad = C(P.mogno);
    t.ret(x + 5, y - 40, 22, 4, mad[3]); t.ret(x + 5, y - 40, 22, 1, mad[5]); t.ret(x + 5, y - 37, 22, 1, mad[1]);
    t.ret(x + 4, y - 42, 3, 68, mad[2]); t.ret(x + 25, y - 42, 3, 68, mad[1]); t.ret(x + 4, y - 42, 1, 68, mad[4]);
    t.ret(x + 4, y + 16, 24, 10, mad[2]); t.ret(x + 4, y + 16, 24, 1, mad[4]); t.ret(x + 4, y + 25, 24, 2, mad[0]);
    for (const [dx, c] of [[9, "#E3C58F"], [13, "#D9B98A"], [17, "#E3C58F"], [21, "#C9A26E"]]) { t.ret(x + dx, y - 44, 1, 62, hex(c)); t.ret(x + dx + 1, y - 30, 1, 48, hex("#9A6E46")); t.ret(x + dx, y - 2, 2, 20, hex("#3A2618")); t.ponto(x + dx, y - 45, hex("#7FB7E6")); }
    // triângulo pendurado
    poligono(t, [[x + 16, y + 2], [x + 23, y + 13], [x + 9, y + 13]], hex("#C9A14E")); poligono(t, [[x + 16, y + 5], [x + 20, y + 12], [x + 12, y + 12]], mad[2]);
});

/* ==================== O TERRAÇO ==================== */
/* mesa de madeira com guarda-sol: a copa passa por cima de quem anda */
movel("deck-mesa-guarda-sol", { alt: 70, margem: 36 }, (t, x, y) => {
    const mad = C("#A67C52"), a = C(P.grafite);
    // a sombra da copa no deck
    t.elipse(x + 22, y + 22, 34, 15, [30, 18, 40, 40]);
    // base de concreto e o tampo redondo
    t.elipse(x + 16, y + 26, 8, 3, a[1]); t.ret(x + 15, y + 12, 3, 13, a[3]);
    t.elipse(x + 16, y + 11, 14, 10, mad[1]); t.elipse(x + 16, y + 8, 14, 10, mad[4]);
    for (let i = -12; i <= 12; i += 4) t.ret(x + 16 + i, y + 8 - Math.round(Math.sqrt(Math.max(0, 1 - (i / 14) ** 2)) * 9), 1, Math.round(Math.sqrt(Math.max(0, 1 - (i / 14) ** 2)) * 18), mad[2]);
    t.elipse(x + 14, y + 6, 8, 4, [255, 255, 255, 26]);
    // jarra de suco e copos
    cilindro(t, x + 6, y, 6, 8, "#DCE8EC", { boca: false }); t.ret(x + 7, y + 3, 4, 5, hex("#F3A64A")); t.ponto(x + 12, y + 3, [255, 255, 255, 200]);
    for (const [dx, dy] of [[19, 10], [22, 3]]) { t.ret(x + dx, y + dy, 3, 4, [220, 235, 240, 255]); t.ret(x + dx, y + dy + 2, 3, 2, hex("#F3A64A")); }
}, (t, x, y) => {
    // o mastro e a copa (sempre por cima)
    const a = C(P.aco), l1 = C("#F1E7D2"), l2 = C("#7E3540"), cx = x + 16, cy = y - 40;
    t.ret(x + 15, y - 40, 2, 48, a[3]); t.ret(x + 15, y - 40, 1, 48, a[5]);
    for (let j = -24; j <= 24; j++) for (let i = -44; i <= 44; i++) {
        const d = (i / 43) ** 2 + (j / 23) ** 2; if (d > 1) continue;
        const gomo = Math.floor((Math.atan2(j / 23, i / 43) + Math.PI + Math.PI / 8) / (Math.PI / 4)) & 7, r = gomo & 1 ? l2 : l1;
        const borda = Math.abs(((Math.atan2(j / 23, i / 43) + Math.PI + Math.PI / 8) / (Math.PI / 4)) % 1 - .0) < .06;
        let k = 3 + (i + j * 1.6 < -14 ? 1 : i + j * 1.6 > 26 ? -1 : 0);
        if (d > .9) k--; if (borda) k = Math.max(0, k - 2);
        t.ponto(cx + i, cy + j, r[limita(k, 0, 5)]);
    }
    // babado e ponteira
    for (let i = -42; i <= 42; i++) { const py = cy + Math.round(Math.sqrt(Math.max(0, 1 - (i / 43) ** 2)) * 23); if (((i + 44) >> 2) & 1) t.ret(cx + i, py, 1, 3, l1[2]); else t.ret(cx + i, py, 1, 2, l2[1]); }
    t.disco(cx, cy, 2.5, C(P.ouro)[4]); t.ponto(cx - 1, cy - 1, C(P.ouro)[5]);
});
/* espreguiçadeira de madeira com colchonete e toalha */
movel("deck-espreguicadeira", { w: 1, h: 2, mascara: "..", alt: 6, margem: 4 }, (t, x, y, o) => {
    const mad = C("#A67C52"), col = C(o.cor ?? "#EFE3C8"), toa = C(o.toalha ?? "#2F6E6C");
    for (const [px, py] of [[4, 54], [25, 54], [4, 20], [25, 20]]) t.ret(x + px, y + py, 3, 8, mad[1]);
    // encosto inclinado (no norte) e o leito
    t.ret(x + 3, y - 4, 26, 22, mad[3]); t.ret(x + 3, y - 4, 26, 2, mad[5]); t.ret(x + 3, y + 17, 26, 2, mad[1]);
    t.ret(x + 3, y + 19, 26, 38, mad[4]); for (let j = 21; j < 56; j += 4) t.ret(x + 3, y + j, 26, 1, mad[2]); t.ret(x + 3, y + 56, 26, 3, mad[1]); t.ret(x + 3, y + 58, 26, 1, mad[0]);
    t.ret(x + 3, y - 3, 1, 59, mad[5]); t.ret(x + 28, y - 3, 1, 59, mad[2]);
    // colchonete
    rr(t, x + 6, y - 2, 20, 19, col[3]); t.ret(x + 7, y - 2, 18, 1, col[5]); t.ret(x + 7, y + 16, 18, 1, col[1]);
    rr(t, x + 6, y + 19, 20, 35, col[4]); t.ret(x + 7, y + 19, 18, 1, col[5]); t.ret(x + 7, y + 53, 18, 1, col[2]); t.ret(x + 7, y + 36, 18, 1, col[2]);
    // travesseiro e toalha dobrada no pé
    rr(t, x + 9, y, 14, 6, col[5]); t.ret(x + 10, y + 5, 12, 1, col[2]);
    t.ret(x + 7, y + 44, 18, 9, toa[3]); t.ret(x + 7, y + 44, 18, 1, toa[5]); t.ret(x + 7, y + 48, 18, 1, toa[1]); for (let i = 9; i < 24; i += 4) t.ret(x + i, y + 45, 1, 8, toa[4]);
});
/* mesinha baixa entre as espreguiçadeiras: suco, livro e óculos */
movel("deck-mesinha", { alt: 4, margem: 4 }, (t, x, y) => {
    const mad = C("#A67C52");
    for (const px of [x + 7, x + 22]) t.ret(px, y + 16, 3, 12, mad[1]);
    t.elipse(x + 16, y + 15, 12, 7, mad[1]); t.elipse(x + 16, y + 12, 12, 7, mad[4]);
    for (let i = -9; i <= 9; i += 4) t.ret(x + 16 + i, y + 7 + Math.abs(i) / 3, 1, 10 - Math.abs(i) / 2, mad[2]);
    t.ret(x + 8, y + 7, 4, 6, [220, 235, 240, 255]); t.ret(x + 8, y + 9, 4, 4, hex("#F3A64A")); t.ret(x + 11, y + 4, 1, 5, hex("#C24A3F")); t.disco(x + 9.5, y + 6.5, 1.5, hex("#F4D35E"));
    t.ret(x + 15, y + 10, 9, 6, hex("#2F6E6C")); t.ret(x + 15, y + 10, 9, 1, hex("#7FC3BF")); t.ret(x + 15, y + 15, 9, 1, hex("#F4F0E8")); t.ret(x + 17, y + 12, 5, 1, hex("#F3D98A"));
});
/* floreiras de madeira com lavanda, capim e flor */
function floreira(t, x, y, W, H, s) {
    const mad = C("#8E6A46"), ter = C("#5A3E2C");
    t.ret(x + 1, y + 6, W - 2, H - 8, mad[3]);
    for (let j = 6; j < H - 2; j += 6) t.ret(x + 1, y + j, W - 2, 1, mad[1]);
    t.ret(x + 1, y + 6, 1, H - 8, mad[5]); t.ret(x + W - 2, y + 6, 1, H - 8, mad[1]); t.ret(x + 1, y + H - 3, W - 2, 1, mad[0]);
    t.ret(x, y + 2, W, 5, mad[4]); t.ret(x, y + 2, W, 1, mad[5]); t.ret(x + 2, y + 3, W - 4, 3, ter[2]);
    const rnd = sorteio(700 + s), n = Math.round(W / 9);
    for (let k = 0; k < n; k++) {
        const cx = x + 6 + k * (W - 12) / Math.max(1, n - 1), tipo = (k + s) % 3;
        if (tipo === 0) { folhagem(t, cx, y - 2, 6, "#5E8F5A", s + k, 5); for (let f = 0; f < 5; f++) { const fx = cx - 5 + rnd() * 10, fy = y - 9 - rnd() * 6; t.ret(Math.round(fx), Math.round(fy), 1, 5, hex(P.lavanda)); t.ponto(Math.round(fx), Math.round(fy), hex("#C7B3EE")); } }
        else if (tipo === 1) { folhagem(t, cx, y - 3, 7, "#4F9A5E", s + k, 6); for (let f = 0; f < 4; f++) { const fx = cx - 5 + rnd() * 10, fy = y - 7 + rnd() * 6; t.disco(fx, fy, 1.6, hex([P.flor, P.florAmarela, "#FFFFFF"][f % 3])); } }
        else { for (let f = 0; f < 9; f++) { const an = -Math.PI / 2 + (f - 4) * .22, comp = 10 + rnd() * 6; t.linha(cx, y + 3, cx + Math.cos(an) * comp, y + 3 + Math.sin(an) * comp, C("#7FA35A")[f % 2 ? 4 : 2]); } }
    }
}
movel("deck-floreira", { w: 2, h: 1, alt: 16, margem: 6 }, (t, x, y, o) => floreira(t, x + 1, y + 2, 62, 28, o.s ?? 0));
movel("deck-floreira-v", { w: 1, h: 2, alt: 16, margem: 6 }, (t, x, y, o) => {
    // de lado: caixa estreita e comprida
    const mad = C("#8E6A46"), ter = C("#5A3E2C"), s = o.s ?? 0, rnd = sorteio(720 + s);
    t.ret(x + 6, y + 2, 20, 54, mad[4]); t.ret(x + 6, y + 2, 20, 1, mad[5]); t.ret(x + 6, y + 2, 1, 54, mad[5]); t.ret(x + 25, y + 3, 1, 53, mad[2]);
    t.ret(x + 6, y + 56, 20, 6, mad[2]); t.ret(x + 6, y + 56, 20, 1, mad[3]); t.ret(x + 6, y + 61, 20, 1, mad[0]);
    t.ret(x + 8, y + 4, 16, 50, ter[2]);
    for (let k = 0; k < 5; k++) { const cy = y + 9 + k * 10; folhagem(t, x + 16, cy, 7, k % 2 ? "#4F9A5E" : "#5E8F5A", s + k, 6); for (let f = 0; f < 3; f++) t.disco(x + 11 + rnd() * 10, cy - 3 + rnd() * 6, 1.5, hex([P.flor, P.florAmarela, "#FFFFFF", P.lavanda][(k + f) % 4])); }
});
/* forno de pizza a lenha: cúpula de tijolo, boca com fogo, chaminé e lenha embaixo */
movel("deck-forno", { w: 2, h: 1, alt: 54, margem: 6, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, tij = C(P.tijolo), ped = C(P.pedra), reb = C("#E3D9C6");
    // base de pedra com nicho de lenha
    t.ret(x + 2, y - 2, 60, 30, ped[3]); t.ret(x + 2, y - 2, 60, 1, ped[5]); t.ret(x + 2, y - 2, 2, 30, ped[4]); t.ret(x + 59, y - 2, 3, 30, ped[1]); t.ret(x + 2, y + 27, 60, 1, ped[0]);
    for (let j = 4; j < 28; j += 7) { t.ret(x + 2, y + j, 60, 1, ped[1]); for (let i = (j % 14 ? 8 : 16); i < 60; i += 16) t.ret(x + 2 + i, y + j - 6, 1, 6, ped[1]); }
    t.ret(x + 16, y + 8, 32, 20, C(P.preto)[2]); for (let i = 16; i < 48; i++) { const h = Math.round(4 * Math.sqrt(Math.max(0, 1 - ((i - 32) / 16) ** 2))); t.ret(x + i, y + 8 - h + 4, 1, h, C(P.preto)[2]); }
    for (const [dx, dy] of [[20, 22], [28, 22], [36, 22], [24, 16], [32, 16], [40, 21]]) { t.disco(x + dx + 2.5, y + dy + 2.5, 3, hex("#8A5A3A")); t.disco(x + dx + 2.5, y + dy + 2.5, 2, hex("#D9B98A")); t.ponto(x + dx + 2, y + dy + 2, hex("#8A5A3A")); }
    // tampo e cúpula rebocada
    t.ret(x, y - 8, 64, 7, ped[4]); t.ret(x, y - 8, 64, 1, ped[5]); t.ret(x, y - 2, 64, 1, ped[1]);
    for (let j = -34; j <= 0; j++) for (let i = -28; i <= 28; i++) { const d = (i / 28) ** 2 + (j / 34) ** 2; if (d > 1) continue; const l = -i * .02 - j * .014; let k = l > .55 ? 5 : l > .25 ? 4 : l > -.2 ? 3 : 2; if (d > .86) k--; if (h2(x + i, y + j, 611) < .05) k--; t.ponto(x + 32 + i, y - 8 + j, reb[limita(k, 0, 5)]); }
    // boca em arco de tijolos, com o fogo
    for (let j = -20; j <= 0; j++) for (let i = -15; i <= 15; i++) { const d = (i / 15) ** 2 + (j / 20) ** 2; if (d > 1) continue; if (d > .62) { const an = Math.floor((Math.atan2(j / 20, i / 15) + Math.PI) / Math.PI * 9); t.ponto(x + 32 + i, y - 8 + j, tij[an & 1 ? 3 : 2]); } else t.ponto(x + 32 + i, y - 8 + j, hex("#1A100C")); }
    for (let i = -9; i <= 9; i++) { const base = y - 9, alt = Math.round(3 + 7 * Math.abs(Math.sin((i + q * 2.3) * .8)) * (1 - Math.abs(i) / 12)); for (let j = 0; j < alt; j++) t.ponto(x + 32 + i, base - j, hex(j < alt * .35 ? "#FFF2B0" : j < alt * .7 ? "#F3A64A" : "#D5532B")); }
    halo(t, x + 32, y - 12, 13, [255, 170, 80], 70 + (q % 2) * 26);
    t.elipse(x + 32, y - 9, 6, 2, hex("#E9C870")); t.ponto(x + 30, y - 10, hex("#C24A3F")); t.ponto(x + 34, y - 9, hex("#3F7B55"));
    // chaminé e fumaça
    t.ret(x + 27, y - 54, 10, 16, tij[2]); t.ret(x + 27, y - 54, 2, 16, tij[4]); t.ret(x + 25, y - 56, 14, 3, ped[3]); t.ret(x + 25, y - 56, 14, 1, ped[5]);
    for (let j = 0; j < 16; j += 4) t.ret(x + 27, y - 51 + j, 10, 1, tij[0]);
    vapor(t, x + 29, y - 58, q, 2);
});
/* bancada de apoio do forno: massa, pá e ingredientes */
movel("deck-apoio", { alt: 14, margem: 4 }, (t, x, y) => {
    const mad = C("#A67C52");
    for (const px of [x + 4, x + 25]) t.ret(px, y + 12, 3, 16, mad[1]);
    t.ret(x + 5, y + 20, 22, 2, mad[2]);
    caixa3(t, x + 2, y - 2, 28, 12, 4, "#A67C52");
    t.elipse(x + 11, y + 4, 6, 4, hex("#F1E3C4")); t.elipse(x + 10, y + 3, 4, 2, hex("#C24A3F")); t.ponto(x + 9, y + 3, hex("#F4F0E8")); t.ponto(x + 12, y + 4, hex("#3F7B55"));
    t.ret(x + 20, y, 3, 6, hex("#3F7B55")); t.ret(x + 20, y - 3, 3, 3, hex("#C9A14E")); t.ret(x + 25, y + 2, 3, 4, hex("#C24A3F"));
    // a pá de pizza encostada
    t.linha(x + 29, y - 12, x + 29, y + 22, mad[4]); t.ret(x + 26, y - 16, 7, 7, hex("#D9B98A")); t.ret(x + 26, y - 16, 7, 1, hex("#F1DDB8"));
});
/* poste e varal de lâmpadas */
movel("deck-poste", { alt: 52, margem: 4 }, (t, x, y) => {
    const mad = C("#6E4E37");
    cilindro(t, x + 10, y + 14, 12, 14, "#8E6A46"); folhagem(t, x + 16, y + 13, 6, "#5E8F5A", 3, 5);
    t.ret(x + 15, y - 50, 3, 66, mad[3]); t.ret(x + 15, y - 50, 1, 66, mad[5]); t.ret(x + 17, y - 50, 1, 66, mad[1]); t.ret(x + 14, y - 51, 5, 2, mad[4]);
});
function varal(nome, w) {
    movel(nome, { w, h: 1, mascara: ".".repeat(w), tudoAcima: true, sombra: false, contorno: false, alt: 52, margem: 4, animado: true }, (t, x, y, o) => {
        const q = o.quadro ?? 0, W = w * T, vaos = Math.max(1, Math.round(w / 5));
        for (let v = 0; v < vaos; v++) {
            const x0 = x + Math.round(v * W / vaos), x1 = x + Math.round((v + 1) * W / vaos), larg = x1 - x0;
            for (let i = 0; i <= larg; i++) {
                const u = i / larg, py = y - 49 + Math.round(11 * 4 * u * (1 - u));
                t.ponto(x0 + i, py, [40, 34, 30, 255]);
                if (i % 12 === 6) {
                    const acesa = (Math.floor(i / 12) + v + q) % 4 !== 0;
                    halo(t, x0 + i, py + 4, 7, [255, 214, 140], acesa ? 80 : 30);
                    t.ret(x0 + i, py + 1, 1, 1, [40, 34, 30, 255]); t.ret(x0 + i - 1, py + 2, 3, 3, acesa ? [255, 236, 170, 255] : [230, 200, 130, 255]); t.ponto(x0 + i, py + 5, acesa ? [255, 250, 220, 255] : [220, 190, 120, 255]); t.ponto(x0 + i - 1, py + 2, [255, 255, 255, 255]);
                }
            }
        }
    });
}
varal("deck-varal-11", 11);

/* ==================== A MOBÍLIA ==================== */
export function mobiliar(m, R) {
    const v = o => ({ v: o });
    /* ---------- a praça central ---------- */
    m.por("arvore-praca", 49, 26);
    // roda do oeste: sofás em volta do tapete persa
    m.por("lounge-tapete-5x5", 43, 24, v({ estilo: "persa", cor: "#7A2E38" }));
    m.por("lounge-sofa-frente-3", 44, 24, v({ cor: "ouro" }));
    m.por("lounge-sofa-costas-3", 44, 28, v({ cor: "ouro", manta: "#7E3540" }));
    m.por("lounge-poltrona-dir", 43, 26, v({ cor: "vinho" }));
    m.por("lounge-poltrona-esq", 47, 26, v({ cor: "vinho" }));
    m.por("lounge-mesa-centro", 45, 26);
    m.por("lounge-luminaria", 43, 24, { dx: -2 });
    m.por("vaso-costela", 47, 24);
    // roda do leste: poltronas e pufes no tapete redondo
    m.por("lounge-tapete-redondo", 53, 24);
    m.por("lounge-poltrona-frente", 55, 24, v({ cor: "petroleo" }));
    m.por("lounge-poltrona-costas", 55, 28, v({ cor: "petroleo" }));
    m.por("lounge-poltrona-dir", 53, 26, v({ cor: "petroleo" }));
    m.por("lounge-poltrona-esq", 57, 26, v({ cor: "petroleo" }));
    m.por("lounge-mesa-centro", 55, 26, v({ item: "vaso", cor: P.carvalho }));
    m.por("lounge-pufe", 54, 27, v({ cor: "ouro" })); m.por("lounge-pufe", 56, 27, v({ cor: "terracota" }));
    m.por("lounge-mesa-lateral", 57, 24); m.por("vaso-planta", 53, 24);
    // o quiosque de café e as mesas altas
    m.por("quiosque-cafe", 49, 31);
    m.por("lounge-mesa-alta", 46, 31, v({ item: "notebook" })); m.por("cafe-banqueta", 45, 31, v({ cor: "ouro" })); m.por("cafe-banqueta", 47, 31, v({ cor: "ouro" }));
    m.por("lounge-mesa-alta", 54, 31); m.por("cafe-banqueta", 53, 31, v({ cor: "petroleo" })); m.por("cafe-banqueta", 55, 31, v({ cor: "petroleo" }));
    m.area({ tipo: "bolha", nome: "Roda da praça · sofás", x0: 43, y0: 24, x1: 47, y1: 28, lotacao: 8, descricao: "Roda de sofás sob a árvore da praça: a conversa fica entre quem está no tapete." });
    m.area({ tipo: "bolha", nome: "Roda da praça · poltronas", x0: 53, y0: 24, x1: 57, y1: 28, lotacao: 6, descricao: "Poltronas e pufes no tapete redondo: a conversa fica entre quem está na roda." });
    m.area({ tipo: "ponto", nome: "Árvore da praça", x0: 48, y0: 25, x1: 52, y1: 29, descricao: "O ipê da praça central, sob a claraboia.", dica: "Praça central: o ponto de encontro da Sede." });
    m.area({ tipo: "ponto", nome: "Quiosque de café", x0: 48, y0: 32, x1: 52, y1: 32, descricao: "Carrinho de café da praça.", dica: "Um espresso para acompanhar a conversa?" });
    m.entrada("praca", [[48, 29], [52, 29], [48, 25], [52, 25]]);
    for (const [x, y, d] of [[44, 24, 0], [46, 24, 0], [43, 26, 2], [45, 28, 3], [55, 24, 0], [53, 26, 2], [57, 26, 1], [54, 27, 3], [50, 30, 0], [50, 32, 3], [51, 32, 3], [45, 31, 2], [47, 31, 1], [53, 31, 2]]) m.pessoa(x, y, d);

    /* ---------- o café ---------- */
    m.por("cafe-bancada", 76, 47);
    m.por("cafe-geladeira", 83, 47);
    m.por("cafe-balcao", 77, 49);
    m.pendurar(45, { x: 76.3, peca: "cv-lousa" }); m.pendurar(45, { x: 79.4, peca: "cv-prateleira" }); m.pendurar(45, { x: 81.6, peca: "cv-prateleira", w: 44 });
    m.por("cafe-snacks", 88, 47); m.por("cafe-reciclagem", 89, 47);
    // as duas cabines rente à parede de tijolo, com o neon por cima
    m.por("cafe-neon", 90.5, 45, { ordem: 1 });
    m.por("cafe-booth-dir", 90, 47, v({ cor: "vinho" })); m.por("cafe-booth-mesa", 91, 47); m.por("cafe-booth-esq", 92, 47, v({ cor: "vinho" }));
    m.por("cafe-booth-dir", 93, 47, v({ cor: "petroleo" })); m.por("cafe-booth-mesa", 94, 47, v({ s: 1 })); m.por("cafe-booth-esq", 95, 47, v({ cor: "petroleo" }));
    m.por("cafe-pendente", 91, 48); m.por("cafe-pendente", 94, 48);
    // mesas de bistrô
    for (const [mx, my, s] of [[88, 51, 0], [92, 51, 1]]) {
        m.por("cafe-mesa", mx, my, v({ s }));
        m.por("cafe-cadeira-frente", mx, my - 1); m.por("cafe-cadeira-costas", mx, my + 1); m.por("cafe-cadeira-dir", mx - 1, my); m.por("cafe-cadeira-esq", mx + 1, my);
    }
    m.por("vaso-costela", 95, 50);
    // mesa comunitária alta
    m.por("cafe-mesa-comunitaria", 79, 52);
    for (let x = 79; x <= 82; x++) { m.por("cafe-banqueta", x, 51, v({ cor: x % 2 ? "vinho" : "petroleo" })); m.por("cafe-banqueta", x, 53, v({ cor: x % 2 ? "petroleo" : "vinho" })); }
    m.por("cafe-planta-pendente", 77, 49, { dy: -2 }); m.por("cafe-planta-pendente", 82, 49, v({ s: 4 }));
    m.por("vaso-planta", 76, 54); m.por("vaso-costela", 87, 54);
    m.luz({ tipo: "poca", x: 79.5 * T, y: 50.8 * T, rx: 112, ry: 40, forca: .1, cor: [255, 214, 150] });
    m.luz({ tipo: "poca", x: 92.5 * T, y: 49.4 * T, rx: 100, ry: 34, forca: .1, cor: [255, 214, 150] });
    m.area({ tipo: "ponto", nome: "Balcão do café", x0: 77, y0: 50, x1: 82, y1: 50, descricao: "Balcão do café: espresso, pão de queijo e a vitrine de doces.", dica: "Café passado na hora. Pegue o seu e puxe uma cadeira." });
    m.area({ tipo: "bolha", nome: "Café · mesa comunitária", x0: 79, y0: 51, x1: 82, y1: 53, lotacao: 8, descricao: "Mesa comprida do café: quem senta entra na conversa." });
    m.area({ tipo: "bolha", nome: "Café · cabine 1", x0: 90, y0: 47, x1: 92, y1: 48, lotacao: 4, descricao: "Cabine de couro do café, para uma conversa reservada." });
    m.area({ tipo: "bolha", nome: "Café · cabine 2", x0: 93, y0: 47, x1: 95, y1: 48, lotacao: 4, descricao: "Cabine de couro do café, para uma conversa reservada." });
    m.area({ tipo: "bolha", nome: "Café · mesa 1", x0: 87, y0: 50, x1: 89, y1: 52, lotacao: 4, descricao: "Mesa de bistrô do café." });
    m.area({ tipo: "bolha", nome: "Café · mesa 2", x0: 91, y0: 50, x1: 93, y1: 52, lotacao: 4, descricao: "Mesa de bistrô do café." });
    m.entrada("cafe", [[85, 48], [86, 48]]);
    for (const [x, y, d] of [[79, 48, 0], [81, 48, 0], [79, 50, 3], [81, 50, 3], [90, 47, 2], [92, 48, 1], [93, 48, 2], [88, 50, 0], [87, 51, 2], [92, 52, 3], [93, 51, 1], [80, 51, 0], [82, 51, 0], [81, 53, 3], [84, 50, 1]]) m.pessoa(x, y, d);

    /* ---------- os jogos ---------- */
    m.por("jogos-frigobar", 76, 56); m.por("jogos-painel-tv", 77, 56); m.por("jogos-estante", 81, 56);
    m.por("lounge-tapete-6x3", 76, 57, v({ estilo: "kilim", cor: "#2F4F6E", cor2: "#C9A14E", cor3: "#E9DDC4" }));
    m.por("lounge-sofa-costas-3", 77, 59, v({ cor: "petroleo", manta: "#C9A14E" }));
    m.por("lounge-pufe", 76, 58, v({ cor: "ouro" })); m.por("lounge-pufe", 81, 58, v({ cor: "vinho" }));
    m.por("jogos-pebolim", 78, 61);
    m.por("jogos-xadrez", 82, 60); m.por("lounge-pufe", 81, 60, v({ cor: "carvao" })); m.por("lounge-pufe", 83, 60, v({ cor: "creme" }));
    m.por("lounge-tapete-5x4", 87, 56, v({ estilo: "persa", cor: "#24524F", cor2: "#C9A14E", cor3: "#E9DDC4" }));
    m.por("jogos-fliperama", 88, 55, v({ jogo: 0 })); m.por("jogos-fliperama", 89, 55, v({ jogo: 1 })); m.por("jogos-fliperama", 90, 55, v({ jogo: 2 }));
    m.por("jogos-dardos", 92, 55); m.por("jogos-taqueira", 94, 55); m.por("vaso-palmeira", 95, 55);
    m.por("jogos-sinuca", 88, 57);
    m.por("jogos-placar", 92, 58);
    m.por("jogos-pingue-pongue", 92, 60);
    m.por("vaso-planta", 76, 61); m.por("vaso-costela", 87, 61); m.por("vaso-planta", 83, 56);
    m.luz({ tipo: "poca", x: 89.5 * T, y: 58 * T, rx: 74, ry: 44, forca: .16, cor: [255, 226, 170] });
    m.luz({ tipo: "poca", x: 93.5 * T, y: 61 * T, rx: 70, ry: 40, forca: .13, cor: [255, 226, 170] });
    m.luz({ tipo: "poca", x: 78.5 * T, y: 58.2 * T, rx: 80, ry: 26, forca: .1, cor: [150, 220, 170] });
    m.area({ tipo: "bolha", nome: "Jogos · sofá do videogame", x0: 76, y0: 57, x1: 81, y1: 59, lotacao: 6, descricao: "Sofá, TV e videogame: a torcida fica entre quem está no tapete." });
    m.area({ tipo: "bolha", nome: "Jogos · sinuca", x0: 87, y0: 56, x1: 91, y1: 59, lotacao: 6, descricao: "Mesa de sinuca." });
    m.area({ tipo: "bolha", nome: "Jogos · pingue-pongue", x0: 91, y0: 59, x1: 95, y1: 61, lotacao: 4, descricao: "Mesa de pingue-pongue." });
    m.area({ tipo: "bolha", nome: "Jogos · pebolim", x0: 77, y0: 60, x1: 80, y1: 61, lotacao: 4, descricao: "Pebolim." });
    m.area({ tipo: "ponto", nome: "Fliperamas", x0: 88, y0: 56, x1: 90, y1: 56, descricao: "Três fliperamas da sala de jogos.", dica: "Aperte START." });
    m.entrada("jogos", [[84, 59], [85, 59], [86, 59]]);
    for (const [x, y, d] of [[77, 59, 3], [79, 59, 3], [76, 58, 2], [87, 57, 2], [91, 58, 1], [89, 59, 3], [91, 60, 2], [95, 61, 1], [88, 56, 3], [90, 56, 3], [78, 60, 0], [80, 61, 1], [81, 60, 2]]) m.pessoa(x, y, d);

    /* ---------- o terraço ---------- */
    m.por("deck-poste", 63, 49); m.por("deck-poste", 74, 49); m.por("deck-poste", 63, 57); m.por("deck-poste", 74, 57);
    m.por("deck-varal-11", 63, 49, { dx: 16 }); m.por("deck-varal-11", 63, 57, { dx: 16 });
    for (const mx of [65, 70]) {
        m.por("deck-mesa-guarda-sol", mx, 51);
        m.por("deck-cadeira-dir", mx - 1, 51); m.por("deck-cadeira-esq", mx + 1, 51); m.por("deck-cadeira-costas", mx, 52);
    }
    m.por("deck-espreguicadeira", 64, 54); m.por("deck-espreguicadeira", 66, 54, v({ toalha: "#C9A14E" }));
    m.por("deck-mesinha", 65, 54, { dy: 6 });
    m.por("deck-forno", 71, 55); m.por("deck-apoio", 73, 55);
    m.por("deck-floreira-v", 63, 50); m.por("deck-floreira-v", 63, 53, v({ s: 2 }));
    m.por("deck-floreira", 65, 57); m.por("deck-floreira", 68, 57, v({ s: 1 })); m.por("deck-floreira", 71, 57, v({ s: 2 }));
    m.area({ tipo: "bolha", nome: "Terraço · mesa 1", x0: 64, y0: 50, x1: 66, y1: 52, lotacao: 4, descricao: "Mesa com guarda-sol no terraço do café." });
    m.area({ tipo: "bolha", nome: "Terraço · mesa 2", x0: 69, y0: 50, x1: 71, y1: 52, lotacao: 4, descricao: "Mesa com guarda-sol no terraço do café." });
    m.area({ tipo: "bolha", nome: "Terraço · espreguiçadeiras", x0: 64, y0: 54, x1: 66, y1: 55, lotacao: 3, descricao: "Espreguiçadeiras viradas para o jardim." });
    m.area({ tipo: "ponto", nome: "Forno de pizza", x0: 70, y0: 56, x1: 73, y1: 56, descricao: "Forno a lenha do terraço.", dica: "Sexta tem pizza no terraço." });
    m.entrada("terraco", [[72, 53], [73, 53]]);
    for (const [x, y, d] of [[64, 51, 2], [66, 51, 1], [65, 52, 3], [69, 51, 2], [70, 52, 3], [64, 54, 0], [72, 56, 3], [68, 54, 1]]) m.pessoa(x, y, d);
}
