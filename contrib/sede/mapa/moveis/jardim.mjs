// PACOTE JARDIM: tudo o que fica do lado de fora da Sede.
//
// Vegetação, pátio de entrada com a fonte do emblema, deck de ioga, jardim com fogueira, pérgola e
// lago, quadra, academia ao ar livre, food truck, horta e a rua. No fim, `mobiliar(m, R)` espalha
// tudo e marca as áreas de conversa e os pontos de interesse.
//
// Convenções deste pacote:
//   - árvore tem pé de 1×1 (só o tronco bloqueia); a copa sobe por `alt` e passa por cima de quem anda
//   - a sombra das peças altas é desenhada à mão no chão (a automática serve para móvel baixo)
//   - assento tem máscara "." (a pessoa anda até ele e "senta")

import { movel } from "../mundo.mjs";
import { T, rampa, P, folhagem, cilindro, esfera, caixa3, madeira, vidro, emblema, alturaDoEmblema, poligono, h2, sorteio, mistura, limita, nuvem } from "../arte.mjs";
import { hex, escrever, larguraDoTexto } from "../desenho.mjs";
import { piso, agua } from "../pisos.mjs";

/* ==================== ajudas de desenho ==================== */
/** Sombra macia no chão (elipse pontilhada na beira). */
function sombraChao(t, cx, cy, rx, ry, a = 64) {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
        const d = (i / rx) ** 2 + (j / ry) ** 2;
        if (d > 1) continue;
        const f = d < .45 ? 1 : d < .75 ? ((i + j) & 1 ? 1 : .55) : ((i + j) & 1 ? .55 : .2);
        t.ponto(Math.round(cx) + i, Math.round(cy) + j, [26, 20, 44, Math.round(a * f)]);
    }
}
/** Tronco com casca: mais largo no pé, luz à esquerda. */
function tronco(t, cx, y0, y1, larg, cor = "#6E4B33", s = 0, curva = 0) {
    const c = rampa(cor);
    for (let yy = y0; yy <= y1; yy++) {
        const u = (yy - y0) / Math.max(1, y1 - y0), w = larg + (u > .78 ? Math.round((u - .78) * 16) : 0), x0 = Math.round(cx - w / 2 + Math.sin(u * 2.2) * curva);
        for (let i = 0; i < w; i++) {
            const v = i / Math.max(1, w - 1);
            let k = v < .18 ? 4 : v < .42 ? 3 : v < .72 ? 2 : 1;
            if (h2(i + s * 7, yy >> 2, 501 + (i % 3)) < .24) k--;
            if (h2(i + s * 3, yy >> 1, 507) < .06) k++;
            t.ponto(x0 + i, yy, c[limita(k, 0, 5)]);
        }
    }
}
/** Copa volumosa: vários tufos, os de baixo e da direita mais escuros, os de cima e da esquerda mais claros. */
function copa(t, cx, cy, R, cor, s = 0, { achat = .86, lobos = 9, miolo = true } = {}) {
    const rnd = sorteio(s * 977 + 13), c = rampa(cor);
    t.elipse(cx + 2, cy + 3, R, R * achat, c[0]);
    const L = [];
    for (let k = 0; k < lobos; k++) { const a = (k / lobos) * Math.PI * 2 + rnd() * .5, d = R * (.52 + rnd() * .1); L.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * achat, R * (.4 + rnd() * .1)]); }
    if (miolo) L.push([cx - R * .14, cy - R * .16, R * .5], [cx + R * .16, cy + R * .1, R * .44], [cx - R * .05, cy + R * .3, R * .4]);
    L.sort((a, b) => (b[1] - b[0] * .35) - (a[1] - a[0] * .35));
    L.forEach(([lx, ly, lr], k) => {
        const claro = ((cx - lx) * .45 + (cy - ly) * .8) / R;
        const base = claro > .2 ? mistura(cor, c[4], .55) : claro < -.2 ? mistura(cor, c[1], .6) : hex(cor);
        folhagem(t, lx, ly, lr, base, s * 31 + k);
    });
}
/** Salpica flores (bolinhas com miolo claro) dentro de uma elipse. */
function flores(t, cx, cy, rx, ry, cores, n, s = 0, raio = 1.5) {
    const rnd = sorteio(s * 131 + 7);
    for (let k = 0; k < n; k++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()), fx = cx + Math.cos(a) * d * rx, fy = cy + Math.sin(a) * d * ry, c = rampa(cores[Math.floor(rnd() * cores.length)]);
        t.disco(fx, fy, raio, c[3]); t.ponto(fx - .5, fy - .5, c[5]);
        if (raio > 1.4) t.ponto(fx + .5, fy + .5, c[1]);
    }
}
/** Tábua com luz em cima e sombra embaixo (ripa de banco, de mesa, de deck). */
function ripa(t, x, y, w, h, cor, s = 0) {
    const c = rampa(cor);
    t.ret(x, y, w, h, c[3]); t.ret(x, y, w, 1, c[5]); t.ret(x, y + h - 1, w, 1, c[1]);
    for (let i = 0; i < w; i++) if (h2(x + i, y, 511 + s) < .1) t.ret(x + i, y + 1, 1, Math.max(1, h - 2), c[2]);
    t.ponto(x, y + (h >> 1), c[1]); t.ponto(x + w - 1, y + (h >> 1), c[1]);
}
/** Barra de aço (poste, trave, corrimão), na vertical ou na horizontal. */
function barra(t, x, y, w, h, cor = "#8E9299") {
    const c = rampa(cor);
    t.ret(x, y, w, h, c[3]);
    if (h >= w) { t.ret(x, y, 1, h, c[5]); if (w > 2) t.ret(x + w - 1, y, 1, h, c[1]); }
    else { t.ret(x, y, w, 1, c[5]); if (h > 2) t.ret(x, y + h - 1, w, 1, c[1]); }
}
const AZUL_AC = "#2F6FB5", AMAR_AC = "#F2C230";   // as cores da academia ao ar livre

/* ==================== 1. VEGETAÇÃO ==================== */
function defArvore(nome, { R, altTronco, larg, cor, corTronco = "#6E4B33", flor = null, petalas = null }) {
    const alt = Math.round(altTronco + R * 1.7), margem = Math.max(10, R + 4);
    movel(nome, { w: 1, h: 1, alt, margem, sombra: false }, (t, x, y, o) => {
        const s = o.s ?? 1, cx = x + 16, pe = y + 27, c = o.cor ?? cor, cyC = pe - altTronco - R * .72;
        sombraChao(t, cx + R * .28, pe + 1, Math.min(margem + 12, R * .98), Math.max(5, Math.min(margem - 2, R * .3)), 70);
        if (petalas) flores(t, cx + 4, pe, R * .9, Math.min(margem - 3, 9), petalas, Math.round(R * .8), s + 5, 1);
        tronco(t, cx, Math.round(cyC), pe, larg, corTronco, s);
        // raízes e galhos que aparecem por baixo da copa
        const tr = rampa(corTronco);
        t.ret(cx - (larg >> 1) - 3, pe - 1, 3, 2, tr[2]); t.ret(cx + (larg >> 1) + 1, pe - 1, 3, 2, tr[1]);
        t.linha(cx - 1, pe - altTronco + 6, cx - R * .42, cyC + R * .5, tr[2]); t.linha(cx + 1, pe - altTronco + 9, cx + R * .45, cyC + R * .55, tr[1]);
        copa(t, cx, cyC, R, c, s);
        if (flor) flores(t, cx - 1, cyC - 1, R * .9, R * .74, flor, Math.round(R * R * .11), s + 9, R > 20 ? 1.8 : 1.3);
    });
}
defArvore("arvore", { R: 28, altTronco: 22, larg: 9, cor: "#4C8A45" });
defArvore("arvore-grande", { R: 38, altTronco: 26, larg: 12, cor: "#3F7D44", corTronco: "#5E4130" });
defArvore("arvore-jovem", { R: 17, altTronco: 18, larg: 5, cor: "#62A64E" });
defArvore("arvore-frutifera", { R: 24, altTronco: 18, larg: 8, cor: "#4F9048", flor: ["#E8572E", "#F08A2C"] });
// ipês: a copa inteira florida, com pétalas caídas no chão
defArvore("ipe-amarelo", { R: 27, altTronco: 24, larg: 7, cor: "#E6B92E", corTronco: "#5B4636", flor: ["#F7DA4E", "#FBE88A", "#D99A1E"], petalas: ["#F2CC3F", "#F7DE74"] });
defArvore("ipe-rosa", { R: 26, altTronco: 24, larg: 7, cor: "#DB7FA6", corTronco: "#5B4636", flor: ["#F2A9C6", "#F7C9DB", "#C75A8C"], petalas: ["#EFA3C2", "#F5C4D8"] });
defArvore("jacaranda", { R: 28, altTronco: 24, larg: 8, cor: "#8E74C4", corTronco: "#54433A", flor: ["#B39BE0", "#CDBBF0", "#7557B0"], petalas: ["#A98FDA", "#C9B8EE"] });

/* pinheiro: andares de galhos, cada um fazendo sombra no de baixo */
movel("pinheiro", { w: 1, h: 1, alt: 84, margem: 16, sombra: false }, (t, x, y, o) => {
    const s = o.s ?? 1, cx = x + 16, pe = y + 27, c = rampa(o.cor ?? "#2E6B4C");
    sombraChao(t, cx + 7, pe + 1, 22, 7, 70);
    tronco(t, cx, pe - 16, pe, 6, "#5A4030", s);
    const andares = 6;
    for (let a = 0; a < andares; a++) {
        const base = pe - 10 - a * 12, altA = 22, meia = 25 - a * 3.6;
        for (let j = 0; j < altA; j++) {
            const u = j / (altA - 1), w = Math.round(2 + meia * u ** .85);
            for (let i = -w; i <= w; i++) {
                const serrilha = u > .7 ? ((i + a) % 5 === 0 ? 3 : (i + a) % 5 === 1 ? 1 : 0) : 0;
                if (j > altA - 1 - serrilha) continue;
                const v = i / (w || 1);
                let k = v < -.45 ? 4 : v < .1 ? 3 : v < .6 ? 2 : 1;
                if (u > .82) k = Math.max(0, k - 1);                       // barra do andar: sombra
                if (u < .25 && a < andares - 1) k = Math.max(0, k - 1);    // debaixo do andar de cima
                if (h2(cx + i, base + j, 521 + s) < .14) k = Math.min(5, k + 1);
                if (h2(cx + i, base + j, 523 + s) < .12) k = Math.max(0, k - 1);
                t.ponto(cx + i, base - altA + j, c[k]);
            }
        }
    }
    t.ponto(cx, pe - 10 - (andares - 1) * 12 - 23, c[5]);
});

/* coqueiro: tronco fino e torto, folhas em leque que caem */
movel("coqueiro", { w: 1, h: 1, alt: 92, margem: 34, sombra: false }, (t, x, y, o) => {
    const s = o.s ?? 1, cx = x + 16, pe = y + 27, tr = rampa("#8A7256"), f = rampa(o.cor ?? "#4D9A4A"), topo = pe - 70, inclina = (s % 2 ? 1 : -1) * 7;
    sombraChao(t, cx + 12, pe + 1, 26, 7, 60);
    for (let yy = topo; yy <= pe; yy++) {
        const u = (pe - yy) / 70, x0 = Math.round(cx - 3 + Math.sin(u * 1.5) * inclina), w = u < .1 ? 8 : 6;
        for (let i = 0; i < w; i++) { let k = i < 1 ? 5 : i < 3 ? 4 : i < 5 ? 3 : 2; if ((yy + (i >> 1)) % 5 === 0) k = 1; t.ponto(x0 + i - (w - 6 >> 1), yy, tr[k]); }
    }
    const ax = cx + Math.round(Math.sin(1.5) * inclina), ay = topo;
    const leque = [[-2.95, 30], [-0.2, 30], [-2.45, 31], [-0.7, 31], [-1.95, 27], [-1.2, 27], [-3.4, 24], [0.25, 24], [-1.57, 22]];
    leque.forEach(([ang, comp], n) => {
        for (let k = 1; k <= comp; k++) {
            const u = k / comp, px = ax + Math.cos(ang) * k, py = ay + Math.sin(ang) * k * .75 + u * u * 22 - 3;
            const folio = Math.round((1 - Math.abs(u - .45) * 1.5) * 6) + 1;
            for (let d = -folio; d <= folio; d++) {
                if ((k + n) % 2 && Math.abs(d) > 1) continue;                // folíolos separados
                const qx = px - Math.sin(ang) * d * .35, qy = py + Math.abs(d) * .9 + Math.cos(ang) * d * .2;
                t.ponto(qx, qy, f[d < 0 ? (n % 3 ? 4 : 5) : d === 0 ? 1 : (n % 2 ? 2 : 3)]);
            }
        }
    });
    for (const [dx, dy] of [[-3, 2], [2, 3], [-1, 5]]) esfera(t, ax + dx, ay + dy, 3, 3, "#6B4A2E");
});

/* bambuzal: colmos finos com nós e folhas pontudas no alto */
movel("bambu", { w: 1, h: 1, alt: 58, margem: 10, sombra: false }, (t, x, y, o) => {
    const s = o.s ?? 1, c = rampa("#8FB04A"), f = rampa("#5E9A44"), pe = y + 28;
    sombraChao(t, x + 20, pe, 14, 4, 60);
    const rnd = sorteio(s * 71 + 3);
    for (let n = 0; n < 6; n++) {
        const bx = x + 5 + n * 4 + Math.round(rnd() * 2), topo = y - 30 - Math.round(rnd() * 22), incl = (rnd() - .5) * 6;
        for (let yy = topo; yy <= pe - (n % 2); yy++) {
            const px = Math.round(bx + incl * (pe - yy) / 80);
            t.ponto(px, yy, c[(yy + n * 3) % 9 === 0 ? 1 : 4]); t.ponto(px + 1, yy, c[(yy + n * 3) % 9 === 0 ? 0 : 2]);
        }
        for (let k = 0; k < 7; k++) {
            const fy = topo + 2 + Math.round(rnd() * 34), lado = rnd() < .5 ? -1 : 1, fx = Math.round(bx + incl * (pe - fy) / 80), comp = 5 + Math.round(rnd() * 5);
            for (let q = 1; q <= comp; q++) { t.ponto(fx + lado * q, fy + Math.round(q * .45), f[q < 3 ? 2 : lado < 0 ? 4 : 3]); if (q > 1 && q < comp - 1) t.ponto(fx + lado * q, fy + Math.round(q * .45) - 1, f[lado < 0 ? 5 : 4]); }
        }
    }
});

/* arbustos */
movel("arbusto", { w: 1, h: 1, alt: 8, margem: 6, sombra: false }, (t, x, y, o) => {
    sombraChao(t, x + 19, y + 25, 14, 5, 60);
    folhagem(t, x + 16, y + 13, 14, o.cor ?? "#4A8C46", o.s ?? 1);
    if (o.flor) flores(t, x + 15, y + 12, 11, 9, o.flor, 9, o.s ?? 1, 1.6);
});
movel("arbusto-grande", { w: 2, h: 1, alt: 14, margem: 6, sombra: false }, (t, x, y, o) => {
    const c = o.cor ?? "#427F43";
    sombraChao(t, x + 36, y + 26, 30, 5, 60);
    folhagem(t, x + 17, y + 12, 15, c, (o.s ?? 1) + 1); folhagem(t, x + 46, y + 13, 15, c, (o.s ?? 1) + 2); folhagem(t, x + 31, y + 5, 17, mistura(c, rampa(c)[4], .4), (o.s ?? 1) + 3);
    if (o.flor) flores(t, x + 31, y + 9, 26, 12, o.flor, 20, o.s ?? 1, 1.7);
});
/* hortênsia: bolas de flor azul e rosa */
movel("hortensia", { w: 1, h: 1, alt: 6, margem: 6, sombra: false }, (t, x, y, o) => {
    sombraChao(t, x + 19, y + 25, 14, 5, 60);
    folhagem(t, x + 16, y + 15, 13, "#3F7F49", o.s ?? 1);
    const cs = o.cor ? [o.cor] : ["#7FA2E6", "#B48FE0", "#E69BC0"], rnd = sorteio((o.s ?? 1) * 17);
    for (let k = 0; k < 5; k++) { const fx = x + 8 + rnd() * 16, fy = y + 6 + rnd() * 13; esfera(t, fx, fy, 4, 3.5, cs[k % cs.length]); }
});

/* cerca-viva aparada, em módulos: a caixa de folhas com tampo claro e frente escura */
function cercaViva(t, x, y, w, h, s = 0) {
    const c = rampa("#3E7B45"), topo = y - 9, fim = y + h - 4, frente = 13;
    sombraChao(t, x + w / 2 + 4, fim, w / 2, 4, 60);
    for (let yy = topo; yy < fim; yy++) for (let i = 1; i < w - 1; i++) {
        const naFrente = yy >= fim - frente, n = h2(x + i, yy, 531 + s), n2 = h2((x + i) >> 1, yy >> 1, 533 + s);
        let k = naFrente ? 2 : 4;
        if (n2 < .3) k--; else if (n2 > .8) k++;
        if (n < .1) k++; else if (n > .9) k--;
        if (!naFrente && yy === topo) k = 5;
        if (naFrente && yy === fim - frente) k = 3;
        if (yy >= fim - 2) k = 0;
        if (i === 1) k = Math.min(5, k + 1); if (i === w - 2) k = Math.max(0, k - 1);
        // beira irregular: folhas saindo
        if ((i === 1 || i === w - 2 || yy === topo) && n < .25) continue;
        t.ponto(x + i, yy, c[limita(k, 0, 5)]);
    }
}
for (const [w, h] of [[1, 1], [2, 1], [3, 1], [4, 1], [6, 1], [8, 1], [1, 2], [1, 3], [1, 4], [1, 6]])
    movel(`cerca-viva-${w}x${h}`, { w, h, alt: 12, margem: 5, sombra: false }, (t, x, y, o) => cercaViva(t, x, y, w * T, h * T, o.s ?? w + h));

