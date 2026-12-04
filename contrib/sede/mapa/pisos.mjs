// OS PISOS DA SEDE. Cada piso é uma função (x, y) → cor, com x e y em px DO MUNDO.
//
// Como a cor sai da posição no mundo, e não do ladrilho, o piso não repete: cada tábua tem o seu
// tom, a grama tem manchas grandes, o concreto tem nuvens. É isso que tira a cara de "planilha".

import { rampa, h2, ruido, nuvem, mistura, P, limita } from "./arte.mjs";
import { hex } from "./desenho.mjs";

const PISOS = {};
export const piso = nome => { const p = PISOS[nome]; if (!p) throw new Error(`piso desconhecido: ${nome}`); return p; };
export const nomesDosPisos = () => Object.keys(PISOS);
/** Um piso é de dentro (interior) ou de fora; e pode bloquear (água). */
function def(nome, cor, extra = {}) { PISOS[nome] = { nome, cor, ...extra }; }

/* ---------- madeira em tábuas ---------- */
function tabuas(base, { alt = 8, s = 0, dir = "h", min = 44, var_ = 52, brilho = true, f = .42 } = {}) {
    const r = rampa(base, f);
    return (x, y) => {
        const a = dir === "h" ? x : y, b = dir === "h" ? y : x;
        const fila = Math.floor(b / alt), dentro = b - fila * alt;
        const comp = min + Math.floor(h2(fila, 3, s) * var_), desl = Math.floor(h2(fila, 9, s) * comp);
        const peca = Math.floor((a + desl) / comp), pos = (a + desl) - peca * comp;
        const sorte = h2(peca, fila, s + 1);
        let k = 3 + (sorte < .2 ? 1 : sorte > .8 ? -1 : 0);
        // veio: riscos compridos e finos, deslocados por tábua
        if (h2((a + peca * 13) >> 3, b * 3 + fila, s + 2) < .09) k -= 1;
        // nó da madeira, raro
        const nx = Math.floor(sorte * comp), ny = alt >> 1;
        if (sorte > .9 && Math.abs(pos - nx) <= 1 && Math.abs(dentro - ny) <= 1) k = 1;
        if (brilho && dentro === 0) k = Math.min(5, k + 1);
        if (dentro === alt - 1) k = Math.max(0, k - 2);
        else if (pos === 0) k = Math.max(0, k - 1);
        return r[limita(k, 0, 5)];
    };
}
def("carvalho", tabuas(P.carvalho, { s: 11 }), { interior: true });
def("pinho", tabuas(P.pinho, { s: 12 }), { interior: true });
def("nogueira", tabuas(P.nogueira, { s: 13 }), { interior: true });
def("mogno", tabuas("#6E3F2B", { s: 14, alt: 6 }), { interior: true });
def("palco", tabuas("#B88352", { s: 15, dir: "v", alt: 8, min: 70, var_: 60 }), { interior: true });
def("deck", (() => {
    const f = tabuas("#A67C52", { s: 16, dir: "v", alt: 8, min: 90, var_: 80, brilho: false }), r = rampa("#A67C52");
    return (x, y) => { const d = x % 8; if (d === 7) return r[0]; const c = f(x, y); return (d === 3 && (y + Math.floor(x / 8) * 13) % 40 === 0) ? r[0] : c; };
})(), { interior: false });

/* ---------- espinha de peixe (biblioteca, diretoria) ---------- */
function espinha(base, s = 0) {
    const r = rampa(base, .5), U = 8;
    return (x, y) => {
        const i = Math.floor(x / U), j = Math.floor(y / U), m = (((i - j) % 6) + 6) % 6;
        let bi, bj, borda;
        if (m < 3) { bi = i - m; bj = j; borda = (y % U === U - 1) || (m === 0 && x % U === 0); }
        else { bi = i; bj = j - (5 - m); borda = (x % U === U - 1) || (m === 5 && y % U === 0); }
        const sorte = h2(bi, bj, s);
        let k = 3 + (sorte < .28 ? 1 : sorte > .72 ? -1 : 0);
        if (h2(x >> 1, y >> 1, s + 3) < .1) k -= 1;
        if (borda) k = 1;
        return r[limita(k, 0, 5)];
    };
}
def("espinha", espinha("#B98A58", 21), { interior: true });
def("espinha-escura", espinha("#7C5536", 22), { interior: true });

