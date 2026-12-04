// Leitor mínimo de PNG (8 bits, RGB/RGBA/cinza/paleta, sem entrelaçado): para trazer o emblema da empresa.
import { inflateSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { Tela } from "./desenho.mjs";
export function lerPng(caminho) {
    const b = readFileSync(caminho);
    let p = 8, w, h, tipo, prof, idat = [], paleta, trns;
    while (p < b.length) {
        const n = b.readUInt32BE(p), t = b.toString("ascii", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n);
        if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); prof = d[8]; tipo = d[9]; if (d[12]) throw new Error("PNG entrelaçado"); }
        else if (t === "IDAT") idat.push(d); else if (t === "PLTE") paleta = d; else if (t === "tRNS") trns = d;
        p += n + 12;
    }
    if (prof !== 8) throw new Error(`PNG de ${prof} bits`);
    const canais = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[tipo], bruto = inflateSync(Buffer.concat(idat)), passo = w * canais, t = new Tela(w, h);
    let ant = Buffer.alloc(passo);
    for (let y = 0; y < h; y++) {
        const f = bruto[y * (passo + 1)], lin = Buffer.from(bruto.subarray(y * (passo + 1) + 1, (y + 1) * (passo + 1)));
        for (let i = 0; i < passo; i++) {
            const a = i >= canais ? lin[i - canais] : 0, c = ant[i], d = i >= canais ? ant[i - canais] : 0;
            const pa = Math.abs(c - d), pb = Math.abs(a - d), pc = Math.abs(a + c - 2 * d);
            lin[i] = (lin[i] + (f === 1 ? a : f === 2 ? c : f === 3 ? (a + c) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? c : d) : 0)) & 255;
        }
        for (let x = 0; x < w; x++) {
            const k = (y * w + x) * 4, s = x * canais;
            if (tipo === 6) { t.px[k] = lin[s]; t.px[k + 1] = lin[s + 1]; t.px[k + 2] = lin[s + 2]; t.px[k + 3] = lin[s + 3]; }
            else if (tipo === 2) { t.px[k] = lin[s]; t.px[k + 1] = lin[s + 1]; t.px[k + 2] = lin[s + 2]; t.px[k + 3] = 255; }
            else if (tipo === 3) { const i = lin[s]; t.px[k] = paleta[i * 3]; t.px[k + 1] = paleta[i * 3 + 1]; t.px[k + 2] = paleta[i * 3 + 2]; t.px[k + 3] = trns && i < trns.length ? trns[i] : 255; }
            else if (tipo === 4) { t.px[k] = t.px[k + 1] = t.px[k + 2] = lin[s]; t.px[k + 3] = lin[s + 1]; }
            else { t.px[k] = t.px[k + 1] = t.px[k + 2] = lin[s]; t.px[k + 3] = 255; }
        }
        ant = lin;
    }
    return t;
}