/* canteiro de flores com mureta de pedra */
function canteiro(t, x, y, w, cores, s) {
    const p = rampa("#B8AF9E"), terra = rampa("#5E4130"), f = rampa("#4E9148");
    sombraChao(t, x + w / 2 + 3, y + 27, w / 2 - 1, 4, 55);
    for (let i = 2; i < w - 2; i++) for (let j = 0; j < 22; j++) {
        const borda = i < 5 || i > w - 6 || j > 15 || j < 2;
        let c;
        if (borda) { const bloco = Math.floor((i + (j > 15 ? 0 : 5)) / 9); c = p[j > 15 ? (j > 20 ? 1 : 2) : 4 - (h2(bloco, j > 15 ? 1 : 0, 541) < .4 ? 1 : 0)]; if ((i + (j > 15 ? 0 : 5)) % 9 === 0) c = p[1]; if (j === 16) c = p[3]; if (j === 0) c = p[5]; }
        else c = terra[h2(x + i, y + j, 543) < .3 ? 2 : 3];
        t.ponto(x + i, y + 6 + j, c);
    }
    const rnd = sorteio(s * 53 + w);
    for (let k = 0; k < w / 3.2; k++) {
        const fx = x + 7 + rnd() * (w - 14), fy = y + 9 + rnd() * 10, cor = rampa(cores[Math.floor(rnd() * cores.length)]), alt = 4 + Math.round(rnd() * 5);
        t.ret(fx, fy - alt, 1, alt, f[2]); t.ponto(fx - 1, fy - 2, f[4]); t.ponto(fx + 1, fy - 3, f[3]);
        t.disco(fx + .5, fy - alt - 1, 2.2, cor[3]); t.ponto(fx, fy - alt - 2, cor[5]); t.ponto(fx + 1, fy - alt, cor[1]); t.ponto(fx + .5, fy - alt - 1, hex("#F7E27A"));
    }
}
const FLORES_VIVAS = ["#E8506B", "#F4D35E", "#F28A3A", "#F7F2E4", "#9B7FD1"];
movel("canteiro-flores", { w: 2, h: 1, alt: 8, margem: 4, sombra: false }, (t, x, y, o) => canteiro(t, x, y, 64, o.cores ?? FLORES_VIVAS, o.s ?? 1));
movel("canteiro-flores-3", { w: 3, h: 1, alt: 8, margem: 4, sombra: false }, (t, x, y, o) => canteiro(t, x, y, 96, o.cores ?? FLORES_VIVAS, o.s ?? 2));
/* canteiro redondo com arbusto topiado no meio */
movel("canteiro-redondo", { w: 2, h: 2, alt: 14, margem: 5, sombra: false }, (t, x, y, o) => {
    const p = rampa("#B8AF9E"), cx = x + 32, cy = y + 36;
    sombraChao(t, cx + 4, cy + 6, 30, 22, 55);
    t.elipse(cx, cy + 5, 29, 21, p[1]); t.elipse(cx, cy + 3, 29, 21, p[2]); t.elipse(cx, cy, 29, 21, p[4]);
    for (let a = 0; a < 20; a++) { const an = a / 20 * Math.PI * 2; t.linha(cx + Math.cos(an) * 25, cy + Math.sin(an) * 18, cx + Math.cos(an) * 29, cy + Math.sin(an) * 21, p[2]); }
    t.elipse(cx, cy, 25, 17, rampa("#5E4130")[3]);
    flores(t, cx, cy + 1, 21, 13, o.cores ?? FLORES_VIVAS, 34, o.s ?? 3, 2);
    for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; t.ponto(cx + Math.cos(an) * 19, cy + Math.sin(an) * 12 + 1, rampa("#4E9148")[k % 2 ? 4 : 2]); }
    esfera(t, cx, cy - 12, 11, 12, "#3E7B45"); folhagem(t, cx, cy - 13, 10, "#3E7B45", 4);
    t.ret(cx - 1, cy - 2, 3, 5, rampa("#6E4B33")[2]);
});
/* floreira de concreto */
function floreira(t, x, y, w, cores, s) {
    caixa3(t, x + 2, y + 9, w - 4, 7, 12, "#B9B3A8");
    t.ret(x + 4, y + 10, w - 8, 5, rampa("#4A3526")[3]);
    const f = rampa("#4E9148"), rnd = sorteio(s * 29 + w);
    for (let i = 5; i < w - 5; i += 3) { const a = 5 + Math.round(rnd() * 6); t.ret(x + i, y + 13 - a, 1, a, f[2]); t.ponto(x + i - 1, y + 14 - a, f[4]); t.ponto(x + i + 1, y + 12 - a + 2, f[3]); if (rnd() < .75) { const c = rampa(cores[Math.floor(rnd() * cores.length)]); t.disco(x + i + .5, y + 12 - a, 1.8, c[3]); t.ponto(x + i, y + 11 - a, c[5]); } }
    t.ret(x + 3, y + 20, w - 6, 1, rampa("#B9B3A8")[1]);
}
movel("floreira", { w: 1, h: 1, alt: 6, margem: 4 }, (t, x, y, o) => floreira(t, x, y, 32, o.cores ?? ["#E8506B", "#F7F2E4", "#F4D35E"], o.s ?? 1));
movel("floreira-2", { w: 2, h: 1, alt: 6, margem: 4 }, (t, x, y, o) => floreira(t, x, y, 64, o.cores ?? ["#9B7FD1", "#F7F2E4", "#E69BC0"], o.s ?? 2));
/* vaso grande de barro com planta, para os cantos do deck */
movel("vaso-jardim", { w: 1, h: 1, alt: 30, margem: 8 }, (t, x, y, o) => {
    const b = rampa(o.vaso ?? "#B5633C");
    for (let j = 0; j < 20; j++) { const u = j / 19, w = Math.round(9 + Math.sin(u * 2.6 + .3) * 5); for (let i = -w; i <= w; i++) { const v = (i + w) / (2 * w); t.ponto(x + 16 + i, y + 8 + j, b[v < .15 ? 4 : v < .32 ? 5 : v < .6 ? 3 : v < .85 ? 2 : 1]); } }
    t.ret(x + 5, y + 7, 22, 3, b[4]); t.ret(x + 5, y + 9, 22, 1, b[1]); t.ret(x + 7, y + 17, 18, 1, b[2]);
    folhagem(t, x + 16, y - 9, 15, o.cor ?? "#4F9A4C", o.s ?? 2);
    if (o.flor) flores(t, x + 16, y - 9, 12, 10, o.flor, 10, 3, 1.7);
});

/* coisas pequenas de chão */
movel("flores-do-campo", { w: 1, h: 1, mascara: ".", rasteiro: true }, (t, x, y, o) => {
    const f = rampa("#5C9A48"), rnd = sorteio((o.s ?? 1) * 37), cs = o.cores ?? ["#F7F2E4", "#F4D35E", "#E86B8A", "#9B7FD1"];
    for (let k = 0; k < (o.n ?? 9); k++) { const fx = x + 3 + rnd() * 26, fy = y + 5 + rnd() * 24, c = rampa(cs[Math.floor(rnd() * cs.length)]); t.ret(fx, fy, 1, 3, f[2]); t.ponto(fx - 1, fy + 1, f[4]); t.disco(fx + .5, fy - 1, 1.6, c[3]); t.ponto(fx, fy - 2, c[5]); }
});
movel("capim", { w: 1, h: 1, alt: 8, mascara: ".", margem: 4, sombra: false }, (t, x, y, o) => {
    const f = rampa(o.cor ?? "#6BA650"), rnd = sorteio((o.s ?? 1) * 41);
    for (let k = 0; k < 15; k++) { const bx = x + 6 + rnd() * 20, alt = 8 + rnd() * 12, incl = (rnd() - .5) * 8; for (let q = 0; q < alt; q++) t.ponto(bx + incl * (q / alt) ** 2, y + 28 - q, f[q > alt * .7 ? 5 : k % 3 === 0 ? 2 : 4]); }
    if (o.pluma) for (let k = 0; k < 4; k++) { const bx = x + 8 + rnd() * 16; esfera(t, bx, y + 6 + rnd() * 5, 2, 3.5, "#E8D9B0"); }
});
movel("pedra-jd", { w: 1, h: 1, alt: 4, margem: 4, sombra: false }, (t, x, y, o) => {
    const c = o.cor ?? "#9C968B", g = rampa("#5C9A48");
    sombraChao(t, x + 19, y + 25, 13, 4, 60);
    esfera(t, x + 15, y + 17, 12, 9, c); esfera(t, x + 22, y + 21, 7, 5, mistura(c, "#000000", .12)); esfera(t, x + 9, y + 22, 5, 4, mistura(c, "#FFFFFF", .1));
    t.linha(x + 10, y + 13, x + 16, y + 17, rampa(c)[1]);
    for (const i of [5, 8, 24, 27]) { t.ret(x + i, y + 24, 1, 3, g[4]); t.ponto(x + i + 1, y + 25, g[2]); }
    if (o.musgo) { t.elipse(x + 12, y + 11, 5, 2, rampa("#6E9A48")[3]); t.ponto(x + 10, y + 10, rampa("#6E9A48")[5]); }
});
movel("pedrinhas", { w: 1, h: 1, mascara: ".", rasteiro: true }, (t, x, y, o) => {
    const rnd = sorteio((o.s ?? 1) * 43);
    for (let k = 0; k < 5; k++) { const px = x + 5 + rnd() * 22, py = y + 8 + rnd() * 18, c = rampa(k % 2 ? "#A9A396" : "#8E887C"), rx = 2 + rnd() * 2; t.elipse(px + 1, py + 1, rx, rx * .7, [26, 20, 44, 60]); t.elipse(px, py, rx, rx * .7, c[3]); t.ponto(px - 1, py - 1, c[5]); }
});
movel("cogumelos", { w: 1, h: 1, mascara: ".", margem: 2, sombra: false }, (t, x, y) => {
    for (const [dx, dy, r] of [[10, 20, 4], [18, 24, 3], [22, 17, 2.5]]) { t.ret(x + dx - 1, y + dy, 2, 4, hex("#EFE6D2")); t.elipse(x + dx, y + dy, r, r * .65, rampa("#D4483C")[3]); t.ponto(x + dx - 1, y + dy - 1, hex("#FFFFFF")); t.ponto(x + dx + 1, y + dy, hex("#FFFFFF")); t.ret(x + dx - r + 1, y + dy + 1, r * 2 - 1, 1, rampa("#D4483C")[1]); }
});

/* ---- o lago ---- */
movel("vitoria-regia", { w: 1, h: 1, margem: 4, sombra: false, contorno: false }, (t, x, y, o) => {
    const c = rampa("#4E9B55"), rnd = sorteio((o.s ?? 1) * 47);
    for (const [dx, dy, r] of (o.s ?? 1) % 2 ? [[11, 12, 9], [23, 22, 6]] : [[18, 17, 10], [7, 25, 4.5], [26, 8, 4]]) {
        t.elipse(x + dx + 1, y + dy + 2, r, r * .7, [20, 60, 90, 90]);
        t.elipse(x + dx, y + dy, r, r * .7, c[1]); t.elipse(x + dx, y + dy, r - 1, r * .7 - 1, c[3]); t.elipse(x + dx - 1, y + dy - 1, r - 3, r * .7 - 2, c[4]);
        t.linha(x + dx, y + dy, x + dx + r, y + dy + r * .3, [0, 0, 0, 0]); t.linha(x + dx, y + dy, x + dx + r - 1, y + dy + 1, c[1]);
        for (let k = 0; k < 3; k++) t.linha(x + dx, y + dy, x + dx - r * .8 * Math.cos(k * 1.1 + rnd()), y + dy - r * .5 * Math.sin(k * 1.1 + .4), c[2]);
        if (r > 8) { const fx = x + dx - 3, fy = y + dy - 2; t.disco(fx, fy, 3, hex("#F4B6D0")); t.disco(fx, fy - 1, 2, hex("#FBE3EE")); t.ponto(fx, fy - 1, hex("#F4D35E")); }
    }
});
movel("junco", { w: 1, h: 1, alt: 22, margem: 4, sombra: false }, (t, x, y, o) => {
    const f = rampa("#6E9A4B"), rnd = sorteio((o.s ?? 1) * 59), m = rampa("#6B4A2E");
    for (let k = 0; k < 11; k++) {
        const bx = x + 5 + rnd() * 22, alt = 22 + rnd() * 24, incl = (rnd() - .5) * 9, base = y + 26 + rnd() * 4;
        for (let q = 0; q < alt; q++) t.ponto(bx + incl * (q / alt) ** 1.6, base - q, f[k % 3 === 0 ? 2 : q > alt * .75 ? 5 : 4]);
        if (k % 3 === 1) { const tx = Math.round(bx + incl * .75), ty = Math.round(base - alt * .86); t.ret(tx, ty - 5, 2, 7, m[3]); t.ret(tx, ty - 5, 1, 7, m[4]); t.ponto(tx, ty - 7, f[5]); }
    }
});
movel("pato", { w: 1, h: 1, margem: 4, sombra: false, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, b = [0, 1, 0, -1][q], c = rampa(o.cor ?? "#F3F0E8"), dir = o.vira ? -1 : 1, cx = x + 16, cy = y + 18 + (b > 0 ? 1 : 0);
    // ondinhas em volta
    for (const r of [11 + q, 15 + ((q + 2) % 4)]) for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI * 2; if ((a + q) % 4 < 2) t.ponto(cx + Math.cos(an) * r, cy + 4 + Math.sin(an) * r * .4, [220, 244, 250, 150]); }
    t.elipse(cx, cy + 4, 9, 3, [20, 60, 90, 90]);
    t.elipse(cx, cy, 8, 5, c[2]); t.elipse(cx - dir, cy - 1, 7, 4, c[4]); t.elipse(cx - dir * 3, cy - 2, 3, 2, c[5]);
    t.ret(cx - dir * 9, cy - 3, 3, 3, c[3]);                                                 // rabo
    t.disco(cx + dir * 6, cy - 6, 3.5, o.cabeca ? hex(o.cabeca) : c[4]); t.ponto(cx + dir * 7, cy - 7, hex(P.preto));
    t.ret(cx + dir * 9 - (dir < 0 ? 2 : 0), cy - 6, 3, 2, hex("#F0A22E"));
});
movel("barquinho", { w: 2, h: 1, alt: 4, margem: 6, sombra: false }, (t, x, y, o) => {
    const m = rampa(o.cor ?? "#B5522F"), d = rampa("#C9A26B"), cx = x + 32, cy = y + 16;
    t.elipse(cx + 2, cy + 8, 30, 8, [20, 60, 90, 110]);
    for (let j = -9; j <= 10; j++) { const u = j / 10, w = Math.round(29 * Math.sqrt(Math.max(0, 1 - (u * .92) ** 2)) - (j > 4 ? (j - 4) * 1.5 : 0)); for (let i = -w; i <= w; i++) t.ponto(cx + i, cy + j, j > 3 ? m[i < -w + 4 ? 3 : 2] : j < -6 ? m[4] : d[3]); }
    for (let j = -6; j <= 3; j++) { const u = j / 10, w = Math.round(29 * Math.sqrt(Math.max(0, 1 - (u * .92) ** 2))); t.ponto(cx - w, cy + j, m[5]); t.ponto(cx - w + 1, cy + j, m[4]); t.ponto(cx + w, cy + j, m[1]); t.ponto(cx + w - 1, cy + j, m[2]); }
    for (let i = -24; i <= 24; i++) { t.ponto(cx + i, cy + 4, m[1]); if (i % 7 === 0) t.ret(cx + i, cy - 5, 1, 9, d[1]); }
    for (const bx of [-10, 8]) { t.ret(cx + bx, cy - 5, 5, 9, d[4]); t.ret(cx + bx, cy - 5, 5, 1, d[5]); t.ret(cx + bx, cy + 3, 5, 1, d[1]); }
    t.linha(cx - 2, cy - 2, cx - 22, cy - 12, d[5]); t.linha(cx - 2, cy - 1, cx - 22, cy - 11, d[2]); t.ret(cx - 26, cy - 14, 5, 3, d[4]);
    t.linha(cx + 2, cy, cx + 22, cy + 12, d[4]); t.ret(cx + 21, cy + 11, 5, 3, d[3]);
});

/* ==================== 2. O PÁTIO ==================== */
const MADEIRA_BANCO = "#A8744A", FERRO = "#34363B";
/* banco de praça virado para o sul (encosto ao fundo) */
movel("jd-banco", { w: 2, h: 1, alt: 2, mascara: "..", margem: 4 }, (t, x, y) => {
    for (const px of [x + 5, x + 56]) { barra(t, px, y + 8, 3, 21, FERRO); t.ret(px - 2, y + 27, 7, 2, rampa(FERRO)[1]); }
    for (let k = 0; k < 3; k++) ripa(t, x + 3, y + k * 4, 58, 3, MADEIRA_BANCO, k);
    for (let k = 0; k < 3; k++) ripa(t, x + 2, y + 13 + k * 4, 60, 4, mistura(MADEIRA_BANCO, "#FFFFFF", .12), k + 3);
    t.ret(x + 2, y + 25, 60, 2, rampa(MADEIRA_BANCO)[1]);
    for (const px of [x + 1, x + 58]) { t.ret(px, y + 9, 5, 3, rampa(FERRO)[3]); t.ret(px, y + 9, 5, 1, rampa(FERRO)[5]); }
});
/* banco virado para o norte: vê-se o encosto por trás, e ele cobre quem senta */
movel("jd-banco-n", { w: 2, h: 1, alt: 2, mascara: "..", margem: 4 }, (t, x, y) => {
    for (let k = 0; k < 3; k++) ripa(t, x + 2, y + 3 + k * 4, 60, 4, mistura(MADEIRA_BANCO, "#FFFFFF", .12), k);
    for (const px of [x + 5, x + 56]) barra(t, px, y + 14, 3, 15, FERRO);
}, (t, x, y) => {
    for (let k = 0; k < 3; k++) ripa(t, x + 3, y + 13 + k * 4, 58, 3, mistura(MADEIRA_BANCO, "#000000", .1), k + 5);
    for (const px of [x + 5, x + 56]) { barra(t, px, y + 11, 3, 18, FERRO); t.ret(px - 2, y + 28, 7, 2, rampa(FERRO)[1]); }
    for (const px of [x + 1, x + 58]) { t.ret(px, y + 10, 5, 3, rampa(FERRO)[3]); t.ret(px, y + 10, 5, 1, rampa(FERRO)[5]); }
});
/* bancos de lado: "l" olha para o leste (encosto a oeste), "o" olha para o oeste */
for (const lado of ["l", "o"]) movel(`jd-banco-${lado}`, { w: 1, h: 2, alt: 10, mascara: "..", margem: 4 }, (t, x, y) => {
    const e = lado === "l", xa = e ? x + 9 : x + 5, xe = e ? x + 3 : x + 24, c = rampa(MADEIRA_BANCO);
    for (const py of [y + 10, y + 52]) { barra(t, x + 6, py + 4, 20, 3, FERRO); barra(t, e ? x + 24 : x + 5, py + 2, 3, 7, FERRO); }
    for (let k = 0; k < 3; k++) { const rx = xa + k * 6; t.ret(rx, y + 5, 5, 53, mistura(MADEIRA_BANCO, "#FFFFFF", .12)); t.ret(rx, y + 5, 1, 53, c[5]); t.ret(rx + 4, y + 5, 1, 53, c[1]); t.ret(rx, y + 5, 5, 1, c[5]); t.ret(rx, y + 56, 5, 2, c[1]); }
    // o encosto sobe: uma faixa de ripas com a testa no pé
    t.ret(xe, y - 6, 5, 56, c[3]); t.ret(xe, y - 6, 5, 1, c[5]); t.ret(xe, y - 6, 1, 56, c[e ? 5 : 3]); t.ret(xe + 4, y - 6, 1, 56, c[e ? 2 : 1]);
    for (let j = 8; j < 50; j += 14) t.ret(xe, y - 6 + j, 5, 1, c[1]);
    t.ret(xe, y + 50, 5, 9, c[2]); t.ret(xe, y + 50, 5, 1, c[4]);
    barra(t, xe + 1, y + 57, 3, 5, FERRO);
});
/* poste de luz de praça */
movel("poste-luz", { w: 1, h: 1, alt: 64, margem: 12, sombra: false }, (t, x, y) => {
    const f = rampa("#2C2E33"), cx = x + 16;
    sombraChao(t, cx + 6, y + 27, 10, 3, 60);
    for (let j = 0; j < 14; j++) for (let i = -8; i <= 8; i++) if ((i / 8) ** 2 + (j / 14) ** 2 < 1 && (i + j) % 2 === 0) t.ponto(cx + i, y - 58 + j - 4, [255, 236, 170, 60]);
    t.ret(cx - 5, y + 23, 10, 5, f[2]); t.ret(cx - 5, y + 23, 10, 1, f[4]); t.ret(cx - 3, y + 18, 6, 5, f[3]); t.ret(cx - 3, y + 18, 1, 5, f[5]);
    barra(t, cx - 1, y - 40, 3, 59, "#2C2E33");
    t.ret(cx - 2, y - 14, 5, 2, f[4]);
    // a lanterna
    t.ret(cx - 4, y - 43, 9, 3, f[3]); t.ret(cx - 4, y - 43, 9, 1, f[5]);
    t.ret(cx - 4, y - 56, 9, 13, hex("#FBE9A8")); t.ret(cx - 3, y - 55, 3, 11, hex("#FFF7D6")); t.ret(cx - 4, y - 56, 1, 13, f[2]); t.ret(cx + 4, y - 56, 1, 13, f[1]); t.ret(cx, y - 56, 1, 13, f[2]);
    t.ret(cx - 6, y - 59, 13, 3, f[3]); t.ret(cx - 6, y - 59, 13, 1, f[5]); t.ret(cx - 3, y - 62, 7, 3, f[2]); t.ret(cx - 1, y - 64, 3, 2, f[4]);
});
movel("lixeira-rua", { w: 1, h: 1, alt: 6, margem: 4 }, (t, x, y, o) => {
    const c = o.cor ?? "#3F7B55";
    barra(t, x + 15, y + 14, 3, 14, FERRO);
    cilindro(t, x + 9, y + 2, 14, 18, c, { corBoca: "#151416" });
    t.ret(x + 9, y + 9, 14, 1, rampa(c)[1]); t.ret(x + 13, y + 11, 6, 4, hex("#F5F1E8")); t.ret(x + 15, y + 12, 2, 2, rampa(c)[2]);
});
/* mastros com bandeira (a bandeira tremula) */
function mastro(t, x, y, q, pintarBandeira) {
    const cx = x + 13;
    sombraChao(t, cx + 6, y + 27, 9, 3, 55);
    t.ret(cx - 4, y + 22, 9, 6, rampa(P.pedra)[2]); t.ret(cx - 4, y + 22, 9, 1, rampa(P.pedra)[5]);
    barra(t, cx - 1, y - 74, 3, 97, "#B9BEC6");
    esfera(t, cx + .5, y - 77, 2.5, 2.5, P.ouro);
    const fw = 34, fh = 22, f = new Array(fw * fh);
    pintarBandeira((i, j, cor) => { if (i >= 0 && j >= 0 && i < fw && j < fh) f[j * fw + i] = cor; }, fw, fh);
    for (let i = 0; i < fw; i++) {
        const onda = Math.sin(i / 5.2 - q * Math.PI / 2), dy = Math.round(onda * (1 + i / 14)), luz = Math.cos(i / 5.2 - q * Math.PI / 2);
        for (let j = 0; j < fh; j++) { const c = f[j * fw + i]; if (!c) continue; t.ponto(cx + 2 + i, y - 72 + j + dy, luz > .45 ? mistura(c, "#FFFFFF", .16) : luz < -.45 ? mistura(c, "#1A1230", .22) : c); }
    }
}
movel("mastro-brasil", { w: 1, h: 1, alt: 80, margem: 8, sombra: false, animado: true }, (t, x, y, o) => mastro(t, x, y, o.quadro ?? 0, (p, w, h) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const dx = Math.abs(i - w / 2 + .5) / (w / 2 - 3), dy = Math.abs(j - h / 2 + .5) / (h / 2 - 2.5), r = Math.hypot(i - w / 2 + .5, j - h / 2 + .5);
        let c = hex("#2C9A4B");
        if (dx + dy < 1) c = hex("#F7D23A");
        if (r < 5.2) c = hex("#27418F");
        if (r < 5.2 && Math.abs(j - h / 2 + .5 + (i - w / 2) * .22 - .6) < .9) c = hex("#F4F1E6");
        p(i, j, c);
    }
}));
movel("mastro-imperio", { w: 1, h: 1, alt: 80, margem: 8, sombra: false, animado: true }, (t, x, y, o) => mastro(t, x, y, o.quadro ?? 0, (p, w, h) => {
    const tmp = { ponto: (i, j, c) => p(Math.round(i), Math.round(j), c) };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(i, j, i === 0 || j === 0 || i === w - 1 || j === h - 1 ? hex(P.ouro) : hex("#2A2420"));
    emblema(tmp, w / 2 - 6, 3, 12, P.ouro, { relevo: false });
}));
/* totem de boas-vindas */
movel("totem-boas-vindas", { w: 1, h: 1, alt: 46, margem: 6 }, (t, x, y) => {
    const c = rampa("#2A2420");
    t.ret(x + 3, y - 40, 26, 67, c[3]); t.ret(x + 3, y - 40, 2, 67, c[5]); t.ret(x + 25, y - 40, 4, 67, c[1]);
    t.ret(x + 3, y - 42, 26, 3, hex(P.ouro)); t.ret(x + 3, y - 42, 26, 1, hex(P.ouroClaro));
    emblema(t, x + 8, y - 36, 15, P.ouro);
    escrever(t, x + 5, y - 11, "SEDE", hex(P.ouroClaro));
    t.ret(x + 6, y, 20, 1, hex(P.ouroVelho));
    for (let k = 0; k < 3; k++) t.ret(x + 7, y + 5 + k * 5, 14 - k * 3, 2, [243, 217, 138, 150]);
    t.ret(x + 2, y + 24, 28, 4, rampa(P.pedra)[2]); t.ret(x + 2, y + 24, 28, 1, rampa(P.pedra)[5]);
});
/* bicicletário com duas bicicletas */
function bicicleta(t, cx, cy, cor) {
    const p = hex("#1F1F22"), c = rampa(cor), a = hex("#B9BEC6");
    for (const dx of [-9, 9]) { for (let an = 0; an < 28; an++) { const r = an / 28 * Math.PI * 2; t.ponto(cx + dx + Math.cos(r) * 6, cy + Math.sin(r) * 6, p); } t.ponto(cx + dx, cy, a); t.linha(cx + dx, cy, cx + dx + 4, cy + 4, a); t.linha(cx + dx, cy, cx + dx - 4, cy - 4, a); }
    t.linha(cx - 9, cy, cx - 2, cy - 9, c[3]); t.linha(cx - 2, cy - 9, cx + 6, cy - 9, c[4]); t.linha(cx + 6, cy - 9, cx + 9, cy, c[3]); t.linha(cx - 2, cy - 9, cx + 1, cy, c[2]); t.linha(cx + 1, cy, cx - 9, cy, c[2]); t.linha(cx + 1, cy, cx + 6, cy - 9, c[3]);
    t.ret(cx - 5, cy - 12, 6, 2, p); t.ret(cx - 2, cy - 11, 1, 3, a); t.linha(cx + 6, cy - 9, cx + 5, cy - 13, a); t.ret(cx + 3, cy - 14, 5, 1, p);
}
movel("bicicletario", { w: 3, h: 1, alt: 12, margem: 4 }, (t, x, y) => {
    barra(t, x + 3, y + 25, 90, 2, "#8E9299");
    for (let k = 0; k < 5; k++) { const bx = x + 8 + k * 19; barra(t, bx, y + 8, 2, 18, "#8E9299"); barra(t, bx + 9, y + 8, 2, 18, "#8E9299"); barra(t, bx, y + 7, 11, 2, "#B9BEC6"); }
    bicicleta(t, x + 28, y + 18, "#C24A3F"); bicicleta(t, x + 66, y + 19, "#3F6FA8");
});