/* ---------- concreto polido ---------- */
def("concreto", (() => {
    const r = rampa("#BAB5AB", .3);
    return (x, y) => {
        const n = nuvem(x, y, 150, 31);
        let k = n < .38 ? 2 : n < .72 ? 3 : 4;
        // a passagem de uma mancha para a outra é pontilhada, não um degrau
        const beira = Math.min(Math.abs(n - .38), Math.abs(n - .72));
        if (beira < .03 && ((x + y) & 1)) k = n < .55 ? (n < .38 ? 3 : 2) : (n < .72 ? 4 : 3);
        if (h2(x, y, 32) < .03) k -= 1;
        if (h2(x, y, 33) < .01) k += 1;
        if (x % 160 === 0 || y % 160 === 0) k = 0;                 // junta de dilatação
        else if (x % 160 === 1 || y % 160 === 1) k = Math.min(5, k + 1);
        return r[limita(k, 0, 5)];
    };
})(), { interior: true });

/* ---------- carpete em placas ---------- */
function carpete(base, s = 0) {
    const r = rampa(base, .32), L = 64;
    return (x, y) => {
        const i = Math.floor(x / L), j = Math.floor(y / L), xadrez = (i + j) & 1;
        let k = xadrez ? 3 : 2;
        // o pelo: risquinhos na direção da placa
        const fio = xadrez ? h2(x, y >> 1, s) : h2(x >> 1, y, s);
        if (fio < .2) k += 1; else if (fio > .86) k -= 1;
        if (x % L === 0 || y % L === 0) k = Math.max(0, k - 1);
        return r[limita(k, 0, 5)];
    };
}
export const CARPETES = { tecnologia: "#3E5A7A", financeiro: "#3F6B52", cs: "#2F6F6D", comercial: "#8C5236", marketing: "#614682", diretoria: "#6B2F36", neutro: "#5B5A5E", auditorio: "#4E1F28" };
for (const [k, c] of Object.entries(CARPETES)) def(`carpete-${k}`, carpete(c, 40 + k.length), { interior: true });

/* ---------- mármore em placas grandes, com tozeto dourado ---------- */
def("marmore", (() => {
    const r = rampa("#EDE7DA", .45), ouro = rampa(P.ouro), L = 64;
    return (x, y) => {
        const i = Math.floor(x / L), j = Math.floor(y / L), lx = x - i * L, ly = y - j * L;
        // tozeto: losango dourado no encontro de quatro placas
        const dx = Math.min(lx, L - lx), dy = Math.min(ly, L - ly);
        if (dx + dy < 4) return ouro[dx + dy < 2 ? 5 : 3];
        if (lx === 0 || ly === 0) return r[1];
        let k = 3 + (h2(i, j, 51) < .35 ? 1 : 0);
        // veios: poucos, finos e diferentes em cada placa
        const v = ruido(x * (1 + (h2(i, j, 53) - .5) * .5) + i * 137, y + j * 191, 44, 52) + (h2(x, y, 54) - .5) * .004;
        if (Math.abs(v - .5) < .0045) return r[1];
        if (Math.abs(v - .5) < .011) k -= 1;
        if (lx === 1 || ly === 1) k = Math.min(5, k + 1);
        return r[limita(k, 0, 5)];
    };
})(), { interior: true });

/* ---------- ladrilho hidráulico (o café): desenho brasileiro de 32px ---------- */
def("ladrilho", (() => {
    const a = rampa("#EDE5D3", .4), b = rampa("#8DB3AE", .35), c = rampa("#DCC68E", .35), L = 32;
    return (x, y) => {
        const lx = ((x % L) + L) % L, ly = ((y % L) + L) % L, i = Math.floor(x / L), j = Math.floor(y / L);
        const cx = Math.abs(lx - 15.5), cy = Math.abs(ly - 15.5), d = cx + cy, q = Math.max(cx, cy);
        const gasto = h2(x >> 1, y >> 1, 61) < .06 ? -1 : 0, tomDaPeca = h2(i, j, 62) < .25 ? 1 : 0;
        if (lx === 0 || ly === 0) return a[1];
        if (d < 4) return c[3 + gasto + 1];
        if (d < 9) return b[3 + gasto];
        if (q > 13 && d > 24) return b[3 + gasto];                 // cantos: formam uma estrela entre 4 peças
        if (d > 13 && d < 16) return c[3];
        return a[3 + tomDaPeca + gasto];
    };
})(), { interior: true });

