// DESENHO EM MEMÓRIA E PNG — sem dependências (o zlib já vem no Node).
//
// Tudo o que a Sede mostra (pisos, paredes, móveis, personagens) é desenhado por código, com
// retângulos e discos, em pixel art. Assim não há arte de terceiros e não há licença a cuidar.

import { deflateSync } from "node:zlib";

export const hex = (h, a = 255) => {
    const v = h.replace("#", "");
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16), a];
};
/** Clareia (f > 0) ou escurece (f < 0) uma cor hex, de -1 a 1. */
export const tom = (h, f, a = 255) => {
    const [r, g, b] = hex(h);
    const m = c => Math.max(0, Math.min(255, Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f))));
    return [m(r), m(g), m(b), a];
};

export class Tela {
    constructor(w, h) { this.w = w; this.h = h; this.px = new Uint8Array(w * h * 4); this.recorte = null; }
    ponto(x, y, cor) {
        x = Math.round(x); y = Math.round(y);
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
        const r = this.recorte;
        if (r && (x < r[0] || y < r[1] || x >= r[0] + r[2] || y >= r[1] + r[3])) return;
        const i = (y * this.w + x) * 4, a = cor[3] / 255;
        if (a >= 1) { this.px[i] = cor[0]; this.px[i + 1] = cor[1]; this.px[i + 2] = cor[2]; this.px[i + 3] = 255; return; }
        if (a <= 0) return;
        const ad = this.px[i + 3] / 255, ao = a + ad * (1 - a);
        for (let k = 0; k < 3; k++) this.px[i + k] = Math.round((cor[k] * a + this.px[i + k] * ad * (1 - a)) / ao);
        this.px[i + 3] = Math.round(ao * 255);
    }
    ret(x, y, w, h, cor) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.ponto(x + i, y + j, cor); }
    /** Retângulo com contorno de 1px (cor da borda) e miolo. */
    caixa(x, y, w, h, miolo, borda) { this.ret(x, y, w, h, borda); this.ret(x + 1, y + 1, w - 2, h - 2, miolo); }
    disco(cx, cy, r, cor) {
        for (let j = Math.floor(cy - r); j <= Math.ceil(cy + r); j++)
            for (let i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++)
                if ((i + .5 - cx) ** 2 + (j + .5 - cy) ** 2 <= r * r) this.ponto(i, j, cor);
    }
    elipse(cx, cy, rx, ry, cor) {
        for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++)
            for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++)
                if (((i + .5 - cx) / rx) ** 2 + ((j + .5 - cy) / ry) ** 2 <= 1) this.ponto(i, j, cor);
    }
    linha(x0, y0, x1, y1, cor) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let k = 0; k <= n; k++) this.ponto(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, cor);
    }
    /** Cola outra tela por cima desta (respeita transparência). */
    colar(outra, dx, dy, sx = 0, sy = 0, sw = outra.w, sh = outra.h) {
        for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
            if (sx + i < 0 || sy + j < 0 || sx + i >= outra.w || sy + j >= outra.h) continue;
            const k = ((sy + j) * outra.w + sx + i) * 4;
            if (outra.px[k + 3]) this.ponto(dx + i, dy + j, [outra.px[k], outra.px[k + 1], outra.px[k + 2], outra.px[k + 3]]);
        }
    }
    /** Sombra suave no chão, embaixo de um móvel. */
    sombra(x, y, w, h) { this.elipse(x + w / 2, y + h / 2, w / 2, h / 2, [20, 14, 6, 50]); }
    /** A cor de um ponto ([r,g,b,a]) ou null fora da tela. */
    pega(x, y) {
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
        const i = (y * this.w + x) * 4;
        return [this.px[i], this.px[i + 1], this.px[i + 2], this.px[i + 3]];
    }
    /** Escurece o que já está pintado (f de 0 a 1), sem mexer na transparência: sombra de verdade. */
    escurecer(x, y, f, tinta = [38, 24, 46]) {
        x = Math.round(x); y = Math.round(y);
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
        const r = this.recorte;
        if (r && (x < r[0] || y < r[1] || x >= r[0] + r[2] || y >= r[1] + r[3])) return;
        const i = (y * this.w + x) * 4;
        if (!this.px[i + 3]) return;
        for (let k = 0; k < 3; k++) this.px[i + k] = Math.round(this.px[i + k] * (1 - f) + tinta[k] * f * (this.px[i + k] / 255));
    }
    /** Soma luz ao que já está pintado (f de 0 a 1): janela, abajur, tela acesa. */
    clarear(x, y, cor, f) {
        x = Math.round(x); y = Math.round(y);
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
        const r = this.recorte;
        if (r && (x < r[0] || y < r[1] || x >= r[0] + r[2] || y >= r[1] + r[3])) return;
        const i = (y * this.w + x) * 4;
        if (!this.px[i + 3]) return;
        for (let k = 0; k < 3; k++) this.px[i + k] = Math.min(255, Math.round(this.px[i + k] + (255 - this.px[i + k]) * (cor[k] / 255) * f));
    }
    /** Cópia ampliada sem suavizar (para as pranchas de conferência). */
    ampliada(n) {
        const o = new Tela(this.w * n, this.h * n);
        for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
            const i = (y * this.w + x) * 4;
            if (!this.px[i + 3]) continue;
            for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
                const q = ((y * n + j) * o.w + x * n + k) * 4;
                o.px[q] = this.px[i]; o.px[q + 1] = this.px[i + 1]; o.px[q + 2] = this.px[i + 2]; o.px[q + 3] = this.px[i + 3];
            }
        }
        return o;
    }
    /** Recorte desta tela numa tela nova. */
    pedaco(x, y, w, h) { const o = new Tela(w, h); o.colar(this, 0, 0, x, y, w, h); return o; }
    limpar() { this.px.fill(0); }
}