/* A FONTE DO EMBLEMA: bacia de pedra, taça no meio e a estátua dourada da Império. A água anda. */
movel("fonte-emblema", { w: 5, h: 5, alt: 10, margem: 8, sombra: false, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, cx = x + 80, cy = y + 82, st = rampa("#CFC6B3"), RX = 76, RY = 58;
    sombraChao(t, cx + 7, cy + 14, 80, 60, 60);
    // parede de fora e borda
    t.elipse(cx, cy + 12, RX, RY, st[0]); t.elipse(cx, cy + 10, RX, RY, st[2]);
    for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI, px = cx + Math.cos(an) * RX, py = cy + Math.sin(an) * RY; if (a % 2 === 0) t.ret(Math.round(px), Math.round(py) + 1, 1, 9, st[1]); }
    t.elipse(cx, cy, RX, RY, st[4]);
    for (let a = 0; a < 200; a++) { const an = Math.PI * (.95 + a / 200 * .75); t.ponto(cx + Math.cos(an) * (RX - 1), cy + Math.sin(an) * (RY - 1), st[5]); t.ponto(cx + Math.cos(an) * (RX - 2), cy + Math.sin(an) * (RY - 2), st[5]); }
    for (let a = 0; a < 28; a++) { const an = a / 28 * Math.PI * 2 + .1; t.linha(cx + Math.cos(an) * (RX - 8), cy + Math.sin(an) * (RY - 8), cx + Math.cos(an) * RX, cy + Math.sin(an) * RY, st[2]); }
    t.elipse(cx, cy, RX - 8, RY - 8, st[1]); t.elipse(cx, cy + 1, RX - 9, RY - 9, st[0]);
    // a água: ondas em anéis que saem do meio
    for (let j = -RY; j <= RY; j++) for (let i = -RX; i <= RX; i++) {
        const dIn = (i / (RX - 9)) ** 2 + ((j - 1) / (RY - 9)) ** 2, dAg = (i / (RX - 11)) ** 2 + ((j - 6) / (RY - 14)) ** 2;
        if (dIn > 1 || dAg > 1) continue;
        let c = agua(i + 300, j + 300, q, .25 + .5 * (1 - dAg));
        const r = Math.hypot(i, (j - 6) * 1.32), anel = ((r - q * 3.5) % 14 + 14) % 14;
        if (r > 22 && anel < 1.6 && h2(i >> 1, j >> 1, 551) < .8) c = mistura(c, "#FFFFFF", .4);
        t.ponto(cx + i, cy + j, c);
    }
    // sombra da borda na água (a borda de trás faz sombra para dentro)
    for (let i = -RX; i <= RX; i++) { const jy = -Math.sqrt(Math.max(0, 1 - (i / (RX - 11)) ** 2)) * (RY - 14) + 6; for (let k = 0; k < 4; k++) t.ponto(cx + i, cy + Math.round(jy) + k, [20, 40, 80, 70 - k * 14]); }
    // pedestal, e a taça por cima dele (um prato fundo de pedra, cheio d'água)
    const TY = cy - 20;
    t.elipse(cx + 2, cy + 13, 24, 8, [20, 40, 80, 90]);
    t.ret(cx - 13, cy + 5, 26, 6, st[2]); t.ret(cx - 13, cy + 5, 26, 1, st[4]); t.elipse(cx, cy + 11, 13, 3, st[1]);
    cilindro(t, cx - 9, cy - 10, 18, 18, "#C4BBA8", { boca: false });
    for (let j = 0; j <= 13; j++) { const w = Math.round(31 - j * 1.55 - (j > 9 ? (j - 9) * 1.2 : 0)); for (let i = -w; i <= w; i++) { const v = (i + w) / (2 * w); t.ponto(cx + i, TY + j, st[v < .12 ? 4 : v < .3 ? 5 : v < .55 ? 3 : v < .8 ? 2 : 1]); } if (j === 6) for (let i = -w; i <= w; i++) if (i % 2) t.ponto(cx + i, TY + j, st[1]); }
    t.elipse(cx, TY, 31, 9, st[4]);
    for (let a = 0; a < 90; a++) { const an = Math.PI * (1 + a / 90 * .62); t.ponto(cx + Math.cos(an) * 30, TY + Math.sin(an) * 8, st[5]); }
    t.elipse(cx, TY, 27, 6.5, st[1]);
    for (let j = -6; j <= 6; j++) for (let i = -26; i <= 26; i++) if ((i / 26) ** 2 + ((j - 1) / 5.5) ** 2 <= 1) t.ponto(cx + i, TY + j, agua(i + 500, j + 500 + q * 3, q, .3));
    // a água transborda da taça em fios e espirra na bacia
    [18, 52, 90, 128, 162].forEach((grau, n) => {
        const an = grau * Math.PI / 180, fx = Math.round(cx + Math.cos(an) * 30), y0 = Math.round(TY + Math.sin(an) * 8) + 1, y1 = Math.round(cy + 9 + Math.sin(an) * 17), larg = n === 2 ? 3 : 2;
        for (let yy = y0; yy <= y1; yy++) for (let k = 0; k < larg; k++) { const fase = (yy * 2 + q * 5 + k * 3 + n * 4) % 8; t.ponto(fx + k, yy, fase < 2 ? [255, 255, 255, 240] : fase < 5 ? [200, 236, 246, 215] : [150, 210, 234, 190]); }
        for (let k = 0; k < 10; k++) { const a2 = k / 10 * Math.PI * 2 + q * .8; t.ponto(fx + 1 + Math.cos(a2) * (4 + (q + n) % 3), y1 + 1 + Math.sin(a2) * (1.5 + ((q + n) % 3) * .4), [255, 255, 255, 225]); }
    });
    // base da estátua e o emblema dourado
    t.ret(cx - 8, cy - 31, 16, 11, st[3]); t.ret(cx - 8, cy - 31, 16, 1, st[5]); t.ret(cx - 8, cy - 31, 2, 11, st[4]); t.ret(cx + 5, cy - 31, 3, 11, st[1]); t.ret(cx - 10, cy - 22, 20, 3, st[2]); t.ret(cx - 10, cy - 22, 20, 1, st[4]);
    const lado = 36, ae = alturaDoEmblema(lado);
    emblema(t, cx - lado / 2, cy - 31 - ae, lado, P.ouro);
    // um brilho que passeia pelo ouro
    const [bx, by] = [[-9, -ae + 8], [8, -ae + 20], [-4, -14], [11, -ae + 30]][q];
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) t.ponto(cx + bx + dx, cy - 31 + by + dy, [255, 255, 255, dx || dy ? 170 : 255]);
});

/* ==================== 3. DECK DE IOGA ==================== */
movel("tapete-ioga", { w: 1, h: 2, mascara: "..", rasteiro: true }, (t, x, y, o) => {
    const c = rampa(o.cor ?? "#7A5CB0");
    t.ret(x + 7, y + 6, 21, 54, [26, 20, 44, 70]);
    t.ret(x + 5, y + 4, 21, 54, c[3]); t.ret(x + 5, y + 4, 21, 1, c[5]); t.ret(x + 5, y + 4, 1, 54, c[4]); t.ret(x + 25, y + 4, 1, 54, c[1]); t.ret(x + 5, y + 57, 21, 1, c[1]);
    for (let j = 9; j < 54; j += 3) for (let i = 7; i < 24; i += 2) t.ponto(x + i + (j % 2), y + j, c[2]);
    t.ret(x + 7, y + 6, 17, 2, c[4]); t.ret(x + 7, y + 54, 17, 2, c[4]);
});
movel("tapete-ioga-enrolado", { w: 1, h: 1, mascara: ".", margem: 2 }, (t, x, y, o) => {
    const c = rampa(o.cor ?? "#3F9A8C");
    for (let i = 0; i < 22; i++) for (let j = 0; j < 7; j++) t.ponto(x + 5 + i, y + 16 + j, c[j < 1 ? 5 : j < 3 ? 4 : j < 5 ? 3 : 1]);
    t.elipse(x + 5, y + 19.5, 2.5, 3.5, c[2]); t.ponto(x + 5, y + 19, c[0]); t.ponto(x + 4, y + 20, c[5]);
    t.ret(x + 11, y + 16, 2, 7, hex("#2A2420")); t.ret(x + 20, y + 16, 2, 7, hex("#2A2420"));
});
movel("zafu", { w: 1, h: 1, mascara: ".", margem: 2 }, (t, x, y, o) => {
    const c = o.cor ?? "#C0563F";
    esfera(t, x + 16, y + 19, 10, 6.5, c); t.elipse(x + 16, y + 16, 8, 3.5, rampa(c)[4]); t.ret(x + 7, y + 19, 18, 1, rampa(c)[1]); t.ponto(x + 16, y + 16, rampa(c)[1]);
});
/* jardim de pedras: areia penteada em volta das rochas */
movel("jardim-zen", { w: 3, h: 2, alt: 2, margem: 4 }, (t, x, y) => {
    const m = rampa("#6B4A32"), a = rampa("#E6D9B8", .6), pedras = [[26, 24, 9, 6], [62, 36, 12, 8], [74, 18, 5, 4]];
    t.ret(x + 2, y + 4, 92, 52, m[2]); t.ret(x + 2, y + 4, 92, 1, m[5]); t.ret(x + 2, y + 4, 1, 52, m[4]); t.ret(x + 2, y + 52, 92, 4, m[1]); t.ret(x + 93, y + 4, 1, 52, m[1]);
    for (let j = 0; j < 44; j++) for (let i = 0; i < 86; i++) {
        let d = 1e9, n = 0;
        pedras.forEach(([px, py, rx], k) => { const dd = Math.hypot((i - px + 5), (j - py + 7) * 1.3) - rx; if (dd < d) { d = dd; n = k; } });
        const sulco = d < 14 ? Math.floor(d) % 4 === 0 : (j % 4 === 0);
        t.ponto(x + 5 + i, y + 7 + j, a[sulco ? 1 : h2(i, j, 561) < .1 ? 5 : 3]);
    }
    for (const [px, py, rx, ry] of pedras) { t.elipse(x + px + 2, y + py + 3, rx, ry * .6, [26, 20, 44, 70]); esfera(t, x + px, y + py - 2, rx, ry, "#77736C"); t.elipse(x + px - 2, y + py - ry + 1, rx * .5, 1.5, rampa("#6E9A48")[3]); }
    t.linha(x + 10, y + 46, x + 24, y + 40, m[4]); for (let k = 0; k < 4; k++) t.ret(x + 8 + k * 2, y + 46, 1, 3, m[3]);
});
movel("lanterna-pedra", { w: 1, h: 1, alt: 24, margem: 4 }, (t, x, y) => {
    const p = rampa("#A7A196"), cx = x + 16;
    t.ret(cx - 7, y + 22, 14, 5, p[2]); t.ret(cx - 7, y + 22, 14, 1, p[4]);
    t.ret(cx - 3, y + 6, 6, 16, p[3]); t.ret(cx - 3, y + 6, 1, 16, p[5]); t.ret(cx + 2, y + 6, 1, 16, p[1]);
    t.ret(cx - 7, y + 2, 14, 4, p[3]); t.ret(cx - 7, y + 2, 14, 1, p[5]);
    t.ret(cx - 6, y - 9, 12, 11, p[2]); t.ret(cx - 6, y - 9, 1, 11, p[4]); t.ret(cx - 3, y - 7, 6, 7, hex("#F7D98A")); t.ret(cx - 3, y - 7, 2, 7, hex("#FFF3CC")); t.ret(cx, y - 7, 1, 7, p[1]);
    for (let j = 0; j < 7; j++) { const w = 4 + j * 1.6; t.ret(Math.round(cx - w), y - 17 + j, Math.round(w * 2), 1, p[j < 2 ? 5 : j < 5 ? 3 : 1]); }
    t.ret(cx - 1, y - 21, 3, 4, p[4]); t.ponto(cx - 12, y - 11, p[3]); t.ponto(cx + 11, y - 11, p[1]);
});