/* ---------- porcelanato escuro (jogos, estúdio) ---------- */
def("porcelanato", (() => {
    const r = rampa("#3A4350", .45), L = 48;
    return (x, y) => {
        const lx = x % L, ly = y % L;
        if (lx === 0 || ly === 0) return r[0];
        let k = 3 + (nuvem(x, y, 50, 71) > .58 ? 1 : 0);
        if (lx === 1 || ly === 1) k += 1;
        if (h2(x, y, 72) < .02) k += 1;
        return r[limita(k, 0, 5)];
    };
})(), { interior: true });

/* ---------- borracha da academia ---------- */
def("borracha", (() => {
    const r = rampa("#34363A"), pinta = [hex("#D8AE4E"), hex("#7FB7E6"), hex("#C24A3F")];
    return (x, y) => {
        const p = h2(x, y, 81);
        if (p < .012) return pinta[Math.floor(p * 250) % 3];
        return r[p > .9 ? 4 : p > .5 ? 3 : 2];
    };
})(), { interior: true });

/* ==================== LADO DE FORA ==================== */
def("grama", (() => {
    const r = rampa("#6FA552", .55), flor = [hex("#F7F2E4"), hex(P.florAmarela), hex(P.flor), hex(P.lavanda)];
    return (x, y) => {
        // manchas grandes e suaves; a passagem entre elas é pontilhada
        const n = nuvem(x, y, 170, 91);
        let k = n > .6 ? 4 : n < .36 ? 2 : 3;
        const beira = Math.min(Math.abs(n - .6), Math.abs(n - .36));
        if (beira < .035 && h2(x, y, 97) < .5) k = n > .48 ? (n > .6 ? 3 : 4) : (n < .36 ? 3 : 2);
        // tufos: tracinhos verticais de 2px
        const tufo = h2(x, y >> 1, 93), tufo2 = h2(x, (y >> 1) + 7, 94);
        if (tufo < .07) k += 1; else if (tufo2 < .06) k -= 1;
        // florzinhas em manchas raras
        if (ruido(x, y, 70, 95) > .74) { const f = h2(x >> 1, y >> 1, 96); if (f < .014) return flor[Math.floor(f * 280) % 4]; }
        return r[limita(k, 0, 5)];
    };
})());
def("grama-alta", (() => {
    const r = rampa("#5B9347");
    return (x, y) => { let k = 3 + (nuvem(x, y, 60, 101) > .55 ? 1 : -1); if (h2(x, y >> 2, 102) < .22) k += 1; if (h2(x + 3, y >> 2, 103) < .2) k -= 1; return r[limita(k, 0, 5)]; };
})());
/* pedra em blocos assentados (a praça de entrada) */
def("pavimento", (() => {
    const r = rampa("#C9BFAC", .5), q = rampa("#C0B5A0", .5), rejunte = hex("#A69C8A");
    return (x, y) => {
        const A = 16, B = 32, fila = Math.floor(y / A), xx = x + (fila & 1) * (B / 2), col = Math.floor(xx / B), lx = xx - col * B, ly = y - fila * A;
        if (lx === 0 || ly === 0) return rejunte;
        const sorte = h2(col, fila, 111), rm = sorte > .5 ? r : q;
        let k = 3 + (sorte < .2 ? 1 : sorte > .82 ? -1 : 0);
        if (lx === 1 || ly === 1) k += 1;
        if (lx === B - 1 || ly === A - 1) k -= 1;
        if (h2(x, y, 112) < .04) k -= 1;
        return rm[limita(k, 0, 5)];
    };
})());
/* lajes irregulares (os caminhos do jardim): células de Voronoi com rejunte de grama */
def("laje", (() => {
    const r = rampa("#BDB4A3", .6), q = rampa("#B1A999", .6), g = rampa("#5E9247", .6), C = 22;
    return (x, y) => {
        const ci = Math.floor(x / C), cj = Math.floor(y / C);
        let d1 = 1e9, d2 = 1e9, id = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
            const px = (ci + i + .15 + h2(ci + i, cj + j, 121) * .7) * C, py = (cj + j + .15 + h2(ci + i, cj + j, 122) * .7) * C;
            const d = Math.hypot(x - px, y - py);
            if (d < d1) { d2 = d1; d1 = d; id = (ci + i) * 7919 + (cj + j); } else if (d < d2) d2 = d;
        }
        if (d2 - d1 < 2.4) return g[h2(x, y, 123) < .3 ? 4 : 2];
        const sorte = h2(id, 5, 124), rm = sorte > .45 ? r : q;
        let k = 3 + (sorte < .25 ? 1 : sorte > .8 ? -1 : 0);
        if (d2 - d1 < 4) k -= 1;
        if (h2(x, y, 125) < .05) k += 1;
        return rm[limita(k, 0, 5)];
    };
})());
def("cascalho", (() => {
    const r = rampa("#CFC6B2");
    return (x, y) => { const p = h2(x >> 1, y >> 1, 131), n = ruido(x, y, 40, 132); let k = p < .2 ? 2 : p > .82 ? 5 : p > .55 ? 4 : 3; if (n < .3) k -= 1; return r[limita(k, 1, 5)]; };
})());
def("areia", (() => {
    const r = rampa("#E2CF9E");
    return (x, y) => { let k = 3 + (nuvem(x, y, 50, 141) > .6 ? 1 : 0); if (h2(x, y, 142) < .08) k -= 1; if (((y + Math.round(Math.sin(x / 9) * 2)) % 7) === 0 && ruido(x, y, 30, 143) > .5) k -= 1; return r[limita(k, 0, 5)]; };
})());
def("terra", (() => {
    const r = rampa("#5F4331", .55);
    return (x, y) => { const p = h2(x, y, 151); let k = 3 + (nuvem(x, y, 40, 152) > .6 ? 1 : 0); if (p < .1) k -= 1; if (p > .95) k += 2; return r[limita(k, 0, 5)]; };
})());
/* quadra: piso acrílico, com a "casca de laranja" da tinta */
function quadra(base, s) { const r = rampa(base); return (x, y) => { const p = h2(x, y, s); return r[p < .1 ? 2 : p > .93 ? 4 : 3]; }; }
def("quadra", quadra("#3F78A8", 161));
def("quadra-area", quadra("#C4623F", 162));
def("quadra-fora", quadra("#3F7B55", 163));
def("asfalto", (() => {
    const r = rampa("#4A4B50");
    return (x, y) => { const p = h2(x, y, 171); let k = 3 + (nuvem(x, y, 80, 172) > .6 ? 1 : 0); if (p < .1) k -= 1; if (p > .96) k += 2; return r[limita(k, 0, 5)]; };
})());
def("calcada", (() => {
    const r = rampa("#C4BDB0");
    return (x, y) => { const lx = x % 32, ly = y % 32; if (lx === 0 || ly === 0) return r[1]; let k = 3 + (h2(Math.floor(x / 32), Math.floor(y / 32), 181) < .3 ? 1 : 0); if (h2(x, y, 182) < .05) k -= 1; return r[k]; };
})());

