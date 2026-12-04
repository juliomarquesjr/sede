// O KIT DE PIXEL ART DA SEDE.
//
// Tudo o que a Sede mostra é desenhado por código. Para o desenho não ficar "chapado", todo móvel
// e todo piso usa as mesmas quatro ideias, que moram aqui:
//
//   RAMPA      cada material tem 6 tons, do mais escuro ao mais claro. A sombra puxa para o
//              violeta e a luz para o amarelo (é isso que dá "calor" ao pixel art).
//   LUZ        vem sempre de cima e da esquerda. Face de cima clara, frente média, lado direito
//              escuro. Sombra projetada cai para baixo e para a direita.
//   CONTORNO   cada peça ganha 1px de contorno na cor dela, escurecida (não é preto).
//   RUÍDO      nada é liso: madeira tem veio, grama tem tufo, concreto tem mancha. O ruído sai da
//              POSIÇÃO NO MUNDO, então o mesmo mapa gera sempre o mesmo desenho.

import { Tela, hex } from "./desenho.mjs";
import { lerPng } from "./lerpng.mjs";

export const T = 32;

/* ---------- números ---------- */
/** Ruído inteiro: devolve de 0 a 1, sempre igual para o mesmo (x, y, s). */
export function h2(x, y, s = 0) {
    let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
}
const suave = t => t * t * (3 - 2 * t);
/** Ruído suave (manchas grandes): `escala` é o tamanho da mancha em px. */
export function ruido(x, y, escala, s = 0) {
    const fx = x / escala, fy = y / escala, x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = suave(fx - x0), ty = suave(fy - y0);
    const a = h2(x0, y0, s), b = h2(x0 + 1, y0, s), c = h2(x0, y0 + 1, s), d = h2(x0 + 1, y0 + 1, s);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
/** Duas oitavas de ruído: manchas grandes com detalhe dentro. */
export const nuvem = (x, y, escala, s = 0) => ruido(x, y, escala, s) * .65 + ruido(x, y, escala / 3, s + 7) * .35;
/** Sorteio com semente (para espalhar coisas sempre do mesmo jeito). */
export function sorteio(semente) {
    let a = semente >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const limita = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- cor ---------- */
function paraHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l];
    const s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
}
function deHsl(h, s, l, a = 255) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255), a];
}
const paraCor = c => typeof c === "string" ? hex(c) : c;
/** Mistura duas cores (t = 0 é a, t = 1 é b). */
export function mistura(a, b, t) {
    a = paraCor(a); b = paraCor(b);
    return [0, 1, 2, 3].map(k => Math.round(a[k] + ((b[k] ?? 255) - a[k]) * t));
}
/** A mesma cor com outra opacidade. */
export const alfa = (c, a) => { c = paraCor(c); return [c[0], c[1], c[2], a]; };
/** Aproxima a matiz h de um alvo, pelo caminho mais curto. */
function puxa(h, alvo, quanto) {
    let d = ((alvo - h + 540) % 360) - 180;
    return h + limita(d, -quanto, quanto);
}
const RAMPAS = new Map();
/**
 * Os 6 tons de um material: [0] sombra funda, [1] sombra, [2] meio-escuro, [3] BASE, [4] luz,
 * [5] brilho. A sombra esfria e satura um pouco; a luz esquenta (vai ao amarelo) e lava.
 * `forca` encurta a distância entre os tons: 1 para móvel (volume marcado), ~.4 para piso (a
 * variação de uma tábua para a outra tem de ser discreta, senão o chão "grita").
 */