/* ==================== 4. O JARDIM DO SUL ==================== */
function chama(t, cx, base, alt, larg, q, s) {
    const cores = ["#D9482B", "#F0812A", "#F9B93A", "#FDE98A"];
    for (let n = 0; n < 4; n++) {
        const a = alt * (1 - n * .2), l = larg * (1 - n * .23);
        for (let j = 0; j < a; j++) {
            const u = j / a, perfil = Math.sqrt(1 - u) * (u < .18 ? .55 + u / .18 * .45 : 1) * (1 + .25 * Math.sin(u * 7 + q * 1.9 + s + n));
            const w = l * perfil, dx = Math.sin(u * 5 + q * 2.2 + s) * 3.4 * u;
            for (let i = -w; i <= w; i++) t.ponto(cx + dx + i, base - j, hex(cores[n]));
        }
    }
}
movel("fogueira", { w: 2, h: 2, alt: 14, margem: 8, sombra: false, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, cx = x + 32, cy = y + 40, m = rampa("#6B4630"), rnd = sorteio(91);
    sombraChao(t, cx + 3, cy + 8, 31, 16, 60);
    t.elipse(cx, cy + 1, 23, 14, hex("#2B2422")); t.elipse(cx - 1, cy, 19, 11, hex("#3A2E2A"));
    const pedra = k => { const an = k / 12 * Math.PI * 2 + .2; esfera(t, cx + Math.cos(an) * 25, cy + 1 + Math.sin(an) * 15, 6.2, 5, k % 3 === 0 ? "#B3ACA0" : k % 3 === 1 ? "#99938A" : "#8A857D"); };
    for (let k = 0; k < 12; k++) if (Math.sin(k / 12 * Math.PI * 2 + .2) < 0) pedra(k);
    for (let k = 0; k < 16; k++) { const an = rnd() * Math.PI * 2, d = Math.sqrt(rnd()); t.ponto(cx + Math.cos(an) * d * 17, cy + Math.sin(an) * d * 9, hex(["#F9B93A", "#E0562B", "#8A2F1E"][(k + q) % 3])); }
    for (const [ax, ay, bx, by] of [[-17, 5, 12, -5], [16, 6, -11, -4], [-3, 9, 4, -7]]) {
        for (let d = -2; d <= 2; d++) t.linha(cx + ax, cy + ay + d, cx + bx, cy + by + d, m[d < -1 ? 5 : d < 1 ? 3 : 1]);
        t.disco(cx + ax, cy + ay, 2.6, hex("#D9B98A")); t.ponto(cx + ax, cy + ay, m[2]);
        t.ponto(cx + (ax + bx) / 2, cy + (ay + by) / 2 + 1, hex("#F0812A"));
    }
    chama(t, cx - 8, cy, 19, 6, q, 1); chama(t, cx + 7, cy + 1, 21, 6.5, q, 2.3); chama(t, cx, cy + 3, 31, 9, q, 4.1);
    for (let k = 0; k < 6; k++) { const sx = cx - 10 + h2(k, q, 571) * 20, sy = cy - 22 - h2(k, q, 573) * 20; t.ponto(sx, sy, hex(k % 2 ? "#FDE98A" : "#F0812A")); }
    for (let k = 0; k < 12; k++) if (Math.sin(k / 12 * Math.PI * 2 + .2) >= 0) pedra(k);
});
movel("tronco-assento", { w: 1, h: 1, mascara: ".", margem: 3 }, (t, x, y, o) => {
    const c = "#74513A", r = rampa("#D8B98C");
    cilindro(t, x + 7, y + 9, 18, 19, c, { boca: false });
    for (let j = 12; j < 27; j += 3) for (let i = 8; i < 24; i += 2) if (h2(i, j, 581) < .4) t.ret(x + i, y + j, 1, 3, rampa(c)[1]);
    t.elipse(x + 16, y + 11, 9, 4.5, rampa(c)[1]); t.elipse(x + 16, y + 11, 8, 3.6, r[3]); t.elipse(x + 16, y + 11, 5, 2.2, r[2]); t.elipse(x + 16, y + 11, 3, 1.2, r[4]); t.ponto(x + 16, y + 11, r[1]); t.ponto(x + 11, y + 9, r[5]);
});
movel("tronco-deitado", { w: 2, h: 1, mascara: "..", margem: 3 }, (t, x, y) => {
    const c = rampa("#74513A"), r = rampa("#D8B98C");
    for (let j = 0; j < 14; j++) for (let i = 0; i < 54; i++) { let k = j < 2 ? 4 : j < 5 ? 3 : j < 10 ? 2 : 1; if (h2(i >> 2, j, 583) < .25) k--; if (j === 1 && h2(i, 0, 585) < .3) k = 5; t.ponto(x + 8 + i, y + 11 + j, c[limita(k, 0, 5)]); }
    t.elipse(x + 8, y + 18, 4, 7, c[1]); t.elipse(x + 8, y + 18, 3, 6, r[3]); t.elipse(x + 8, y + 18, 1.5, 3.5, r[2]); t.ponto(x + 8, y + 18, r[1]);
    t.ret(x + 30, y + 8, 3, 4, c[3]); t.elipse(x + 31, y + 8, 2, 1.2, r[3]);
    t.elipse(x + 44, y + 12, 5, 2, rampa("#6E9A48")[3]); t.ponto(x + 42, y + 11, rampa("#6E9A48")[5]);
});
movel("lenha", { w: 1, h: 1, alt: 6, margem: 3 }, (t, x, y) => {
    const c = rampa("#74513A"), r = rampa("#D8B98C");
    for (const [dx, dy] of [[7, 22], [16, 22], [25, 22], [11, 14], [21, 14], [16, 6]]) { t.disco(x + dx, y + dy, 5, c[2]); t.disco(x + dx, y + dy, 4, r[3]); t.disco(x + dx, y + dy, 2, r[2]); t.ponto(x + dx, y + dy, r[1]); t.ponto(x + dx - 2, y + dy - 2, r[5]); }
});
/* pérgola: quatro postes e o telhado ripado (que passa por cima de quem está embaixo) */
movel("pergola-poste", { w: 1, h: 1, alt: 18, margem: 4 }, (t, x, y) => {
    const c = rampa("#8A5E3A"), p = rampa(P.pedra);
    t.ret(x + 12, y - 14, 8, 40, c[3]); t.ret(x + 12, y - 14, 2, 40, c[5]); t.ret(x + 18, y - 14, 2, 40, c[1]);
    for (let j = -10; j < 24; j += 5) t.ponto(x + 15, y + j, c[2]);
    t.ret(x + 9, y + 21, 14, 6, p[2]); t.ret(x + 9, y + 21, 14, 1, p[5]);
});
movel("pergola-teto", { w: 6, h: 4, mascara: ".".repeat(24), tudoAcima: true, sombra: false, margem: 12, alt: 24 }, (t, x, y, o) => {
    const c = rampa("#8A5E3A"), cl = rampa("#B07E50"), X0 = x + 2, X1 = x + 190, Y0 = y - 22, Y1 = y + 90;
    for (const by of [Y0 + 5, Y1 - 12]) { t.ret(X0 - 6, by, X1 - X0 + 12, 7, c[2]); t.ret(X0 - 6, by, X1 - X0 + 12, 1, c[4]); t.ret(X0 - 6, by + 6, X1 - X0 + 12, 1, c[0]); }
    for (let bx = X0 + 4; bx < X1 - 4; bx += 23) { t.ret(bx, Y0 - 3, 5, Y1 - Y0 + 6, c[3]); t.ret(bx, Y0 - 3, 1, Y1 - Y0 + 6, c[5]); t.ret(bx + 4, Y0 - 3, 1, Y1 - Y0 + 6, c[1]); t.ret(bx, Y1 + 1, 5, 2, c[1]); }
    for (let by = Y0 + 1; by < Y1 - 1; by += 13) { t.ret(X0 - 2, by, X1 - X0 + 4, 2, cl[4]); t.ret(X0 - 2, by, X1 - X0 + 4, 1, cl[5]); t.ret(X0 - 2, by + 2, X1 - X0 + 4, 1, cl[1]); }
    // a primavera (buganvília) tomando um canto do telhado
    const v = "#3F7F49", rosa = ["#D8459A", "#EE7AB8", "#B92F7E"];
    for (const [dx, dy, r] of [[18, 14, 17], [44, 8, 13], [10, 40, 13], [66, 14, 10], [30, 30, 12], [8, 62, 9], [86, 6, 8]]) folhagem(t, X0 + dx, Y0 + dy, r, v, dx + dy);
    flores(t, X0 + 30, Y0 + 22, 40, 24, rosa, 70, 3, 1.9); flores(t, X0 + 10, Y0 + 56, 10, 14, rosa, 16, 5, 1.8); flores(t, X0 + 76, Y0 + 10, 16, 8, rosa, 16, 7, 1.7);
    for (const [dx, comp] of [[4, 18], [12, 11], [26, 8]]) for (let k = 0; k < comp; k++) { t.ponto(X0 - 4 + dx + Math.round(Math.sin(k / 3) * 1.5), Y1 - 6 + k, rampa(v)[k % 3 ? 3 : 4]); if (k % 4 === 2) t.ponto(X0 - 3 + dx, Y1 - 6 + k, hex(rosa[k % 3])); }
});
movel("mesa-jardim", { w: 2, h: 2, alt: 4, margem: 4 }, (t, x, y) => {
    const c = "#9C6B43";
    for (const px of [x + 8, x + 50]) { t.ret(px, y + 44, 6, 14, rampa(c)[1]); t.ret(px, y + 44, 1, 14, rampa(c)[3]); }
    madeira(t, x + 3, y + 5, 58, 38, c, { tabua: 7, s: 5 });
    t.ret(x + 3, y + 5, 58, 1, rampa(c)[5]); t.ret(x + 3, y + 5, 1, 38, rampa(c)[5]); t.ret(x + 60, y + 5, 1, 38, rampa(c)[2]);
    t.ret(x + 3, y + 43, 58, 6, rampa(c)[1]); t.ret(x + 3, y + 43, 58, 1, rampa(c)[3]); t.ret(x + 3, y + 48, 58, 1, rampa(c)[0]);
    // em cima: notebook, caderno, jarra com flores, xícaras
    t.ret(x + 10, y + 12, 14, 9, hex("#C3C7CC")); t.ret(x + 11, y + 13, 12, 6, hex("#1B2733")); t.ret(x + 12, y + 14, 6, 1, hex(P.telaLuz)); t.ret(x + 12, y + 16, 9, 1, hex(P.led)); t.ret(x + 9, y + 21, 16, 5, hex("#D9DCE0")); t.ret(x + 9, y + 25, 16, 1, hex("#8E9299"));
    t.ret(x + 40, y + 26, 11, 9, hex("#F5F1E8")); t.ret(x + 40, y + 26, 2, 9, hex(P.ouro)); for (let k = 0; k < 3; k++) t.ret(x + 43, y + 28 + k * 2, 6, 1, hex("#9AA0A8"));
    cilindro(t, x + 28, y + 12, 7, 9, "#9ED8EA", { boca: false }); flores(t, x + 31, y + 9, 5, 4, ["#E8506B", "#F4D35E", "#F7F2E4"], 6, 2, 1.5); t.ret(x + 30, y + 10, 1, 3, rampa("#4E9148")[2]);
    for (const [dx, dy] of [[46, 12], [22, 32]]) { t.disco(x + dx, y + dy, 3, hex("#F5F1E8")); t.disco(x + dx, y + dy, 1.6, hex("#5A3A28")); t.ponto(x + dx + 3, y + dy, hex("#D9DCE0")); }
});
movel("jd-banqueta", { w: 1, h: 1, mascara: ".", margem: 3 }, (t, x, y, o) => {
    const c = rampa("#9C6B43"), al = o.cor ?? null;
    for (const dx of [9, 15, 21]) { t.ret(x + dx, y + 17, 2, 10, c[1]); t.ponto(x + dx, y + 17, c[3]); }
    t.elipse(x + 16, y + 17, 9, 5, c[1]); t.elipse(x + 16, y + 15, 9, 5, c[3]); t.elipse(x + 15, y + 14, 7, 3.5, c[4]);
    if (al) { t.elipse(x + 16, y + 14, 8, 4.2, rampa(al)[2]); t.elipse(x + 15.5, y + 13.5, 6.5, 3.2, rampa(al)[4]); }
});
/* rede de descanso num cavalete de madeira */
movel("rede", { w: 3, h: 1, alt: 24, mascara: "x.x", margem: 6, sombra: false }, (t, x, y, o) => {
    const m = rampa("#8A5E3A"), cores = o.cores ?? ["#EFE3C8", "#E0803A", "#2F8C86", "#EFE3C8", "#C0563F"];
    sombraChao(t, x + 50, y + 27, 42, 4, 60);
    barra(t, x + 8, y + 24, 80, 3, "#8A5E3A");
    for (const [bx, dir] of [[10, -1], [86, 1]]) for (let k = 0; k < 44; k++) { const px = x + bx + dir * Math.round(k * .14), py = y + 25 - k; t.ret(px - 2, py, 4, 1, m[3]); t.ponto(px - 2, py, m[5]); t.ponto(px + 1, py, m[1]); }
    const ax = x + 5, bx2 = x + 91, ay = y - 17;
    for (let i = 0; i <= bx2 - ax; i++) {
        const u = i / (bx2 - ax), cai = Math.sin(u * Math.PI), topo = Math.round(ay + cai * 24), esp = Math.round(cai * 9);
        if (esp < 2) { t.ponto(ax + i, topo, hex("#E9DFC9")); t.ponto(ax + i, topo + 1, hex("#B7AB93")); continue; }
        const c = rampa(cores[Math.floor(i / 6) % cores.length]);
        for (let j = 0; j < esp; j++) t.ponto(ax + i, topo + j, c[j < 1 ? 5 : j < esp * .4 ? 4 : j < esp * .75 ? 3 : 1]);
        if (i % 3 === 0) t.ponto(ax + i, topo + esp, hex("#E9DFC9"));
    }
});
movel("mesa-piquenique", { w: 2, h: 3, alt: 2, mascara: "..xx..", margem: 4 }, (t, x, y) => {
    const c = "#A8744A", e = rampa(c);
    for (const px of [x + 9, x + 50]) { t.ret(px, y + 22, 4, 8, e[1]); t.ret(px, y + 58, 5, 16, e[1]); t.ret(px, y + 80, 4, 10, e[1]); t.ponto(px, y + 58, e[3]); }
    ripa(t, x + 3, y + 13, 58, 5, c, 1); ripa(t, x + 3, y + 18, 58, 4, c, 2); t.ret(x + 3, y + 22, 58, 2, e[1]);
    for (let k = 0; k < 4; k++) ripa(t, x + 1, y + 30 + k * 6, 62, 6, mistura(c, "#FFFFFF", .1), k + 3);
    t.ret(x + 1, y + 54, 62, 5, e[1]); t.ret(x + 1, y + 54, 62, 1, e[2]);
    // toalha xadrez no meio, com a cesta e as frutas
    for (let j = 0; j < 24; j++) for (let i = 0; i < 22; i++) t.ponto(x + 21 + i, y + 30 + j, hex(((i >> 2) + (j >> 2)) & 1 ? "#D4483C" : "#F7F2E4"));
    t.ret(x + 21, y + 54, 22, 3, hex("#B43A30"));
    esfera(t, x + 31, y + 40, 6, 4.5, "#C79A5E"); t.ret(x + 26, y + 36, 11, 1, rampa("#C79A5E")[1]); t.disco(x + 29, y + 37, 2, hex("#E8506B")); t.disco(x + 33, y + 37, 2, hex("#F4D35E"));
    t.disco(x + 10, y + 36, 3, hex("#F5F1E8")); t.disco(x + 52, y + 46, 3, hex("#F5F1E8")); t.ret(x + 48, y + 34, 3, 6, hex("#3F7B55")); t.ponto(x + 49, y + 33, hex("#E9DFC9"));
    ripa(t, x + 3, y + 70, 58, 5, c, 7); ripa(t, x + 3, y + 75, 58, 4, c, 8); t.ret(x + 3, y + 79, 58, 2, e[1]);
});
movel("toalha-piquenique", { w: 2, h: 2, mascara: "....", rasteiro: true }, (t, x, y, o) => {
    const a = hex(o.cor ?? "#D4483C"), b = hex("#F7F2E4");
    t.ret(x + 8, y + 9, 52, 50, [26, 20, 44, 60]);
    for (let j = 0; j < 50; j++) for (let i = 0; i < 52; i++) { const xi = (i >> 2) & 1, yj = (j >> 2) & 1; t.ponto(x + 6 + i, y + 7 + j, xi && yj ? a : xi || yj ? mistura(a, b, .5) : b); }
    t.ret(x + 6, y + 7, 52, 1, [255, 255, 255, 90]); t.ret(x + 6, y + 56, 52, 1, [0, 0, 0, 50]);
    for (let i = 0; i < 9; i++) t.ret(x + 49 + i, y + 7, 1, 9 - i, mistura(a, "#000000", .25));
});
movel("cesta-piquenique", { w: 1, h: 1, mascara: ".", margem: 2 }, (t, x, y) => {
    const c = rampa("#C79A5E");
    for (let j = 0; j < 10; j++) for (let i = 0; i < 16; i++) t.ponto(x + 6 + i, y + 14 + j, c[(i + j) % 3 === 0 ? 1 : j < 2 ? 5 : 3]);
    t.ret(x + 5, y + 13, 18, 2, c[4]); for (let a = 0; a < 16; a++) { const an = Math.PI + a / 15 * Math.PI; t.ponto(x + 14 + Math.cos(an) * 8, y + 13 + Math.sin(an) * 7, c[2]); }
    t.ret(x + 7, y + 11, 6, 3, hex("#D4483C")); t.ret(x + 15, y + 10, 2, 4, hex("#3F7B55"));
    t.disco(x + 26, y + 22, 2.5, hex("#E8506B")); t.disco(x + 27, y + 17, 2.2, hex("#F4D35E")); t.ret(x + 24, y + 25, 5, 1, [26, 20, 44, 60]);
});
/* mini-golfe: o gramado em forma de feijão, com a mureta, o buraco e a rampa */
movel("mini-golfe", { w: 5, h: 3, mascara: ".".repeat(15), rasteiro: true }, (t, x, y) => {
    const g = rampa("#4FA85A", .6), b = rampa("#D9D0BE");
    const dentro = (i, j) => Math.min(((i - 44) / 40) ** 2 + ((j - 52) / 34) ** 2, ((i - 114) / 42) ** 2 + ((j - 42) / 30) ** 2, (Math.abs(i - 80) < 22 && Math.abs(j - 46) < 22) ? .9 : 9);
    for (let j = 0; j < 96; j++) for (let i = 0; i < 160; i++) {
        const d = dentro(i, j);
        if (d > 1.16) continue;
        if (d > 1.1) { t.ponto(x + i, y + j, [26, 20, 44, 70]); continue; }
        if (d > .9) { t.ponto(x + i, y + j, b[d > 1.03 ? 1 : (i + j * 2) % 9 === 0 ? 2 : j < 40 ? 5 : 4]); continue; }
        let k = Math.floor((i + j) / 9) & 1 ? 3 : 4; if (h2(i, j, 591) < .08) k--; if (d > .82) k = 2;
        t.ponto(x + i, y + j, g[k]);
    }
    t.disco(x + 128, y + 40, 4, g[1]); t.disco(x + 128, y + 40, 3, hex("#17130F")); t.ponto(x + 127, y + 38, hex("#F5F1E8"));
    t.ret(x + 22, y + 52, 9, 13, rampa("#2E6240")[2]); t.ret(x + 22, y + 52, 9, 1, rampa("#2E6240")[4]); t.disco(x + 26, y + 58, 1.6, hex("#FFFFFF"));
    poligono(t, [[x + 74, y + 34], [x + 90, y + 40], [x + 90, y + 46], [x + 74, y + 40]], rampa("#A8744A")[3]); t.linha(x + 74, y + 34, x + 90, y + 40, rampa("#A8744A")[5]); t.linha(x + 74, y + 40, x + 90, y + 46, rampa("#A8744A")[1]);
    for (let k = 0; k < 4; k++) t.ponto(x + 50 + k * 12, y + 56 - k * 3, [255, 255, 255, 120]);
});
movel("golfe-bandeira", { w: 1, h: 1, alt: 24, mascara: ".", margem: 3, sombra: false }, (t, x, y) => {
    t.ret(x + 16, y - 20, 1, 30, hex("#E9E6E0")); t.ret(x + 17, y - 20, 1, 30, hex("#9AA0A8"));
    poligono(t, [[x + 18, y - 20], [x + 29, y - 16], [x + 18, y - 11]], rampa("#D4483C")[3]); t.linha(x + 18, y - 20, x + 28, y - 16, rampa("#D4483C")[5]);
});
movel("moinho-golfe", { w: 1, h: 1, alt: 34, margem: 12, animado: true }, (t, x, y, o) => {
    const q = o.quadro ?? 0, c = rampa("#F2E9D6"), tl = rampa("#B5522F"), cx = x + 16, hy = y - 8;
    for (let j = 0; j < 30; j++) { const w = 7 + Math.round(j * .2); t.ret(cx - w, y - 3 + j, w * 2, 1, c[j % 6 === 5 ? 2 : 3]); t.ponto(cx - w, y - 3 + j, c[5]); t.ponto(cx + w - 1, y - 3 + j, c[1]); }
    for (let j = 0; j < 8; j++) t.ret(cx - 9 + j, y - 11 + j, 18 - j * 2 + (j ? 0 : 0), 1, tl[j < 2 ? 2 : 3]);
    poligono(t, [[cx - 10, y - 3], [cx, y - 16], [cx + 10, y - 3]], tl[3]); t.linha(cx - 10, y - 3, cx, y - 16, tl[5]);
    t.ret(cx - 4, y + 16, 8, 11, hex("#2A2420")); t.elipse(cx, y + 16, 4, 3, hex("#2A2420"));
    t.ret(cx - 2, y + 2, 4, 5, hex(P.aguaClara));
    const m = rampa("#8A5E3A");
    for (let p = 0; p < 4; p++) {
        const an = q * Math.PI / 8 + p * Math.PI / 2, ex = cx + Math.cos(an) * 15, ey = hy + Math.sin(an) * 15, nx = -Math.sin(an) * 2.5, ny = Math.cos(an) * 2.5;
        t.linha(cx, hy, ex, ey, m[2]);
        poligono(t, [[cx + Math.cos(an) * 5, hy + Math.sin(an) * 5], [ex, ey], [ex + nx * 2, ey + ny * 2], [cx + Math.cos(an) * 5 + nx * 2, hy + Math.sin(an) * 5 + ny * 2]], hex("#EFE3C8"));
        t.linha(ex, ey, ex + nx * 2, ey + ny * 2, m[3]);
    }
    t.disco(cx, hy, 2, m[1]); t.ponto(cx, hy, hex(P.ouro));
});
/* xadrez gigante */
movel("xadrez-tabuleiro", { w: 4, h: 4, mascara: ".".repeat(16), rasteiro: true }, (t, x, y) => {
    const m = rampa("#7A5133"), a = rampa("#E9DFC6", .5), b = rampa("#4B4A52", .5);
    t.ret(x + 3, y + 3, 126, 126, [26, 20, 44, 70]);
    t.ret(x, y, 128, 128, m[2]); t.ret(x, y, 128, 1, m[5]); t.ret(x, y, 1, 128, m[4]); t.ret(x, y + 127, 128, 1, m[0]); t.ret(x + 127, y, 1, 128, m[0]);
    t.ret(x + 7, y + 7, 114, 114, m[0]);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const c = (i + j) & 1 ? b : a; t.ret(x + 8 + i * 14, y + 8 + j * 14, 14, 14, c[3]); t.ret(x + 8 + i * 14, y + 8 + j * 14, 14, 1, c[5]); t.ret(x + 8 + i * 14, y + 8 + j * 14, 1, 14, c[4]); t.ret(x + 8 + i * 14, y + 21 + j * 14, 14, 1, c[1]); }
});
movel("xadrez-peca", { w: 1, h: 1, mascara: ".", margem: 2, sombra: false }, (t, x, y, o) => {
    const c = rampa(o.preta ? "#3A3940" : "#F0E9D8"), cx = x + 16, pe = y + 27, tipo = o.tipo ?? "peao", alt = { peao: 12, torre: 16, cavalo: 17, rei: 23 }[tipo];
    t.elipse(cx + 2, pe, 7, 2.5, [26, 20, 44, 80]);
    t.elipse(cx, pe - 1, 6, 2.5, c[1]); t.elipse(cx, pe - 2, 6, 2.5, c[3]);
    for (let j = 0; j < alt - 4; j++) { const u = j / (alt - 4), w = tipo === "torre" ? 4 : Math.round(5 - u * 2.6); for (let i = -w; i < w; i++) t.ponto(cx + i, pe - 3 - j, c[i < -w + 1 ? 5 : i < 0 ? 4 : i < w - 1 ? 3 : 1]); }
    const topo = pe - alt;
    if (tipo === "peao") esfera(t, cx, topo + 2, 3.6, 3.6, o.preta ? "#3A3940" : "#F0E9D8");
    if (tipo === "torre") { t.ret(cx - 5, topo, 10, 4, c[3]); t.ret(cx - 5, topo, 10, 1, c[5]); for (const i of [-5, -1, 3]) t.ret(cx + i, topo - 2, 2, 2, c[4]); }
    if (tipo === "cavalo") { poligono(t, [[cx - 4, topo + 8], [cx - 5, topo + 2], [cx - 1, topo - 2], [cx + 3, topo], [cx + 6, topo + 5], [cx + 3, topo + 6], [cx + 2, topo + 9]], c[3]); t.ponto(cx + 1, topo + 1, c[0]); t.linha(cx - 5, topo + 2, cx - 1, topo - 2, c[5]); }
    if (tipo === "rei") { esfera(t, cx, topo + 4, 4, 3.5, o.preta ? "#3A3940" : "#F0E9D8"); t.ret(cx - 1, topo - 5, 2, 7, hex(P.ouro)); t.ret(cx - 3, topo - 3, 6, 2, hex(P.ouro)); t.ret(cx - 5, topo + 6, 10, 1, hex(P.ouro)); }
});
movel("placa-jardim", { w: 1, h: 1, alt: 30, margem: 10 }, (t, x, y, o) => {
    const m = rampa("#8A5E3A"), b = rampa("#C9A26B");
    t.ret(x + 15, y - 24, 3, 51, m[2]); t.ret(x + 15, y - 24, 1, 51, m[4]);
    for (const [dy, dir, n] of [[-22, 1, 4], [-11, -1, 3], [0, 1, 2]]) {
        const x0 = dir > 0 ? x + 8 : x + 2, w = 22;
        t.ret(x0, y + dy, w, 8, b[3]); t.ret(x0, y + dy, w, 1, b[5]); t.ret(x0, y + dy + 7, w, 1, b[1]);
        poligono(t, dir > 0 ? [[x0 + w, y + dy], [x0 + w + 5, y + dy + 4], [x0 + w, y + dy + 8]] : [[x0, y + dy], [x0 - 5, y + dy + 4], [x0, y + dy + 8]], b[3]);
        for (let k = 0; k < n; k++) t.ret(x0 + 3 + k * 4, y + dy + 3, 3, 2, m[1]);
    }
});