/* ---------- PNG mínimo (RGBA 8 bits) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function pedaco(tipo, dados) {
    const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
    const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(corpo));
    return Buffer.concat([len, corpo, crc]);
}
export function png(tela) {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(tela.w, 0); ihdr.writeUInt32BE(tela.h, 4);
    ihdr[8] = 8; ihdr[9] = 6;
    const linha = tela.w * 4 + 1, dados = Buffer.alloc(linha * tela.h);
    for (let y = 0; y < tela.h; y++) Buffer.from(tela.px.buffer, y * tela.w * 4, tela.w * 4).copy(dados, y * linha + 1);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco("IHDR", ihdr), pedaco("IDAT", deflateSync(dados, { level: 9 })), pedaco("IEND", Buffer.alloc(0))]);
}

/* ---------- letreiros: fonte de pixel 5×7, com os acentos do português ---------- */
const F = {
    A: "01110100011000111111100011000110001", B: "11110100011000111110100011000111110", C: "01110100011000010000100001000101110",
    D: "11110100011000110001100011000111110", E: "11111100001000011110100001000011111", F: "11111100001000011110100001000010000",
    G: "01110100011000010111100011000101111", H: "10001100011000111111100011000110001", I: "01110001000010000100001000010001110",
    J: "00111000100001000010000101001001100", K: "10001100101010011000101001001010001", L: "10000100001000010000100001000011111",
    M: "10001110111010110101100011000110001", N: "10001110011010110011100011000110001", O: "01110100011000110001100011000101110",
    P: "11110100011000111110100001000010000", Q: "01110100011000110001101011001001101", R: "11110100011000111110101001001010001",
    S: "01111100001000001110000010000111110", T: "11111001000010000100001000010000100", U: "10001100011000110001100011000101110",
    V: "10001100011000110001100010101000100", W: "10001100011000110101101011010101010", X: "10001100010101000100010101000110001",
    Y: "10001100010101000100001000010000100", Z: "11111000010001000100010001000011111",
    "0": "01110100011001110101110011000101110", "1": "00100011000010000100001000010001110", "2": "01110100010000100010001000100011111",
    "3": "11110000010000101110000010000111110", "4": "00010001100101010010111110001000010", "5": "11111100001111000001000011000101110",
    "6": "00110010001000011110100011000101110", "7": "11111000010001000100010000100001000", "8": "01110100011000101110100011000101110",
    "9": "01110100011000101111000010001001100", " ": "00000000000000000000000000000000000", "·": "00000000000000000100000000000000000",
    "-": "00000000000000011111000000000000000", "&": "01100100101010001000101011001001101", "/": "00001000010001000100010001000010000",
    ".": "00000000000000000000000000110001100", ",": "00000000000000000000001100010001000", "!": "00100001000010000100001000000000100"
};
const ACENTO = { "Á": ["A", "´"], "À": ["A", "`"], "Â": ["A", "^"], "Ã": ["A", "~"], "É": ["E", "´"], "Ê": ["E", "^"], "Í": ["I", "´"], "Ó": ["O", "´"], "Ô": ["O", "^"], "Õ": ["O", "~"], "Ú": ["U", "´"], "Ç": ["C", "¸"] };

/** Largura em px de um texto na fonte 5×7 (escala 1). */
export const larguraDoTexto = (txt, esc = 1) => [...txt].length * 6 * esc - esc;

/** Escreve em maiúsculas, com 1px entre letras; os acentos vão acima da linha (y - 2). */
export function escrever(t, x, y, texto, cor, esc = 1) {
    let cx = x;
    for (const ch of texto.toUpperCase()) {
        const [base, ac] = ACENTO[ch] ?? [ch, null];
        const m = F[base] ?? F[" "];
        for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (m[j * 5 + i] === "1") t.ret(cx + i * esc, y + j * esc, esc, esc, cor);
        if (ac === "´") { t.ret(cx + 3 * esc, y - 2 * esc, esc, esc, cor); t.ret(cx + 2 * esc, y - esc, esc, esc, cor); }
        if (ac === "`") { t.ret(cx + 1 * esc, y - 2 * esc, esc, esc, cor); t.ret(cx + 2 * esc, y - esc, esc, esc, cor); }
        if (ac === "^") { t.ret(cx + 2 * esc, y - 2 * esc, esc, esc, cor); t.ret(cx + 1 * esc, y - esc, esc, esc, cor); t.ret(cx + 3 * esc, y - esc, esc, esc, cor); }
        if (ac === "~") { t.ret(cx + esc, y - 2 * esc, 2 * esc, esc, cor); t.ret(cx + 3 * esc, y - esc, esc, esc, cor); t.ret(cx, y - esc, esc, esc, cor); }
        if (ac === "¸") { t.ret(cx + 2 * esc, y + 7 * esc, esc, esc, cor); t.ret(cx + 1 * esc, y + 8 * esc, esc, esc, cor); }
        cx += 6 * esc;
    }
}