export function rampa(base, forca = 1) {
    const chave = (typeof base === "string" ? base : base.join(",")) + "|" + forca;
    if (RAMPAS.has(chave)) return RAMPAS.get(chave);
    const [h, s, l] = paraHsl(paraCor(base));
    const passo = [[-.30, 22, .08], [-.19, 14, .06], [-.09, 7, .03], [0, 0, 0], [.10, -8, -.04], [.21, -16, -.10]];
    const r = passo.map(([dl, dh, ds]) => {
        // cor quase cinza não muda de matiz (senão o concreto fica rosado)
        const giro = Math.abs(dh) * Math.min(1, s * 2.2) * forca;
        const hh = dh > 0 ? puxa(h, 265, giro) : puxa(h, 52, giro);
        const dL = dl * forca * (dl < 0 ? Math.min(1, l * 2.2) : Math.min(1, (1 - l) * 2.6));
        return deHsl(hh, limita(s + ds * forca * Math.min(1, s * 3), 0, 1), limita(l + dL, 0.02, .98));
    });
    RAMPAS.set(chave, r);
    return r;
}
/** Um tom da rampa por nome: tomDe("#A87A4F", 4). */
export const tomDe = (base, i) => rampa(base)[i];

/* ---------- A PALETA DA IMPÉRIO ---------- */
// Dourado de assinatura sobre tons quentes e escuros. O emblema é um M com a lâmina no meio.
export const P = {
    ouro: "#D8AE4E", ouroVelho: "#A8792A", ouroClaro: "#F3D98A", creme: "#F2E9D6", marfim: "#E8DCC2",
    carvao: "#221D19", cafe: "#3A2E26", grafite: "#3C3A3D", aco: "#8E9299", acoClaro: "#C3C7CC", branco: "#F5F1E8", preto: "#17130F",
    carvalho: "#C39A66", nogueira: "#7A5133", mogno: "#5E3626", pinho: "#D9B98A", ebano: "#3B2A22",
    folha: "#4F8E4A", folhaClara: "#79B85A", folhaEscura: "#2E6240", musgo: "#5C7A3A", flor: "#E86B8A", florAmarela: "#F4D35E", lavanda: "#9B7FD1",
    terracota: "#B86B43", barro: "#8A4F33", pedra: "#B9B1A2", pedraEscura: "#8C857A", concreto: "#A9A49B", tijolo: "#9A5B43",
    agua: "#4FA3C7", aguaFunda: "#2E7CA6", aguaClara: "#9ED8EA", ceu: "#A9D8F0",
    vinho: "#7A2E38", vermelho: "#C24A3F", laranja: "#E08B45", azul: "#3F6FA8", azulClaro: "#7FB7E6", petroleo: "#2F6E6C", roxo: "#6A4A8A", verde: "#3F7B55",
    tela: "#1B2733", telaLuz: "#7FD0F5", led: "#7BE38B", neon: "#F36FA8"
};

/* ---------- formas com volume ---------- */
/**
 * CAIXA em três quartos: vê-se o tampo (de cima) e a frente. É a base de mesa, balcão, armário.
 *   x, y, w   canto de cima e largura      topo  altura do tampo visto de cima
 *   frente    altura da frente             cor   cor base (a rampa sai dela)
 */