/* ==================== 5. QUADRA E ACADEMIA ==================== */
movel("tabela-basquete", { w: 1, h: 1, alt: 54, margem: 12, sombra: false }, (t, x, y) => {
    const cx = x + 16, a = rampa("#5E646B");
    sombraChao(t, cx + 5, y + 27, 9, 3, 60);
    t.ret(cx - 6, y + 22, 12, 6, rampa(P.concreto)[2]); t.ret(cx - 6, y + 22, 12, 1, rampa(P.concreto)[5]);
    barra(t, cx - 2, y - 34, 4, 58, "#5E646B");
    t.ret(cx - 19, y - 53, 38, 27, a[1]); t.ret(cx - 18, y - 52, 36, 25, hex("#F3F1EC")); t.ret(cx - 18, y - 52, 36, 1, hex("#FFFFFF")); t.ret(cx - 18, y - 28, 36, 1, hex("#C9C5BC"));
    const v = hex("#D4483C");
    t.ret(cx - 7, y - 42, 14, 1, v); t.ret(cx - 7, y - 42, 1, 11, v); t.ret(cx + 6, y - 42, 1, 11, v); t.ret(cx - 7, y - 32, 14, 1, v);
    t.ret(cx - 16, y - 50, 32, 1, v); t.ret(cx - 16, y - 50, 1, 21, v); t.ret(cx + 15, y - 50, 1, 21, v);
    // aro e rede, que avançam para dentro da quadra
    const l = hex("#E8742C");
    for (let k = 0; k < 40; k++) { const an = k / 40 * Math.PI * 2; t.ponto(cx + Math.cos(an) * 8, y - 22 + Math.sin(an) * 3.5, l); if (Math.sin(an) > 0) t.ponto(cx + Math.cos(an) * 8, y - 21 + Math.sin(an) * 3.5, hex("#B4541C")); }
    t.ret(cx - 2, y - 27, 4, 3, l);
    for (let k = -7; k <= 7; k += 2) t.linha(cx + k, y - 20, cx + k * .55, y - 9, [245, 241, 232, 235]);
    for (const dy of [-17, -13]) for (let i = -6; i <= 6; i++) if (i % 2) t.ponto(cx + i * (dy === -17 ? .9 : .7), y + dy, [245, 241, 232, 235]);
});
movel("tabela-basquete-s", { w: 1, h: 1, alt: 54, margem: 12, sombra: false }, (t, x, y) => {
    const cx = x + 16, a = rampa("#8E9299");
    sombraChao(t, cx + 5, y + 27, 9, 3, 60);
    const l = hex("#E8742C");
    for (let k = 0; k < 20; k++) { const an = Math.PI + k / 19 * Math.PI; t.ponto(cx + Math.cos(an) * 8, y - 50 + Math.sin(an) * 3.5, l); }
    t.ret(cx - 19, y - 51, 38, 27, a[1]); t.ret(cx - 18, y - 50, 36, 25, a[3]); t.ret(cx - 18, y - 50, 36, 1, a[5]);
    t.linha(cx - 17, y - 49, cx + 16, y - 27, a[2]); t.linha(cx + 16, y - 49, cx - 17, y - 27, a[2]); t.ret(cx - 18, y - 38, 36, 2, a[2]);
    t.ret(cx - 6, y + 22, 12, 6, rampa(P.concreto)[2]); t.ret(cx - 6, y + 22, 12, 1, rampa(P.concreto)[5]);
    barra(t, cx - 2, y - 40, 4, 64, "#5E646B");
});
const redeDeGol = (t, x0, y0, x1, y1) => { for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if ((i + j) % 5 === 0 || (i - j + 500) % 5 === 0) t.ponto(i, j, [240, 240, 236, 190]); };
movel("trave", { w: 2, h: 1, alt: 30, margem: 4, sombra: false, contorno: false }, (t, x, y) => {
    redeDeGol(t, x + 5, y - 25, x + 58, y + 1);
    t.ret(x + 6, y - 26, 52, 1, hex("#C9C5BC")); t.ret(x + 5, y + 2, 54, 1, [26, 20, 44, 90]);
    for (const px of [x + 2, x + 59]) { t.ret(px, y - 20, 3, 33, hex("#F5F1E8")); t.ret(px + 2, y - 20, 1, 33, hex("#B9B5AC")); t.ret(px - 1, y - 20, 1, 34, hex("#55504A")); t.ret(px + 3, y - 20, 1, 34, hex("#55504A")); t.linha(px + 1, y - 20, px + (px < x + 30 ? 4 : -2), y - 26, hex("#C9C5BC")); }
    t.ret(x + 2, y - 21, 60, 3, hex("#F5F1E8")); t.ret(x + 2, y - 19, 60, 1, hex("#B9B5AC")); t.ret(x + 1, y - 22, 62, 1, hex("#55504A"));
    t.ret(x + 3, y + 13, 60, 1, [26, 20, 44, 80]);
});
movel("trave-s", { w: 2, h: 1, alt: 30, margem: 4, sombra: false, contorno: false }, (t, x, y) => {
    for (const px of [x + 2, x + 59]) { t.ret(px, y - 26, 3, 33, hex("#F5F1E8")); t.ret(px + 2, y - 26, 1, 33, hex("#B9B5AC")); t.ret(px - 1, y - 26, 1, 34, hex("#55504A")); t.ret(px + 3, y - 26, 1, 34, hex("#55504A")); }
    t.ret(x + 2, y - 27, 60, 3, hex("#F5F1E8")); t.ret(x + 1, y - 28, 62, 1, hex("#55504A"));
    redeDeGol(t, x + 4, y - 24, x + 59, y + 19);
    t.ret(x + 4, y - 7, 56, 1, hex("#D9D5CC")); t.ret(x + 4, y + 20, 56, 2, hex("#9A958C")); t.ret(x + 3, y - 7, 1, 28, hex("#C9C5BC")); t.ret(x + 60, y - 7, 1, 28, hex("#C9C5BC"));
    t.ret(x + 6, y + 22, 58, 1, [26, 20, 44, 80]);
});
movel("bola", { w: 1, h: 1, mascara: ".", margem: 2, sombra: false }, (t, x, y, o) => {
    const cx = x + 16, cy = y + 20;
    t.elipse(cx + 2, cy + 5, 5, 2, [26, 20, 44, 90]);
    if (o.tipo === "futsal") { esfera(t, cx, cy, 4.6, 4.6, "#F3F1EC"); for (const [dx, dy] of [[0, 0], [-3, -2], [3, 1], [-1, 3], [2, -3]]) t.ponto(cx + dx, cy + dy, hex("#26262A")); }
    else if (o.tipo === "volei") { esfera(t, cx, cy, 4.6, 4.6, "#F4D35E"); t.linha(cx - 4, cy - 1, cx + 4, cy + 1, hex("#2F6FB5")); t.linha(cx - 2, cy - 4, cx + 1, cy + 4, hex("#F5F1E8")); }
    else { esfera(t, cx, cy, 4.8, 4.8, "#E0782E"); t.linha(cx - 4, cy, cx + 4, cy, hex("#3A2418")); t.linha(cx, cy - 4, cx, cy + 4, hex("#3A2418")); t.ponto(cx - 3, cy - 3, hex("#3A2418")); t.ponto(cx + 3, cy + 3, hex("#3A2418")); }
});
/* alambrado: tela de arame para a bola não fugir */
for (const n of [2, 4, 6]) movel(`alambrado-${n}`, { w: n, h: 1, alt: 36, margem: 3, sombra: false, contorno: false }, (t, x, y) => {
    const w = n * T, a = rampa("#7E848C");
    for (let j = y - 30; j < y + 24; j++) for (let i = 0; i < w; i++) if ((i + j) % 6 === 0 || (i - j + 600) % 6 === 0) t.ponto(x + i, j, [190, 196, 204, 200]);
    t.ret(x, y - 32, w, 2, a[4]); t.ret(x, y - 30, w, 1, a[1]); t.ret(x, y + 22, w, 2, a[2]);
    for (let i = 0; i <= w - 1; i += T) { const px = Math.min(x + i, x + w - 3); t.ret(px, y - 34, 3, 61, a[3]); t.ret(px, y - 34, 1, 61, a[5]); t.ret(px + 2, y - 34, 1, 61, a[1]); t.ret(px - 1, y + 26, 5, 2, a[1]); }
    t.ret(x + w - 3, y - 34, 3, 61, a[3]); t.ret(x + w - 3, y - 34, 1, 61, a[5]);
    for (let i = 2; i < w; i += 2) t.ponto(x + i + 3, y + 28, [26, 20, 44, 50]);
});
/* arquibancada de dois degraus, virada para o oeste (para a quadra) */
movel("arquibancada", { w: 2, h: 4, alt: 12, mascara: ".".repeat(8), margem: 4 }, (t, x, y) => {
    const m = "#C39A66", a = rampa("#5E646B"), c = rampa(m);
    for (const py of [y + 10, y + 58, y + 110]) { barra(t, x + 3, py, 27, 3, "#5E646B"); barra(t, x + 27, py - 12, 3, 22, "#5E646B"); barra(t, x + 3, py - 2, 3, 12, "#5E646B"); }
    // degrau de baixo (o da frente)
    for (let k = 0; k < 2; k++) { const rx = x + 3 + k * 6; t.ret(rx, y + 2, 5, 118, c[4]); t.ret(rx, y + 2, 1, 118, c[5]); t.ret(rx + 4, y + 2, 1, 118, c[2]); }
    t.ret(x + 3, y + 120, 11, 4, c[1]);
    t.ret(x + 15, y - 4, 2, 122, a[1]);
    // degrau de cima (o de trás), 10px mais alto
    for (let k = 0; k < 2; k++) { const rx = x + 17 + k * 6; t.ret(rx, y - 8, 5, 118, c[3]); t.ret(rx, y - 8, 1, 118, c[5]); t.ret(rx + 4, y - 8, 1, 118, c[1]); }
    t.ret(x + 17, y + 110, 11, 5, c[1]); t.ret(x + 17, y + 115, 11, 9, a[2]); t.ret(x + 17, y + 115, 1, 9, a[4]);
    for (let j = 30; j < 118; j += 30) { t.ret(x + 3, y + 2 + j, 11, 1, c[1]); t.ret(x + 17, y - 8 + j, 11, 1, c[1]); }
});
movel("bebedouro-rua", { w: 1, h: 1, alt: 12, margem: 4 }, (t, x, y) => {
    const p = rampa(P.concreto), a = rampa("#B9BEC6");
    t.ret(x + 10, y + 4, 12, 23, p[3]); t.ret(x + 10, y + 4, 2, 23, p[5]); t.ret(x + 19, y + 4, 3, 23, p[1]);
    t.elipse(x + 16, y + 3, 9, 4, p[1]); t.elipse(x + 16, y + 1, 9, 4, a[4]); t.elipse(x + 16, y + 1, 6, 2.5, a[1]); t.elipse(x + 16, y + 2, 5, 1.5, hex(P.aguaClara));
    t.ret(x + 20, y - 4, 2, 5, a[3]); t.ret(x + 17, y - 5, 4, 2, a[5]); t.ponto(x + 17, y - 3, hex(P.aguaClara)); t.ponto(x + 16, y - 2, hex("#FFFFFF"));
    t.ret(x + 12, y + 12, 3, 3, a[3]);
});
movel("placar-quadra", { w: 2, h: 1, alt: 42, margem: 4 }, (t, x, y) => {
    barra(t, x + 8, y - 12, 3, 38, "#5E646B"); barra(t, x + 53, y - 12, 3, 38, "#5E646B");
    t.ret(x + 2, y - 40, 60, 30, hex("#1E1A17")); t.ret(x + 2, y - 40, 60, 2, hex(P.ouro)); t.ret(x + 3, y - 38, 58, 1, [255, 255, 255, 30]);
    escrever(t, x + 7, y - 35, "CASA", hex("#C9C5BC")); escrever(t, x + 38, y - 35, "FORA", hex("#C9C5BC"));
    escrever(t, x + 10, y - 23, "12", hex("#F9B93A"), 1); escrever(t, x + 41, y - 23, "09", hex("#F9B93A"), 1);
    t.ret(x + 31, y - 21, 2, 2, hex("#D4483C")); t.ret(x + 31, y - 17, 2, 2, hex("#D4483C"));
});
/* academia ao ar livre: aço pintado de azul e amarelo, como nas praças */
movel("barra-fixa", { w: 2, h: 1, alt: 46, margem: 4, sombra: false }, (t, x, y) => {
    sombraChao(t, x + 34, y + 27, 30, 3, 55);
    for (const [px, topo] of [[4, -42], [30, -42], [56, -28]]) { barra(t, x + px, y + topo, 4, 26 - topo, AZUL_AC); t.ret(x + px - 2, y + 24, 8, 3, rampa(P.concreto)[2]); }
    barra(t, x + 6, y - 40, 26, 2, AMAR_AC); barra(t, x + 32, y - 26, 26, 2, AMAR_AC);
});
movel("paralelas", { w: 2, h: 1, alt: 22, margem: 4, sombra: false }, (t, x, y) => {
    sombraChao(t, x + 34, y + 27, 30, 3, 55);
    for (const px of [8, 52]) { barra(t, x + px, y - 12, 3, 26, AZUL_AC); barra(t, x + px, y - 18, 51 - 43, 2, AMAR_AC); }
    barra(t, x + 5, y - 13, 54, 2, AMAR_AC);
    for (const px of [8, 52]) barra(t, x + px, y + 2, 3, 25, AZUL_AC);
    barra(t, x + 5, y + 1, 54, 2, AMAR_AC);
});
movel("argolas", { w: 2, h: 1, alt: 54, mascara: "xx", margem: 4, sombra: false }, (t, x, y) => {
    sombraChao(t, x + 34, y + 27, 30, 3, 55);
    for (const px of [4, 56]) { barra(t, x + px, y - 50, 4, 77, AZUL_AC); t.ret(x + px - 2, y + 24, 8, 3, rampa(P.concreto)[2]); t.linha(x + px + (px < 30 ? 4 : -1), y - 40, x + px + (px < 30 ? 12 : -9), y - 49, rampa(AZUL_AC)[2]); }
    barra(t, x + 3, y - 52, 58, 3, AMAR_AC);
    for (const px of [24, 40]) { t.ret(x + px, y - 49, 1, 28, hex("#3A3A3E")); for (let k = 0; k < 20; k++) { const an = k / 20 * Math.PI * 2; t.ponto(x + px + Math.cos(an) * 4, y - 17 + Math.sin(an) * 4, hex(AMAR_AC)); } }
});
movel("simulador", { w: 1, h: 1, alt: 28, margem: 4, sombra: false }, (t, x, y) => {
    sombraChao(t, x + 19, y + 27, 13, 3, 55);
    barra(t, x + 4, y + 23, 24, 3, AZUL_AC); barra(t, x + 14, y - 18, 4, 42, AMAR_AC);
    barra(t, x + 6, y - 22, 20, 3, AZUL_AC); barra(t, x + 5, y - 22, 3, 12, AZUL_AC); barra(t, x + 24, y - 22, 3, 12, AZUL_AC);
    t.ret(x + 4, y - 11, 5, 3, hex("#26262A")); t.ret(x + 23, y - 11, 5, 3, hex("#26262A"));
    for (const [px, dy] of [[8, 0], [21, -4]]) { t.linha(x + 16, y - 6, x + px + 1, y + 16 + dy, rampa(AZUL_AC)[2]); t.ret(x + px - 2, y + 16 + dy, 8, 3, hex("#26262A")); t.ret(x + px - 2, y + 16 + dy, 8, 1, hex("#55555A")); }
});
movel("banco-abdominal", { w: 2, h: 1, alt: 12, margem: 4, sombra: false }, (t, x, y) => {
    sombraChao(t, x + 34, y + 27, 28, 3, 55);
    barra(t, x + 8, y + 12, 3, 14, AZUL_AC); barra(t, x + 50, y - 6, 3, 32, AZUL_AC); barra(t, x + 6, y + 24, 50, 2, AZUL_AC);
    for (let i = 0; i < 46; i++) { const py = Math.round(y + 14 - i * .32); t.ret(x + 7 + i, py, 1, 6, hex("#26262A")); t.ponto(x + 7 + i, py, hex("#5A5A60")); t.ponto(x + 7 + i, py + 5, hex("#101012")); }
    barra(t, x + 46, y - 10, 12, 4, AMAR_AC);
});
movel("mesa-pingue-pongue-jd", { w: 3, h: 2, alt: 8, margem: 4 }, (t, x, y) => {
    const c = "#7F9A92", p = rampa(P.concreto);
    for (const px of [x + 16, x + 68]) { t.ret(px, y + 44, 12, 16, p[2]); t.ret(px, y + 44, 2, 16, p[4]); t.ret(px + 10, y + 44, 2, 16, p[1]); }
    caixa3(t, x + 4, y + 6, 88, 38, 6, c);
    const b = [245, 241, 232, 230];
    t.ret(x + 6, y + 8, 84, 1, b); t.ret(x + 6, y + 41, 84, 1, b); t.ret(x + 6, y + 8, 1, 34, b); t.ret(x + 89, y + 8, 1, 34, b); t.ret(x + 6, y + 25, 84, 1, [245, 241, 232, 150]);
    t.ret(x + 47, y, 2, 46, rampa("#5E646B")[3]); t.ret(x + 47, y, 1, 46, rampa("#5E646B")[5]); t.ret(x + 46, y + 44, 4, 3, rampa("#5E646B")[1]);
    t.elipse(x + 24, y + 30, 4, 4.5, hex("#C0392B")); t.ret(x + 23, y + 34, 2, 5, hex("#C79A5E")); t.elipse(x + 72, y + 18, 4, 4.5, hex("#26262A")); t.ret(x + 71, y + 22, 2, 5, hex("#C79A5E")); t.disco(x + 60, y + 30, 1.6, hex("#F4A53A"));
});
movel("slackline", { w: 4, h: 1, alt: 8, mascara: "....", margem: 18, sombra: false, contorno: false }, (t, x, y) => {
    for (let i = -14; i <= 4 * T + 14; i++) {
        const u = (i + 14) / (4 * T + 28), py = Math.round(y + 6 + Math.sin(u * Math.PI) * 7);
        t.ponto(x + i, py, hex(Math.floor(i / 6) % 2 ? "#F2C230" : "#26262A")); t.ponto(x + i, py + 1, hex(Math.floor(i / 6) % 2 ? "#B88F1A" : "#101012"));
        if (i % 2) t.ponto(x + i + 4, y + 26, [26, 20, 44, 60]);
    }
});