/* ---------- água (quadro a quadro: é animada) ---------- */
/** A água recebe também o quadro (0 a 3) e a "fundura" (0 na margem, 1 no meio). */
export function agua(x, y, quadro = 0, fundo = 1) {
    const r = rampa(P.agua, .7), f = rampa(P.aguaFunda, .7);
    // a água escurece para o meio em 6 degraus, e a passagem de um para o outro é pontilhada
    // (sem isso o lago vira "curva de nível")
    const v = limita(fundo, 0, 1) * 5.999, deg = Math.floor(v), frac = v - deg;
    const passo = Math.min(5, deg + (frac > .62 && h2(x, y, 193) < (frac - .62) / .38 ? 1 : 0));
    const [rm, kBase] = [[r, 5], [r, 4], [r, 3], [f, 4], [f, 3], [f, 2]][passo];
    let k = kBase;
    // ondinhas: tracinhos horizontais que andam a cada quadro
    const fase = quadro * 5, yy = y + Math.round(Math.sin((x + fase) / 11) * 1.5);
    const linha = h2(Math.floor((x + fase + (yy >> 2) * 7) / 9), yy >> 2, 191);
    if ((yy & 3) === 0 && linha < .26) k += 1;
    // brilho de sol, raro, que pisca de um quadro para o outro
    if (h2(x >> 1, y >> 1, 192) < .0022 && h2(x >> 1, y >> 1, 194 + quadro) < .6) return [255, 255, 255, 255];
    return rm[limita(k, 0, 5)];
}
def("agua", (x, y) => agua(x, y, 0, 1), { bloqueia: true });

export { mistura };