export function caixa3(t, x, y, w, topo, frente, cor, { borda = true, lado = true } = {}) {
    const r = rampa(cor);
    t.ret(x, y, w, topo, r[4]);                         // tampo
    t.ret(x, y, w, 1, r[5]);                            // quina de luz no fundo do tampo
    t.ret(x, y + topo, w, frente, r[2]);                // frente
    t.ret(x, y + topo, w, 1, r[3]);                     // quina do tampo com a frente
    t.ret(x, y + topo + frente - 1, w, 1, r[1]);        // pé da frente
    if (lado) { t.ret(x + w - 1, y + 1, 1, topo - 1, r[3]); t.ret(x + w - 2, y + topo, 2, frente, r[1]); }
    if (borda) { t.ret(x, y + 1, 1, topo - 1, r[5]); }
}
/** Painel de frente (porta de armário, gaveta) com rebaixo e puxador. */
export function painel(t, x, y, w, h, cor, puxador = "h") {
    const r = rampa(cor);
    t.ret(x, y, w, h, r[1]); t.ret(x + 1, y + 1, w - 2, h - 2, r[3]); t.ret(x + 1, y + 1, w - 2, 1, r[4]); t.ret(x + 1, y + h - 2, w - 2, 1, r[2]);
    const m = rampa(P.aco);
    if (puxador === "h") { t.ret(x + (w >> 1) - 2, y + (h >> 1), 4, 1, m[5]); t.ret(x + (w >> 1) - 2, y + (h >> 1) + 1, 4, 1, m[1]); }
    if (puxador === "v") { t.ret(x + w - 3, y + (h >> 1) - 2, 1, 4, m[5]); }
}
/** Esfera sombreada (vaso, pufe, bola, copa). `luz` desloca o brilho. */
export function esfera(t, cx, cy, rx, ry, cor, { chapada = false } = {}) {
    const r = rampa(cor);
    for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
        const dx = (i + .5 - cx) / rx, dy = (j + .5 - cy) / ry, d = dx * dx + dy * dy;
        if (d > 1) continue;
        // luz de cima e da esquerda
        const z = Math.sqrt(1 - d), l = (-dx * .55 - dy * .65 + z * .55);
        let k = l > .78 ? 5 : l > .52 ? 4 : l > .2 ? 3 : l > -.12 ? 2 : l > -.4 ? 1 : 0;
        if (!chapada && k > 0 && k < 5) { // pontilhado na passagem de um tom ao outro
            const frac = l > .78 ? 1 : l > .52 ? (l - .52) / .26 : l > .2 ? (l - .2) / .32 : l > -.12 ? (l + .12) / .32 : l > -.4 ? (l + .4) / .28 : 0;
            if (frac > .82 && ((i + j) & 1)) k++;
        }
        t.ponto(i, j, r[Math.min(5, k)]);
    }
}
/** Cilindro em pé (lixeira, vaso reto, coluna, tronco): corpo com degradê lateral e boca elíptica. */
export function cilindro(t, x, y, w, h, cor, { boca = true, corBoca } = {}) {
    const r = rampa(cor), ry = Math.max(1.5, w / 6);
    for (let i = 0; i < w; i++) {
        const u = i / (w - 1 || 1), k = u < .12 ? 4 : u < .3 ? 5 : u < .55 ? 3 : u < .8 ? 2 : 1;
        // a base acompanha a curva da boca
        const curva = Math.round(ry * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)));
        t.ret(x + i, y + ry, 1, h - ry - (ry - curva), r[k]);
    }
    if (boca) { t.elipse(x + w / 2, y + ry, w / 2, ry, r[1]); t.elipse(x + w / 2, y + ry, w / 2 - 1, Math.max(1, ry - 1), corBoca ? paraCor(corBoca) : r[0]); }
}
/** Degradê vertical dentro de um retângulo, entre dois tons, com pontilhado na passagem. */
export function degrade(t, x, y, w, h, de, ate, faixas = 4) {
    de = paraCor(de); ate = paraCor(ate);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const v = j / (h - 1 || 1) * faixas, f = Math.floor(v), frac = v - f;
        const k = Math.min(faixas, f + (frac > .5 && ((i + j) & 1) ? 1 : 0));
        t.ponto(x + i, y + j, mistura(de, ate, k / faixas));
    }
}
/** Pontilhado: espalha pontos de uma cor (densidade de 0 a 1) com ruído de mundo. */
export function pontilhar(t, x, y, w, h, cor, dens, s = 0) {
    cor = paraCor(cor);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (h2(x + i, y + j, s) < dens) t.ponto(x + i, y + j, cor);
}