/* ==================== 6. FOOD TRUCK E HORTA ==================== */
movel("food-truck", { w: 4, h: 2, alt: 36, margem: 8, sombra: false }, (t, x, y) => {
    const cor = "#2F8C86", c = rampa(cor), cr = rampa("#F2E9D6"), aco = rampa("#8E9299");
    sombraChao(t, x + 68, y + 58, 66, 6, 85);
    // rodas
    for (const rx of [x + 28, x + 100]) { t.disco(rx, y + 50, 9, hex("#1C1C1F")); t.disco(rx, y + 50, 5, aco[3]); t.disco(rx - 1, y + 49, 2, aco[5]); for (let a = 0; a < 6; a++) t.ponto(rx + Math.cos(a) * 7, y + 50 + Math.sin(a) * 7, hex("#3A3A3E")); }
    // caixa do baú
    t.ret(x + 4, y - 26, 94, 70, c[3]); t.ret(x + 4, y - 30, 94, 5, c[5]); t.ret(x + 4, y - 26, 94, 1, c[2]); t.ret(x + 4, y - 26, 2, 70, c[4]); t.ret(x + 4, y + 34, 94, 10, cr[3]); t.ret(x + 4, y + 34, 94, 1, hex(P.ouro)); t.ret(x + 4, y + 43, 94, 1, c[0]);
    for (let i = 0; i < 94; i += 12) t.ret(x + 4 + i, y - 24, 1, 58, c[2]);
    // cabine
    poligono(t, [[x + 98, y - 20], [x + 112, y - 20], [x + 123, y + 2], [x + 125, y + 44], [x + 98, y + 44]], c[3]);
    t.linha(x + 98, y - 20, x + 112, y - 20, c[5]); t.linha(x + 112, y - 20, x + 123, y + 2, c[4]);
    poligono(t, [[x + 101, y - 16], [x + 111, y - 16], [x + 120, y + 4], [x + 101, y + 4]], hex("#3E5F78")); t.linha(x + 104, y + 2, x + 110, y - 13, [255, 255, 255, 150]); t.linha(x + 106, y + 2, x + 112, y - 12, [255, 255, 255, 80]);
    t.ret(x + 100, y + 8, 1, 28, c[1]); t.ret(x + 104, y + 14, 5, 2, aco[4]); t.ret(x + 120, y + 16, 5, 5, hex("#F7E08A")); t.ret(x + 120, y + 16, 5, 1, hex("#FFFFFF")); t.ret(x + 118, y + 38, 8, 5, aco[2]); t.ret(x + 98, y + 34, 27, 1, hex(P.ouro));
    // arcos das rodas
    for (const rx of [x + 28, x + 100]) for (let a = 0; a < 30; a++) { const an = Math.PI + a / 29 * Math.PI; t.ponto(rx + Math.cos(an) * 11, y + 49 + Math.sin(an) * 11, c[0]); t.ponto(rx + Math.cos(an) * 10, y + 49 + Math.sin(an) * 10, hex("#1C1C1F")); }
    // janela de atendimento, com o balcão e o que se vê lá dentro
    t.ret(x + 14, y - 12, 66, 26, hex("#2A2420")); t.ret(x + 15, y - 11, 64, 24, hex("#3B2E28"));
    t.ret(x + 20, y - 4, 10, 16, aco[3]); t.ret(x + 20, y - 4, 10, 2, aco[5]); t.ret(x + 22, y + 2, 2, 2, hex("#D4483C")); t.ret(x + 26, y + 6, 3, 6, hex("#2A2420"));
    for (let k = 0; k < 4; k++) { t.ret(x + 36 + k * 6, y + 7, 4, 6, hex("#F5F1E8")); t.ret(x + 36 + k * 6, y + 7, 4, 1, hex("#C79A5E")); }
    t.ret(x + 62, y - 6, 12, 8, hex("#F4D35E")); t.ret(x + 62, y + 2, 12, 2, hex("#C79A5E")); t.disco(x + 68, y + 8, 4, hex("#E08B45"));
    for (let k = 0; k < 5; k++) t.ponto(x + 22 + k * 12, y - 9, hex("#F7E08A"));
    t.ret(x + 11, y + 14, 72, 5, rampa("#A8744A")[4]); t.ret(x + 11, y + 14, 72, 1, rampa("#A8744A")[5]); t.ret(x + 11, y + 18, 72, 2, rampa("#A8744A")[1]);
    // placa e cardápio
    t.ret(x + 84, y - 14, 11, 20, hex("#2A2420")); for (let k = 0; k < 5; k++) t.ret(x + 86, y - 11 + k * 3, 4 + (k * 3) % 4, 1, hex("#EFE9DA"));
    escrever(t, x + 21, y + 23, "CAFÉ & PÃO", hex("#F2E9D6"));
    // chaminé e luzinhas
    t.ret(x + 10, y - 36, 6, 7, aco[2]); t.ret(x + 9, y - 37, 8, 2, aco[4]);
}, (t, x, y) => {
    // o toldo listrado avança para a calçada
    const a = rampa(P.ouro), b = rampa("#F2E9D6");
    for (let j = 0; j < 14; j++) for (let i = -4 - j * .5; i < 72 + j * .5; i++) { const lista = Math.floor((i + 40) / 8) & 1 ? a : b; t.ponto(x + 12 + i, y - 22 + j, lista[j < 2 ? 5 : j < 10 ? 3 : 2]); }
    for (let i = -11; i < 79; i++) { const lista = Math.floor((i + 40) / 8) & 1 ? a : b; t.ponto(x + 12 + i, y - 8, lista[1]); if (Math.abs(i + 40) % 8 > 1 && Math.abs(i + 40) % 8 < 6) t.ponto(x + 12 + i, y - 7, lista[2]); }
});
movel("mesa-guarda-sol", { w: 1, h: 1, alt: 54, margem: 24, sombra: false }, (t, x, y, o) => {
    const cx = x + 16, m = rampa("#9C6B43"), a = rampa(o.cor ?? P.ouro), b = rampa(o.cor2 ?? "#F2E9D6");
    sombraChao(t, cx + 8, y + 26, 28, 9, 50);
    t.ret(cx - 1, y + 14, 3, 13, rampa("#5E646B")[2]); t.elipse(cx, y + 27, 6, 2, rampa("#5E646B")[1]);
    t.elipse(cx, y + 15, 13, 7, m[1]); t.elipse(cx, y + 13, 13, 7, m[3]); t.elipse(cx - 1, y + 12, 10, 5, m[4]);
    t.disco(cx - 5, y + 12, 2, hex("#F5F1E8")); t.disco(cx + 5, y + 14, 2, hex("#F5F1E8")); t.ponto(cx + 5, y + 14, hex("#5A3A28"));
    barra(t, cx - 1, y - 38, 2, 50, "#B9BEC6");
    // a lona: oito gomos, os da esquerda no sol
    for (let j = -16; j <= 16; j++) for (let i = -30; i <= 30; i++) {
        const d = (i / 30) ** 2 + (j / 16) ** 2;
        if (d > 1) continue;
        const an = Math.atan2(j * 1.9, i), gomo = Math.floor((an + Math.PI) / (Math.PI / 4) + .5) % 8, r = gomo % 2 ? a : b;
        let k = i < -8 && j < 4 ? 4 : i > 12 || j > 8 ? 2 : 3; if (d > .86) k = Math.max(1, k - 1); if (d < .05) k = 5;
        t.ponto(cx + i, y - 36 + j, r[k]);
    }
    t.ret(cx - 1, y - 54, 2, 4, rampa("#B9BEC6")[3]);
});
movel("cardapio-cavalete", { w: 1, h: 1, alt: 12, margem: 3 }, (t, x, y) => {
    const m = rampa("#8A5E3A");
    poligono(t, [[x + 8, y - 8], [x + 24, y - 8], [x + 27, y + 26], [x + 5, y + 26]], m[3]); t.linha(x + 8, y - 8, x + 5, y + 26, m[5]);
    poligono(t, [[x + 10, y - 5], [x + 22, y - 5], [x + 24, y + 21], [x + 8, y + 21]], hex("#26302B"));
    for (let k = 0; k < 6; k++) t.ret(x + 11, y - 2 + k * 4, 6 + (k * 5) % 6, 1, hex(k === 0 ? "#F4D35E" : "#E9E6DC"));
    t.disco(x + 20, y + 14, 2, hex("#E86B8A"));
});
movel("horta-caixote", { w: 2, h: 1, alt: 12, margem: 4 }, (t, x, y, o) => {
    const m = "#A8744A", e = rampa(m), terra = rampa("#4A3526"), f = rampa("#4E9A48"), tipo = o.tipo ?? "alface";
    t.ret(x + 2, y + 5, 60, 16, e[2]); t.ret(x + 2, y + 5, 60, 1, e[5]); t.ret(x + 2, y + 5, 1, 16, e[4]);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 54; i++) t.ponto(x + 5 + i, y + 7 + j, terra[h2(x + i, j, 601) < .25 ? 4 : 3]);
    ripa(t, x + 2, y + 20, 60, 4, m, 1); ripa(t, x + 2, y + 24, 60, 4, m, 2); for (const px of [2, 30, 59]) t.ret(x + px, y + 20, 2, 8, e[1]);
    for (let k = 0; k < 10; k++) {
        const px = x + 9 + (k % 5) * 11, py = y + 10 + Math.floor(k / 5) * 7;
        if (tipo === "alface") { esfera(t, px, py, 4, 3.2, "#7BC25A"); t.ponto(px, py - 1, hex("#C8EBA0")); }
        else if (tipo === "tomate") { t.ret(px, py - 12, 1, 13, rampa("#C9A26B")[2]); t.disco(px - 1, py - 7, 3, f[2]); t.disco(px + 1, py - 3, 3, f[3]); t.disco(px - 2, py - 5, 1.5, hex("#D4483C")); t.disco(px + 2, py - 8, 1.5, hex("#E8572E")); t.ponto(px + 1, py - 1, hex("#D4483C")); }
        else if (tipo === "cenoura") { for (let q = 0; q < 5; q++) t.linha(px, py, px - 4 + q * 2, py - 6 - (q % 2) * 2, f[q % 2 ? 4 : 3]); t.ret(px - 1, py, 2, 2, hex("#F08A2C")); }
        else if (tipo === "couve") { esfera(t, px, py - 1, 5, 4, "#3F8A6A"); t.linha(px, py + 1, px, py - 4, hex("#BFE3C8")); t.linha(px - 3, py - 1, px + 3, py - 1, hex("#9FCFB0")); }
        else { t.disco(px, py - 1, 3, f[k % 2 ? 3 : 4]); t.ponto(px - 1, py - 3, f[5]); if (k % 3 === 0) t.ponto(px + 1, py - 2, hex("#C9A0E8")); }
    }
});
movel("espantalho", { w: 1, h: 1, alt: 46, margem: 12 }, (t, x, y) => {
    const m = rampa("#8A5E3A"), p = hex("#E8CF7A"), cx = x + 16;
    t.ret(cx - 1, y - 30, 3, 57, m[2]); t.ret(cx - 15, y - 20, 31, 3, m[3]); t.ret(cx - 15, y - 20, 31, 1, m[5]);
    for (let j = 0; j < 20; j++) for (let i = -8; i <= 8; i++) t.ponto(cx + i, y - 22 + j, hex(((i + 20) >> 2) + (j >> 2) & 1 ? "#C0392B" : "#7E2A22"));
    for (let j = 0; j < 6; j++) { t.ret(cx - 16, y - 22 + j, 8, 1, hex(j & 2 ? "#C0392B" : "#7E2A22")); t.ret(cx + 9, y - 22 + j, 8, 1, hex(j & 2 ? "#C0392B" : "#7E2A22")); }
    for (let k = 0; k < 4; k++) { t.ponto(cx - 19 + k, y - 21 + k, p); t.ponto(cx + 18 - k, y - 21 + k, p); t.ponto(cx - 6 + k * 4, y - 1 + (k % 2), p); }
    t.ret(cx - 7, y - 2, 14, 12, hex("#3F5874")); t.ret(cx - 7, y - 2, 14, 2, hex("#5A3A28"));
    esfera(t, cx, y - 30, 7, 7, "#E0C48A"); t.ponto(cx - 3, y - 31, hex("#26262A")); t.ponto(cx + 3, y - 31, hex("#26262A")); t.ret(cx - 2, y - 27, 5, 1, hex("#7E2A22"));
    t.elipse(cx, y - 36, 12, 3, hex("#C9A04A")); t.ret(cx - 6, y - 43, 12, 7, hex("#D9B25A")); t.ret(cx - 6, y - 38, 12, 2, hex("#7E2A22")); t.ret(cx - 6, y - 43, 12, 1, hex("#F0D58C"));
});
movel("carrinho-de-mao", { w: 1, h: 1, alt: 4, margem: 6 }, (t, x, y) => {
    const c = rampa("#4F8A5A"), m = rampa("#8A5E3A");
    t.disco(x + 7, y + 22, 5, hex("#1C1C1F")); t.disco(x + 7, y + 22, 2, hex("#8E9299"));
    poligono(t, [[x + 4, y + 6], [x + 26, y + 6], [x + 22, y + 18], [x + 9, y + 18]], c[3]); t.linha(x + 4, y + 6, x + 26, y + 6, c[5]); t.linha(x + 9, y + 18, x + 22, y + 18, c[1]);
    t.elipse(x + 15, y + 6, 9, 3, rampa("#4A3526")[3]); t.disco(x + 12, y + 4, 2, rampa("#4E9A48")[4]); t.disco(x + 18, y + 5, 2, rampa("#4E9A48")[3]);
    t.linha(x + 22, y + 14, x + 35, y + 10, m[3]); t.linha(x + 22, y + 15, x + 35, y + 11, m[1]); t.ret(x + 24, y + 18, 2, 8, hex("#5E646B"));
});
movel("regador", { w: 1, h: 1, mascara: ".", margem: 2 }, (t, x, y) => {
    const a = rampa("#7FA2B8");
    cilindro(t, x + 10, y + 12, 12, 14, "#7FA2B8", { corBoca: "#2E6CA0" });
    t.linha(x + 21, y + 20, x + 28, y + 12, a[3]); t.linha(x + 21, y + 21, x + 28, y + 13, a[1]); t.ret(x + 27, y + 10, 3, 3, a[4]);
    for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k / 9 * Math.PI; t.ponto(x + 9 - Math.cos(an) * 4, y + 19 + Math.sin(an) * 5, a[2]); }
});

/* ==================== 7. A RUA E A DIVISA ==================== */
/** Desenha espelhado em torno de um eixo (para o carro virar para o outro lado). */
const espelho = (t, soma) => ({ ret: (x, y, w, h, c) => t.ret(soma - x - w, y, w, h, c), ponto: (x, y, c) => t.ponto(soma - x - 1, y, c), disco: (cx, cy, r, c) => t.disco(soma - cx, cy, r, c), elipse: (cx, cy, rx, ry, c) => t.elipse(soma - cx, cy, rx, ry, c), linha: (a, b, c2, d, c) => t.linha(soma - a - 1, b, soma - c2 - 1, d, c) });
function roda(t, cx, cy, r) { t.disco(cx, cy, r, hex("#1C1C1F")); t.disco(cx, cy, r - 3, hex("#8E9299")); t.disco(cx - 1, cy - 1, 1.5, hex("#D9DCE0")); t.ponto(cx, cy, hex("#3A3A3E")); }
movel("carro", { w: 3, h: 1, alt: 14, margem: 4, sombra: false }, (t0, x, y, o) => {
    const t = o.vira ? espelho(t0, 2 * x + 96) : t0, c = rampa(o.cor ?? "#C24A3F"), v1 = hex("#6FA0BE"), v2 = hex("#2E4A60");
    sombraChao(t0, x + 48, y + 27, 46, 4, 90);
    for (let j = 6; j <= 23; j++) { const rec = j < 8 ? 4 : j < 10 ? 1 : j > 21 ? 3 : 0; t.ret(x + 3 + rec, y + j, 90 - rec * 2, 1, c[j < 8 ? 5 : j < 13 ? 4 : j < 19 ? 3 : 2]); }
    for (let j = -8; j < 6; j++) { const u = (j + 8) / 14, xa = Math.round(x + 30 - 10 * u), xb = Math.round(x + 64 + 12 * u); t.ret(xa, y + j, xb - xa, 1, c[j < -6 ? 5 : 4]); if (j > -6) { t.ret(xa + 3, y + j, xb - xa - 6, 1, mistura(v1, v2, u)); t.ret(x + 47, y + j, 3, 1, c[3]); } }
    for (let j = -5; j < 5; j++) { t.ponto(x + 36 - j, y + j, [255, 255, 255, 140]); t.ponto(x + 58 - j, y + j, [255, 255, 255, 90]); }
    t.ret(x + 48, y + 7, 1, 14, c[1]); t.ret(x + 24, y + 7, 1, 13, c[1]); t.ret(x + 40, y + 10, 5, 1, hex("#E9E6E0")); t.ret(x + 56, y + 10, 5, 1, hex("#E9E6E0"));
    t.ret(x + 89, y + 10, 4, 4, hex("#F7E08A")); t.ret(x + 3, y + 10, 3, 4, hex("#D4483C")); t.ret(x + 3, y + 20, 90, 2, c[1]); t.ret(x + 88, y + 18, 6, 3, hex("#5E646B")); t.ret(x + 2, y + 18, 5, 3, hex("#5E646B"));
    for (const rx of [x + 21, x + 75]) { t.disco(rx, y + 21, 9, c[0]); roda(t, rx, y + 22, 7); }
});
function furgao(t0, x, y, o, { corpo, faixa, pintar }) {
    const t = o.vira ? espelho(t0, 2 * x + 128) : t0, c = rampa(corpo), v1 = hex("#6FA0BE"), v2 = hex("#2E4A60");
    sombraChao(t0, x + 64, y + 27, 62, 4, 90);
    t.ret(x + 3, y - 20, 92, 44, c[3]); t.ret(x + 3, y - 22, 92, 3, c[5]); t.ret(x + 3, y - 20, 2, 44, c[4]); t.ret(x + 3, y + 20, 122, 4, c[1]);
    poligono(t, [[x + 95, y - 20], [x + 108, y - 20], [x + 121, y + 2], [x + 125, y + 6], [x + 125, y + 24], [x + 95, y + 24]], c[3]);
    t.linha(x + 95, y - 20, x + 108, y - 20, c[5]); t.linha(x + 108, y - 20, x + 121, y + 2, c[4]);
    for (let j = -16; j < 2; j++) { const u = (j + 16) / 18, xb = Math.round(x + 106 + 11 * u); t.ret(x + 98, y + j, xb - x - 98, 1, mistura(v1, v2, u)); }
    for (let j = -14; j < 0; j++) t.ponto(x + 104 - j * .5, y + j, [255, 255, 255, 130]);
    t.ret(x + 96, y + 4, 1, 18, c[1]); t.ret(x + 100, y + 8, 5, 1, hex("#E9E6E0")); t.ret(x + 122, y + 10, 3, 4, hex("#F7E08A")); t.ret(x + 3, y + 8, 2, 5, hex("#D4483C")); t.ret(x + 119, y + 19, 7, 4, hex("#5E646B"));
    t.ret(x + 3, y + 4, 122, 3, hex(faixa)); t.ret(x + 60, y - 18, 1, 40, c[2]);
    pintar(t0, o.vira ? x + 128 - 92 : x, y);
    for (const rx of [x + 24, x + 104]) { t.disco(rx, y + 21, 10, c[0]); roda(t, rx, y + 22, 8); }
}
movel("van-imperio", { w: 4, h: 1, alt: 26, margem: 4, sombra: false }, (t, x, y, o) => furgao(t, x, y, o, { corpo: "#2E2925", faixa: P.ouro, pintar: (t, bx, by) => {
    emblema(t, bx + 10, by - 17, 14, P.ouro); escrever(t, bx + 30, by - 15, "IMPÉRIO", hex(P.ouroClaro)); escrever(t, bx + 30, by - 5, "MÉDICO", hex(P.ouro));
} }));
movel("ambulancia", { w: 4, h: 1, alt: 30, margem: 4, sombra: false, animado: true }, (t, x, y, o) => {
    furgao(t, x, y, o, { corpo: "#F1EEE8", faixa: "#E0562B", pintar: (t, bx, by) => {
        const a = hex("#2F6FB5"), cx = bx + 16, cy = by - 8;
        for (let k = -6; k <= 6; k++) { t.ret(cx - 1, cy + k, 3, 1, a); t.ponto(cx + k * .87, cy + k * .5, a); t.ponto(cx + k * .87, cy + k * .5 + 1, a); t.ponto(cx + k * .87, cy - k * .5, a); t.ponto(cx + k * .87, cy - k * .5 + 1, a); }
        escrever(t, bx + 29, by - 15, "RESGATE", hex("#D4483C"));
        t.ret(bx + 29, by - 5, 41, 1, hex("#E0562B"));
    } });
    const q = o.quadro ?? 0, bx = o.vira ? x + 128 - 82 : x + 50;
    t.ret(bx, y - 26, 32, 4, hex("#3A3D42"));
    t.ret(bx + 2, y - 29, 12, 4, hex(q % 2 ? "#FF5A4A" : "#8A2F2A")); t.ret(bx + 18, y - 29, 12, 4, hex(q % 2 ? "#27418F" : "#5AA0FF"));
    if (q % 2) { t.ponto(bx + 1, y - 30, [255, 120, 100, 160]); t.ponto(bx + 8, y - 31, [255, 120, 100, 160]); } else { t.ponto(bx + 30, y - 30, [120, 170, 255, 160]); t.ponto(bx + 24, y - 31, [120, 170, 255, 160]); }
});
movel("ponto-onibus", { w: 3, h: 1, alt: 46, mascara: "x.x", margem: 6, sombra: false }, (t, x, y) => {
    const a = rampa("#3A3D42"), m = rampa("#A8744A");
    sombraChao(t, x + 52, y + 27, 46, 4, 55);
    vidro(t, x + 6, y - 28, 84, 44, { a: 70 });
    t.ret(x + 34, y - 24, 28, 34, hex("#F2E9D6")); t.ret(x + 34, y - 24, 28, 8, hex("#2A2420")); emblema(t, x + 44, y - 13, 9, P.ouro, { relevo: false }); for (let k = 0; k < 3; k++) t.ret(x + 38, y + k * 3, 20 - k * 4, 1, hex("#9AA0A8"));
    for (const px of [3, 90]) { t.ret(x + px, y - 30, 3, 57, a[3]); t.ret(x + px, y - 30, 1, 57, a[5]); t.ret(x + px - 1, y + 25, 5, 2, a[1]); }
    t.ret(x + 6, y + 16, 84, 2, a[2]);
    ripa(t, x + 12, y + 14, 72, 4, "#A8744A", 1); ripa(t, x + 12, y + 18, 72, 3, "#A8744A", 2); t.ret(x + 16, y + 21, 3, 6, a[2]); t.ret(x + 77, y + 21, 3, 6, a[2]);
}, (t, x, y) => {
    const a = rampa("#3A3D42");
    t.ret(x - 3, y - 42, 102, 9, a[3]); t.ret(x - 3, y - 42, 102, 2, a[5]); t.ret(x - 3, y - 34, 102, 2, a[0]); t.ret(x - 3, y - 36, 102, 2, hex(P.ouro));
});
movel("poste-rua", { w: 1, h: 1, alt: 80, margem: 22, sombra: false }, (t, x, y) => {
    const a = rampa("#6E747C"), cx = x + 14;
    sombraChao(t, cx + 6, y + 27, 9, 3, 60);
    t.ret(cx - 3, y + 20, 8, 7, a[2]); t.ret(cx - 3, y + 20, 8, 1, a[5]);
    barra(t, cx, y - 72, 3, 93, "#6E747C");
    for (let k = 0; k < 20; k++) { const u = k / 19; t.ret(Math.round(cx + 1 + k), Math.round(y - 72 - Math.sin(u * 1.5) * 6), 2, 2, a[u < .5 ? 4 : 3]); }
    t.ret(cx + 17, y - 80, 12, 4, a[2]); t.ret(cx + 17, y - 80, 12, 1, a[5]); t.ret(cx + 18, y - 76, 10, 2, hex("#FBE9A8"));
    for (let j = 0; j < 9; j++) for (let i = -j - 2; i < j + 12; i++) if ((i + j) % 2 === 0) t.ponto(cx + 18 + i, y - 74 + j, [255, 236, 170, 46 - j * 4]);
});
movel("hidrante", { w: 1, h: 1, alt: 2, margem: 3 }, (t, x, y) => {
    cilindro(t, x + 11, y + 8, 10, 19, "#D4483C", { boca: false }); esfera(t, x + 16, y + 8, 5, 4, "#D4483C");
    t.ret(x + 9, y + 12, 14, 2, rampa("#D4483C")[1]); t.ret(x + 7, y + 15, 4, 4, rampa("#D4483C")[2]); t.ret(x + 21, y + 15, 4, 4, rampa("#D4483C")[1]); t.ret(x + 14, y + 2, 4, 3, rampa("#B9BEC6")[3]); t.ret(x + 9, y + 25, 14, 2, rampa("#D4483C")[0]);
});
movel("placa-rua", { w: 1, h: 1, alt: 46, margem: 26, sombra: false }, (t, x, y, o) => {
    const txt = o.texto ?? "AV. IMPÉRIO", w = larguraDoTexto(txt) + 8, cx = x + 16;
    sombraChao(t, cx + 4, y + 27, 6, 2, 60);
    barra(t, cx - 1, y - 30, 3, 57, "#8E9299");
    t.ret(cx - (w >> 1), y - 44, w, 13, hex("#27418F")); t.ret(cx - (w >> 1), y - 44, w, 1, hex("#F5F1E8")); t.ret(cx - (w >> 1), y - 32, w, 1, hex("#F5F1E8")); t.ret(cx - (w >> 1), y - 44, 1, 13, hex("#F5F1E8")); t.ret(cx + (w >> 1) - 1 + (w & 1), y - 44, 1, 13, hex("#F5F1E8"));
    escrever(t, cx - (w >> 1) + 4, y - 41, txt, hex("#F5F1E8"));
});
/* gradil de ferro e pilares do portão */
for (const n of [1, 2, 4, 6]) movel(`gradil-${n}`, { w: n, h: 1, alt: 8, margem: 2, sombra: false, contorno: false }, (t, x, y) => {
    const w = n * T, f = hex("#26272B"), fl = hex("#4A4C52");
    for (let i = 2; i < w; i += 5) { t.ret(x + i, y - 2, 1, 28, f); t.ponto(x + i, y - 4, hex(P.ouroVelho)); t.ponto(x + i, y - 3, f); t.ponto(x + i + 3, y + 27, [26, 20, 44, 60]); }
    t.ret(x, y + 2, w, 2, f); t.ret(x, y + 2, w, 1, fl); t.ret(x, y + 20, w, 2, f); t.ret(x, y + 20, w, 1, fl);
    for (const px of [0, w - 3]) { t.ret(x + px, y - 6, 3, 33, f); t.ret(x + px, y - 6, 1, 33, fl); t.ret(x + px, y - 8, 3, 2, hex(P.ouroVelho)); }
});
movel("portal-pilar", { w: 1, h: 1, alt: 48, margem: 6 }, (t, x, y) => {
    const p = rampa(P.pedra), tj = rampa(P.tijolo), f = rampa("#2C2E33");
    for (let j = 0; j < 58; j++) for (let i = 0; i < 22; i++) { const fila = Math.floor(j / 6), xx = i + (fila & 1) * 6, borda = j % 6 === 5 || xx % 12 === 0; t.ponto(x + 5 + i, y - 30 + j, borda ? hex("#C9B8A3") : tj[i < 2 ? 5 : i > 18 ? 1 : h2(Math.floor(xx / 12), fila, 611) < .3 ? 2 : 3]); }
    t.ret(x + 3, y - 34, 26, 5, p[4]); t.ret(x + 3, y - 34, 26, 1, p[5]); t.ret(x + 3, y - 30, 26, 1, p[1]); t.ret(x + 4, y + 22, 24, 6, p[2]); t.ret(x + 4, y + 22, 24, 1, p[4]);
    t.ret(x + 9, y - 24, 14, 20, hex("#2A2420")); emblema(t, x + 11, y - 22, 10, P.ouro, { relevo: false });
    t.ret(x + 12, y - 37, 8, 3, f[3]); t.ret(x + 12, y - 46, 8, 9, hex("#FBE9A8")); t.ret(x + 13, y - 45, 2, 7, hex("#FFF7D6")); t.ret(x + 12, y - 46, 1, 9, f[2]); t.ret(x + 19, y - 46, 1, 9, f[1]); t.ret(x + 11, y - 48, 10, 2, f[3]); t.ret(x + 14, y - 50, 4, 2, f[4]);
});