/* ---------- materiais prontos (para móveis) ---------- */
/** Tábuas de madeira dentro de um retângulo: veio, emenda e nó. `dir` "h" ou "v". */
export function madeira(t, x, y, w, h, cor, { tabua = 8, dir = "h", s = 0, emenda = true } = {}) {
    const r = rampa(cor);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const a = dir === "h" ? i : j, b = dir === "h" ? j : i;
        const fila = Math.floor(b / tabua), dentro = b % tabua;
        const comp = 28 + Math.floor(h2(fila, 3, s) * 30), desl = Math.floor(h2(fila, 9, s) * comp);
        const peca = Math.floor((a + desl) / comp), noCorte = (a + desl) % comp === 0;
        let k = 3 + (h2(peca, fila, s + 1) < .3 ? 1 : h2(peca, fila, s + 1) > .78 ? -1 : 0);
        if (h2(a >> 2, b + fila * 31, s + 2) < .16) k -= 1;                       // veio
        if (dentro === 0) k = 5 > k + 1 ? k + 1 : 5;                              // luz na quina de cima
        if (dentro === tabua - 1 || (emenda && noCorte)) k = 1;                   // junta
        t.ponto(x + i, y + j, r[limita(k, 0, 5)]);
    }
}
/** Vidro: fundo translúcido com reflexos em diagonal. */
export function vidro(t, x, y, w, h, { cor = P.aguaClara, a = 120, reflexo = true } = {}) {
    const c = paraCor(cor);
    t.ret(x, y, w, h, [c[0], c[1], c[2], a]);
    if (!reflexo) return;
    for (let j = 0; j < h; j++) {
        const d = Math.round((h - j) * .6);
        for (const [o, larg, al] of [[3, 3, 110], [9, 1, 80], [w * .55, 2, 60]]) for (let k = 0; k < larg; k++) {
            const i = Math.round(o + d + k) % (w + 14);
            if (i >= 0 && i < w) t.ponto(x + i, y + j, [255, 255, 255, al]);
        }
    }
}
/** Tela acesa (monitor, TV): moldura, fundo escuro e "conteúdo" simples. */
export function telaAcesa(t, x, y, w, h, tipo = "codigo", s = 0) {
    t.ret(x, y, w, h, hex(P.preto)); t.ret(x + 1, y + 1, w - 2, h - 2, hex(P.tela));
    const iw = w - 4, ih = h - 4, ox = x + 2, oy = y + 2;
    if (tipo === "codigo") {
        const cores = [P.telaLuz, P.led, P.ouroClaro, P.neon, "#FFFFFF"];
        for (let l = 0; l * 2 < ih; l++) { const ind = Math.floor(h2(l, 1, s) * 3), n = 2 + Math.floor(h2(l, 2, s) * (iw - ind - 2)); t.ret(ox + ind, oy + l * 2, Math.max(1, Math.min(n, iw - ind)), 1, alfa(cores[Math.floor(h2(l, 3, s) * cores.length)], 210)); }
    } else if (tipo === "grafico") {
        const n = Math.max(3, Math.floor(iw / 3));
        for (let b = 0; b < n; b++) { const hh = 1 + Math.floor((.25 + .75 * h2(b, 4, s)) * (ih - 1)); t.ret(ox + b * 3, oy + ih - hh, 2, hh, hex(b === n - 1 ? P.ouro : P.led)); }
    } else if (tipo === "planilha") {
        t.ret(ox, oy, iw, ih, hex("#EEF3F0"));
        for (let j = 0; j < ih; j += 3) t.ret(ox, oy + j, iw, 1, hex("#B7CFC0"));
        for (let i = 0; i < iw; i += 5) t.ret(ox + i, oy, 1, ih, hex("#B7CFC0"));
        t.ret(ox, oy, iw, 2, hex(P.verde));
    } else if (tipo === "video") {
        const cs = ["#33465C", "#5C3B4A", "#3B5C4A", "#5C553B"];
        const mw = iw >> 1, mh = ih >> 1;
        for (let q = 0; q < 4; q++) { const qx = ox + (q % 2) * mw, qy = oy + (q >> 1) * mh; t.ret(qx, qy, mw - 1, mh - 1, hex(cs[q])); t.disco(qx + mw / 2 - .5, qy + mh / 2, Math.min(mw, mh) / 4, hex(P.marfim)); }
    } else if (tipo === "slide") {
        t.ret(ox, oy, iw, ih, hex("#243447"));
        t.ret(ox + 2, oy + 2, Math.floor(iw * .5), 2, hex(P.ouro)); t.ret(ox + 2, oy + 6, Math.floor(iw * .7), 1, alfa(P.telaLuz, 200)); t.ret(ox + 2, oy + 9, Math.floor(iw * .6), 1, alfa(P.telaLuz, 160));
    } else if (tipo === "design") {
        t.ret(ox, oy, iw, ih, hex("#F1EDE4"));
        t.ret(ox + 1, oy + 1, iw >> 1, ih - 2, hex(P.neon)); t.disco(ox + iw * .72, oy + ih * .45, Math.min(iw, ih) / 4, hex(P.azulClaro)); t.ret(ox + (iw >> 1) + 2, oy + ih - 3, 5, 2, hex(P.ouro));
    } else if (tipo === "apagada") { t.ret(ox, oy, iw, ih, hex("#11161C")); }
    // brilho no canto
    t.ponto(x + 1, y + 1, [255, 255, 255, 70]); t.ponto(x + 2, y + 1, [255, 255, 255, 40]);
}
/** Maço de folhas com volume: várias bolas pequenas com luz por cima. */
export function folhagem(t, cx, cy, raio, cor = P.folha, s = 0, n = 0) {
    const r = rampa(cor), bolas = n || Math.max(5, Math.round(raio * 1.1)), rnd = sorteio(Math.round(cx * 31 + cy * 17 + s * 101));
    const pts = [];
    for (let k = 0; k < bolas; k++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * raio * .72; pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, raio * (.34 + rnd() * .24)]); }
    pts.sort((a, b) => (a[1] - a[0] * .3) - (b[1] - b[0] * .3)).reverse(); // de baixo-direita (sombra) para cima-esquerda (luz)
    t.elipse(cx + 1, cy + 2, raio, raio * .86, r[0]);
    pts.forEach(([x, y, rr], k) => {
        const claro = (cx - x) * .5 + (cy - y) * .8, base = claro > raio * .28 ? 4 : claro > -raio * .15 ? 3 : 2;
        t.disco(x, y + 1, rr, r[Math.max(0, base - 2)]);
        t.disco(x, y, rr - .6, r[base]);
        t.disco(x - rr * .28, y - rr * .32, rr * .5, r[Math.min(5, base + 1)]);
    });
    for (let k = 0; k < raio * 1.6; k++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * raio * .85; t.ponto(cx + Math.cos(a) * d - 1, cy + Math.sin(a) * d * .8 - 1, r[5]); }
}