/* ==================== MOBILIAR: onde vai cada coisa ==================== */
export function mobiliar(m, R) {
    const por = (nome, x, y, v, extra = {}) => m.por(nome, x, y, { ...(v ? { v } : {}), ...extra });
    const varios = (nome, lista, v) => lista.forEach(([x, y, vv], k) => por(nome, x, y, { s: k + 1, ...(v ?? {}), ...(vv ?? {}) }));
    const ROSAS = ["#E8506B", "#F28AA0", "#F7F2E4"], AMARELAS = ["#F4D35E", "#F7F2E4", "#F28A3A"], LILAS = ["#9B7FD1", "#C9A0E8", "#F7F2E4"];

    /* ---------- 1. o cinturão verde: faixa norte e faixa oeste ---------- */
    [["arvore", 5, 1], ["pinheiro", 9, 2], ["arvore-grande", 14, 1], ["ipe-amarelo", 20, 2], ["arvore", 26, 1], ["arvore-jovem", 30, 2], ["jacaranda", 35, 1], ["pinheiro", 40, 2], ["pinheiro", 42, 1],
     ["arvore", 47, 2], ["arvore-grande", 53, 1], ["ipe-rosa", 59, 2], ["arvore", 64, 1], ["arvore-frutifera", 69, 2], ["pinheiro", 74, 1], ["arvore", 79, 2], ["ipe-amarelo", 84, 1], ["arvore-grande", 90, 1], ["arvore", 95, 2],
     ["arvore", 1, 6], ["pinheiro", 1, 11], ["arvore-jovem", 2, 16], ["ipe-rosa", 1, 21], ["arvore-grande", 1, 27], ["pinheiro", 1, 33], ["arvore", 1, 38], ["jacaranda", 1, 43], ["arvore", 1, 49], ["coqueiro", 2, 54], ["arvore-frutifera", 1, 59], ["pinheiro", 1, 64], ["arvore", 0, 2]
    ].forEach(([n, x, y], k) => y <= 2 ? por(n, x, 2, { s: k + 1 }, { dy: -2 - ((k * 7) % 13), dx: ((k * 5) % 9) - 4 }) : por(n, x, y, { s: k + 1 }));
    varios("arbusto", [[7, 0], [17, 2], [23, 0], [32, 0], [44, 0], [50, 2], [56, 0], [62, 2], [72, 0], [77, 0], [87, 2], [93, 0], [0, 9], [2, 13], [0, 19], [0, 24], [2, 30], [0, 36], [2, 41], [0, 46], [0, 52], [2, 57], [0, 62]]);
    varios("hortensia", [[12, 2], [28, 0], [38, 2], [66, 0], [82, 2], [2, 8], [0, 14], [2, 23], [0, 31], [2, 47], [0, 56]]);
    varios("pedra-jd", [[22, 2, { musgo: true }], [45, 1], [81, 0, { musgo: true }], [0, 28], [2, 51, { musgo: true }]]);

    /* ---------- 2. o pátio de entrada ---------- */
    por("fonte-emblema", 48, 54);
    m.luz({ tipo: "poca", x: 50.5 * T, y: 56.5 * T, rx: 150, ry: 120, forca: .07 });
    // bancos em volta da rotatória, todos olhando para a fonte
    por("jd-banco", 45, 51); por("jd-banco", 55, 51); por("jd-banco-n", 45, 61); por("jd-banco-n", 55, 61);
    por("jd-banco-l", 44, 54); por("jd-banco-l", 44, 57); por("jd-banco-o", 57, 54); por("jd-banco-o", 57, 57);
    for (const [x, y] of [[43, 51], [58, 51], [43, 62], [58, 62], [46, 67], [54, 71]]) por("poste-luz", x, y);
    por("lixeira-rua", 44, 60); por("lixeira-rua", 57, 53, { cor: "#3F6FA8" });
    por("canteiro-redondo", 39, 52, { s: 3 }); por("canteiro-redondo", 60, 52, { s: 5, cores: ROSAS });
    // a porta da rua: vasos, mastros e floreiras rente à fachada
    por("vaso-jardim", 47, 47, { flor: ROSAS }); por("vaso-jardim", 53, 47, { flor: ROSAS, s: 4 });
    por("mastro-brasil", 46, 50, null, { dx: -6 }); por("mastro-imperio", 54, 50, null, { dx: 10 });
    por("bicicletario", 28, 47);
    for (const [x, k] of [[32, 1], [36, 2], [40, 3], [44, 4], [56, 5], [60, 6]]) por("floreira-2", x, 47, { s: k, cores: k % 2 ? LILAS : ["#E8506B", "#F7F2E4", "#F4D35E"] });
    // os canteiros de terra da fachada: roseiras, hortênsias e flores miúdas (por estas se passa)
    for (const x of [...Array(19).keys()].map(k => 27 + k).concat([55, 56, 57, 58, 59, 60, 61, 62])) {
        if (x % 3 === 0) por("arbusto", x, 49, { s: x, cor: "#3F8048", flor: x % 2 ? ROSAS : AMARELAS }, { dy: -4 });
        else if (x % 3 === 1) por("hortensia", x, 49, { s: x }, { dy: -4 });
        else por("flores-do-campo", x, 49, { s: x, n: 12, cores: ["#F7F2E4", "#F4D35E", "#E86B8A"] });
    }
    por("cerca-viva-1x4", 26, 61); por("cerca-viva-1x4", 74, 59);
    varios("arvore-jovem", [[41, 57], [60, 57]]);
    por("ipe-amarelo", 38, 58, { s: 4 }); por("ipe-rosa", 63, 65, { s: 2 });

    /* ---------- 3. deck oeste: ioga ao ar livre e jardim de pedras ---------- */
    por("vaso-jardim", 37, 50, { s: 3, cor: "#5AA052" });
    for (const y of [51, 53, 55, 57]) por("bambu", 26, y, { s: y });
    ["#7A5CB0", "#3F9A8C", "#D9705A"].forEach((cor, k) => { por("tapete-ioga", 28 + k * 2, 51, { cor }); por("tapete-ioga", 28 + k * 2, 54, { cor: ["#E0A23A", "#5A8FD0", "#C0569A"][k] }); });
    por("tapete-ioga", 35, 52, { cor: "#2E2925" });
    por("zafu", 36, 56); por("zafu", 37, 56, { cor: "#3F6FA8" }); por("zafu", 36, 57, { cor: "#D8AE4E" }); por("tapete-ioga-enrolado", 37, 54); por("tapete-ioga-enrolado", 37, 55, { cor: "#C0569A" });
    por("lanterna-pedra", 27, 57);
    // (os ladrilhos 26,58..60 ficam livres: é a saída lateral do auditório)
    por("jardim-zen", 27, 59); por("lanterna-pedra", 27, 61); por("bambu", 28, 61, { s: 9 }); por("pedra-jd", 29, 61, { musgo: true });
    m.area({ tipo: "bolha", nome: "Deck de ioga", x0: 27, y0: 50, x1: 36, y1: 57, lotacao: 12, descricao: "Alongamento e respiração ao ar livre: o áudio fica entre quem está no deck." });
    m.pessoa(28, 52, 0); m.pessoa(30, 52, 0); m.pessoa(32, 55, 0); m.pessoa(28, 55, 0); m.pessoa(35, 53, 1);

    /* ---------- 4. o jardim do sul ---------- */
    // a fogueira, no círculo de cascalho
    por("fogueira", 30, 70, null, { dx: -16, dy: 8 });
    m.luz({ tipo: "poca", x: 30.5 * T, y: 71.7 * T, rx: 118, ry: 82, forca: .2, cor: [255, 176, 96] });
    por("tronco-deitado", 30, 73, null, { dx: -16, dy: 6 }); por("tronco-assento", 28, 71); por("tronco-assento", 28, 72, null, { dy: 6 }); por("tronco-assento", 33, 71, null, { dx: -8 }); por("tronco-assento", 33, 72, null, { dx: -10, dy: 8 });
    por("tronco-assento", 28, 69, null, { dx: 10, dy: 10 }); por("tronco-assento", 32, 69, null, { dx: 8, dy: 8 });
    por("lenha", 34, 73, null, { dx: 6 }); por("pedra-jd", 25, 72, {});
    m.area({ tipo: "bolha", nome: "Fogueira", x0: 27, y0: 69, x1: 34, y1: 73, lotacao: 10, descricao: "Roda de conversa em volta do fogo." });
    m.pessoa(28, 71, 2); m.pessoa(33, 71, 1); m.pessoa(30, 73, 3); m.pessoa(31, 73, 3); m.pessoa(28.3, 69.3, 0);
    // a pérgola com a mesa de reunião ao ar livre
    for (const [x, y] of [[59, 60], [64, 60], [59, 63], [64, 63]]) por("pergola-poste", x, y);
    por("mesa-jardim", 61, 61);
    for (const [x, y, cor] of [[61, 60, "#C0563F"], [62, 60, "#2F8C86"], [61, 63, "#D8AE4E"], [62, 63, "#C0563F"], [60, 61, "#2F8C86"], [60, 62, "#D8AE4E"], [63, 61, "#C0563F"], [63, 62, "#2F8C86"]]) por("jd-banqueta", x, y, { cor });
    por("pergola-teto", 59, 60);
    m.decalque(t => { // a sombra ripada do telhado, no chão
        const X = 59 * T + 14, Y = 60 * T + 16;
        for (let j = 0; j < 4 * T + 6; j++) for (let i = 0; i < 6 * T; i++) t.escurecer(X + i, Y + j, (i + 4) % 23 < 5 ? .2 : j % 13 < 3 ? .14 : .05);
    });
    m.area({ tipo: "bolha", nome: "Pérgola", x0: 59, y0: 60, x1: 64, y1: 63, lotacao: 8, descricao: "Reunião ao ar livre, debaixo da primavera em flor." });
    m.pessoa(61, 60, 0); m.pessoa(62, 60, 0); m.pessoa(60, 61, 2); m.pessoa(63, 62, 1); m.pessoa(61, 63, 3);
    por("vaso-jardim", 58, 64, { flor: LILAS, s: 6 }); por("vaso-jardim", 65, 64, { flor: LILAS, s: 7 });
    // xadrez gigante, ao lado da rotatória
    por("xadrez-tabuleiro", 39, 60);
    [[0, 7, "torre", 0], [4, 7, "rei", 0], [3, 6, "peao", 0], [5, 5, "peao", 0], [2, 4, "cavalo", 0], [6, 6, "peao", 0], [4, 0, "rei", 1], [7, 0, "torre", 1], [3, 1, "peao", 1], [4, 2, "peao", 1], [5, 3, "cavalo", 1], [1, 1, "peao", 1]]
        .forEach(([i, j, tipo, preta]) => por("xadrez-peca", 39, 60, { tipo, preta }, { dx: 8 + i * 14 + 7 - 16, dy: 8 + j * 14 + 11 - 27, ordem: j * 14 - 20 }));
    por("jd-banco-o", 43, 64, null, { dy: -8 }); por("arvore", 37, 62, { s: 7 });
    m.area({ tipo: "ponto", nome: "Xadrez gigante", x0: 39, y0: 60, x1: 42, y1: 63, dica: "Xadrez gigante: chame alguém para uma partida." });
    m.pessoa(40, 64, 3); m.pessoa(38, 61, 2);
    // redes para a sesta
    por("arvore", 4, 67, { s: 3 }); por("rede", 5, 67); por("arvore-jovem", 8, 67, { s: 2 });
    por("jacaranda", 18, 66, { s: 2 }); por("rede", 19, 67, { cores: ["#EFE3C8", "#7A5CB0", "#EFE3C8", "#2F8C86"] }); por("arvore-jovem", 22, 67, { s: 5 });
    por("arvore-grande", 12, 66, { s: 2 }); por("jd-banco", 13, 68, null, { dy: -6 }); por("capim", 10, 68, { pluma: true, s: 3 });
    // mini-golfe
    por("mini-golfe", 15, 71); por("moinho-golfe", 17, 71, null, { dy: -6 }); por("golfe-bandeira", 19, 72, null, { dx: -16 });
    por("bola", 16, 72, { tipo: "volei" }, { dx: 8 });
    m.area({ tipo: "ponto", nome: "Mini-golfe", x0: 15, y0: 71, x1: 19, y1: 73, dica: "Mini-golfe: três tacadas até o buraco, passando pelo moinho." });
    m.pessoa(15.3, 72.6, 2);
    [["pinheiro", 2, 71], ["pinheiro", 4, 73], ["pinheiro", 1, 73], ["arvore", 9, 72], ["coqueiro", 22, 72], ["arvore-frutifera", 13, 73], ["arvore", 24, 66], ["ipe-rosa", 37, 67], ["arvore-grande", 43, 72], ["arvore-jovem", 39, 72], ["coqueiro", 45, 66],
     ["jacaranda", 56, 66], ["arvore-grande", 67, 65], ["ipe-amarelo", 57, 72], ["arvore", 64, 72], ["coqueiro", 72, 72], ["arvore-jovem", 55, 60], ["arvore", 74, 66], ["arvore", 83, 68], ["arvore-grande", 87, 72], ["arvore-jovem", 79, 72], ["pinheiro", 74, 73], ["ipe-rosa", 88, 65]
    ].forEach(([n, x, y], k) => por(n, x, y, { s: k + 4 }));
    varios("arbusto", [[7, 72], [11, 73, { flor: ROSAS }], [21, 71], [36, 73], [40, 66, { flor: AMARELAS }], [46, 72], [55, 73], [61, 66], [66, 71, { flor: ROSAS }], [70, 66], [76, 72], [81, 73, { flor: LILAS }], [85, 70]]);
    varios("hortensia", [[3, 69], [23, 73], [45, 70], [59, 67], [68, 73], [78, 68]]);
    varios("pedra-jd", [[10, 66], [41, 68, { musgo: true }], [65, 67], [73, 70, { musgo: true }]]);
    por("placa-jardim", 46, 69); por("placa-jardim", 54, 67);
    // piquenique, ao sul da ala do café
    por("mesa-piquenique", 77, 65); por("mesa-piquenique", 80, 65);
    por("toalha-piquenique", 89, 66); por("cesta-piquenique", 90, 66); por("toalha-piquenique", 76, 69, { cor: "#3F6FA8" }, { dy: -18 }); por("cesta-piquenique", 76, 68);
    m.area({ tipo: "bolha", nome: "Piquenique", x0: 76, y0: 64, x1: 82, y1: 68, lotacao: 10, descricao: "Mesas de piquenique à sombra, do lado do café." });
    m.pessoa(77, 65, 0); m.pessoa(78, 67, 3); m.pessoa(80, 65, 0); m.pessoa(81, 67, 3); m.pessoa(89.4, 66.4, 0);
    m.pessoa(40, 69.2, 2); m.pessoa(66, 69, 1); m.pessoa(50, 70, 3); m.pessoa(51, 66, 0);

    /* ---------- 5. o lago ---------- */
    const pier = (x, y) => (x >= 105 * T + 2 && x < 107 * T - 2 && y >= 65 * T + 14 && y < 70 * T) || (x >= 104 * T && x < 108 * T && y >= 70 * T && y < 72 * T - 4);
    m.pintar("deck", [104 * T, 65 * T, 108 * T, 72 * T], pier, { borda: 1, corBorda: "#5E4026" });
    m.decalque(t => {
        // o píer é andável (a água em volta bloqueia); estacas e a sombra dele na água
        for (let y = 65; y <= 69; y++) for (const x of [105, 106]) m.bloquear(x, y, 0);
        for (const y of [70, 71]) for (let x = 104; x <= 107; x++) m.bloquear(x, y, 0);
        for (let y = 65 * T + 14; y < 72 * T + 2; y++) for (let x = 104 * T; x < 108 * T + 6; x++) if (!pier(x, y) && (pier(x - 4, y - 3) || pier(x - 2, y - 5))) t.escurecer(x, y, .3);
        const c = rampa("#5E4026");
        for (const [px, py] of [[105, 67], [107, 67], [105, 69], [107, 69], [104, 70], [108, 70], [104, 72], [106, 72], [108, 72]]) {
            const X = px * T + (px === 105 ? 2 : px === 107 && py < 70 ? -3 : px === 108 ? -2 : 0), Y = py * T + (py === 72 ? -5 : 0);
            t.disco(X + 1, Y + 2, 4, [20, 40, 80, 120]); t.disco(X, Y, 3.6, c[1]); t.disco(X, Y - 1, 3, c[3]); t.ponto(X - 1, Y - 2, c[5]);
        }
    }, 5);
    por("barquinho", 108, 68, null, { dx: 6, dy: 8 });
    por("pato", 95, 70); por("pato", 97, 72, { vira: true, cor: "#8A6A48", cabeca: "#2F6E4A" }); por("pato", 110, 71, { vira: true }); por("pato", 101, 68, { cor: "#E9DFC9" });
    varios("vitoria-regia", [[93, 69], [94, 72], [100, 72], [109, 73], [99, 67], [111, 69], [92, 71]]);
    varios("junco", [[90, 67], [89, 71], [91, 73], [112, 67], [113, 71], [111, 73], [96, 66], [103, 74], [98, 74]]);
    varios("pedra-jd", [[91, 65], [110, 65, { musgo: true }], [113, 73], [88, 69, { musgo: true }]]);
    por("jd-banco", 100, 64); por("jd-banco", 108, 64, null, { dx: 8 }); por("poste-luz", 103, 64); por("coqueiro", 93, 65, { s: 2 }); por("coqueiro", 112, 64, { s: 3 }); por("coqueiro", 114, 66, { s: 4 });
    m.area({ tipo: "ponto", nome: "Lago", x0: 104, y0: 65, x1: 107, y1: 71, dica: "O lago da Sede: patos, vitórias-régias e um píer para pensar na vida." });
    m.pessoa(105, 70, 0); m.pessoa(107, 71, 2); m.pessoa(100, 64, 0);

    /* ---------- 6. a quadra ---------- */
    m.decalque(t => {
        const X0 = 100 * T, Y0 = 8 * T, LQ = 12 * T, AQ = 24 * T, cx = X0 + LQ / 2, br = [242, 240, 232, 255], am = hex("#F2C94C"), area = piso("quadra-area").cor;
        const px = (x, y, c) => { if (h2(x, y, 621) > .06) t.ponto(Math.round(x), Math.round(y), c); };
        const lh = (x0, x1, y, c, g = 2) => { for (let x = x0; x <= x1; x++) for (let k = 0; k < g; k++) px(x, y + k, c); };
        const lv = (x, y0, y1, c, g = 2) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let k = 0; k < g; k++) px(x + k, y, c); };
        const arco = (ax, ay, r, a0, a1, c, traco = 0) => { const n = Math.ceil(r * Math.abs(a1 - a0) * 1.6); for (let k = 0; k <= n; k++) { if (traco && Math.floor(k / traco) % 2) continue; const a = a0 + (a1 - a0) * k / n; px(ax + Math.cos(a) * r, ay + Math.sin(a) * r, c); px(ax + Math.cos(a) * (r - 1), ay + Math.sin(a) * (r - 1), c); } };
        for (const dir of [1, -1]) {
            const yb = dir > 0 ? Y0 + 6 : Y0 + AQ - 8, yf = yb + dir * 112, yc = yb + dir * 24;
            for (let y = Math.min(yb, yf); y <= Math.max(yb, yf); y++) for (let x = cx - 38; x < cx + 38; x++) t.ponto(x, y, area(x, y));
            lv(cx - 38, yb, yf, br); lv(cx + 36, yb, yf, br); lh(cx - 38, cx + 37, yf - (dir > 0 ? 0 : 1), br);
            arco(cx, yf, 38, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : 2 * Math.PI, br); arco(cx, yf, 38, dir > 0 ? Math.PI : 0, dir > 0 ? 2 * Math.PI : Math.PI, br, 7);
            arco(cx, yc, 156, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : 2 * Math.PI, br); lv(cx - 157, yb, yc, br); lv(cx + 155, yb, yc, br);
            arco(cx, yc, 15, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : 2 * Math.PI, br);
            // futsal, em amarelo: a área do goleiro e a marca do pênalti
            arco(cx - 32, yb, 62, dir > 0 ? Math.PI / 2 : Math.PI, dir > 0 ? Math.PI : Math.PI * 1.5, am); arco(cx + 32, yb, 62, dir > 0 ? 0 : Math.PI * 1.5, dir > 0 ? Math.PI / 2 : Math.PI * 2, am);
            lh(cx - 32, cx + 32, yb + dir * 62 - (dir > 0 ? 1 : 0), am);
            t.ret(cx - 1, yb + dir * 78, 3, 3, am);
        }
        lh(X0 + 6, X0 + LQ - 7, Y0 + 6, br); lh(X0 + 6, X0 + LQ - 7, Y0 + AQ - 8, br); lv(X0 + 6, Y0 + 6, Y0 + AQ - 7, br); lv(X0 + LQ - 8, Y0 + 6, Y0 + AQ - 7, br);
        lh(X0 + 6, X0 + LQ - 7, Y0 + AQ / 2 - 1, br); arco(cx, Y0 + AQ / 2, 38, 0, Math.PI * 2, br); arco(cx, Y0 + AQ / 2, 52, 0, Math.PI * 2, am, 9); t.ret(cx - 2, Y0 + AQ / 2 - 2, 4, 4, br);
    });
    por("alambrado-6", 100, 6); por("alambrado-6", 106, 6); por("alambrado-6", 100, 33); por("alambrado-6", 106, 33);
    por("tabela-basquete", 105, 7, null, { dx: 16 }); por("tabela-basquete-s", 105, 32, null, { dx: 16 });
    por("trave", 105, 8); por("trave-s", 105, 31);
    por("bola", 104, 18); por("bola", 108, 23, { tipo: "futsal" });
    por("arquibancada", 113, 14); por("arquibancada", 113, 21); por("placar-quadra", 113, 11, null, { dy: -8 });
    por("jd-banco-o", 112, 9); por("jd-banco-o", 112, 28); por("bebedouro-rua", 113, 27); por("lixeira-rua", 113, 19, { cor: "#C24A3F" });
    m.area({ tipo: "ponto", nome: "Quadra", x0: 100, y0: 8, x1: 111, y1: 31, dica: "Quadra poliesportiva: basquete e futsal. Quem perde paga o café." });
    m.area({ tipo: "bolha", nome: "Arquibancada", x0: 112, y0: 9, x1: 114, y1: 29, lotacao: 16, descricao: "A torcida: conversa de quem assiste ao jogo." });
    m.pessoa(103, 14, 0); m.pessoa(107, 16, 1); m.pessoa(104.4, 18.6, 3); m.pessoa(108, 21, 2); m.pessoa(102, 24, 0); m.pessoa(106, 27, 3); m.pessoa(110, 12, 1);
    m.pessoa(113, 15, 1); m.pessoa(114, 16, 1); m.pessoa(113, 22, 1); m.pessoa(112, 28, 1);
    // a horta, atrás da quadra
    ["alface", "tomate", "cenoura", "couve"].forEach((tipo, k) => { por("horta-caixote", 101 + k * 3, 2, { tipo }); por("horta-caixote", 101 + k * 3, 4, { tipo: ["ervas", "alface", "tomate", "ervas"][k] }); });
    por("espantalho", 113, 3); por("carrinho-de-mao", 99, 3); por("regador", 103, 3, null, { dy: -4 }); por("arvore-frutifera", 114, 1, { s: 6 }); por("arvore-frutifera", 98, 1, { s: 8 });
    m.area({ tipo: "ponto", nome: "Horta", x0: 100, y0: 1, x1: 112, y1: 5, dica: "A horta da Sede: alface, tomate, cenoura e ervas para o café." });
    m.pessoa(106, 3, 3);

    /* ---------- 7. academia ao ar livre, pingue-pongue e slackline ---------- */
    m.pintar("areia", [100 * T, 34 * T, 114 * T, 43 * T], (x, y) => { const dx = Math.max(0, Math.abs(x - 107 * T) - 5.2 * T), dy = Math.max(0, Math.abs(y - 38.7 * T) - 2.6 * T); return Math.hypot(dx, dy) < 1.3 * T + (nuvem(x, y, 22, 631) - .5) * 8; }, { borda: 2, corBorda: "#B7A575" });
    por("barra-fixa", 101, 36); por("paralelas", 105, 36); por("argolas", 109, 36); por("simulador", 112, 37);
    por("simulador", 101, 40); por("simulador", 103, 40); por("banco-abdominal", 106, 40); por("banco-abdominal", 110, 40);
    m.area({ tipo: "ponto", nome: "Academia ao ar livre", x0: 101, y0: 35, x1: 112, y1: 41, dica: "Academia ao ar livre: barras, argolas e simulador de caminhada." });
    m.pessoa(102, 37, 0); m.pessoa(110, 37, 3); m.pessoa(104, 40.5, 1);
    por("mesa-pingue-pongue-jd", 102, 45); m.pessoa(101, 45.4, 2); m.pessoa(105, 45.6, 1);
    por("arvore-jovem", 107, 47, { s: 3 }); por("slackline", 108, 47); por("arvore-jovem", 112, 47, { s: 6 }); m.pessoa(110, 46.2, 0);
    [["arvore", 114, 34], ["ipe-amarelo", 114, 43], ["arvore-grande", 113, 51], ["pinheiro", 115, 30], ["arvore", 115, 7], ["coqueiro", 111, 61], ["arvore", 100, 43], ["jacaranda", 108, 50]].forEach(([n, x, y], k) => por(n, x, y, { s: k + 2 }));
    varios("hortensia", [[97, 10], [97, 26], [97, 42]]); varios("arbusto", [[97, 18, { flor: ROSAS }], [97, 34], [97, 47, { flor: AMARELAS }], [115, 20], [115, 38], [114, 58]]);
    por("jd-banco-l", 97, 28);

    /* ---------- 8. o food truck ---------- */
    por("food-truck", 101, 51);
    por("cardapio-cavalete", 100, 54, null, { dy: -8 }); por("lixeira-rua", 106, 52, { cor: "#3F7B55" });
    for (const [x, y, cor] of [[102, 56, P.ouro], [106, 55, "#C24A3F"], [109, 58, "#2F8C86"]]) {
        por("mesa-guarda-sol", x, y, { cor });
        por("jd-banqueta", x - 1, y, { cor: "#2A2420" }); por("jd-banqueta", x + 1, y, { cor: "#2A2420" }); por("jd-banqueta", x, y + 1, { cor: "#2A2420" });
    }
    m.area({ tipo: "ponto", nome: "Food truck", x0: 101, y0: 53, x1: 104, y1: 54, dica: "Food truck Café & Pão: o pão de queijo sai às 10h e às 16h." });
    m.area({ tipo: "bolha", nome: "Mesas do food truck", x0: 101, y0: 55, x1: 110, y1: 59, lotacao: 12, descricao: "Mesinhas com guarda-sol, do lado do food truck." });
    m.pessoa(102.6, 53.3, 3); m.pessoa(101, 56, 2); m.pessoa(103, 56, 1); m.pessoa(106, 56, 3); m.pessoa(110, 58, 1);

    /* ---------- 9. a rua e a divisa ---------- */
    m.decalque(t => {
        const yr = 76 * T, am = hex("#E8C14A"), br = [236, 233, 224, 255];
        for (let x = 0; x < m.W * T; x++) {
            t.ponto(x, yr, hex("#8E887C")); t.ponto(x, yr + 1, hex("#6E6A62")); t.escurecer(x, yr + 2, .25); t.escurecer(x, yr + 3, .12);
            if (x % 34 < 20 && (x < 46 * T || x > 54 * T) && h2(x, 3, 641) > .05) { t.ponto(x, yr + 44, am); t.ponto(x, yr + 45, am); }
        }
        // faixa de pedestres na frente do portão
        for (let bx = 47 * T + 4; bx < 54 * T - 10; bx += 18) for (let j = 6; j < 60; j++) for (let i = 0; i < 10; i++) if (h2(bx + i, j, 643) > .07) t.ponto(bx + i, yr + j, br);
        for (const lx of [46 * T + 10, 54 * T + 6]) for (let j = 6; j < 60; j++) { if (h2(lx, j, 645) > .1) { t.ponto(lx, yr + j, br); t.ponto(lx + 1, yr + j, br); } }
        // bueiro e manchas
        t.elipse(30 * T, yr + 40, 9, 5, hex("#2E2F33")); t.elipse(30 * T, yr + 39, 8, 4, hex("#3E4046")); for (let k = -6; k <= 6; k += 3) t.ret(30 * T + k, yr + 37, 1, 5, hex("#26272B"));
        t.elipse(86 * T, yr + 36, 9, 5, hex("#2E2F33")); t.elipse(86 * T, yr + 35, 8, 4, hex("#3E4046"));
    });
    por("carro", 9, 76, { cor: "#C24A3F" }); por("carro", 20, 76, { cor: "#3F6FA8", vira: true }); por("van-imperio", 33, 76); por("ambulancia", 59, 76);
    por("carro", 76, 76, { cor: "#E9E6E0" }); por("carro", 92, 76, { cor: "#3F7B55", vira: true }); por("carro", 108, 76, { cor: "#D8AE4E" });
    por("ponto-onibus", 68, 75); m.pessoa(69, 75, 0);
    for (const x of [8, 28, 65, 82, 100, 113]) por("poste-rua", x, 75);
    por("hidrante", 58, 75); por("placa-rua", 43, 75); por("lixeira-rua", 72, 75, { cor: "#5E646B" });
    // gradil e portão
    por("portal-pilar", 46, 74); por("portal-pilar", 54, 74);
    for (let x = 0; x < 42; x += 6) por("gradil-6", x, 74); por("gradil-4", 42, 74);
    for (let x = 55; x < 91; x += 6) por("gradil-6", x, 74); por("gradil-2", 91, 74); por("gradil-6", 110, 74);
    por("totem-boas-vindas", 54, 73, null, { dx: 34 });

    /* ---------- 10. miudezas espalhadas pela grama (não bloqueiam) ---------- */
    const reservado = [[15, 71, 19, 73], [39, 60, 42, 63], [59, 59, 64, 64], [26, 49, 37, 60], [47, 47, 53, 74], [99, 6, 112, 33], [100, 34, 113, 43], [76, 64, 82, 68], [100, 1, 113, 5], [100, 50, 110, 59]];
    const rnd = sorteio(20261204);
    let postas = 0;
    for (let k = 0; k < 2600 && postas < 230; k++) {
        const x = Math.floor(rnd() * m.W), y = Math.floor(rnd() * 75);
        if (m.piso[y][x] !== "grama" || m.bloqueado(x, y)) continue;
        if (reservado.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)) continue;
        if (m.pinturas.some(p => [[4, 4], [28, 4], [4, 28], [28, 28], [16, 16]].some(([i, j]) => p.dentro(x * T + i, y * T + j)))) continue;
        if (m.itens.some(it => it.x <= x && x < it.x + it.peca.w && it.y <= y && y < it.y + it.peca.h)) continue;
        const d = rnd();
        if (d < .58) por("flores-do-campo", x, y, { s: k, n: 5 + Math.floor(rnd() * 8), cores: [["#F7F2E4", "#F4D35E"], ["#E86B8A", "#F7F2E4"], ["#9B7FD1", "#F4D35E", "#F7F2E4"], ["#F28A3A", "#F4D35E"]][k % 4] });
        else if (d < .84) por("capim", x, y, { s: k, pluma: d > .78 });
        else if (d < .95) por("pedrinhas", x, y, { s: k });
        else por("cogumelos", x, y);
        postas++;
    }

    /* ---------- entradas por link ---------- */
    m.entrada("jardim", [[49, 66], [51, 66]]);
    m.entrada("patio", [[49, 48], [51, 48]]);
    m.entrada("fogueira", [[29, 68], [32, 68]]);
    m.entrada("lago", [[105, 66], [106, 66]]);
    m.entrada("quadra", [[104, 20], [107, 20]]);
    m.entrada("pergola", [[60, 64], [63, 64]]);
    m.area({ tipo: "ponto", nome: "Fonte do emblema", x0: 45, y0: 51, x1: 56, y1: 62, dica: "A fonte da Império: o emblema dourado no meio do pátio." });
}