/* ---------- acabamento de peça ---------- */
/**
 * Contorno de 1px em volta do que está pintado, na cor do vizinho escurecida ("selective outline").
 * É o que separa o móvel do chão sem parecer desenho de criança com caneta preta.
 */
export function contornar(t, forca = .58) {
    const w = t.w, h = t.h, src = t.px, novo = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (src[(y * w + x) * 4 + 3] > 40) continue;
        let n = 0, r = 0, g = 0, b = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const i = (yy * w + xx) * 4;
            if (src[i + 3] > 200) { n++; r += src[i]; g += src[i + 1]; b += src[i + 2]; }
        }
        if (n) novo.push([x, y, r / n, g / n, b / n]);
    }
    for (const [x, y, r, g, b] of novo) {
        const i = (y * w + x) * 4, f = 1 - forca;
        // escurece puxando para um violeta escuro, como a sombra das rampas
        src[i] = Math.round(r * f * .96 + 14 * forca); src[i + 1] = Math.round(g * f * .9 + 8 * forca); src[i + 2] = Math.round(b * f + 20 * forca); src[i + 3] = 255;
    }
    return t;
}
/**
 * Sombra projetada de uma peça: a silhueta deitada no chão, para baixo e para a direita.
 * `base` é a linha (y, na tela da peça) onde a peça toca o chão. Devolve uma tela só com a sombra.
 */
export function sombraDe(t, base, { desvio = .3, queda = .14, teto = 30, forca = 54 } = {}) {
    const o = new Tela(t.w + 24, t.h + 12), m = new Uint8Array(o.w * o.h);
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
        if (t.px[(y * t.w + x) * 4 + 3] < 120) continue;
        // um ponto a `alt` px do chão faz sombra NO CHÃO: na linha do pé, um pouco à direita e abaixo
        const alt = Math.min(teto, Math.max(0, base - y)), sx = Math.round(x + alt * desvio), sy = Math.round(y > base ? y : base - 2 + alt * queda);
        if (sx >= 0 && sy >= 0 && sx < o.w && sy < o.h) m[sy * o.w + sx] = 1;
        if (sx + 1 < o.w && sy >= 0 && sy < o.h) m[sy * o.w + sx + 1] = 1;
    }
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
        // borda macia: conta os vizinhos
        let n = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const xx = x + i, yy = y + j; if (xx >= 0 && yy >= 0 && xx < o.w && yy < o.h && m[yy * o.w + xx]) n++; }
        if (n) { const i = (y * o.w + x) * 4; o.px[i] = 30; o.px[i + 1] = 18; o.px[i + 2] = 40; o.px[i + 3] = Math.round(forca * n / 9); }
    }
    return o;
}

/* ---------- o emblema da Império (o M com a lâmina) ---------- */
// A silhueta sai do ícone de verdade da empresa (marca/emblema.png), reduzida ao tamanho pedido e
// repintada com a nossa rampa de dourado: serve de mosaico no piso, de brasão na parede e de estátua.
let SILHUETA = null;
function silhueta() {
    if (SILHUETA) return SILHUETA;
    const t = lerPng(new URL("./marca/emblema.png", import.meta.url).pathname);
    let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (t.px[(y * t.w + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return SILHUETA = { t, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/** Altura do emblema para uma largura dada (ele é mais alto que largo). */
export const alturaDoEmblema = lado => Math.round(lado * silhueta().h / silhueta().w);
/** Pinta o emblema com `lado` px de largura e o canto em (x, y), em relevo. */
export function emblema(t, x, y, lado, cor = P.ouro, { relevo = true } = {}) {
    const s = silhueta(), e = s.w / lado, alt = alturaDoEmblema(lado), r = rampa(cor);
    const cheio = (i, j) => {
        if (i < 0 || j < 0 || i >= lado || j >= alt) return false;
        let n = 0, c = 0;
        for (let b = 0; b < e; b += Math.max(1, e / 4)) for (let a = 0; a < e; a += Math.max(1, e / 4)) { const X = Math.floor(s.x0 + i * e + a), Y = Math.floor(s.y0 + j * e + b); c++; if (X < s.t.w && Y < s.t.h && s.t.px[(Y * s.t.w + X) * 4 + 3] > 128) n++; }
        return n / c >= .5;
    };
    const m = [];
    for (let j = 0; j < alt; j++) for (let i = 0; i < lado; i++) m.push(cheio(i, j));
    const em = (i, j) => i >= 0 && j >= 0 && i < lado && j < alt && m[j * lado + i];
    for (let j = 0; j < alt; j++) for (let i = 0; i < lado; i++) {
        if (!em(i, j)) continue;
        let k = j < alt * .3 ? 4 : j > alt * .8 ? 2 : 3;
        if (relevo && lado >= 16) {
            if (!em(i, j - 1) || !em(i - 1, j)) k = 5;
            else if (!em(i + 1, j) || !em(i, j + 1)) k = 1;
        }
        t.ponto(x + i, y + j, r[k]);
    }
}

/** Polígono cheio (lista de [x, y]). */
export function poligono(t, pts, cor) {
    cor = paraCor(cor);
    const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
        const xs = [];
        for (let k = 0; k < pts.length; k++) { const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % pts.length]; if ((ay <= y + .5 && by > y + .5) || (by <= y + .5 && ay > y + .5)) xs.push(ax + (y + .5 - ay) / (by - ay) * (bx - ax)); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) t.ponto(x, y, cor);
    }
}

export { hex };
