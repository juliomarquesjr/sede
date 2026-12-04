// PACOTE "SALAS": as salas com porta (Conselho, Hipócrates, Galeno, Biblioteca, Estúdio, Bem-estar),
// o Auditório e a Recepção. Peças, enfeites de parede e a mobília de cada região.
//
// Convenção das peças: (x, y) é o canto de cima-esquerda do PÉ. Cadeira tem máscara "." (a pessoa
// anda até ela e "senta"); o encosto de quem senta de costas para nós vai em `frente`, para cobrir
// o personagem. Tudo com luz de cima e da esquerda.

import { movel, enfeite } from "../mundo.mjs";
import { T, rampa, P, caixa3, painel, esfera, cilindro, madeira, vidro, telaAcesa, folhagem, emblema, alturaDoEmblema, poligono, h2, mistura, alfa, limita, sorteio } from "../arte.mjs";
import { hex, escrever, larguraDoTexto } from "../desenho.mjs";

const C = c => typeof c === "string" ? hex(c) : c;
const BRANCO = [255, 255, 255, 255];

/* ==================== pedaços reutilizados ==================== */
/** Retângulo de cantos arredondados. */
function rr(t, x, y, w, h, raio, cor) {
    cor = C(cor);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const dx = i < raio ? raio - i - .5 : i >= w - raio ? i - (w - raio) + .5 : 0, dy = j < raio ? raio - j - .5 : j >= h - raio ? j - (h - raio) + .5 : 0;
        if (dx * dx + dy * dy <= raio * raio) t.ponto(x + i, y + j, cor);
    }
}
/** Bloco estofado: almofada com luz em cima/esquerda, sombra embaixo/direita e costura. */
function estofado(t, x, y, w, h, cor, { raio = 2, costura = false } = {}) {
    const r = rampa(cor);
    rr(t, x, y, w, h, raio, r[3]);
    t.ret(x + raio, y, w - raio * 2, 1, r[5]); t.ret(x, y + raio, 1, h - raio * 2, r[4]);
    t.ret(x + raio, y + 1, w - raio * 2 - 1, 1, r[4]);
    t.ret(x + w - 1, y + raio, 1, h - raio * 2, r[1]); t.ret(x + raio, y + h - 1, w - raio * 2, 1, r[1]);
    t.ret(x + w - 2, y + raio, 1, h - raio * 2, r[2]);
    if (costura) for (let i = x + 3; i < x + w - 2; i += 3) t.ponto(i, y + h - 3, r[1]);
}
/**
 * Tampo de mesa nobre: madeira com veio, verniz que reflete, filete embutido e a espessura à frente.
 * (x, y) canto do tampo; w × h o tampo visto de cima; `esp` a espessura visível.
 */
function tampoNobre(t, x, y, w, h, cor, { forma = "ret", raio = 6, esp = 6, filete = P.ouroVelho, s = 0, pes = true } = {}) {
    const r = rampa(cor), f = filete ? rampa(filete) : null, eb = rampa(P.ebano);
    const dentro = (i, j, d = 0) => {
        const W2 = w - d * 2, H2 = h - d * 2, a = i - d, b = j - d;
        if (a < 0 || b < 0 || a >= W2 || b >= H2) return false;
        if (forma === "oval") { const u = (a + .5 - W2 / 2) / (W2 / 2), v = (b + .5 - H2 / 2) / (H2 / 2); return Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6 <= 1; }
        const rd = Math.max(1, raio - d), dx = a < rd ? rd - a - .5 : a >= W2 - rd ? a - (W2 - rd) + .5 : 0, dy = b < rd ? rd - b - .5 : b >= H2 - rd ? b - (H2 - rd) + .5 : 0;
        return dx * dx + dy * dy <= rd * rd;
    };
    if (pes) for (const px of forma === "oval" ? [.5] : [.18, .82]) { const bw = forma === "oval" ? Math.round(w * .34) : 16, bx = Math.round(x + w * px - bw / 2); t.ret(bx, y + h - 2, bw, esp + 7, eb[2]); t.ret(bx, y + h - 2, 2, esp + 7, eb[4]); t.ret(bx + bw - 3, y + h - 2, 3, esp + 7, eb[0]); t.ret(bx - 2, y + h + esp + 3, bw + 4, 3, eb[1]); }
    for (let j = 0; j < h + esp; j++) for (let i = 0; i < w; i++) {
        if (dentro(i, j)) {
            // veio comprido, levemente ondulado, e a faixa de reflexo do verniz
            const v = j + Math.sin((i + s * 9) / 27) * 1.6, lista = h2(s, Math.floor(v / 2), 501 + s);
            let k = 3 + (lista < .24 ? -1 : lista > .8 ? 1 : 0);
            if (h2(i >> 3, Math.floor(v), 502 + s) < .1) k -= 1;
            const refl = ((i - j * 1.3) % 96 + 96) % 96;
            if (refl > 30 && refl < 39) k += 1; else if (refl > 44 && refl < 47) k += 1;
            if (!dentro(i, j - 1) || !dentro(i - 1, j)) k = 5; else if (!dentro(i + 1, j) || !dentro(i, j + 1)) k = 2;
            if (f && dentro(i, j, 4) && !dentro(i, j, 5)) { t.ponto(x + i, y + j, f[i + j & 7 ? 4 : 5]); continue; }
            t.ponto(x + i, y + j, r[limita(k, 0, 5)]);
        } else {
            let prof = 0;
            for (let d = 1; d <= esp; d++) if (dentro(i, j - d)) { prof = d; break; }
            if (prof) t.ponto(x + i, y + j, prof === 1 ? r[2] : prof === esp ? r[0] : r[1]);
        }
    }
}
/* coisas de cima de mesa (pequenas, de 6 a 14px) */
function notebook(t, x, y, deFrente, s = 0) { // deFrente: vê-se a tela acesa (quem usa está de costas para nós)
    const a = rampa(P.acoClaro);
    if (deFrente) { t.ret(x, y + 6, 13, 5, a[3]); t.ret(x, y + 6, 13, 1, a[5]); for (let i = 1; i < 12; i += 2) { t.ponto(x + i, y + 8, a[1]); t.ponto(x + i + 1, y + 9, a[1]); } t.ret(x, y + 10, 13, 1, a[1]); telaAcesa(t, x, y - 3, 13, 9, ["slide", "grafico", "planilha", "codigo"][s % 4], s); }
    else { t.ret(x, y, 13, 8, a[3]); t.ret(x, y, 13, 1, a[5]); t.ret(x, y + 7, 13, 1, a[1]); t.ret(x + 12, y + 1, 1, 6, a[2]); t.ret(x + 5, y + 3, 3, 2, rampa(P.ouro)[4]); t.ret(x - 1, y + 8, 15, 2, a[2]); t.ret(x - 1, y + 9, 15, 1, a[0]); }
}
function copo(t, x, y) { t.ret(x, y, 3, 4, [200, 230, 240, 190]); t.ret(x, y, 1, 4, [255, 255, 255, 220]); t.ret(x, y + 3, 3, 1, [120, 170, 190, 220]); }
function xicara(t, x, y, cor = P.branco) { const r = rampa(cor); t.ret(x, y, 4, 4, r[4]); t.ret(x, y, 4, 1, C("#5A3A22")); t.ret(x + 4, y + 1, 1, 2, r[2]); t.ret(x - 1, y + 4, 6, 1, r[2]); }
function papel(t, x, y, s = 0) { t.ret(x, y, 8, 6, C("#F5F1E8")); t.ret(x, y + 5, 8, 1, C("#CFC8B8")); for (let l = 0; l < 2; l++) t.ret(x + 1, y + 1 + l * 2, 4 + (h2(s, l, 503) * 3 | 0), 1, C("#9AA0A8")); }
function caderno(t, x, y, cor) { const r = rampa(cor); t.ret(x, y, 7, 9, r[3]); t.ret(x, y, 7, 1, r[5]); t.ret(x, y, 1, 9, r[1]); t.ret(x + 6, y + 1, 1, 8, r[2]); t.ret(x + 2, y + 3, 3, 1, rampa(P.ouro)[4]); }
function garrafa(t, x, y) { t.ret(x + 1, y - 2, 2, 2, C("#3F6FA8")); t.ret(x, y, 4, 7, [170, 215, 235, 210]); t.ret(x, y, 1, 7, [255, 255, 255, 230]); t.ret(x, y + 3, 4, 2, C("#F5F1E8")); }
function vasinho(t, x, y, s = 0) { cilindro(t, x, y + 3, 7, 6, "#E9E4D8", { boca: false }); folhagem(t, x + 3.5, y, 4.5, P.folha, s, 5); }
/** Livros em pé numa prateleira: de x a x+w, base em yBase, altura até `alt`. */
function livros(t, x, yBase, w, alt, s = 0) {
    const cores = ["#8A2E36", "#2F4E78", "#C79A3E", "#3F6B4E", "#E6DCC6", "#5E3F78", "#8A5230", "#2F6E6C", "#B8523A", "#3A3A44", "#D9C9A0", "#6B2A1E"];
    let i = 0, k = 0;
    while (i < w) {
        const sorte = h2(s, k, 510), lg = 2 + (h2(s, k, 511) * 3 | 0), al = alt - (h2(s, k, 512) * Math.min(4, alt - 4) | 0), r = rampa(cores[(sorte * cores.length) | 0]);
        if (i + lg > w) break;
        if (sorte > .93 && i + 7 <= w) { // livros deitados
            for (let q = 0; q < 3; q++) { const rq = rampa(cores[(k + q * 5) % cores.length]); t.ret(x + i, yBase - 2 - q * 2, 7, 2, rq[3]); t.ret(x + i, yBase - 2 - q * 2, 7, 1, rq[5]); t.ponto(x + i + 5, yBase - 1 - q * 2, C("#F5F1E8")); }
            i += 8; k++; continue;
        }
        if (sorte < .05) { i += 2; k++; continue; } // vão
        t.ret(x + i, yBase - al, lg, al, r[3]); t.ret(x + i, yBase - al, 1, al, r[5]); if (lg > 2) t.ret(x + i + lg - 1, yBase - al, 1, al, r[1]);
        if (lg > 2 && al > 6) { t.ret(x + i + 1, yBase - al + 2, lg - 2, 1, rampa(P.ouro)[4]); if (h2(s, k, 513) < .5) t.ret(x + i + 1, yBase - 3, lg - 2, 1, rampa(P.ouro)[3]); }
        i += lg; k++;
    }
}

/* ==================== CADEIRAS ==================== */
// Um desenho só, em quatro vistas. v.estilo: "exec" (couro, espaldar alto), "sala" (tecido) ou
// "madeira" (cadeira de biblioteca). v.cor troca o estofado.
function baseGiratoria(t, x, y) {
    const a = rampa(P.aco), g = rampa(P.grafite);
    t.ret(x + 15, y + 22, 2, 5, a[2]); t.ret(x + 15, y + 22, 1, 5, a[5]);
    t.ret(x + 8, y + 27, 16, 1, g[2]); t.ret(x + 11, y + 26, 10, 1, g[3]);
    for (const dx of [7, 15, 23]) { t.ret(x + dx, y + 28, 2, 2, g[0]); t.ponto(x + dx, y + 28, g[3]); }
}
function pesDeMadeira(t, x, y, cor) { const r = rampa(cor); for (const dx of [8, 22]) { t.ret(x + dx, y + 20, 2, 9, r[1]); t.ponto(x + dx, y + 20, r[4]); } }
const corDaCadeira = o => o.cor ?? (o.estilo === "exec" ? "#4A2E24" : o.estilo === "madeira" ? "#7A2E36" : "#3C4250");
function cadeiraDeFrente(t, x, y, o) { // quem senta olha para nós
    const cor = corDaCadeira(o), r = rampa(cor), exec = o.estilo === "exec", mad = o.estilo === "madeira", w = rampa(P.nogueira);
    if (mad) {
        pesDeMadeira(t, x, y, P.nogueira);
        t.ret(x + 8, y - 2, 16, 16, w[2]); t.ret(x + 8, y - 2, 16, 2, w[4]); t.ret(x + 8, y - 2, 2, 16, w[4]); t.ret(x + 22, y - 2, 2, 16, w[1]);
        for (const dx of [12, 15, 18]) t.ret(x + dx, y, 2, 13, w[3]);
        for (const dx of [10, 14, 17, 20]) t.ret(x + dx, y, 2, 13, w[0]);
        estofado(t, x + 7, y + 13, 18, 8, cor, { raio: 2 }); t.ret(x + 7, y + 21, 18, 2, w[1]);
        return;
    }
    baseGiratoria(t, x, y);
    const topo = exec ? y - 6 : y - 2;
    estofado(t, x + 7, topo, 18, y + 15 - topo, cor, { raio: 4 });
    if (exec) { for (const dx of [12, 19]) t.ret(x + dx, topo + 3, 1, y + 12 - topo - 3, r[1]); t.ret(x + 9, topo + 6, 14, 1, r[2]); for (const dx of [10, 15, 21]) t.ponto(x + dx, topo + 6, r[5]); }
    else { t.ret(x + 10, topo + 3, 12, 1, r[2]); t.ret(x + 10, topo + 6, 12, 1, r[2]); }
    // braços e assento
    const b = exec ? rampa(P.aco) : rampa(P.grafite);
    for (const dx of [4, 25]) { t.ret(x + dx, y + 11, 3, 9, b[2]); t.ret(x + dx, y + 11, 3, 2, exec ? r[3] : b[4]); t.ret(x + dx, y + 11, 1, 9, b[4]); }
    estofado(t, x + 7, y + 14, 18, 9, cor, { raio: 2 }); t.ret(x + 8, y + 22, 16, 2, r[0]);
}
function cadeiraDeCostasBase(t, x, y, o) { // quem senta olha para o norte: aqui só o assento e o pé
    const cor = corDaCadeira(o), r = rampa(cor);
    if (o.estilo === "madeira") { pesDeMadeira(t, x, y + 2, P.nogueira); estofado(t, x + 7, y + 8, 18, 9, cor, { raio: 2 }); return; }
    baseGiratoria(t, x, y + 1);
    estofado(t, x + 7, y + 8, 18, 10, cor, { raio: 2 }); t.ret(x + 8, y + 17, 16, 2, r[0]);
}
function cadeiraDeCostasEncosto(t, x, y, o) { // o encosto, que cobre o personagem
    const cor = corDaCadeira(o), r = rampa(cor), exec = o.estilo === "exec", w = rampa(P.nogueira);
    if (o.estilo === "madeira") {
        t.ret(x + 7, y + 11, 18, 15, w[2]); t.ret(x + 7, y + 11, 18, 2, w[5]); t.ret(x + 7, y + 11, 2, 15, w[4]); t.ret(x + 23, y + 11, 2, 15, w[1]); t.ret(x + 7, y + 24, 18, 2, w[1]);
        for (const dx of [11, 14, 17, 20]) { t.ret(x + dx, y + 13, 1, 11, w[0]); t.ret(x + dx + 1, y + 13, 1, 11, w[4]); }
        return;
    }
    const topo = exec ? y + 8 : y + 11;
    estofado(t, x + 6, topo, 20, y + 27 - topo, cor, { raio: 4 });
    t.ret(x + 8, topo + 2, 16, 1, r[4]);
    if (exec) { t.ret(x + 15, topo + 2, 1, y + 23 - topo, r[1]); t.ret(x + 16, topo + 2, 1, y + 23 - topo, r[4]); t.ret(x + 9, y + 21, 14, 1, r[1]); }
    else { t.ret(x + 9, y + 20, 14, 3, r[2]); t.ret(x + 9, y + 20, 14, 1, r[1]); }
    const b = exec ? rampa(P.aco) : rampa(P.grafite);
    for (const dx of [3, 26]) { t.ret(x + dx, y + 16, 3, 8, b[2]); t.ret(x + dx, y + 16, 3, 2, b[5]); }
}
function cadeiraDeLado(t, x, y, o, esp) { // de perfil. esp = true espelha (quem senta olha para a esquerda)
    const cor = corDaCadeira(o), r = rampa(cor), exec = o.estilo === "exec", mad = o.estilo === "madeira", w = rampa(P.nogueira);
    const X = dx => esp ? x + 31 - dx : x + dx, R = (dx, dy, lw, lh, c) => t.ret(esp ? x + 32 - dx - lw : x + dx, y + dy, lw, lh, c);
    if (mad) {
        R(7, 20, 2, 9, w[1]); R(21, 20, 2, 9, w[1]);
        R(6, -2, 3, 23, w[2]); R(6, -2, 1, 23, w[4]); R(6, -2, 3, 2, w[5]);
        R(8, 13, 16, 3, r[4]); R(8, 13, 16, 1, r[5]); R(8, 16, 16, 4, r[2]); R(8, 19, 16, 1, w[1]);
        return;
    }
    baseGiratoria(t, x, y);
    const topo = exec ? -6 : -2;
    R(6, topo, 5, 21 - topo, r[3]); R(6, topo, 1, 21 - topo, r[esp ? 1 : 5]); R(10, topo, 1, 21 - topo, r[esp ? 5 : 1]); R(6, topo, 5, 1, r[5]); R(7, topo + 4, 3, 1, r[1]);
    R(8, 14, 17, 4, r[4]); R(8, 14, 17, 1, r[5]); R(8, 18, 17, 4, r[2]); R(8, 21, 17, 1, r[0]); R(24, 14, 1, 8, r[1]);
    void X;
}
function bracoDeLado(t, x, y, o, esp) { // o braço do lado de cá, por cima do personagem
    const exec = o.estilo === "exec", b = exec ? rampa(P.aco) : rampa(P.grafite), r = rampa(corDaCadeira(o));
    if (o.estilo === "madeira") return;
    const R = (dx, dy, lw, lh, c) => t.ret(esp ? x + 32 - dx - lw : x + dx, y + dy, lw, lh, c);
    R(10, 10, 12, 2, exec ? r[2] : b[3]); R(10, 10, 12, 1, exec ? r[4] : b[5]); R(19, 12, 2, 6, b[2]); R(19, 12, 1, 6, b[5]);
}
movel("sl-cadeira-frente", { w: 1, h: 1, alt: 8, mascara: ".", margem: 4, sombra: { teto: 14, forca: 40 } }, cadeiraDeFrente);
movel("sl-cadeira-costas", { w: 1, h: 1, alt: 0, mascara: ".", margem: 4, sombra: { teto: 14, forca: 40 } }, cadeiraDeCostasBase, cadeiraDeCostasEncosto);
movel("sl-cadeira-dir", { w: 1, h: 1, alt: 8, mascara: ".", margem: 4, sombra: { teto: 14, forca: 40 } }, (t, x, y, o) => cadeiraDeLado(t, x, y, o, false), (t, x, y, o) => bracoDeLado(t, x, y, o, false));
movel("sl-cadeira-esq", { w: 1, h: 1, alt: 8, mascara: ".", margem: 4, sombra: { teto: 14, forca: 40 } }, (t, x, y, o) => cadeiraDeLado(t, x, y, o, true), (t, x, y, o) => bracoDeLado(t, x, y, o, true));

/* ==================== MESAS DE REUNIÃO ==================== */
/* Conselho: 8×2, mogno com filete dourado, para 14. O tampo sobe 6px sobre a fileira de cima: esconde os pés de quem senta lá. */
movel("sl-mesa-conselho", { w: 8, h: 2, alt: 12, margem: 6, sombra: { teto: 10, forca: 60 } }, (t, x, y) => {
    tampoNobre(t, x + 3, y - 6, 250, 50, "#6A3A28", { raio: 9, esp: 7, s: 1 });
    // a caixa de tomadas, o viva-voz e o que cada um trouxe
    const g = rampa(P.grafite);
    for (const cx of [86, 168]) { t.ret(x + cx - 9, y + 14, 18, 7, g[1]); t.ret(x + cx - 8, y + 15, 16, 5, g[3]); for (let i = 0; i < 4; i++) t.ret(x + cx - 6 + i * 4, y + 16, 2, 2, g[0]); t.ponto(x + cx + 7, y + 16, C(P.led)); }
    poligono(t, [[x + 128, y + 11], [x + 137, y + 24], [x + 119, y + 24]], g[2]); poligono(t, [[x + 128, y + 13], [x + 134, y + 23], [x + 122, y + 23]], g[4]); t.ret(x + 127, y + 18, 3, 2, C(P.led));
    [[28, 0], [68, 1], [108, 2], [148, 3], [188, 4], [226, 5]].forEach(([dx, s], k) => { if (k % 2) papel(t, x + dx, y - 2, s); else notebook(t, x + dx - 2, y - 3, false, s); });
    [[30, 0], [70, 1], [110, 2], [150, 3], [190, 4], [224, 5]].forEach(([dx, s], k) => { if (k % 3 === 1) { caderno(t, x + dx, y + 30, ["#2F4E78", "#8A2E36", "#3F6B4E"][s % 3]); } else if (k % 3 === 0) notebook(t, x + dx - 2, y + 30, true, s + 2); else papel(t, x + dx, y + 32, s); });
    for (const dx of [50, 92, 132, 172, 212]) { copo(t, x + dx, y + 3); copo(t, x + dx - 3, y + 31); }
    garrafa(t, x + 20, y + 16); garrafa(t, x + 232, y + 15);
});
/* Hipócrates: mesa oval de nogueira, 4×2, para 8 */
movel("sl-mesa-oval", { w: 4, h: 2, alt: 12, margem: 6, sombra: { teto: 10, forca: 60 } }, (t, x, y) => {
    tampoNobre(t, x + 1, y - 6, 126, 52, "#8A5C3A", { forma: "oval", esp: 6, s: 2 });
    const g = rampa(P.grafite);
    poligono(t, [[x + 64, y + 12], [x + 72, y + 24], [x + 56, y + 24]], g[2]); poligono(t, [[x + 64, y + 14], [x + 69, y + 23], [x + 59, y + 23]], g[4]); t.ret(x + 63, y + 19, 3, 2, C(P.led));
    notebook(t, x + 26, y - 1, false, 1); papel(t, x + 60, y); notebook(t, x + 86, y - 1, false, 3);
    notebook(t, x + 28, y + 30, true, 5); caderno(t, x + 62, y + 30, "#8A2E36"); papel(t, x + 88, y + 32, 2);
    copo(t, x + 46, y + 5); copo(t, x + 80, y + 5); copo(t, x + 48, y + 32); xicara(t, x + 104, y + 20); xicara(t, x + 18, y + 18, "#3F6FA8");
    vasinho(t, x + 40, y + 14, 3);
});
/* Galeno: mesa retangular clara com pés de aço, 5×2, para 8 */
movel("sl-mesa-ret", { w: 5, h: 2, alt: 12, margem: 6, sombra: { teto: 10, forca: 60 } }, (t, x, y) => {
    const a = rampa(P.grafite);
    for (const px of [10, 142]) { t.ret(x + px, y + 40, 8, 16, a[2]); t.ret(x + px, y + 40, 2, 16, a[4]); t.ret(x + px - 3, y + 55, 14, 2, a[1]); }
    tampoNobre(t, x + 2, y - 6, 156, 50, "#D2B58A", { raio: 4, esp: 5, filete: null, s: 3, pes: false });
    t.ret(x + 70, y + 14, 20, 7, a[1]); t.ret(x + 71, y + 15, 18, 5, a[3]); for (let i = 0; i < 4; i++) t.ret(x + 73 + i * 4, y + 16, 2, 2, a[0]);
    [[10, 0], [50, 1], [90, 2], [130, 3]].forEach(([dx, s], k) => { k % 2 ? papel(t, x + dx + 2, y - 1, s) : notebook(t, x + dx, y - 3, false, s); k % 2 ? notebook(t, x + dx, y + 30, true, s + 1) : caderno(t, x + dx + 3, y + 29, ["#2F6E6C", "#C79A3E"][k >> 1]); });
    for (const dx of [30, 68, 108, 146]) copo(t, x + dx, y + 4);
    xicara(t, x + 36, y + 30); xicara(t, x + 116, y + 31, "#D8AE4E"); garrafa(t, x + 100, y + 14); vasinho(t, x + 52, y + 13, 7);
    // canetas de quadro largadas
    t.ret(x + 120, y + 16, 6, 1, C(P.vermelho)); t.ret(x + 122, y + 19, 6, 1, C(P.azul));
});

/* aparador: armário baixo encostado na parede. v.tipo "cafe" (máquina e xícaras), "livros" ou "agua" */
movel("sl-aparador", { w: 3, h: 1, alt: 22, margem: 4 }, (t, x, y, o) => {
    const cor = o.cor ?? "#5E3A28", r = rampa(cor);
    caixa3(t, x + 1, y - 8, 94, 12, 26, cor);
    for (let k = 0; k < 4; k++) painel(t, x + 3 + k * 23, y + 6, 21, 20, cor, "v");
    t.ret(x + 1, y + 30, 94, 1, r[0]); for (const dx of [4, 88]) t.ret(x + dx, y + 30, 3, 2, rampa(P.ouro)[3]);
    const tipo = o.tipo ?? "cafe";
    if (tipo === "cafe") {
        const m = rampa("#2B2B30"), cr = rampa(P.aco);
        t.ret(x + 8, y - 22, 20, 18, m[3]); t.ret(x + 8, y - 22, 20, 2, cr[4]); t.ret(x + 8, y - 22, 1, 18, m[5]); t.ret(x + 26, y - 21, 2, 17, m[1]);
        t.ret(x + 11, y - 18, 8, 3, C(P.tela)); t.ponto(x + 12, y - 17, C(P.led)); t.ret(x + 21, y - 18, 4, 3, cr[3]);
        t.ret(x + 12, y - 12, 12, 7, m[0]); t.ret(x + 16, y - 13, 2, 3, cr[4]); xicara(t, x + 15, y - 9); t.ret(x + 8, y - 5, 20, 1, cr[2]);
        for (const [dx, c] of [[34, P.branco], [40, P.branco], [46, P.ouro]]) xicara(t, x + dx, y - 6, c);
        cilindro(t, x + 56, y - 14, 9, 11, "#D9E6EC", { boca: false }); t.ret(x + 57, y - 9, 7, 5, [120, 190, 220, 200]); t.ret(x + 65, y - 11, 2, 5, C("#D9E6EC"));
        for (const dx of [70, 75]) copo(t, x + dx, y - 6);
        t.ret(x + 80, y - 7, 10, 3, rampa(P.nogueira)[3]); for (let i = 0; i < 3; i++) esfera(t, x + 82.5 + i * 3, y - 8.5, 1.8, 1.8, ["#C24A3F", "#E0A040", "#79B85A"][i], { chapada: true });
    } else if (tipo === "livros") {
        livros(t, x + 6, y - 7, 34, 11, 21); const o2 = rampa(P.ouro);
        t.ret(x + 50, y - 9, 8, 2, o2[1]); t.ret(x + 52, y - 13, 4, 4, o2[3]); esfera(t, x + 54, y - 17, 4.5, 4, P.ouro); t.ret(x + 49, y - 16, 2, 4, o2[4]); t.ret(x + 58, y - 16, 2, 4, o2[2]);
        vasinho(t, x + 70, y - 14, 4); t.ret(x + 82, y - 16, 9, 11, rampa(P.ouroVelho)[2]); t.ret(x + 83, y - 15, 7, 9, C("#EDE4D0")); t.ret(x + 85, y - 12, 3, 4, rampa(P.vinho)[3]);
    } else {
        for (const dx of [8, 14, 20, 26]) garrafa(t, x + dx, y - 10);
        t.ret(x + 38, y - 6, 22, 2, rampa(P.aco)[3]); for (const dx of [40, 45, 50, 55]) copo(t, x + dx, y - 9);
        vasinho(t, x + 72, y - 14, 9);
    }
});
/* TV com câmera num carrinho, virada para a mesa (para a esquerda), vista em três quartos: fica na cabeceira */
movel("sl-tv-carrinho", { w: 1, h: 2, alt: 30, margem: 6 }, (t, x, y) => {
    const g = rampa("#232327"), a = rampa(P.aco);
    // base com rodízios e a coluna
    poligono(t, [[x + 4, y + 52], [x + 26, y + 46], [x + 30, y + 52], [x + 8, y + 58]], g[2]); t.linha(x + 4, y + 52, x + 26, y + 46, g[5]);
    for (const [dx, dy] of [[5, 57], [27, 51], [9, 59]]) { t.ret(x + dx, y + dy, 3, 3, g[0]); t.ponto(x + dx, y + dy, a[4]); }
    t.ret(x + 16, y + 6, 3, 46, a[2]); t.ret(x + 16, y + 6, 1, 46, a[5]);
    // a tela, em perspectiva: mais alta do lado de cá, com a videochamada aberta
    const A = [x + 6, y - 14], B = [x + 24, y - 24], Cc = [x + 24, y + 22], D = [x + 6, y + 36];
    poligono(t, [[A[0] - 1, A[1] - 2], [B[0] + 3, B[1] - 2], [Cc[0] + 3, Cc[1] + 2], [D[0] - 1, D[1] + 2]], g[1]);
    poligono(t, [[B[0], B[1]], [B[0] + 3, B[1] - 2], [Cc[0] + 3, Cc[1] + 2], [Cc[0], Cc[1]]], g[3]);
    poligono(t, [A, B, Cc, D], C(P.tela));
    const cs = ["#2E4258", "#4E3442", "#33503F", "#51492F"], peles = ["#F3CBA8", "#B47A52", "#DCA57D", "#7C4D31"], roupas = ["#F2EFE8", "#3F6FA8", "#4F8A6A", "#D8AE4E"];
    for (let i = 0; i < 18; i++) {
        const u = i / 17, topo = A[1] + (B[1] - A[1]) * u + 1, base = D[1] + (Cc[1] - D[1]) * u - 1, alt = base - topo, col = i < 9 ? 0 : 1;
        for (let q = 0; q < 2; q++) {
            const y0 = Math.round(topo + q * alt / 2), y1 = Math.round(topo + (q + 1) * alt / 2) - 1, k = col + q * 2, li = i - col * 9;
            t.ret(x + 6 + i, y0, 1, y1 - y0, C(cs[k]));
            if (li >= 2 && li <= 6) { t.ret(x + 6 + i, y1 - 6, 1, 6, C(roupas[k])); if (li >= 3 && li <= 5) { t.ret(x + 6 + i, y1 - 11, 1, 5, C(peles[k])); t.ret(x + 6 + i, y1 - 12, 1, 2, C("#2A1E18")); } }
            if (li === 8 || i === 17) t.ret(x + 6 + i, y0, 1, y1 - y0 + 1, C(P.tela));
        }
    }
    for (let i = 0; i < 18; i++) { const u = i / 17; t.ponto(x + 6 + i, Math.round(A[1] + (B[1] - A[1]) * u), g[5]); if (i > 2 && i < 8) t.ponto(x + 6 + i, Math.round(A[1] + (B[1] - A[1]) * u) + 3 + i, [255, 255, 255, 60]); }
    // a câmera de videoconferência, em cima, e a barra de som embaixo
    poligono(t, [[x + 10, y - 22], [x + 21, y - 28], [x + 21, y - 24], [x + 10, y - 18]], g[2]); t.linha(x + 10, y - 22, x + 21, y - 28, g[5]); t.disco(x + 12.5, y - 19.5, 1.6, C(P.azulClaro)); t.ponto(x + 19, y - 24, C(P.vermelho));
    poligono(t, [[x + 8, y + 38], [x + 23, y + 26], [x + 23, y + 30], [x + 8, y + 42]], g[3]); t.linha(x + 8, y + 38, x + 23, y + 26, g[5]); t.ponto(x + 10, y + 39, C(P.led));
    // a luz que a tela joga na mesa
    for (let j = -10; j < 34; j++) for (let i = 1; i < 6; i++) if ((i + j) & 1) t.ponto(x + 5 - i, y + j, [127, 208, 245, 40 - i * 6]);
});
/* cavalete com bloco de papel */
movel("sl-flipchart", { w: 1, h: 1, alt: 30, margem: 4 }, (t, x, y) => {
    const a = rampa(P.aco);
    t.linha(x + 7, y + 28, x + 12, y - 20, a[2]); t.linha(x + 25, y + 28, x + 20, y - 20, a[2]); t.linha(x + 16, y + 24, x + 16, y - 22, a[1]);
    t.ret(x + 6, y - 26, 20, 28, C("#F7F4EC")); t.ret(x + 6, y - 26, 20, 3, a[2]); t.ret(x + 6, y - 26, 20, 1, a[5]); t.ret(x + 25, y - 23, 1, 25, C("#CFC8B8")); t.ret(x + 6, y + 1, 20, 1, C("#CFC8B8"));
    t.linha(x + 9, y - 4, x + 13, y - 10, C(P.azul)); t.linha(x + 13, y - 10, x + 17, y - 7, C(P.azul)); t.linha(x + 17, y - 7, x + 22, y - 17, C(P.azul));
    t.ret(x + 9, y - 21, 9, 1, C(P.vermelho)); t.ret(x + 9, y - 18, 6, 1, C("#7A7E86"));
    t.ret(x + 5, y + 3, 22, 2, a[3]); t.ret(x + 8, y + 2, 4, 1, C(P.vermelho)); t.ret(x + 14, y + 2, 4, 1, C(P.verde));
});
/* poltrona de sala: v.cor. De frente (senta-se olhando para nós) e de costas */
function poltronaBase(t, x, y, cor, deCostas) {
    const r = rampa(cor), w = rampa(P.ebano);
    for (const dx of [5, 25]) t.ret(x + dx, y + 27, 2, 3, w[2]);
    if (!deCostas) { estofado(t, x + 4, y - 4, 24, 20, cor, { raio: 5 }); t.ret(x + 8, y + 2, 16, 1, r[2]); t.ponto(x + 12, y + 2, r[5]); t.ponto(x + 19, y + 2, r[5]); }
    estofado(t, x + 6, y + (deCostas ? 8 : 13), 20, deCostas ? 12 : 11, cor, { raio: 2 });
    if (!deCostas) { for (const dx of [2, 24]) estofado(t, x + dx, y + 9, 6, 18, cor, { raio: 2 }); t.ret(x + 8, y + 24, 16, 4, r[1]); t.ret(x + 8, y + 24, 16, 1, r[2]); }
}
movel("sl-poltrona", { w: 1, h: 1, alt: 6, mascara: ".", margem: 4 }, (t, x, y, o) => poltronaBase(t, x, y, o.cor ?? "#7A3A30", false));
movel("sl-poltrona-costas", { w: 1, h: 1, alt: 0, mascara: ".", margem: 4 }, (t, x, y, o) => poltronaBase(t, x, y, o.cor ?? "#7A3A30", true), (t, x, y, o) => {
    const cor = o.cor ?? "#7A3A30", r = rampa(cor);
    for (const dx of [2, 24]) estofado(t, x + dx, y + 10, 6, 17, cor, { raio: 2 });
    estofado(t, x + 4, y + 10, 24, 19, cor, { raio: 5 }); t.ret(x + 8, y + 13, 16, 1, r[4]); t.ret(x + 8, y + 24, 16, 1, r[1]); t.ret(x + 15, y + 14, 1, 10, r[2]);
});
/* mesinha de canto redonda: v.em "abajur", "planta", "revistas" */
movel("sl-mesinha", { w: 1, h: 1, alt: 20, margem: 4 }, (t, x, y, o) => {
    const w = rampa(P.nogueira), l = rampa(P.ouro);
    t.ret(x + 15, y + 16, 2, 10, w[1]); t.elipse(x + 16, y + 27, 6, 2, w[1]);
    t.elipse(x + 16, y + 15, 11, 5, w[1]); t.elipse(x + 16, y + 13, 11, 5, w[3]); t.elipse(x + 15, y + 12, 8, 3, w[4]);
    const em = o.em ?? "abajur";
    if (em === "abajur") { t.ret(x + 15, y, 2, 12, l[2]); t.elipse(x + 16, y + 12, 3, 1.2, l[1]); poligono(t, [[x + 11, y - 12], [x + 21, y - 12], [x + 24, y + 1], [x + 8, y + 1]], C("#F6E7B8")); poligono(t, [[x + 11, y - 12], [x + 14, y - 12], [x + 12, y + 1], [x + 8, y + 1]], C("#FFF6D6")); t.ret(x + 8, y, 16, 1, C("#D9BF7A")); t.ret(x + 11, y - 12, 10, 1, C("#D9BF7A")); }
    else if (em === "planta") { vasinho(t, x + 12, y + 3, 5); folhagem(t, x + 16, y + 1, 7, P.folhaClara, 6, 7); }
    else { papel(t, x + 9, y + 9, 3); caderno(t, x + 16, y + 7, "#B8523A"); xicara(t, x + 11, y + 14); }
});
/* cabideiro com paletó, jaleco e guarda-chuva */
movel("sl-cabideiro", { w: 1, h: 1, alt: 36, margem: 4 }, (t, x, y) => {
    const w = rampa(P.ebano);
    t.ret(x + 15, y - 30, 2, 56, w[2]); t.ret(x + 15, y - 30, 1, 56, w[4]); t.elipse(x + 16, y + 27, 8, 2.5, w[1]);
    for (const [dx, dy] of [[-7, -26], [7, -26], [-5, -31], [5, -31]]) { t.linha(x + 16, y - 24, x + 16 + dx, y + dy + 2, w[2]); t.ponto(x + 16 + dx, y + dy + 1, w[5]); }
    const j = rampa("#F2EFE8"), p = rampa("#2E3442");
    poligono(t, [[x + 5, y - 24], [x + 13, y - 26], [x + 14, y - 2], [x + 4, y - 4]], j[3]); t.ret(x + 5, y - 22, 1, 18, j[5]); t.ret(x + 12, y - 22, 1, 20, j[1]); t.ret(x + 8, y - 12, 3, 3, j[1]);
    poligono(t, [[x + 19, y - 26], [x + 27, y - 24], [x + 28, y - 6], [x + 18, y - 4]], p[3]); t.ret(x + 19, y - 24, 1, 18, p[5]); t.ret(x + 26, y - 22, 1, 16, p[1]); t.ret(x + 22, y - 24, 1, 18, p[1]);
});

/* ==================== TAPETES (pintados direto no chão) ==================== */
function pintarTapete(t, X, Y, w, h, estilo) {
    const E = {
        nobre: { campo: "#27365A", borda: "#7A2E36", friso: "#D8AE4E", claro: "#E6DCC6" },
        persa: { campo: "#7A2A30", borda: "#27365A", friso: "#D8AE4E", claro: "#E9DEC4" },
        cinza: { campo: "#6E7482", borda: "#4A4F5C", friso: "#B9BDC6", claro: "#D9DCE2" },
        areia: { campo: "#CDBE9E", borda: "#A8926A", friso: "#8A6E44", claro: "#EFE6D2" },
        verde: { campo: "#3F6B58", borda: "#2B4A3E", friso: "#D8AE4E", claro: "#E6DCC6" }
    }[estilo] ?? null;
    if (!E) throw new Error(`tapete desconhecido: ${estilo}`);
    const ca = rampa(E.campo, .6), bo = rampa(E.borda, .6), fr = rampa(E.friso, .6), cl = rampa(E.claro, .6), oriental = estilo === "nobre" || estilo === "persa";
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const d = Math.min(i, j, w - 1 - i, h - 1 - j), x = X + i, y = Y + j, fio = h2(x, y, 520) < .16 ? -1 : h2(x, y, 521) < .1 ? 1 : 0;
        let c;
        if (!oriental) {
            c = d < 1 ? bo[1] : d < 4 ? bo[3 + fio] : d < 5 ? fr[3] : ca[3 + fio + (((i >> 3) + (j >> 3)) & 1 ? 0 : (estilo === "cinza" ? 1 : 0))];
            if (estilo === "areia" && d >= 6 && (i + j) % 14 < 2) c = cl[3];
        } else if (d < 1) c = bo[0];
        else if (d < 3) c = fr[3 + fio];
        else if (d < 11) { // barra com losangos
            const u = (i + j) % 10, v = ((i - j) % 10 + 10) % 10; c = bo[3 + fio];
            if (d === 3 || d === 10) c = bo[1]; else if ((u < 2 || v < 2) && d > 4 && d < 9) c = cl[3]; else if (u === 5 && v === 5) c = fr[4];
        } else if (d < 13) c = fr[d === 11 ? 4 : 2];
        else {
            c = ca[3 + fio];
            // medalhão central e cantoneiras
            const mx = Math.abs(i - w / 2) / (w * .26), my = Math.abs(j - h / 2) / (h * .3), md = mx + my;
            const cx = Math.min(i, w - 1 - i) - 13, cy = Math.min(j, h - 1 - j) - 13;
            if (md < 1) c = md < .22 ? fr[4] : md < .3 ? bo[2] : md < .78 ? (((i >> 1) + (j >> 1)) % 5 === 0 ? fr[3] : bo[3 + fio]) : md < .86 ? cl[3] : fr[3];
            else if (cx + cy < 22) c = cx + cy < 18 ? bo[3 + fio] : cl[3];
            else if ((i % 12 === 6 && j % 12 === 6) || (i % 12 === 0 && j % 12 === 0)) c = fr[3];
            else if (((i % 12) - 6) ** 2 + ((j % 12) - 6) ** 2 < 5 && (i % 12 !== 6)) c = cl[2 + (i & 1)];
        }
        t.ponto(x, y, c);
    }
    // franja nas pontas
    if (oriental) for (let j = 1; j < h - 1; j += 2) { t.ret(X - 3, Y + j, 3, 1, cl[4]); t.ret(X + w, Y + j, 3, 1, cl[4]); t.ponto(X - 4, Y + j, cl[2]); t.ponto(X + w + 3, Y + j, cl[2]); }
    // a espessura do tapete: um fio de sombra embaixo e à direita
    for (let i = 1; i < w + 1; i++) t.escurecer(X + i, Y + h, .32);
    for (let j = 1; j < h; j++) t.escurecer(X + w + (oriental ? 4 : 0), Y + j, .2);
}
/** Estende um tapete: (x, y, w, h) em ladrilhos, podem ser quebrados. */
const tapete = (m, x, y, w, h, estilo) => m.decalque(t => pintarTapete(t, Math.round(x * T), Math.round(y * T), Math.round(w * T), Math.round(h * T), estilo), -5);

/* ==================== ENFEITES DE PAREDE ==================== */
/* TV de parede. o.w (px), o.tipo ("video", "slide", "grafico", "apagada") */
enfeite("sl-tv", (t, X, Y, o) => {
    const w = o.w ?? 64, h = o.h ?? 34, y = Y + 8, g = rampa("#1B1B1F");
    t.ret(X + 3, y + h, w - 6, 2, [0, 0, 0, 50]);
    t.ret(X - 1, y - 1, w + 2, h + 2, g[1]); t.ret(X, y, w, h, g[3]); t.ret(X, y, w, 1, g[5]);
    telaAcesa(t, X + 1, y + 1, w - 2, h - 3, "apagada");
    const ox = X + 2, oy = y + 2, iw = w - 4, ih = h - 5, tipo = o.tipo ?? "video";
    if (tipo === "video") {
        const cs = ["#2E4258", "#4E3442", "#33503F", "#51492F", "#3D3555", "#27474B"], cols = iw > 70 ? 3 : 2, mw = Math.floor(iw / cols), mh = Math.floor(ih / 2), peles = ["#F3CBA8", "#B47A52", "#DCA57D", "#7C4D31", "#F3CBA8", "#DCA57D"], roupas = ["#F2EFE8", "#3F6FA8", "#4F8A6A", "#F2EFE8", "#7A3038", "#D8AE4E"];
        for (let q = 0; q < cols * 2; q++) {
            const qx = ox + (q % cols) * mw, qy = oy + Math.floor(q / cols) * mh;
            t.ret(qx, qy, mw - 1, mh - 1, C(cs[q % 6]));
            t.ret(qx + (mw >> 1) - 4, qy + mh - 6, 8, 5, C(roupas[q % 6])); t.ret(qx + (mw >> 1) - 2, qy + mh - 11, 5, 5, C(peles[q % 6])); t.ret(qx + (mw >> 1) - 2, qy + mh - 12, 5, 2, C(["#3A2A1E", "#1E1A17", "#7A5230", "#1E1A17", "#B9B4AC", "#5A3A22"][q % 6]));
            if (q === 1) { t.ret(qx, qy, mw - 1, 1, C(P.led)); t.ret(qx, qy, 1, mh - 1, C(P.led)); t.ret(qx + mw - 2, qy, 1, mh - 1, C(P.led)); t.ret(qx, qy + mh - 2, mw - 1, 1, C(P.led)); }
        }
    } else if (tipo === "slide") {
        t.ret(ox, oy, iw, ih, C("#1F2B3C"));
        emblema(t, ox + 4, oy + 3, 14, P.ouro);
        t.ret(ox + 24, oy + 4, Math.floor(iw * .5), 2, C(P.ouroClaro)); for (let l = 0; l < 3; l++) t.ret(ox + 24, oy + 10 + l * 4, Math.floor(iw * (.55 - l * .08)), 1, alfa(P.telaLuz, 200));
        for (let b = 0; b < 5; b++) { const hh = 3 + b * 2; t.ret(ox + iw - 24 + b * 4, oy + ih - 2 - hh, 3, hh, C(b === 4 ? P.ouro : P.led)); }
    } else if (tipo === "grafico") {
        t.ret(ox, oy, iw, ih, C("#16202B"));
        let ant = null; for (let i = 0; i < iw - 6; i += 4) { const v = oy + ih - 4 - Math.round((i / iw) * (ih - 10) + Math.sin(i / 5) * 3); if (ant !== null) t.linha(ox + 3 + i - 4, ant, ox + 3 + i, v, C(P.led)); ant = v; }
        t.ret(ox + 3, oy + 3, 16, 2, C(P.ouroClaro)); t.ret(ox + 3, oy + 7, 10, 1, alfa(P.telaLuz, 180));
    }
    t.ponto(X + w - 3, y + h - 2, C(P.led)); t.ret(X + (w >> 1) - 3, y + h - 2, 6, 1, g[5]);
    for (let j = 0; j < h - 4; j++) { const i = Math.round(5 + (h - j) * .45); if (i < w - 2) t.ponto(X + i, y + 1 + j, [255, 255, 255, 34]); }
});
/* quadro branco com o que sobrou da última reunião */
enfeite("sl-quadro-branco", (t, X, Y, o) => {
    const w = o.w ?? 92, h = 34, y = Y + 8, a = rampa(P.acoClaro);
    t.ret(X + 2, y + h + 1, w - 2, 2, [0, 0, 0, 40]);
    t.ret(X - 1, y - 1, w + 2, h + 2, a[1]); t.ret(X, y, w, h, a[4]); t.ret(X + 1, y + 1, w - 2, h - 2, C("#FAFAF6")); t.ret(X + 1, y + 1, w - 2, 1, C("#E4E6E8"));
    // traçado de ECG em vermelho, um fluxo em azul, lista e recados colados
    const ecg = [0, 0, 0, -1, 0, 0, 2, -9, 6, 0, 0, -2, -1, 0, 0, 0, 0, -1, 0, 0, 2, -9, 6, 0, 0, -2, -1, 0, 0];
    for (let i = 0; i < ecg.length - 1; i++) t.linha(X + 5 + i, y + 12 + ecg[i], X + 6 + i, y + 12 + ecg[i + 1], C(P.vermelho));
    const az = C("#2F5E9E");
    for (const [bx, by] of [[40, 5], [58, 5], [49, 17]]) { t.ret(X + bx, y + by, 12, 6, az); t.ret(X + bx + 1, y + by + 1, 10, 4, C("#FAFAF6")); t.ret(X + bx + 3, y + by + 3, 6, 1, az); }
    t.linha(X + 52, y + 8, X + 58, y + 8, az); t.linha(X + 46, y + 11, X + 52, y + 17, az); t.linha(X + 64, y + 11, X + 58, y + 17, az);
    for (let l = 0; l < 4; l++) { t.ret(X + 5, y + 20 + l * 3, 2, 1, C(P.verde)); t.ret(X + 9, y + 20 + l * 3, 12 + (l * 5) % 9, 1, C("#4A4F5C")); }
    for (const [bx, by, c] of [[76, 5, "#F6E27A"], [82, 13, "#F29BB0"], [75, 20, "#9FD3EA"]]) { t.ret(X + bx, y + by, 7, 7, C(c)); t.ret(X + bx, y + by + 6, 7, 1, mistura(c, "#000000", .2)); t.ret(X + bx + 1, y + by + 2, 4, 1, C("#6A6A6A")); }
    t.ret(X + 4, y + h, w - 8, 3, a[3]); t.ret(X + 4, y + h, w - 8, 1, a[5]); t.ret(X + 4, y + h + 2, w - 8, 1, a[1]);
    for (const [bx, c] of [[10, P.vermelho], [18, "#2F5E9E"], [26, P.verde], [34, P.preto]]) { t.ret(X + bx, y + h - 1, 6, 2, C(c)); t.ponto(X + bx + 5, y + h - 1, BRANCO); }
    t.ret(X + w - 18, y + h - 2, 9, 3, C("#3A3D42")); t.ret(X + w - 18, y + h - 2, 9, 1, C("#8E9299"));
});
/* quadro com moldura. o.tipo: "abstrato", "paisagem", "ecg", "anatomia", "diploma"; o.w, o.h */
enfeite("sl-arte", (t, X, Y, o) => {
    const w = o.w ?? 24, h = o.h ?? 28, y = Y + (o.y ?? 9), m = rampa(o.moldura ?? P.ouroVelho), tipo = o.tipo ?? "abstrato";
    t.ret(X + 2, y + h, w - 1, 2, [0, 0, 0, 44]); t.ret(X + w, y + 2, 1, h - 1, [0, 0, 0, 30]);
    t.ret(X, y, w, h, m[2]); t.ret(X, y, w, 1, m[5]); t.ret(X, y, 1, h, m[4]); t.ret(X + w - 1, y, 1, h, m[0]); t.ret(X, y + h - 1, w, 1, m[0]);
    t.ret(X + 2, y + 2, w - 4, h - 4, m[1]);
    const ix = X + 3, iy = y + 3, iw = w - 6, ih = h - 6;
    t.ret(ix, iy, iw, ih, C("#F1EBDD"));
    if (tipo === "abstrato") { t.ret(ix, iy, iw, ih, C("#EDE2CC")); t.disco(ix + iw * .35, iy + ih * .4, Math.min(iw, ih) * .28, C(P.vermelho)); t.ret(ix + Math.floor(iw * .5), iy + Math.floor(ih * .45), Math.ceil(iw * .5), Math.ceil(ih * .4), C("#27365A")); t.ret(ix + 1, iy + ih - 4, Math.floor(iw * .6), 2, C(P.ouro)); t.linha(ix, iy + ih - 1, ix + iw - 1, iy, C(P.preto)); }
    else if (tipo === "paisagem") { for (let j = 0; j < ih; j++) t.ret(ix, iy + j, iw, 1, mistura("#F4C98A", "#7FB7E6", limita(j / (ih * .6), 0, 1))); t.disco(ix + iw * .7, iy + ih * .35, 3, C("#FFF2C2")); for (let i = 0; i < iw; i++) { const a = Math.round(ih * .4 + Math.sin(i / 4) * 2 + Math.sin(i / 9 + 2) * 3); t.ret(ix + i, iy + a, 1, ih - a, C(i % 7 < 3 ? "#3F6B58" : "#345A4A")); const b = Math.round(ih * .7 + Math.sin(i / 3 + 1) * 1.5); t.ret(ix + i, iy + b, 1, ih - b, C("#5C8A4A")); } }
    else if (tipo === "ecg") { t.ret(ix, iy, iw, ih, C("#16202B")); for (let g = 0; g < iw; g += 4) t.ret(ix + g, iy, 1, ih, [60, 110, 90, 70]); for (let g = 0; g < ih; g += 4) t.ret(ix, iy + g, iw, 1, [60, 110, 90, 70]); const e = [0, 0, -1, 0, 0, 2, -8, 6, 0, -2, -1, 0, 0]; for (let i = 0; i < iw - 1; i++) t.linha(ix + i, iy + (ih >> 1) + e[i % e.length] * Math.min(1, ih / 20), ix + i + 1, iy + (ih >> 1) + e[(i + 1) % e.length] * Math.min(1, ih / 20), C(P.led)); }
    else if (tipo === "anatomia") { t.ret(ix, iy, iw, ih, C("#EFE6D0")); const cx = ix + (iw >> 1), c = C("#8A4A3A"); t.disco(cx, iy + 4, 2.4, c); t.ret(cx - 3, iy + 7, 6, 8, c); t.ret(cx - 6, iy + 7, 2, 8, c); t.ret(cx + 4, iy + 7, 2, 8, c); t.ret(cx - 3, iy + 15, 2, ih - 17, c); t.ret(cx + 1, iy + 15, 2, ih - 17, c); t.ret(cx - 1, iy + 9, 2, 2, C(P.vermelho)); for (let l = 0; l < 3; l++) { t.ret(ix + 1, iy + 6 + l * 6, 3, 1, C("#6A6A6A")); t.ret(ix + iw - 4, iy + 9 + l * 6, 3, 1, C("#6A6A6A")); } }
    else { t.ret(ix, iy, iw, ih, C("#F6F1E4")); t.ret(ix + 2, iy + 2, iw - 4, 1, C("#3A3A44")); for (let l = 0; l < Math.floor((ih - 9) / 2); l++) t.ret(ix + 2 + (l & 1), iy + 5 + l * 2, iw - 4 - (l & 1) * 2, 1, C("#A8A294")); t.disco(ix + iw - 4, iy + ih - 4, 2.2, C(P.vermelho)); t.ponto(ix + iw - 4, iy + ih - 4, C(P.ouroClaro)); t.ret(ix + 2, iy + ih - 3, 6, 1, C("#3A3A44")); }
    for (let j = 0; j < ih; j++) { const i = Math.round(2 + (ih - j) * .5); if (i < iw) t.ponto(ix + i, iy + j, [255, 255, 255, 46]); }
});
/* relógio de parede */
enfeite("sl-relogio", (t, X, Y, o) => {
    const cx = X + 10, cy = Y + (o.y ?? 20), m = rampa(o.cor ?? P.ebano);
    t.disco(cx + 1, cy + 2, 10, [0, 0, 0, 40]); t.disco(cx, cy, 10, m[2]); t.disco(cx - .5, cy - .5, 9, m[4]); t.disco(cx, cy, 8, C("#F7F3E8"));
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; t.ponto(cx + Math.cos(a) * 6.5 - .5, cy + Math.sin(a) * 6.5 - .5, C(k % 3 ? "#A8A294" : P.preto)); }
    t.linha(cx, cy, cx + 3, cy - 3, C(P.preto)); t.linha(cx, cy, cx - 1, cy - 6, C(P.preto)); t.linha(cx, cy, cx - 4, cy + 3, C(P.vermelho)); t.ponto(cx - .5, cy - .5, rampa(P.ouro)[4]);
});
/* prateleira com livros, troféu e planta. o.w (px) */
enfeite("sl-prateleira", (t, X, Y, o) => {
    const w = o.w ?? 48, y = Y + (o.y ?? 30), m = rampa(P.nogueira), ou = rampa(P.ouro);
    livros(t, X + 2, y, Math.floor(w * .5), 12, o.s ?? 31);
    const tx = X + Math.floor(w * .6); t.ret(tx, y - 2, 7, 2, ou[1]); t.ret(tx + 2, y - 5, 3, 3, ou[3]); esfera(t, tx + 3.5, y - 8, 4, 3.5, P.ouro); t.ret(tx - 1, y - 9, 2, 3, ou[4]); t.ret(tx + 7, y - 9, 2, 3, ou[2]);
    vasinho(t, X + w - 10, y - 9, 8);
    t.ret(X, y, w, 3, m[3]); t.ret(X, y, w, 1, m[5]); t.ret(X, y + 2, w, 1, m[1]); t.ret(X + 1, y + 3, w, 1, [0, 0, 0, 40]);
    for (const dx of [4, w - 6]) { t.ret(X + dx, y + 3, 2, 4, m[1]); }
});
/* o emblema em relevo sobre uma placa de madeira escura (sala do conselho) */
enfeite("sl-brasao-placa", (t, X, Y, o) => {
    const lado = o.lado ?? 26, alt = alturaDoEmblema(lado), w = lado + 16, h = alt + 12, y = Y + 6, m = rampa("#3A2A22"), ou = rampa(P.ouro);
    t.ret(X + 2, y + h, w - 1, 2, [0, 0, 0, 46]);
    rr(t, X, y, w, h, 3, m[2]); rr(t, X + 1, y + 1, w - 2, h - 2, 3, m[3]);
    t.ret(X + 3, y + 2, w - 6, 1, ou[2]); t.ret(X + 3, y + h - 3, w - 6, 1, ou[2]); t.ret(X + 2, y + 3, 1, h - 6, ou[2]); t.ret(X + w - 3, y + 3, 1, h - 6, ou[2]);
    emblema(t, X + 8, y + 6, lado, P.ouro);
});

/* ==================== BIBLIOTECA ==================== */
/* estante alta, cheia: 5 prateleiras de livros, com um ou outro objeto. v.s muda o sortido */
movel("bib-estante", { w: 2, h: 1, alt: 48, margem: 4 }, (t, x, y, o) => {
    const s = o.s ?? 1, m = rampa(o.cor ?? "#5E3A28"), fundo = rampa("#2E1F18");
    const X = x + 1, Y = y - 46, W = 62, H = 76;
    t.ret(X, Y, W, H, m[2]); t.ret(X + 3, Y + 4, W - 6, H - 9, fundo[2]);
    // cornija e rodapé
    t.ret(X - 1, Y - 2, W + 2, 4, m[3]); t.ret(X - 1, Y - 2, W + 2, 1, m[5]); t.ret(X - 1, Y + 1, W + 2, 1, m[1]);
    t.ret(X, Y + H - 5, W, 5, m[1]); t.ret(X, Y + H - 5, W, 1, m[3]);
    t.ret(X, Y + 2, 3, H - 7, m[4]); t.ret(X, Y + 2, 1, H - 7, m[5]); t.ret(X + W - 3, Y + 2, 3, H - 7, m[1]);
    for (let p = 0; p < 5; p++) {
        const base = Y + 17 + p * 13.5 | 0;
        t.ret(X + 3, base - 12, W - 6, 2, [0, 0, 0, 70]);                       // sombra sob a prateleira de cima
        const objeto = h2(s, p, 530);
        if (objeto < .22) { // um vão com enfeite
            const meio = 20 + (h2(s, p, 531) * 16 | 0);
            livros(t, X + 4, base, meio - 4, 11, s * 7 + p); livros(t, X + 4 + meio + 12, base, W - 20 - meio, 11, s * 11 + p);
            const ex = X + 5 + meio;
            if (p % 3 === 0) { esfera(t, ex + 4, base - 6, 4, 4, "#3F7FA8"); t.ponto(ex + 3, base - 7, C(P.folhaClara)); t.ponto(ex + 5, base - 5, C(P.folhaClara)); t.ret(ex + 2, base - 2, 5, 2, rampa(P.ouro)[2]); }
            else if (p % 3 === 1) vasinho(t, ex + 1, base - 9, s + p);
            else { t.ret(ex + 1, base - 9, 7, 9, rampa(P.ouroVelho)[2]); t.ret(ex + 2, base - 8, 5, 7, C("#EDE4D0")); t.ret(ex + 3, base - 6, 3, 3, rampa(P.azul)[3]); }
        } else livros(t, X + 4, base, W - 8, 11, s * 5 + p);
        t.ret(X + 3, base, W - 6, 2, m[3]); t.ret(X + 3, base, W - 6, 1, m[5]);
    }
    // plaquinha da seção
    t.ret(X + 24, Y - 1, 14, 3, rampa(P.ouro)[3]); t.ret(X + 26, Y, 10, 1, rampa(P.ouroVelho)[1]);
});
/* luminária de banco verde, de latão */
function luminariaVerde(t, x, y) {
    const l = rampa(P.ouro), v = rampa("#2F7A52");
    t.ret(x + 2, y + 9, 7, 2, l[2]); t.ret(x + 2, y + 9, 7, 1, l[5]); t.ret(x + 5, y + 4, 1, 5, l[3]);
    rr(t, x, y, 11, 5, 2, v[3]); t.ret(x + 2, y, 7, 1, v[5]); t.ret(x + 1, y + 4, 9, 1, v[1]); t.ret(x + 2, y + 5, 7, 1, [255, 246, 200, 230]);
    for (let j = 0; j < 4; j++) for (let i = -1 - j; i < 12 + j; i++) if ((i + j) & 1) t.ponto(x + i, y + 6 + j, [255, 240, 170, 70 - j * 14]);
}
function livroAberto(t, x, y) { t.ret(x, y, 11, 7, C("#F3EEDF")); t.ret(x, y + 6, 11, 1, C("#B8AE98")); t.ret(x + 5, y, 1, 7, C("#C9C0AA")); for (let l = 0; l < 2; l++) { t.ret(x + 1, y + 2 + l * 2, 3, 1, C("#8A8478")); t.ret(x + 7, y + 2 + l * 2, 3, 1, C("#8A8478")); } t.ret(x - 1, y + 1, 1, 6, C("#7A2E36")); t.ret(x + 11, y + 1, 1, 6, C("#7A2E36")); }
/* mesa de estudo: 3×1, com duas luminárias verdes */
movel("bib-mesa-estudo", { w: 3, h: 1, alt: 12, margem: 4, sombra: { teto: 10, forca: 56 } }, (t, x, y) => {
    const w = rampa("#6A4530");
    for (const dx of [5, 86]) { t.ret(x + dx, y + 16, 5, 13, w[1]); t.ret(x + dx, y + 16, 1, 13, w[3]); }
    tampoNobre(t, x + 1, y - 6, 94, 24, "#7A5236", { raio: 3, esp: 5, filete: "#3A7A5A", s: 6, pes: false });
    luminariaVerde(t, x + 20, y - 12); luminariaVerde(t, x + 64, y - 12);
    livroAberto(t, x + 8, y + 5); livroAberto(t, x + 50, y - 3); livroAberto(t, x + 76, y + 6);
    caderno(t, x + 36, y - 3, "#2F4E78"); t.ret(x + 44, y + 9, 6, 1, C("#D8AE4E")); t.ponto(x + 50, y + 9, C("#3A3A44"));
    cilindro(t, x + 40, y + 5, 5, 6, P.terracota, { boca: false }); t.ret(x + 41, y + 2, 1, 4, C(P.azul)); t.ret(x + 43, y + 1, 1, 5, C(P.vermelho));
    for (let k = 0; k < 3; k++) { const r = rampa(["#8A2E36", "#3F6B4E", "#C79A3E"][k]); t.ret(x + 60, y + 10 - k * 2, 9, 2, r[3]); t.ret(x + 60, y + 10 - k * 2, 9, 1, r[5]); }
});
/* abajur de pé, de latão, com cúpula de tecido */
movel("bib-abajur", { w: 1, h: 1, alt: 44, margem: 6, mascara: "x", sombra: { teto: 20, forca: 40 } }, (t, x, y) => {
    const l = rampa(P.ouro);
    t.elipse(x + 16, y + 26, 7, 2.5, l[1]); t.elipse(x + 16, y + 25, 6, 2, l[3]);
    t.ret(x + 15, y - 22, 2, 47, l[2]); t.ret(x + 15, y - 22, 1, 47, l[5]);
    for (let j = 0; j < 9; j++) for (let i = -13 - j; i < 14 + j; i++) if (((i + j) & 1) && Math.abs(i) < 13 + j) t.ponto(x + 16 + i, y - 21 + j, [255, 236, 170, 54 - j * 6]);
    poligono(t, [[x + 9, y - 38], [x + 23, y - 38], [x + 28, y - 22], [x + 4, y - 22]], C("#F2E2B4"));
    poligono(t, [[x + 9, y - 38], [x + 13, y - 38], [x + 10, y - 22], [x + 4, y - 22]], C("#FFF7DC"));
    poligono(t, [[x + 21, y - 38], [x + 23, y - 38], [x + 28, y - 22], [x + 24, y - 22]], C("#D9C48C"));
    t.ret(x + 9, y - 38, 14, 1, l[3]); t.ret(x + 4, y - 23, 24, 1, l[3]);
    t.ret(x + 19, y - 21, 1, 5, l[1]); t.ponto(x + 19, y - 16, l[5]);
});
/* esqueleto de anatomia num suporte com rodas */
movel("bib-esqueleto", { w: 1, h: 1, alt: 42, margem: 4, sombra: { teto: 24, forca: 44 } }, (t, x, y) => {
    const o = rampa("#EDE5CF"), a = rampa(P.aco), g = rampa(P.grafite);
    t.ret(x + 8, y + 25, 16, 2, g[2]); t.ret(x + 8, y + 25, 16, 1, g[4]); for (const dx of [8, 22]) t.ret(x + dx, y + 27, 2, 2, g[0]);
    t.ret(x + 23, y - 40, 1, 66, a[2]); t.ret(x + 16, y - 40, 8, 1, a[3]); t.ret(x + 16, y - 40, 1, 3, a[2]);
    // crânio
    rr(t, x + 12, y - 37, 9, 8, 3, o[4]); t.ret(x + 13, y - 30, 7, 3, o[3]); t.ret(x + 13, y - 34, 2, 2, o[0]); t.ret(x + 17, y - 34, 2, 2, o[0]); t.ponto(x + 16, y - 31, o[0]);
    for (const dx of [14, 16, 18]) t.ponto(x + dx, y - 28, o[1]); t.ret(x + 12, y - 37, 1, 6, o[5]);
    // coluna, costelas, bacia
    for (let j = -26; j < 2; j += 2) { t.ret(x + 16, y + j, 2, 1, o[3]); t.ponto(x + 16, y + j + 1, o[1]); }
    t.ret(x + 10, y - 25, 14, 1, o[4]);
    for (let k = 0; k < 5; k++) { const lg = 5 + (k < 2 ? k : 2) - (k === 4 ? 1 : 0); t.ret(x + 16 - lg, y - 23 + k * 3, lg, 1, o[4]); t.ret(x + 18, y - 23 + k * 3, lg, 1, o[3]); t.ponto(x + 16 - lg, y - 22 + k * 3, o[2]); t.ponto(x + 17 + lg, y - 22 + k * 3, o[2]); }
    poligono(t, [[x + 11, y - 3], [x + 23, y - 3], [x + 20, y + 3], [x + 14, y + 3]], o[3]); t.ret(x + 15, y - 1, 4, 3, [0, 0, 0, 0]); t.ret(x + 12, y - 3, 10, 1, o[5]);
    // braços e pernas
    for (const [bx, s] of [[9, -1], [24, 1]]) { t.ret(x + bx, y - 24, 1, 10, o[4]); t.ponto(x + bx, y - 14, o[1]); t.ret(x + bx + s, y - 13, 1, 9, o[3]); t.ret(x + bx + s - (s < 0 ? 1 : 0), y - 4, 2, 3, o[4]); }
    for (const bx of [13, 20]) { t.ret(x + bx, y + 3, 2, 10, o[4]); t.ponto(x + bx, y + 13, o[1]); t.ret(x + bx, y + 14, 1, 9, o[3]); t.ret(x + bx + 1, y + 14, 1, 9, o[2]); t.ret(x + bx - 1, y + 23, 4, 2, o[4]); }
});
/* torso anatômico aberto, sobre um pedestal */
movel("bib-torso", { w: 1, h: 1, alt: 26, margem: 4 }, (t, x, y) => {
    caixa3(t, x + 6, y + 4, 20, 6, 20, "#3A2A22"); t.ret(x + 11, y + 15, 10, 4, rampa(P.ouro)[3]); t.ret(x + 12, y + 16, 8, 1, rampa(P.ouroVelho)[1]);
    const p = rampa("#E0B090"), v = rampa("#C24A4A"), ro = rampa("#E8A0A8");
    rr(t, x + 13, y - 24, 6, 6, 2, p[3]); t.ret(x + 14, y - 18, 4, 3, p[2]);
    rr(t, x + 8, y - 16, 16, 22, 4, p[3]); t.ret(x + 8, y - 14, 1, 16, p[5]); t.ret(x + 23, y - 14, 1, 17, p[1]);
    rr(t, x + 10, y - 13, 12, 17, 2, rampa("#7A2A30")[1]);
    rr(t, x + 11, y - 12, 4, 8, 2, ro[3]); rr(t, x + 17, y - 12, 4, 8, 2, ro[2]); t.ret(x + 11, y - 12, 1, 6, ro[5]);
    esfera(t, x + 16.5, y - 7, 2.6, 3, "#C24A4A"); t.ret(x + 16, y - 12, 1, 3, C("#5A8AC0"));
    rr(t, x + 11, y - 4, 7, 4, 1, rampa("#8A4A30")[3]); t.ret(x + 18, y - 3, 3, 3, rampa("#D9B040")[3]);
    for (let j = 0; j < 3; j++) t.ret(x + 11 + (j & 1), y + j, 9, 1, v[j & 1 ? 4 : 2]);
});
/* globo terrestre num pé de madeira */
movel("bib-globo", { w: 1, h: 1, alt: 20, margem: 4 }, (t, x, y) => {
    const w = rampa(P.nogueira), l = rampa(P.ouro);
    for (const dx of [-7, 7]) t.linha(x + 16, y + 10, x + 16 + dx, y + 27, w[2]); t.ret(x + 15, y + 10, 2, 16, w[1]); t.elipse(x + 16, y + 12, 9, 2, w[3]);
    esfera(t, x + 16, y - 3, 11, 11, "#3F86B8");
    const f = rampa("#6FA552");
    for (const [dx, dy, rx, ry] of [[-4, -5, 4, 3], [-5, 1, 2.5, 4], [4, -2, 3, 5], [5, 5, 2.5, 2], [-1, 6, 2, 1.5]]) { t.elipse(x + 16 + dx, y - 3 + dy, rx, ry, f[dx < 0 ? 4 : 2]); }
    for (let a = -1.2; a < 1.25; a += .08) t.ponto(x + 16 + Math.cos(a) * 12.5, y - 3 + Math.sin(a) * 12.5, l[a < 0 ? 4 : 2]);
    t.ponto(x + 16, y - 15, l[5]); t.ponto(x + 16, y - 16, l[3]);
});
/* escada de biblioteca encostada na estante */
movel("bib-escada", { w: 1, h: 1, alt: 46, margem: 4, sombra: { teto: 20, forca: 44 } }, (t, x, y) => {
    const w = rampa("#B88A56");
    for (const [x0, x1] of [[5, 10], [25, 20]]) for (let k = 0; k < 2; k++) { t.linha(x + x0 + k, y + 28, x + x1 + k, y - 44, w[k ? 1 : 4]); }
    for (let k = 0; k < 8; k++) { const yy = y + 22 - k * 9, f = (28 - (yy - y)) / 72, xa = 6 + 5 * f, xb = 25 - 5 * f; t.ret(Math.round(x + xa), yy, Math.round(xb - xa), 2, w[3]); t.ret(Math.round(x + xa), yy, Math.round(xb - xa), 1, w[5]); t.ret(Math.round(x + xa), yy + 2, Math.round(xb - xa), 1, [0, 0, 0, 60]); }
    for (const dx of [4, 24]) { t.ret(x + dx, y + 27, 3, 3, C(P.grafite)); }
});
/* banco de janela com almofadas: senta-se olhando para a sala */
movel("bib-banco-janela", { w: 2, h: 1, alt: 6, mascara: "..", margem: 4, sombra: { teto: 10, forca: 46 } }, (t, x, y, o) => {
    const cor = o.cor ?? "#3F6B58";
    caixa3(t, x + 1, y - 2, 62, 8, 22, "#6A4530"); for (let k = 0; k < 3; k++) painel(t, x + 3 + k * 20, y + 8, 18, 16, "#6A4530");
    estofado(t, x + 2, y - 4, 60, 12, cor, { raio: 2, costura: true });
    estofado(t, x + 3, y - 8, 12, 10, "#D8AE4E", { raio: 3 }); estofado(t, x + 49, y - 8, 12, 10, "#E6DCC6", { raio: 3 }); t.ret(x + 52, y - 5, 6, 1, rampa("#7A2E36")[3]); t.ret(x + 52, y - 2, 6, 1, rampa("#7A2E36")[3]);
});
/* carrinho de devolução de livros */
movel("bib-carrinho", { w: 1, h: 1, alt: 14, margem: 4 }, (t, x, y) => {
    const a = rampa(P.aco), w = rampa("#8A6A48");
    for (const dx of [5, 24]) { t.ret(x + dx, y - 10, 2, 36, a[2]); t.ret(x + dx, y - 10, 1, 36, a[5]); }
    for (const [yy, s] of [[2, 3], [18, 8]]) { livros(t, x + 7, y + yy, 17, 11, s); t.ret(x + 5, y + yy, 22, 3, w[3]); t.ret(x + 5, y + yy, 22, 1, w[5]); t.ret(x + 5, y + yy + 2, 22, 1, w[1]); }
    for (const dx of [5, 23]) { t.disco(x + dx + 1.5, y + 27.5, 2, C(P.grafite)); t.ponto(x + dx + 1, y + 27, a[4]); }
    t.ret(x + 3, y - 12, 4, 2, a[3]);
});

/* ==================== ESTÚDIO ==================== */
/* fundo infinito de chroma: o papel desce da barra e se estende pelo chão (anda-se sobre ele) */
movel("est-fundo", { w: 4, h: 2, alt: 56, mascara: "xxxx....", margem: 4, contorno: false, sombra: false }, (t, x, y) => {
    const v = rampa("#3FA85A", .8), a = rampa(P.aco), g = rampa(P.grafite);
    // tripés e a barra com o rolo
    for (const dx of [3, 123]) { t.ret(x + dx, y - 52, 2, 80, a[2]); t.ret(x + dx, y - 52, 1, 80, a[5]); t.linha(x + dx, y + 22, x + dx - 5, y + 29, g[2]); t.linha(x + dx + 1, y + 22, x + dx + 6, y + 29, g[2]); }
    t.ret(x + 2, y - 54, 124, 5, rampa("#E9E6E0")[3]); t.ret(x + 2, y - 54, 124, 1, BRANCO); t.ret(x + 2, y - 50, 124, 1, rampa("#E9E6E0")[1]);
    // o pano: parede (mais claro em cima, onde bate a luz) e a curva para o chão
    for (let j = 0; j < 74; j++) for (let i = 0; i < 112; i++) {
        let k = j < 14 ? 4 : j < 50 ? 3 : j < 64 ? 2 : 3;
        if ((j === 14 || j === 50 || j === 64) && (i & 1)) k = j === 64 ? 3 : k + (j === 14 ? -1 : 0);
        if (i < 2) k = Math.max(0, k - 1); if (i > 108) k = Math.max(0, k - 1);
        t.ponto(x + 8 + i, y - 49 + j, v[k]);
    }
    for (let j = 0; j < 36; j++) for (let i = 0; i < 112 + Math.min(8, j); i++) { const xx = x + 8 - Math.min(4, j >> 1) + i; t.ponto(xx, y + 25 + j, v[j < 3 ? 3 : (i * 7 + j * 3) % 61 === 0 ? 3 : 4]); }
    for (let i = 0; i < 120; i++) t.ponto(x + 4 + i, y + 61, v[1]);
    // a marca de fita onde o apresentador pisa
    t.linha(x + 60, y + 40, x + 68, y + 48, C("#F5F1E8")); t.linha(x + 68, y + 40, x + 60, y + 48, C("#F5F1E8"));
    for (const dx of [10, 114]) { t.ret(x + dx, y - 49, 3, 4, C("#D8AE4E")); }
});
/* câmera de cinema no tripé, vista de trás (o visor aceso) */
movel("est-camera", { w: 1, h: 1, alt: 30, margem: 4, sombra: { teto: 18, forca: 44 } }, (t, x, y, o) => {
    const g = rampa("#26262B"), a = rampa(P.aco);
    for (const dx of [-9, 9]) { t.linha(x + 16, y, x + 16 + dx, y + 28, g[3]); t.linha(x + 17, y, x + 17 + dx, y + 28, g[1]); } t.ret(x + 15, y, 2, 26, g[2]);
    t.ret(x + 12, y - 4, 8, 4, a[2]); t.ret(x + 12, y - 4, 8, 1, a[5]); t.linha(x + 20, y - 2, x + 28, y + 6, a[2]);
    // corpo, visor, lente apontando para o fundo, microfone
    t.ret(x + 8, y - 20, 16, 16, g[3]); t.ret(x + 8, y - 20, 16, 1, g[5]); t.ret(x + 8, y - 20, 1, 16, g[4]); t.ret(x + 22, y - 19, 2, 15, g[1]);
    telaAcesa(t, x + 10, y - 17, 11, 8, "apagada"); t.ret(x + 12, y - 15, 7, 4, C("#3FA85A")); t.ret(x + 14, y - 14, 3, 3, C("#F3CBA8")); t.ponto(x + 19, y - 15, C(P.vermelho));
    t.ret(x + 11, y - 26, 10, 6, g[2]); t.ret(x + 12, y - 28, 8, 2, g[4]); t.ret(x + 13, y - 29, 6, 1, C("#5A8AC0"));
    t.ret(x + 4, y - 24, 4, 3, g[2]); t.ret(x + 2, y - 30, 3, 7, C("#55555C")); t.ret(x + 2, y - 30, 1, 7, C("#8E9299"));
    t.ponto(x + 10, y - 7, C(P.vermelho)); t.ponto(x + 12, y - 7, C(P.led)); t.ret(x + 16, y - 8, 5, 2, a[1]);
    void o;
});
/* softbox: luz difusa num pedestal. v.lado "d" vira a caixa para a direita */
movel("est-softbox", { w: 1, h: 1, alt: 46, margem: 6, sombra: { teto: 22, forca: 44 } }, (t, x, y, o) => {
    const g = rampa("#26262B"), d = o.lado === "d", fl = v => d ? 32 - v : v;
    for (const dx of [-8, 8]) t.linha(x + 16, y + 16, x + 16 + dx, y + 28, g[3]); t.ret(x + 15, y - 14, 2, 42, g[3]); t.ret(x + 15, y - 14, 1, 42, g[5]);
    // a caixa, em perspectiva: face branca acesa e as abas pretas
    const face = [[fl(4), -44], [fl(22), -40], [fl(22), -14], [fl(4), -10]].map(([a, b]) => [x + a, y + b]);
    const lado = [[fl(22), -40], [fl(30), -34], [fl(30), -20], [fl(22), -14]].map(([a, b]) => [x + a, y + b]);
    poligono(t, lado, g[2]); poligono(t, face, C("#FFFBEA"));
    const [x0, x1] = d ? [x + 10, x + 28] : [x + 4, x + 22];
    for (let j = -42; j < -11; j++) for (let i = x0 + 1; i < x1 - 1; i++) { const u = Math.hypot((i - (x0 + x1) / 2) / 9, (j + 27) / 15); if (u > .75 && ((i + j) & 1)) t.ponto(i, y + j, C("#F3E6B8")); }
    for (let k = 1; k < 3; k++) t.linha(x0 + 1, y - 44 + k * 11 + (d ? 3 : 0), x1 - 1, y - 41 + k * 9 + (d ? -3 : 0), [200, 190, 150, 110]);
    t.ret(x + 14, y - 16, 4, 4, g[4]);
});
/* ring light com suporte de celular */
movel("est-ringlight", { w: 1, h: 1, alt: 44, margem: 6, sombra: { teto: 22, forca: 40 } }, (t, x, y) => {
    const g = rampa("#26262B");
    for (const dx of [-8, 8]) t.linha(x + 16, y + 18, x + 16 + dx, y + 28, g[3]); t.ret(x + 15, y - 16, 2, 44, g[3]); t.ret(x + 15, y - 16, 1, 44, g[5]);
    for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const dd = Math.hypot(i + .5, j + .5); if (dd <= 13.5 && dd >= 8.5) t.ponto(x + 16 + i, y - 28 + j, dd > 12.5 || dd < 9.5 ? g[3] : (i + j < -4 ? BRANCO : C("#FFF4CC"))); else if (dd > 13.5 && dd < 17 && ((i + j) & 1)) t.ponto(x + 16 + i, y - 28 + j, [255, 240, 180, 50]); }
    t.ret(x + 13, y - 33, 6, 10, g[2]); t.ret(x + 14, y - 32, 4, 8, C(P.tela)); t.ret(x + 15, y - 31, 2, 3, C("#F3CBA8")); t.ponto(x + 16, y - 26, C(P.vermelho));
});
/* microfone de braço: base em (bx, by), cápsula em (cx, cy) */
function microDeBraco(t, bx, by, cx, cy) {
    const g = rampa("#2B2B30"), a = rampa(P.aco), mx = (bx + cx) / 2 + (cx > bx ? -2 : 2), my = Math.min(by, cy) - 7;
    t.linha(bx, by, mx, my, a[2]); t.linha(mx, my, cx, cy - 2, a[2]); t.ponto(mx, my, a[5]); t.ret(bx - 1, by, 3, 2, g[2]);
    rr(t, cx - 2, cy - 3, 5, 8, 2, g[3]); t.ret(cx - 2, cy - 2, 1, 5, g[5]); t.ret(cx - 1, cy + 1, 3, 1, a[4]); t.ponto(cx, cy - 4, C("#8A2E36")); rr(t, cx - 3, cy - 6, 7, 4, 2, C("#3A3A40")); t.ret(cx - 2, cy - 6, 3, 1, C("#6A6A72"));
}
function fone(t, x, y, cor = "#2B2B30") { const g = rampa(cor); for (let a = Math.PI; a < Math.PI * 2; a += .2) t.ponto(x + 5 + Math.cos(a) * 5, y + 4 + Math.sin(a) * 4, g[4]); rr(t, x - 1, y + 2, 4, 6, 1, g[3]); rr(t, x + 8, y + 2, 4, 6, 1, g[2]); t.ponto(x, y + 3, g[5]); }
/* mesa de podcast: tampo escuro, quatro microfones de braço, mesa de som e fones */
movel("est-mesa-podcast", { w: 3, h: 2, alt: 18, margem: 6, sombra: { teto: 12, forca: 60 } }, (t, x, y) => {
    tampoNobre(t, x + 2, y - 4, 92, 46, "#2E2A2C", { forma: "oval", esp: 6, filete: P.ouroVelho, s: 9 });
    const g = rampa("#2B2B30");
    // mesa de som no centro
    t.ret(x + 36, y + 10, 24, 14, g[1]); t.ret(x + 37, y + 11, 22, 12, g[3]); t.ret(x + 37, y + 11, 22, 1, g[5]);
    for (let k = 0; k < 6; k++) { t.ret(x + 39 + k * 3, y + 13, 1, 7, g[0]); t.ret(x + 38 + k * 3, y + 14 + (k * 5) % 5, 3, 2, C(k % 2 ? "#D8AE4E" : "#C3C7CC")); }
    for (let k = 0; k < 3; k++) t.ponto(x + 40 + k * 3, y + 21, C([P.led, P.led, P.vermelho][k])); t.ret(x + 52, y + 20, 5, 2, C(P.telaLuz));
    microDeBraco(t, x + 22, y + 6, x + 32, y - 6); microDeBraco(t, x + 74, y + 6, x + 64, y - 6);
    microDeBraco(t, x + 20, y + 28, x + 31, y + 26); microDeBraco(t, x + 76, y + 28, x + 65, y + 26);
    fone(t, x + 10, y + 12); fone(t, x + 76, y + 14, "#8A2E36"); xicara(t, x + 14, y + 26); xicara(t, x + 80, y + 4, "#D8AE4E"); papel(t, x + 44, y + 28, 4); garrafa(t, x + 62, y + 14);
});
/* ilha de edição: dois monitores com a linha do tempo, caixas de som e teclado */
movel("est-ilha", { w: 3, h: 1, alt: 26, margem: 4, sombra: { teto: 14, forca: 56 } }, (t, x, y) => {
    const g = rampa("#2B2B30"), a = rampa(P.aco), w = rampa("#3A3034");
    for (const dx of [4, 88]) { t.ret(x + dx, y + 16, 4, 13, a[2]); t.ret(x + dx, y + 16, 1, 13, a[5]); }
    tampoNobre(t, x + 1, y - 4, 94, 22, "#3A3034", { raio: 2, esp: 4, filete: null, s: 10, pes: false });
    for (const [mx, s] of [[18, 0], [50, 1]]) {
        t.ret(x + mx + 11, y - 2, 6, 3, g[2]); t.ret(x + mx + 8, y + 1, 12, 2, g[3]);
        t.ret(x + mx - 1, y - 23, 30, 21, g[1]); t.ret(x + mx, y - 22, 28, 19, C(P.tela));
        if (!s) { // a linha do tempo: trilhas coloridas e o cursor
            t.ret(x + mx + 1, y - 21, 12, 7, C("#3FA85A")); t.ret(x + mx + 5, y - 19, 4, 5, C("#F3CBA8")); t.ret(x + mx + 15, y - 21, 12, 7, C("#243447")); for (let l = 0; l < 3; l++) t.ret(x + mx + 16, y - 20 + l * 2, 8 - l * 2, 1, alfa(P.telaLuz, 200));
            for (let tr = 0; tr < 4; tr++) { let i = 1; let k = 0; while (i < 26) { const lg = 3 + (h2(tr, k, 540) * 7 | 0); t.ret(x + mx + i, y - 12 + tr * 2, Math.min(lg, 27 - i), 1, C(["#7FD0F5", "#F36FA8", "#7BE38B", "#F3D98A"][tr])); i += lg + 1; k++; } }
            t.ret(x + mx + 14, y - 13, 1, 9, BRANCO);
        } else { for (let i = 0; i < 26; i++) { const hh = 1 + Math.round(Math.abs(Math.sin(i * .9) * Math.sin(i * .23)) * 7); t.ret(x + mx + 1 + i, y - 13 - hh, 1, hh * 2, C(i % 9 === 4 ? "#F3D98A" : "#7BE38B")); } for (let k = 0; k < 5; k++) t.ret(x + mx + 2 + k * 5, y - 6, 4, 2, C(k === 2 ? "#F36FA8" : "#3A4A5C")); }
        t.ponto(x + mx + 27, y - 4, C(P.led));
    }
    for (const dx of [3, 82]) { t.ret(x + dx, y - 16, 11, 16, g[2]); t.ret(x + dx, y - 16, 11, 1, g[5]); t.ret(x + dx, y - 16, 1, 16, g[4]); t.disco(x + dx + 5.5, y - 5.5, 3.5, g[0]); t.disco(x + dx + 5.5, y - 5.5, 1.5, C("#D8AE4E")); t.disco(x + dx + 5.5, y - 12.5, 1.5, g[0]); }
    t.ret(x + 30, y + 5, 22, 6, g[2]); t.ret(x + 30, y + 5, 22, 1, g[5]); for (let i = 0; i < 10; i++) t.ponto(x + 31 + i * 2, y + 7 + (i & 1), C(["#F36FA8", "#7FD0F5", "#7BE38B"][i % 3]));
    t.ret(x + 56, y + 6, 4, 5, g[3]); t.ret(x + 64, y + 4, 14, 8, w[1]); t.ret(x + 65, y + 5, 12, 6, g[3]); for (let k = 0; k < 4; k++) t.disco(x + 67 + k * 3, y + 8, 1, C(k % 2 ? "#C3C7CC" : "#D8AE4E")); fone(t, x + 14, y + 4);
});
/* cases de equipamento empilhados */
movel("est-case", { w: 1, h: 1, alt: 16, margem: 4 }, (t, x, y) => {
    const a = rampa(P.aco);
    for (const [dx, dy, w, h, f] of [[2, 6, 28, 8, 16], [5, -12, 22, 7, 12]]) {
        caixa3(t, x + dx, y + dy, w, h, f, "#232327");
        for (const cx of [dx, dx + w - 3]) { t.ret(x + cx, y + dy, 3, 2, a[4]); t.ret(x + cx, y + dy + h + f - 3, 3, 3, a[3]); t.ret(x + cx, y + dy + h, 3, 2, a[5]); }
        t.ret(x + dx, y + dy + h + (f >> 1), w, 1, a[2]); t.ret(x + dx + (w >> 1) - 3, y + dy + h + (f >> 1) - 2, 6, 4, a[3]); t.ret(x + dx + (w >> 1) - 2, y + dy + h + (f >> 1) - 1, 4, 2, a[1]);
    }
    t.ret(x + 8, y + 17, 7, 4, C("#D8AE4E")); t.ret(x + 20, y + 24, 5, 3, C("#C24A3F")); t.ret(x + 9, y - 3, 6, 3, C("#F5F1E8"));
});
/* banqueta alta do apresentador */
movel("est-banqueta", { w: 1, h: 1, alt: 2, mascara: ".", margem: 4, sombra: { teto: 12, forca: 40 } }, (t, x, y) => {
    const a = rampa(P.aco), c = rampa("#2B2B30");
    for (const dx of [-6, 6]) t.linha(x + 16, y + 14, x + 16 + dx, y + 28, a[2]); t.ret(x + 15, y + 14, 2, 14, a[3]); t.elipse(x + 16, y + 22, 6, 1.5, a[2]);
    t.elipse(x + 16, y + 13, 8, 3.5, c[1]); t.elipse(x + 16, y + 11, 8, 3.5, c[3]); t.elipse(x + 15, y + 10, 5, 2, c[4]);
});
/* placa NO AR acesa */
enfeite("sl-no-ar", (t, X, Y, o) => {
    const y = Y + (o.y ?? 10), w = larguraDoTexto("NO AR") + 12, g = rampa("#26262B");
    for (let j = -3; j < 16; j++) for (let i = -3; i < w + 3; i++) if ((i < 0 || j < 0 || i >= w || j >= 13) && ((i + j) & 1)) t.ponto(X + i, y + j, [255, 80, 70, 70]);
    t.ret(X, y, w, 13, g[1]); t.ret(X + 1, y + 1, w - 2, 11, C("#C8201C")); t.ret(X + 1, y + 1, w - 2, 1, C("#FF7A6A")); t.ret(X + 1, y + 11, w - 2, 1, C("#8A1410"));
    escrever(t, X + 6, y + 3, "NO AR", BRANCO);
});
/* painéis de espuma acústica. o.n colunas, o.cores */
enfeite("sl-acustico", (t, X, Y, o) => {
    const n = o.n ?? 3, lin = o.lin ?? 2, y = Y + (o.y ?? 8), cores = o.cores ?? ["#34363C", "#8A2E36", "#34363C", "#D8AE4E", "#34363C", "#34363C"];
    for (let q = 0; q < n * lin; q++) {
        const bx = X + (q % n) * 15, by = y + Math.floor(q / n) * 15, r = rampa(cores[q % cores.length]);
        t.ret(bx, by, 14, 14, r[1]);
        for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const px = bx + 1 + i * 4, py = by + 1 + j * 4; t.ret(px, py, 4, 4, r[2]); t.ret(px, py, 3, 3, r[3]); t.ret(px, py, 2, 2, r[4]); t.ponto(px, py, r[5]); }
        t.ret(bx + 1, by + 14, 14, 1, [0, 0, 0, 40]);
    }
});

/* ==================== BEM-ESTAR ==================== */
/* poltrona de massagem reclinada, vista de frente (1×2): deita-se nela */
movel("bem-massagem", { w: 1, h: 2, alt: 8, mascara: "..", margem: 6, sombra: { teto: 14, forca: 50 } }, (t, x, y, o) => {
    const c = o.cor ?? "#3A3034", r = rampa(c), cr = "#E6DCC6";
    rr(t, x + 3, y + 50, 26, 10, 3, rampa("#232327")[2]);
    rr(t, x - 1, y + 8, 34, 40, 6, r[2]); t.ret(x, y + 12, 1, 30, r[4]); t.ret(x + 31, y + 12, 1, 32, r[0]);
    for (const dx of [-1, 26]) { rr(t, x + dx, y + 14, 7, 28, 3, r[3]); t.ret(x + dx + 1, y + 15, 2, 24, r[5]); t.ret(x + dx + 5, y + 16, 1, 24, r[1]); }
    estofado(t, x + 7, y - 6, 18, 20, cr, { raio: 5 }); estofado(t, x + 9, y - 4, 14, 8, c, { raio: 3 });
    estofado(t, x + 7, y + 14, 18, 20, cr, { raio: 2 }); for (let j = 0; j < 3; j++) t.ret(x + 9, y + 18 + j * 5, 14, 1, rampa(cr)[1]);
    estofado(t, x + 6, y + 34, 20, 22, c, { raio: 3 }); for (const dx of [10, 17]) { rr(t, x + dx, y + 37, 5, 17, 2, r[1]); t.ret(x + dx + 1, y + 38, 1, 14, r[0]); }
    t.ret(x + 27, y + 18, 4, 7, C(P.tela)); t.ponto(x + 28, y + 19, C(P.led)); t.ponto(x + 29, y + 21, C(P.telaLuz)); t.ponto(x + 28, y + 23, C("#D8AE4E"));
});
/* cápsula de soneca: alguém dorme lá dentro */
movel("bem-capsula", { w: 3, h: 1, alt: 16, margem: 4, sombra: { teto: 12, forca: 56 } }, (t, x, y) => {
    const b = rampa("#EDEBE6"), g = rampa("#3C4250");
    rr(t, x + 6, y + 20, 84, 9, 3, g[2]); t.ret(x + 8, y + 20, 80, 1, g[4]);
    rr(t, x + 1, y - 12, 94, 36, 14, b[3]); rr(t, x + 3, y - 12, 90, 12, 8, b[5]); for (let i = 6; i < 90; i++) t.ponto(x + i, y + 22, b[1]);
    for (let i = 4; i < 92; i++) if (i % 2) t.ponto(x + i, y + 18, b[2]);
    // o visor fumê e quem dorme
    rr(t, x + 26, y - 8, 62, 22, 9, g[1]); rr(t, x + 27, y - 7, 60, 20, 9, C("#33485C"));
    rr(t, x + 32, y + 1, 50, 10, 4, C("#D9DCE2")); rr(t, x + 46, y + 2, 34, 8, 3, C("#5A7FA8")); rr(t, x + 36, y + 1, 9, 8, 3, C("#DCA57D")); t.ret(x + 36, y + 1, 9, 3, C("#3A2A1E")); t.ret(x + 39, y + 6, 4, 1, C("#8A5A40"));
    for (let j = 0; j < 20; j++) { const i = 32 + Math.round((20 - j) * .7); t.ponto(x + i, y - 7 + j, [255, 255, 255, 110]); t.ponto(x + i + 1, y - 7 + j, [255, 255, 255, 60]); t.ponto(x + i + 22, y - 7 + j, [255, 255, 255, 50]); }
    escrever(t, x + 62, y - 6, "Z", [255, 255, 255, 220]); t.ret(x + 70, y - 3, 3, 1, [255, 255, 255, 190]); t.ponto(x + 71, y - 2, [255, 255, 255, 190]); t.ret(x + 70, y - 1, 3, 1, [255, 255, 255, 190]);
    t.ret(x + 8, y - 2, 12, 9, g[2]); t.ret(x + 9, y - 1, 10, 7, C(P.tela)); t.ret(x + 10, y, 5, 1, C(P.telaLuz)); t.ponto(x + 17, y + 4, C(P.led)); t.ret(x + 5, y + 14, 86, 1, C("#7FB7E6"));
});
/* tapete de ioga (1×2, no chão): v.cor */
movel("bem-ioga", { w: 1, h: 2, mascara: "..", rasteiro: true, margem: 2 }, (t, x, y, o) => {
    const r = rampa(o.cor ?? "#7A5AA8", .7);
    rr(t, x + 5, y + 3, 22, 58, 2, r[1]); rr(t, x + 5, y + 2, 22, 58, 2, r[3]);
    for (let j = 4; j < 58; j++) for (let i = 7; i < 25; i++) if ((i + j * 3) % 5 === 0) t.ponto(x + i, y + j, r[2]);
    t.ret(x + 7, y + 3, 18, 1, r[5]); t.ret(x + 6, y + 6, 1, 50, r[4]); t.ret(x + 8, y + 54, 16, 3, r[4]); t.ret(x + 8, y + 56, 16, 1, r[1]);
    t.disco(x + 16, y + 30, 4, r[4]); t.disco(x + 16, y + 30, 2.5, r[3]);
});
/* bola de pilates: v.cor */
movel("bem-bola", { w: 1, h: 1, alt: 8, margem: 4, sombra: { teto: 10, forca: 50 } }, (t, x, y, o) => {
    esfera(t, x + 16, y + 12, 14, 14, o.cor ?? "#3F9AA8"); const r = rampa(o.cor ?? "#3F9AA8");
    for (let a = -1.1; a < 1.1; a += .1) { t.ponto(x + 16 + Math.sin(a) * 13.5, y + 12 + Math.cos(a) * 5, r[1]); } t.ponto(x + 16, y - 1, r[0]);
});
/* maca de massagem com toalha e travesseiro */
movel("bem-maca", { w: 2, h: 1, alt: 10, margem: 4, sombra: { teto: 12, forca: 54 } }, (t, x, y) => {
    const w = rampa("#B88A56");
    for (const dx of [6, 54]) { t.linha(x + dx, y + 12, x + dx - 3, y + 29, w[2]); t.linha(x + dx + 1, y + 12, x + dx + 4, y + 29, w[1]); } t.ret(x + 8, y + 20, 48, 1, w[1]);
    rr(t, x + 1, y - 6, 62, 20, 4, rampa("#E6DCC6")[1]); estofado(t, x + 1, y - 8, 62, 18, "#E6DCC6", { raio: 4 });
    rr(t, x - 3, y - 4, 9, 10, 4, rampa("#E6DCC6")[3]); t.elipse(x + 1.5, y + 1, 2, 2.5, rampa("#B8A888")[1]);
    estofado(t, x + 8, y - 6, 12, 12, "#F7F4EC", { raio: 3 });
    const tz = rampa("#5FA8A0"); t.ret(x + 30, y - 7, 24, 16, tz[3]); t.ret(x + 30, y - 7, 24, 1, tz[5]); t.ret(x + 30, y + 8, 24, 1, tz[1]); for (let i = 0; i < 24; i += 4) t.ret(x + 30 + i, y - 6, 1, 14, tz[2]);
    for (let k = 0; k < 2; k++) { rr(t, x + 40, y - 12 + k * 3, 14, 4, 2, C("#F7F4EC")); t.ret(x + 41, y - 9 + k * 3, 12, 1, C("#CFC8B8")); }
});
/* aromatizador num banquinho: o vapor sobe (animado) */
movel("bem-aroma", { w: 1, h: 1, alt: 30, margem: 6, animado: true, sombra: { teto: 12, forca: 44 } }, (t, x, y, o) => {
    const w = rampa("#B88A56"), q = o.quadro ?? 0;
    for (const dx of [8, 22]) t.ret(x + dx, y + 12, 2, 16, w[1]); t.ret(x + 7, y + 18, 18, 1, w[1]);
    t.elipse(x + 16, y + 11, 11, 4, w[1]); t.elipse(x + 16, y + 9, 11, 4, w[3]); t.elipse(x + 15, y + 8, 8, 2.5, w[4]);
    esfera(t, x + 16, y + 1, 7, 8, "#F2EFE8"); t.ret(x + 13, y + 7, 6, 2, C("#D8AE4E")); t.ret(x + 15, y - 8, 2, 2, C("#CFC8B8")); t.ret(x + 12, y + 3, 8, 1, [127, 208, 245, 180]);
    for (let k = 0; k < 9; k++) { const yy = y - 10 - ((k * 3 + q * 2) % 20), dx = Math.round(Math.sin((yy + k * 5) / 3.5) * (2 + (y - 10 - yy) / 6)), a = 150 - (y - 10 - yy) * 6; if (a > 20) { t.ponto(x + 16 + dx, yy, [255, 255, 255, a]); if (k % 2) t.ponto(x + 17 + dx, yy - 1, [255, 255, 255, a * .6]); } }
    t.ret(x + 22, y + 5, 3, 5, C("#3F6B58")); t.ret(x + 22, y + 5, 3, 1, C("#D8AE4E"));
});
/* biombo de madeira e papel de arroz, com bambu pintado */
movel("bem-biombo", { w: 2, h: 1, alt: 42, margem: 4 }, (t, x, y) => {
    const w = rampa("#5E3A28");
    for (let p = 0; p < 3; p++) {
        const px = x + 1 + p * 21, py = y - 40 + (p === 1 ? 3 : 0);
        t.ret(px, py, 21, 68, w[2]); t.ret(px, py, 21, 1, w[5]); t.ret(px, py, 1, 68, w[4]); t.ret(px + 20, py, 1, 68, w[0]);
        t.ret(px + 2, py + 2, 17, 62, C("#F1E9D6"));
        for (let j = 0; j < 62; j += 13) t.ret(px + 2, py + 2 + j, 17, 1, w[3]); t.ret(px + 10, py + 2, 1, 62, w[3]);
        const f = rampa("#4F8A5A");
        t.linha(px + 6 + p * 3, py + 62, px + 8 + p * 3, py + 14, f[2]); for (let k = 0; k < 4; k++) { const by = py + 20 + k * 11; t.ponto(px + 7 + p * 3, by, f[0]); t.linha(px + 8 + p * 3, by, px + 13 + p * 2, by - 4, f[3]); t.linha(px + 7 + p * 3, by + 3, px + 3, by - 1, f[4]); }
        t.ret(px, py + 66, 21, 2, w[0]); for (const dx of [1, 18]) t.ret(px + dx, py + 68, 2, 2, w[1]);
    }
});
/* almofada de meditação sobre um tatame pequeno: v.cor */
movel("bem-zafu", { w: 1, h: 1, mascara: ".", margem: 2, sombra: false }, (t, x, y, o) => {
    const z = rampa("#D9C9A0", .7);
    rr(t, x + 2, y + 5, 28, 24, 2, z[1]); rr(t, x + 2, y + 4, 28, 24, 2, z[3]); for (let i = 4; i < 28; i += 2) for (let j = 6; j < 26; j += 2) if ((i + j) % 4 === 0) t.ponto(x + i, y + j, z[2]); t.ret(x + 3, y + 5, 26, 1, z[5]);
    const c = o.cor ?? "#7A2E36", r = rampa(c);
    t.elipse(x + 16, y + 19, 10, 6, r[1]); esfera(t, x + 16, y + 15, 10, 7, c); for (let a = 0; a < 6.28; a += .8) t.linha(x + 16, y + 14, x + 16 + Math.cos(a) * 8, y + 14 + Math.sin(a) * 5, r[2]); t.disco(x + 16, y + 14, 1.5, rampa(P.ouro)[4]);
});
/* bambu alto num vaso de cerâmica */
movel("bem-bambu", { w: 1, h: 1, alt: 46, margem: 8, sombra: { teto: 24, forca: 44 } }, (t, x, y) => {
    const f = rampa("#5FA052"), v = rampa("#6E8A4A");
    cilindro(t, x + 8, y + 12, 16, 17, "#2F4A5C"); t.ret(x + 8, y + 16, 16, 2, rampa(P.ouro)[3]);
    for (const [dx, top] of [[11, -44], [15, -38], [19, -46], [22, -30]]) {
        for (let j = top; j < 14; j++) { t.ponto(x + dx, y + j, v[4]); t.ponto(x + dx + 1, y + j, v[2]); if ((j - top) % 9 === 8) { t.ponto(x + dx, y + j, v[0]); t.ponto(x + dx + 1, y + j, v[0]); } }
        for (let k = 0; k < 5; k++) { const by = y + top + 4 + k * 9, s = k % 2 ? 1 : -1; for (let q = 1; q < 8; q++) { t.ponto(x + dx + s * q, by - (q >> 1), f[q < 4 ? 3 : 4]); if (q > 2 && q < 7) t.ponto(x + dx + s * q, by - (q >> 1) + 1, f[2]); } }
    }
});
/* estante de pesos: halteres, kettlebell e rolos */
movel("bem-pesos", { w: 2, h: 1, alt: 16, margem: 4 }, (t, x, y) => {
    const a = rampa(P.aco), g = rampa("#26262B");
    for (const dx of [3, 58]) { t.ret(x + dx, y - 12, 3, 40, g[3]); t.ret(x + dx, y - 12, 1, 40, g[5]); }
    for (const [yy, n] of [[-4, 0], [12, 1]]) {
        t.ret(x + 3, y + yy + 8, 58, 3, g[2]); t.ret(x + 3, y + yy + 8, 58, 1, g[4]);
        for (let k = 0; k < 5; k++) { const hx = x + 8 + k * 10, c = n ? ["#C24A3F", "#3F6FA8", "#D8AE4E", "#3F7B55", "#6A4A8A"][k] : "#34363C", r = rampa(c), s = n ? 3 : 4 - (k >> 1); rr(t, hx, y + yy + 8 - s * 2, 3, s * 2, 1, r[3]); rr(t, hx + 6, y + yy + 8 - s * 2, 3, s * 2, 1, r[2]); t.ret(hx + 3, y + yy + 7 - s, 3, 2, a[4]); t.ponto(hx, y + yy + 8 - s * 2, r[5]); }
    }
    esfera(t, x + 54, y - 9, 4, 4, "#26262B"); for (let q = 0; q < 6; q++) t.ponto(x + 51 + q, y - 14 - (q === 0 || q === 5 ? 0 : 1), g[4]);
});
/* espaldar: barras de madeira na parede */
enfeite("sl-espaldar", (t, X, Y, o) => {
    const w = o.w ?? 60, m = rampa("#C39A66"), y = Y + 4;
    for (const dx of [0, (w >> 1) - 2, w - 4]) { t.ret(X + dx, y, 4, 50, m[2]); t.ret(X + dx, y, 1, 50, m[5]); t.ret(X + dx + 3, y, 1, 50, m[0]); }
    for (let k = 0; k < 11; k++) { t.ret(X + 1, y + 3 + k * 4.4 | 0, w - 2, 2, m[4]); t.ret(X + 1, (y + 3 + k * 4.4 | 0) + 2, w - 2, 1, [0, 0, 0, 50]); }
    const f = rampa("#7A5AA8"); t.ret(X + 9, y + 12, 2, 20, f[3]); t.ret(X + 13, y + 12, 2, 24, rampa("#3F9AA8")[3]);
});

/* ==================== AUDITÓRIO ==================== */
/* poltrona de auditório: assento e braços embaixo, encosto de veludo por cima de quem senta */
movel("aud-poltrona", { w: 1, h: 1, mascara: ".", margem: 2, sombra: { teto: 8, forca: 36 } }, (t, x, y) => {
    const v = rampa("#8A2A34"), w = rampa("#3A2420");
    for (const dx of [1, 27]) { t.ret(x + dx, y + 9, 4, 16, w[2]); t.ret(x + dx, y + 9, 4, 2, w[4]); t.ret(x + dx, y + 9, 1, 16, w[3]); }
    estofado(t, x + 5, y + 7, 22, 11, "#8A2A34", { raio: 2 }); t.ret(x + 6, y + 17, 20, 3, v[0]); t.ret(x + 8, y + 25, 16, 2, w[1]);
}, (t, x, y) => {
    const v = rampa("#8A2A34"), ou = rampa(P.ouro);
    estofado(t, x + 4, y + 12, 24, 17, "#8A2A34", { raio: 4 });
    t.ret(x + 7, y + 15, 18, 1, v[4]); t.ret(x + 11, y + 16, 1, 10, v[2]); t.ret(x + 20, y + 16, 1, 10, v[2]); t.ret(x + 6, y + 26, 20, 1, v[1]);
    t.ret(x + 14, y + 22, 4, 3, ou[3]); t.ret(x + 14, y + 22, 4, 1, ou[5]);
});
/* púlpito com o emblema e microfone de haste */
movel("aud-pulpito", { w: 1, h: 1, alt: 22, margem: 4 }, (t, x, y) => {
    const w = rampa("#5E3A28"), a = rampa(P.aco);
    t.ret(x + 5, y - 8, 22, 34, w[2]); t.ret(x + 5, y - 8, 2, 34, w[4]); t.ret(x + 24, y - 8, 3, 34, w[0]); t.ret(x + 4, y + 25, 24, 3, w[1]);
    poligono(t, [[x + 3, y - 14], [x + 29, y - 14], [x + 28, y - 7], [x + 4, y - 7]], w[4]); t.ret(x + 3, y - 14, 26, 1, w[5]); t.ret(x + 4, y - 8, 24, 1, w[1]);
    t.ret(x + 8, y - 4, 16, 1, rampa(P.ouro)[2]); emblema(t, x + 10, y, 12, P.ouro); t.ret(x + 8, y + 19, 16, 1, rampa(P.ouro)[2]);
    t.linha(x + 20, y - 13, x + 22, y - 21, a[2]); t.ret(x + 21, y - 23, 3, 3, C("#26262B")); t.ponto(x + 21, y - 23, a[5]);
    t.ret(x + 8, y - 13, 8, 5, C("#F5F1E8")); t.ret(x + 9, y - 12, 5, 1, C("#9AA0A8"));
});
/* caixa de som no tripé */
movel("aud-caixa-som", { w: 1, h: 1, alt: 44, margem: 4, sombra: { teto: 22, forca: 46 } }, (t, x, y) => {
    const g = rampa("#232327"), a = rampa(P.aco);
    for (const dx of [-9, 9]) t.linha(x + 16, y + 10, x + 16 + dx, y + 28, a[1]); t.ret(x + 15, y - 6, 2, 34, a[2]); t.ret(x + 15, y - 6, 1, 34, a[5]);
    rr(t, x + 5, y - 42, 22, 38, 2, g[2]); t.ret(x + 6, y - 41, 20, 36, g[3]); t.ret(x + 6, y - 41, 20, 1, g[5]); t.ret(x + 6, y - 41, 1, 36, g[4]); t.ret(x + 24, y - 40, 2, 35, g[1]);
    for (let j = -39; j < -7; j += 2) for (let i = 8; i < 24; i += 2) t.ponto(x + i + ((j >> 1) & 1), y + j, g[1]);
    rr(t, x + 10, y - 39, 12, 6, 2, g[0]); t.ret(x + 11, y - 38, 10, 1, g[4]);
    t.disco(x + 16, y - 20, 8, g[0]); t.disco(x + 16, y - 20, 6, g[2]); t.disco(x + 15.5, y - 20.5, 2.5, g[4]); t.ponto(x + 13, y - 24, g[5]);
    t.ret(x + 8, y - 9, 5, 2, rampa(P.ouro)[3]); t.ponto(x + 23, y - 8, C(P.led));
});
/* torre de refletores: quatro canhões com gelatina colorida */
movel("aud-refletor", { w: 1, h: 1, alt: 52, margem: 8, sombra: { teto: 24, forca: 42 } }, (t, x, y) => {
    const g = rampa("#232327"), a = rampa(P.aco);
    for (const dx of [-10, 10]) t.linha(x + 16, y + 12, x + 16 + dx, y + 28, a[1]); t.ret(x + 15, y - 40, 2, 68, a[2]); t.ret(x + 15, y - 40, 1, 68, a[5]);
    t.ret(x - 2, y - 41, 36, 2, g[3]); t.ret(x - 2, y - 41, 36, 1, g[5]);
    [["#F3D98A", -2], ["#7FB7E6", 7], ["#F36FA8", 17], ["#FFFFFF", 26]].forEach(([c, dx]) => {
        rr(t, x + dx, y - 50, 8, 10, 2, g[3]); t.ret(x + dx, y - 49, 1, 8, g[5]); t.ret(x + dx + 3, y - 52, 2, 3, g[2]);
        t.ret(x + dx + 1, y - 40, 6, 3, C(c)); t.ret(x + dx + 1, y - 40, 6, 1, BRANCO);
        for (let j = 0; j < 7; j++) for (let i = -j >> 1; i < 6 + (j >> 1); i++) if ((i + j) & 1) t.ponto(x + dx + 1 + i, y - 37 + j, alfa(c, 90 - j * 12));
    });
});
/* a frente do palco: o tablado tem altura. Vai no chão, na fileira logo abaixo do palco (16 ladrilhos) */
movel("aud-palco-borda", { w: 16, h: 1, mascara: ".".repeat(16), rasteiro: true, margem: 2 }, (t, x, y) => {
    const w = rampa("#4A2E22"), ou = rampa(P.ouro);
    t.ret(x, y - 2, 512, 3, rampa("#B88352")[5]);
    t.ret(x, y + 1, 512, 2, ou[3]); t.ret(x, y + 1, 512, 1, ou[5]);
    t.ret(x, y + 3, 512, 10, w[2]); t.ret(x, y + 3, 512, 1, w[4]); t.ret(x, y + 12, 512, 1, w[0]);
    for (let i = 0; i < 512; i += 32) { t.ret(x + i, y + 4, 1, 8, w[0]); t.ret(x + i + 1, y + 4, 1, 8, w[3]); }
    for (let i = 12; i < 512; i += 32) { t.ret(x + i, y + 6, 7, 3, C("#26262B")); t.ret(x + i + 1, y + 6, 5, 1, C("#FFF2C2")); }
    for (let j = 0; j < 9; j++) t.ret(x, y + 13 + j, 512, 1, [20, 8, 16, 96 - j * 11]);
    // dois lances de degrau
    for (const dx of [40, 440]) { t.ret(x + dx, y + 1, 32, 12, w[1]); for (let k = 0; k < 3; k++) { t.ret(x + dx, y + 1 + k * 5, 32, 4, rampa("#B88352")[3 - k]); t.ret(x + dx, y + 1 + k * 5, 32, 1, rampa("#B88352")[5]); t.ret(x + dx, y + 5 + k * 5, 32, 1, w[1]); } t.ret(x + dx, y + 16, 32, 2, ou[3]); }
});
/* caixa de retorno, no chão do palco */
movel("aud-retorno", { w: 1, h: 1, margem: 4, sombra: { teto: 8, forca: 50 } }, (t, x, y) => {
    const g = rampa("#232327");
    poligono(t, [[x + 4, y + 16], [x + 28, y + 16], [x + 30, y + 28], [x + 2, y + 28]], g[2]);
    poligono(t, [[x + 6, y + 8], [x + 26, y + 8], [x + 28, y + 17], [x + 4, y + 17]], g[3]); t.ret(x + 6, y + 8, 20, 1, g[5]);
    for (let j = 10; j < 16; j += 2) for (let i = 8; i < 25; i += 2) t.ponto(x + i, y + j, g[1]); t.ret(x + 12, y + 21, 8, 3, g[0]); t.ponto(x + 26, y + 25, C(P.led));
});
/* mesa de som e luz, no fundo da plateia: o operador senta atrás dela, olhando para o palco */
movel("aud-mesa-som", { w: 5, h: 1, alt: 20, margem: 4, sombra: { teto: 12, forca: 54 } }, (t, x, y) => {
    const g = rampa("#232327"), w = rampa("#3A2A22");
    caixa3(t, x + 1, y - 12, 158, 4, 12, "#3A2A22"); t.ret(x + 1, y - 13, 158, 1, rampa(P.ouro)[2]);
    tampoNobre(t, x + 1, y - 2, 158, 22, "#2E2628", { raio: 2, esp: 5, filete: null, s: 12, pes: false });
    for (const dx of [6, 148]) { t.ret(x + dx, y + 24, 5, 5, w[1]); }
    // a mesa de som: faders, botões e VU
    t.ret(x + 8, y + 1, 64, 16, g[1]); t.ret(x + 9, y + 2, 62, 14, g[3]); t.ret(x + 9, y + 2, 62, 1, g[5]);
    for (let k = 0; k < 14; k++) { t.ret(x + 11 + k * 4, y + 8, 1, 7, g[0]); t.ret(x + 10 + k * 4, y + 9 + (k * 7) % 5, 3, 2, C(k % 5 === 0 ? "#C24A3F" : k % 3 === 0 ? "#D8AE4E" : "#D9DCE2")); t.ponto(x + 11 + k * 4, y + 4, C(["#7BE38B", "#7BE38B", "#F3D98A", "#7FD0F5"][k % 4])); t.ponto(x + 11 + k * 4, y + 6, C("#8E9299")); }
    // notebook e a mesa de luz
    notebook(t, x + 80, y + 4, true, 9);
    t.ret(x + 100, y + 2, 38, 14, g[1]); t.ret(x + 101, y + 3, 36, 12, C("#2A3040"));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) t.ret(x + 103 + i * 4, y + 5 + j * 3, 3, 2, C(["#F36FA8", "#7FB7E6", "#F3D98A", "#7BE38B", "#C24A3F", "#D9DCE2"][(i + j * 2) % 6]));
    // fone, garrafa e a luminária de haste
    fone(t, x + 142, y + 5); garrafa(t, x + 76, y + 6);
    t.linha(x + 6, y, x + 10, y - 16, C("#8E9299")); t.ret(x + 9, y - 18, 6, 2, g[3]); for (let j = 0; j < 5; j++) for (let i = -j; i < 6 + j; i++) if ((i + j) & 1) t.ponto(x + 9 + i, y - 16 + j, [255, 240, 180, 80 - j * 14]);
});
/* banner de pé com o emblema */
movel("aud-banner", { w: 1, h: 1, alt: 50, margem: 4, sombra: { teto: 24, forca: 44 } }, (t, x, y, o) => {
    const a = rampa(P.aco), f = rampa(o.cor ?? "#221D19"), ou = rampa(P.ouro);
    t.ret(x + 3, y + 24, 26, 4, a[2]); t.ret(x + 3, y + 24, 26, 1, a[5]); t.ret(x + 15, y - 48, 2, 72, a[1]);
    t.ret(x + 4, y - 48, 24, 72, f[3]); t.ret(x + 4, y - 48, 1, 72, f[5]); t.ret(x + 26, y - 48, 2, 72, f[1]); t.ret(x + 3, y - 50, 26, 2, a[3]); t.ret(x + 3, y - 50, 26, 1, a[5]);
    t.ret(x + 6, y - 44, 20, 1, ou[2]); emblema(t, x + 8, y - 39, 16, P.ouro);
    escrever(t, x + 7, y - 14, "SEDE", ou[4]); for (let l = 0; l < 3; l++) t.ret(x + 8, y - 2 + l * 4, 16 - l * 4, 1, alfa(P.ouroClaro, 170));
    t.ret(x + 6, y + 18, 20, 1, ou[2]);
});
/* telão do palco: tela de projeção com o slide de abertura. o.w em px */
enfeite("sl-telao", (t, X, Y, o) => {
    const w = o.w ?? 280, h = 50, y = Y + 2, g = rampa("#1B1B1F");
    t.ret(X + 3, y + h, w - 3, 3, [0, 0, 0, 60]);
    t.ret(X - 2, y - 2, w + 4, 4, rampa(P.acoClaro)[3]); t.ret(X - 2, y - 2, w + 4, 1, BRANCO);
    t.ret(X - 1, y + 1, w + 2, h, g[1]);
    for (let j = 0; j < h - 3; j++) for (let i = 0; i < w - 2; i++) { const u = Math.hypot((i - w * .3) / w, (j - h * .4) / h * .5); t.ponto(X + 1 + i, y + 2 + j, mistura("#2B3F5C", "#141C2A", limita(u * 2.2, 0, 1))); }
    const lado = 30; emblema(t, X + 14, y + 7, lado, P.ouro);
    escrever(t, X + 56, y + 9, "IMPÉRIO MÉDICO", C(P.ouroClaro), 2); t.ret(X + 56, y + 26, 116, 1, C(P.ouroVelho));
    escrever(t, X + 56, y + 31, "ENCONTRO DA SEDE", alfa(P.telaLuz, 230), 1); escrever(t, X + 56, y + 40, "BEM-VINDOS", [255, 255, 255, 170], 1);
    // gráfico de crescimento, à direita
    const gx = X + w - 86, gy = y + 43;
    t.ret(gx, gy, 72, 1, alfa(P.telaLuz, 120)); t.ret(gx, gy - 34, 1, 34, alfa(P.telaLuz, 120));
    [8, 11, 10, 15, 19, 18, 25, 31].forEach((b, k) => { t.ret(gx + 4 + k * 8, gy - b, 6, b, C(k === 7 ? P.ouro : "#4FB58A")); t.ret(gx + 4 + k * 8, gy - b, 6, 1, C(k === 7 ? P.ouroClaro : "#9BE3BE")); });
    for (let k = 0; k < 7; k++) t.linha(gx + 7 + k * 8, gy - [8, 11, 10, 15, 19, 18, 25][k] - 4, gx + 15 + k * 8, gy - [11, 10, 15, 19, 18, 25, 31][k] - 4, C(P.ouroClaro));
    for (let j = 0; j < h - 3; j++) { const i = Math.round(20 + (h - j) * .8); t.ponto(X + i, y + 2 + j, [255, 255, 255, 22]); t.ponto(X + i + 1, y + 2 + j, [255, 255, 255, 14]); }
});
/* cortina de veludo recolhida, com cordão dourado. o.w em px; o.lado "e" (abre para a direita) ou "d" */
enfeite("sl-cortina", (t, X, Y, o) => {
    const w = o.w ?? 40, v = rampa(o.cor ?? "#8A2030"), ou = rampa(P.ouro), d = o.lado === "d";
    t.ret(X - 2, Y, w + 4, 4, ou[2]); t.ret(X - 2, Y, w + 4, 1, ou[5]); for (let i = 2; i < w; i += 6) t.disco(X + i, Y + 4, 1.5, ou[3]);
    for (let j = 4; j < 56; j++) {
        // a cortina afina até o cordão (aos 36px) e abre de novo
        const aperto = j < 36 ? j / 36 : 1 - (j - 36) / 40, lg = Math.round(w - (w * .45) * aperto), x0 = d ? X + w - lg : X;
        for (let i = 0; i < lg; i++) { const dobra = ((i * (w / lg)) % 8); t.ponto(x0 + i, Y + j, v[dobra < 1 ? 5 : dobra < 3 ? 4 : dobra < 5 ? 3 : dobra < 7 ? 2 : 1]); }
        t.ponto(x0 + lg, Y + j, [0, 0, 0, 60]);
    }
    const cx = d ? X + w - Math.round(w * .55) : X; t.ret(cx, Y + 34, Math.round(w * .55), 3, ou[3]); t.ret(cx, Y + 34, Math.round(w * .55), 1, ou[5]);
    const bx = d ? cx : cx + Math.round(w * .55) - 3; t.ret(bx, Y + 37, 3, 7, ou[2]); t.ret(bx - 1, Y + 43, 5, 3, ou[4]);
    for (let i = 0; i < w; i += 2) { const lg = Math.round(w - (w * .45) * (1 - 19 / 40)); if (i < lg) t.ponto((d ? X + w - lg : X) + i, Y + 56, ou[i % 4 ? 3 : 5]); }
});

/* ==================== RECEPÇÃO ==================== */
/* o balcão em U: pedra clara no tampo, frente escura com filete dourado e o emblema. Quem atende fica dentro */
function tampoDePedra(t, x, y, w, h) {
    const p = rampa("#EFE8DA", .6);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let k = 4; const v = Math.abs(((x + i) * .7 + (y + j) * 1.9 + Math.sin((x + i) / 9) * 6) % 37 - 18); if (v < .8) k = 2; else if (v < 1.6) k = 3; if (j === 0 || i === 0) k = 5; if (j === h - 1) k = 3; t.ponto(x + i, y + j, p[k]); }
}
movel("rec-balcao", { w: 7, h: 2, alt: 14, mascara: "x.....xxxxxxxx", margem: 4, sombra: { teto: 14, forca: 60 } }, (t, x, y) => {
    const f = rampa("#2A2420"), ou = rampa(P.ouro);
    // a frente escura, ripada, com o filete e o emblema
    t.ret(x, y + 38, 224, 24, f[3]); t.ret(x, y + 38, 3, 24, f[5]); t.ret(x + 220, y + 38, 4, 24, f[0]);
    for (let i = 6; i < 220; i += 6) { t.ret(x + i, y + 43, 1, 17, f[1]); t.ret(x + i + 1, y + 43, 1, 17, f[4]); }
    t.ret(x, y + 40, 224, 1, ou[4]); t.ret(x, y + 41, 224, 1, ou[2]); t.ret(x, y + 60, 224, 2, f[0]); t.ret(x, y + 59, 224, 1, ou[2]);
    t.ret(x + 96, y + 43, 32, 16, f[2]); emblema(t, x + 106, y + 44, 11, P.ouro); t.ret(x + 97, y + 43, 30, 1, f[4]);
    for (let i = 2; i < 222; i += 3) t.ponto(x + i, y + 62, [255, 220, 150, 120]);
    // as duas alas, que voltam para o fundo
    for (const ax of [0, 196]) { t.ret(x + ax, y + 24, 28, 14, f[2]); tampoDePedra(t, x + ax, y - 10, 28, 40); t.ret(x + ax + 27, y - 9, 1, 39, rampa("#EFE8DA")[1]); }
}, (t, x, y) => {
    // por cima de quem atende: o tampo da frente e o que está sobre ele
    const g = rampa("#232327"), ou = rampa(P.ouro);
    tampoDePedra(t, x, y + 24, 224, 14); t.ret(x, y + 37, 224, 1, rampa("#EFE8DA")[1]);
    for (const mx of [58, 142]) { t.ret(x + mx, y + 10, 24, 15, g[2]); t.ret(x + mx, y + 10, 24, 1, g[5]); t.ret(x + mx + 22, y + 11, 2, 14, g[0]); t.ret(x + mx + 9, y + 15, 6, 4, ou[3]); t.ret(x + mx + 9, y + 25, 6, 3, g[3]); t.ret(x + mx + 5, y + 28, 14, 2, g[2]); }
    // campainha, porta-cartões, orquídea, telefone, placa
    esfera(t, x + 104, y + 29, 4, 3, P.ouro); t.ponto(x + 104, y + 25, ou[5]); t.ret(x + 100, y + 32, 9, 1, ou[1]);
    t.ret(x + 116, y + 28, 9, 6, g[3]); t.ret(x + 117, y + 27, 7, 2, C("#F5F1E8"));
    cilindro(t, x + 30, y + 24, 8, 9, "#F2EFE8", { boca: false }); t.linha(x + 34, y + 24, x + 36, y + 8, C("#4F8E4A")); for (const [dx, dy] of [[36, 8], [39, 11], [33, 13], [38, 16]]) { t.disco(x + dx, y + dy, 2.2, C("#F2C6DC")); t.ponto(x + dx, y + dy, C("#C24A8A")); } t.elipse(x + 31, y + 22, 4, 1.5, C("#4F8E4A"));
    t.ret(x + 178, y + 27, 12, 7, g[3]); t.ret(x + 178, y + 27, 12, 1, g[5]); t.ret(x + 179, y + 25, 4, 3, g[2]); for (let k = 0; k < 6; k++) t.ponto(x + 184 + (k % 3) * 2, y + 29 + (k / 3 | 0) * 2, C("#C3C7CC"));
    t.ret(x + 80, y + 27, 20, 7, ou[2]); t.ret(x + 80, y + 27, 20, 1, ou[5]); t.ret(x + 82, y + 30, 16, 1, rampa(P.carvao)[2]);
    papel(t, x + 8, y + 4, 2); caderno(t, x + 12, y + 14, "#2F4E78"); vasinho(t, x + 206, y + 2, 4); papel(t, x + 204, y + 16, 5); xicara(t, x + 164, y + 28);
});
/* sofá de 3 lugares, de frente: v.cor */
movel("rec-sofa", { w: 3, h: 1, alt: 8, mascara: "...", margem: 6, sombra: { teto: 14, forca: 54 } }, (t, x, y, o) => {
    const cor = o.cor ?? "#2F5A4A", r = rampa(cor), ou = rampa(P.ouro);
    for (const dx of [4, 88]) { t.ret(x + dx, y + 27, 3, 3, ou[2]); t.ponto(x + dx, y + 27, ou[5]); }
    estofado(t, x + 2, y - 6, 92, 22, cor, { raio: 5 });
    for (const dx of [18, 46, 74]) for (const dy of [0, 6]) { t.ponto(x + dx, y + dy, r[1]); t.ponto(x + dx - 1, y + dy - 1, r[5]); }
    for (let k = 0; k < 3; k++) estofado(t, x + 9 + k * 25, y + 11, 24, 12, cor, { raio: 2 });
    for (const dx of [-2, 86]) estofado(t, x + dx, y + 6, 12, 20, cor, { raio: 4 });
    t.ret(x + 9, y + 23, 77, 4, r[1]); t.ret(x + 9, y + 23, 77, 1, r[2]);
    estofado(t, x + 11, y + 3, 11, 10, "#D8AE4E", { raio: 3 }); estofado(t, x + 74, y + 3, 11, 10, "#E6DCC6", { raio: 3 });
});
/* mesa de centro baixa: pedra sobre armação dourada, com revistas */
movel("rec-mesa-centro", { w: 2, h: 1, alt: 6, margem: 4, sombra: { teto: 8, forca: 54 } }, (t, x, y) => {
    const ou = rampa(P.ouro);
    for (const dx of [5, 56]) { t.ret(x + dx, y + 16, 2, 12, ou[2]); t.ponto(x + dx, y + 16, ou[5]); } t.ret(x + 5, y + 25, 53, 1, ou[1]);
    tampoDePedra(t, x + 2, y + 2, 60, 15); t.ret(x + 2, y + 17, 60, 2, ou[3]); t.ret(x + 2, y + 17, 60, 1, ou[5]);
    for (const [dx, dy, c] of [[8, 5, "#8A2E36"], [12, 7, "#2F4E78"], [40, 4, "#E6DCC6"]]) { const r = rampa(c); t.ret(x + dx, y + dy, 11, 8, r[3]); t.ret(x + dx, y + dy, 11, 1, r[5]); t.ret(x + dx + 2, y + dy + 2, 6, 3, r[5]); t.ret(x + dx, y + dy + 7, 11, 1, r[1]); }
    vasinho(t, x + 27, y - 3, 6); xicara(t, x + 53, y + 9);
});
/* totem de autoatendimento */
movel("rec-totem", { w: 1, h: 1, alt: 36, margem: 4 }, (t, x, y) => {
    const f = rampa("#2A2420"), ou = rampa(P.ouro);
    t.ret(x + 5, y + 24, 22, 4, f[1]); t.ret(x + 5, y + 24, 22, 1, f[4]);
    t.ret(x + 9, y - 4, 14, 28, f[3]); t.ret(x + 9, y - 4, 2, 28, f[5]); t.ret(x + 21, y - 4, 2, 28, f[0]); t.ret(x + 11, y + 6, 10, 1, ou[3]); emblema(t, x + 13, y + 9, 6, P.ouro, { relevo: false });
    rr(t, x + 5, y - 34, 22, 32, 3, f[2]); t.ret(x + 6, y - 33, 1, 30, f[5]);
    t.ret(x + 7, y - 32, 18, 24, C(P.tela)); t.ret(x + 7, y - 32, 18, 5, C("#2A2420")); t.ret(x + 9, y - 30, 8, 1, ou[4]);
    for (let k = 0; k < 4; k++) { t.ret(x + 8 + (k % 2) * 9, y - 25 + (k >> 1) * 7, 7, 5, C(k === 0 ? P.ouro : "#33485C")); t.ret(x + 9 + (k % 2) * 9, y - 23 + (k >> 1) * 7, 4, 1, C(k === 0 ? "#2A2420" : P.telaLuz)); }
    t.ret(x + 8, y - 11, 16, 2, C("#7BE38B")); for (let j = 0; j < 24; j++) { const i = Math.round(9 + (24 - j) * .4); t.ponto(x + i, y - 32 + j, [255, 255, 255, 40]); }
    t.ret(x + 11, y - 6, 10, 2, f[0]); t.ret(x + 12, y - 5, 8, 2, C("#F5F1E8")); t.ponto(x + 23, y - 7, C(P.led));
});
/* organizador de fila: dois pedestais dourados e a corda de veludo. v.h = true põe na horizontal (2×1) */
function pedestal(t, x, y) { const ou = rampa(P.ouro); t.elipse(x, y + 12, 5, 2, ou[1]); t.elipse(x, y + 11, 4, 1.5, ou[3]); t.ret(x - 1, y - 12, 2, 23, ou[3]); t.ret(x - 1, y - 12, 1, 23, ou[5]); esfera(t, x, y - 14, 2.5, 2.5, P.ouro); }
movel("rec-fila", { w: 1, h: 2, alt: 4, margem: 4, sombra: { teto: 18, forca: 44 } }, (t, x, y) => {
    const v = rampa("#8A2030");
    for (let j = 6; j < 40; j++) { const bar = Math.round(Math.sin((j - 6) / 34 * Math.PI) * 3); t.ponto(x + 15 + bar, y + j, v[4]); t.ponto(x + 16 + bar, y + j, v[2]); }
    pedestal(t, x + 16, y + 16); pedestal(t, x + 16, y + 48);
});
movel("rec-fila-h", { w: 2, h: 1, alt: 4, margem: 4, sombra: { teto: 18, forca: 44 } }, (t, x, y) => {
    const v = rampa("#8A2030");
    for (let i = 17; i < 48; i++) { const bar = Math.round(Math.sin((i - 17) / 31 * Math.PI) * 5); t.ponto(x + i, y + 5 + bar, v[4]); t.ponto(x + i, y + 6 + bar, v[2]); }
    pedestal(t, x + 16, y + 16); pedestal(t, x + 48, y + 16);
});
/* expositor do hall da fama: redoma de vidro sobre pedestal. v.tipo: "taca", "estrela", "medalha", "emblema" */
movel("rec-trofeu", { w: 1, h: 1, alt: 38, margem: 4 }, (t, x, y, o) => {
    const ou = rampa(P.ouro), tipo = o.tipo ?? "taca";
    caixa3(t, x + 5, y - 2, 22, 6, 24, "#2A2420"); t.ret(x + 5, y + 5, 22, 1, ou[3]); t.ret(x + 9, y + 12, 14, 6, ou[2]); t.ret(x + 9, y + 12, 14, 1, ou[5]); t.ret(x + 11, y + 14, 10, 1, rampa(P.carvao)[2]); t.ret(x + 11, y + 16, 7, 1, rampa(P.carvao)[2]);
    // feixe de luz e a peça
    for (let j = 0; j < 30; j++) for (let i = -2 - (j >> 3); i < 3 + (j >> 3); i++) if ((i + j) & 1) t.ponto(x + 16 + i, y - 34 + j, [255, 240, 190, 40]);
    const cx = x + 16, by = y - 3;
    if (tipo === "taca") { t.ret(cx - 4, by - 2, 8, 2, ou[1]); t.ret(cx - 1, by - 8, 2, 6, ou[3]); poligono(t, [[cx - 6, by - 20], [cx + 6, by - 20], [cx + 3, by - 9], [cx - 3, by - 9]], ou[3]); t.ret(cx - 6, by - 20, 12, 1, ou[5]); t.ret(cx - 5, by - 19, 2, 8, ou[5]); for (const s of [-1, 1]) { t.ret(cx + s * 7 - (s > 0 ? 0 : 1), by - 18, 2, 1, ou[4]); t.ret(cx + s * 8 - (s > 0 ? 0 : 1), by - 17, 1, 4, ou[3]); t.ret(cx + s * 6 - (s > 0 ? 0 : 1), by - 13, 2, 1, ou[2]); } }
    else if (tipo === "estrela") { t.ret(cx - 4, by - 2, 8, 2, rampa(P.carvao)[4]); t.ret(cx - 1, by - 7, 2, 5, ou[2]); const p = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rd = k % 2 ? 3.2 : 8; p.push([cx + Math.cos(a) * rd, by - 14 + Math.sin(a) * rd]); } poligono(t, p, ou[4]); t.ponto(cx - 1, by - 16, ou[5]); t.ponto(cx + 2, by - 12, ou[2]); }
    else if (tipo === "medalha") { poligono(t, [[cx - 5, by - 24], [cx - 1, by - 24], [cx + 1, by - 13], [cx - 2, by - 12]], C("#27365A")); poligono(t, [[cx + 5, by - 24], [cx + 1, by - 24], [cx - 1, by - 13], [cx + 2, by - 12]], C("#8A2E36")); esfera(t, cx, by - 8, 5.5, 5.5, P.ouro); t.disco(cx, by - 8, 2.5, ou[2]); t.ponto(cx - 1, by - 9, ou[5]); t.ret(cx - 4, by - 2, 8, 2, rampa(P.carvao)[4]); }
    else { t.ret(cx - 5, by - 2, 10, 2, rampa(P.carvao)[4]); emblema(t, cx - 7, by - 21, 14, P.ouro); }
    // a redoma
    vidro(t, x + 7, y - 30, 18, 28, { a: 46, reflexo: false }); const a = rampa(P.acoClaro);
    t.ret(x + 7, y - 31, 18, 1, a[5]); t.ret(x + 6, y - 30, 1, 28, a[4]); t.ret(x + 25, y - 30, 1, 28, a[2]);
    for (let j = 0; j < 26; j++) { const i = Math.round(2 + (26 - j) * .35); t.ponto(x + 8 + i, y - 29 + j, [255, 255, 255, 120]); if (j % 2) t.ponto(x + 13 + i, y - 29 + j, [255, 255, 255, 60]); }
});
/* vaso alto de chão: v.tipo "pampas" ou "orquidea" */
movel("rec-vaso-alto", { w: 1, h: 1, alt: 46, margem: 8, sombra: { teto: 22, forca: 46 } }, (t, x, y, o) => {
    const ou = rampa(P.ouro);
    poligono(t, [[x + 11, y - 6], [x + 21, y - 6], [x + 24, y + 6], [x + 22, y + 28], [x + 10, y + 28], [x + 8, y + 6]], rampa("#221D19")[3]);
    for (let j = -5; j < 28; j++) { t.ponto(x + 10 + (j < 6 ? (6 - j) / 5 | 0 : 0) + 1, y + j, rampa("#221D19")[5]); t.ponto(x + 21 - (j < 6 ? 0 : 0), y + j, rampa("#221D19")[1]); }
    t.ret(x + 11, y - 7, 10, 2, ou[3]); t.ret(x + 11, y - 7, 10, 1, ou[5]); t.ret(x + 9, y + 8, 14, 1, ou[2]); t.ret(x + 10, y + 26, 12, 1, ou[2]);
    if ((o.tipo ?? "pampas") === "pampas") {
        const p = rampa("#E6D6B0");
        for (const [dx, top, k] of [[-9, -38, 3], [-4, -46, 4], [1, -42, 3], [6, -46, 4], [10, -36, 2], [-1, -34, 5]]) { t.linha(x + 16, y - 6, x + 16 + dx, y + top + 10, rampa("#8A7A4A")[2]); for (let j = 0; j < 16; j++) { const lg = Math.round(Math.sin(j / 16 * Math.PI) * 2.6); for (let i = -lg; i <= lg; i++) t.ponto(x + 16 + dx + i, y + top + j, p[limita(k + (i < 0 ? 1 : i > 0 ? -1 : 0) - (j > 11 ? 1 : 0), 0, 5)]); } }
    } else {
        const f = rampa("#3E8A52");
        for (const s of [-1, 1]) { for (let q = 0; q < 12; q++) t.ponto(x + 16 + s * q, y - 8 - Math.round(Math.sin(q / 12 * 1.6) * 6), f[q < 6 ? 3 : 4]); for (let q = 0; q < 9; q++) t.ponto(x + 16 + s * q, y - 6 - Math.round(Math.sin(q / 9 * 1.4) * 2), f[2]); }
        for (const [dx, top] of [[-3, -40], [4, -44]]) { t.linha(x + 16, y - 6, x + 16 + dx, y + top, f[1]); for (let k = 0; k < 4; k++) { const fx = x + 16 + dx + (k % 2 ? 3 : -3) * (dx < 0 ? -1 : 1), fy = y + top + 2 + k * 7; t.disco(fx, fy, 3, C(dx < 0 ? "#F6EAF2" : "#F2C6DC")); t.ponto(fx, fy, C("#C24A8A")); t.ponto(fx - 1, fy - 1, BRANCO); } }
    }
});
/* banco estofado sem encosto */
movel("rec-banco", { w: 2, h: 1, mascara: "..", margem: 4, sombra: { teto: 10, forca: 50 } }, (t, x, y, o) => {
    const ou = rampa(P.ouro), cor = o.cor ?? "#7A3A30";
    for (const dx of [5, 56]) { t.ret(x + dx, y + 20, 3, 9, ou[2]); t.ponto(x + dx, y + 20, ou[5]); } t.ret(x + 6, y + 26, 52, 1, ou[1]);
    estofado(t, x + 2, y + 8, 60, 14, cor, { raio: 3 }); for (const dx of [17, 32, 47]) { t.ponto(x + dx, y + 13, rampa(cor)[1]); t.ponto(x + dx - 1, y + 12, rampa(cor)[5]); } t.ret(x + 4, y + 21, 56, 2, rampa(cor)[0]);
});
/* placa explicativa num pedestal inclinado */
movel("rec-placa", { w: 1, h: 1, alt: 12, margem: 4 }, (t, x, y) => {
    const ou = rampa(P.ouro), f = rampa("#2A2420");
    t.ret(x + 15, y + 6, 2, 20, ou[2]); t.elipse(x + 16, y + 27, 6, 2, ou[1]); t.elipse(x + 16, y + 26, 5, 1.5, ou[3]);
    poligono(t, [[x + 5, y - 8], [x + 27, y - 8], [x + 29, y + 8], [x + 3, y + 8]], f[3]); t.ret(x + 5, y - 8, 22, 1, ou[4]); t.ret(x + 3, y + 7, 26, 1, ou[2]);
    escrever(t, x + 7, y - 6, "HALL", ou[4]); for (let l = 0; l < 2; l++) t.ret(x + 7, y + 3 + l * 2, 16 - l * 5, 1, alfa(P.ouroClaro, 180));
});
/* o medalhão de mosaico no piso da recepção */
function medalhao(t, cx, cy, R) {
    const cl = rampa("#EFE8DA", .6), es = rampa("#2A2420", .7), ou = rampa(P.ouro, .7), be = rampa("#D8C7A4", .6);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
        const d = Math.hypot(i + .5, j + .5); if (d > R) continue;
        const a = Math.atan2(j, i), x = cx + i, y = cy + j;
        let c;
        if (d > R - 2) c = ou[2];
        else if (d > R - 4) c = ou[4];
        else if (d > R - 14) { const seg = Math.floor((a + Math.PI) / (Math.PI / 12)); c = es[3 + (h2(x >> 1, y >> 1, 550) < .12 ? 1 : 0)]; const meio = R - 9; if (Math.abs(d - meio) < 2.2 && Math.abs(((a + Math.PI) % (Math.PI / 12)) - Math.PI / 24) < 2.4 / meio) c = ou[seg % 2 ? 3 : 5]; }
        else if (d > R - 16) c = ou[4];
        else {
            // rosa dos ventos de oito pontas, em dois tons de pedra
            const k = 8, an = ((a + Math.PI * 2) % (Math.PI * 2 / k)) - Math.PI / k, ponta = (R - 18) * (1 - Math.abs(an) / (Math.PI / k) * .78);
            c = d < ponta ? (an < 0 ? be[4] : be[2]) : cl[3 + (h2(x >> 2, y >> 2, 551) < .2 ? 1 : 0)];
            if (Math.abs(d - ponta) < .7) c = ou[3];
            if (d < 25) c = d > 23 ? ou[4] : es[3];
        }
        t.ponto(x, y, c);
    }
    const lado = 28; emblema(t, cx - lado / 2, cy - alturaDoEmblema(lado) / 2 - 1, lado, P.ouro);
}

/* @@PECAS@@ */

/* ==================== A MOBÍLIA ==================== */
const N = 3, VIDRO = 16; // fileiras da parede norte e da frente de vidro das salas

function conselho(m, R) {
    const r = R.conselho, couro = { estilo: "exec", cor: "#4A2E24" };
    tapete(m, 23.6, 6.7, 11.8, 6.6, "nobre");
    m.por("sl-mesa-conselho", 25, 9);
    for (let x = 26; x <= 31; x++) { m.por("sl-cadeira-frente", x, 8, { v: couro }); m.por("sl-cadeira-costas", x, 11, { v: couro }); }
    m.por("sl-cadeira-dir", 24, 9, { dy: 14, v: couro }); m.por("sl-cadeira-esq", 33, 9, { dy: 14, v: couro });
    m.por("sl-aparador", 24, 5, { v: { tipo: "cafe" } }); m.por("sl-aparador", 32, 5, { v: { tipo: "livros" } });
    m.por("vaso-costela", 23, 5); m.por("vaso-palmeira", 35, 5); m.por("vaso-planta", 23, 14); m.por("vaso-planta", 35, 14);
    m.pendurar(N, { x: 23.15, peca: "sl-arte", tipo: "diploma", w: 20, h: 24, y: 10 }); m.pendurar(N, { x: 23.95, peca: "sl-arte", tipo: "diploma", w: 20, h: 24, y: 16 });
    m.pendurar(N, { x: 26.97, peca: "sl-tv", w: 64, tipo: "slide" });
    m.pendurar(N, { x: 31.3, peca: "sl-brasao-placa", lado: 26 });
    m.pendurar(N, { x: 35.2, peca: "sl-relogio" });
    m.pendurar(VIDRO, { x: 25.9, peca: "letreiro", texto: "CONSELHO" });
    m.area({ tipo: "reuniao", nome: r.nome, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, lotacao: 14, descricao: "Sala do Conselho: mesa para 14, vídeo e café. O áudio fica dentro da sala e ela pode ser trancada." });
    m.entrada("conselho", [[28, 14], [29, 14], [30, 14]]);
}
function hipocrates(m, R) {
    const r = R.hipocrates, tec = { estilo: "sala", cor: "#3C4250" };
    tapete(m, 38.6, 6.9, 6.8, 6.2, "cinza");
    m.por("sl-mesa-oval", 40, 9);
    [[40, 5], [41, 16], [42, 27]].forEach(([x, dx]) => { m.por("sl-cadeira-frente", x, 8, { dx, v: tec }); m.por("sl-cadeira-costas", x, 11, { dx, v: tec }); });
    m.por("sl-cadeira-dir", 39, 9, { dy: 14, v: tec }); m.por("sl-cadeira-esq", 44, 9, { dy: 14, v: tec });
    m.por("vaso-palmeira", 37, 5); m.por("vaso-costela", 46, 5);
    m.por("sl-poltrona", 44, 13, { v: { cor: "#2F6E6C" } }); m.por("sl-mesinha", 45, 13, { v: { em: "planta" } }); m.por("sl-poltrona", 46, 13, { v: { cor: "#2F6E6C" } });
    m.por("sl-flipchart", 38, 12); m.por("sl-cabideiro", 37, 14);
    m.pendurar(N, { x: 40.72, peca: "sl-tv", w: 80, h: 36, tipo: "video" });
    m.pendurar(N, { x: 37.25, peca: "sl-arte", tipo: "ecg", w: 30, h: 22, y: 12 });
    m.pendurar(N, { x: 45.75, peca: "sl-relogio" });
    m.pendurar(VIDRO, { x: 38.5, peca: "letreiro", texto: "HIPÓCRATES" });
    m.area({ tipo: "reuniao", nome: r.nome, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, lotacao: 10, descricao: "Sala Hipócrates: mesa oval para 8 e TV de videochamada. O áudio fica dentro da sala." });
    m.entrada("hipocrates", [[41, 14], [42, 14]]);
}
function galeno(m, R) {
    const r = R.galeno, azul = { estilo: "sala", cor: "#2F5674" };
    tapete(m, 49.3, 6.9, 6.4, 6.2, "areia");
    m.por("sl-mesa-ret", 50, 9);
    const lugares = [[50, 4], [51, 12], [52, 20], [53, 28]];
    lugares.forEach(([x, dx]) => { m.por("sl-cadeira-frente", x, 8, { dx, v: azul }); m.por("sl-cadeira-costas", x, 11, { dx, v: azul }); });
    m.por("sl-tv-carrinho", 56, 9);
    m.por("vaso-planta", 48, 5); m.por("vaso-costela", 57, 5);
    m.por("sl-aparador", 48, 14, { v: { tipo: "agua", cor: "#C9B48C" } }); m.por("sl-cabideiro", 57, 14); m.por("sl-flipchart", 48, 10);
    m.pendurar(N, { x: 51.53, peca: "sl-quadro-branco", w: 92 });
    m.pendurar(N, { x: 48.2, peca: "sl-arte", tipo: "anatomia", w: 22, h: 30, y: 9 });
    m.pendurar(N, { x: 56.75, peca: "sl-arte", tipo: "abstrato", w: 22, h: 26, y: 11 });
    m.pendurar(VIDRO, { x: 50.25, peca: "letreiro", texto: "GALENO" });
    // uma reunião acontecendo
    lugares.forEach(([x, dx], k) => { m.pessoa(x + dx / 32, 8, 0); if (k !== 2) m.pessoa(x + dx / 32, 11, 3); });
    m.pessoa(52.6, 6.3, 0, "imperio-medica-jaleco");
    m.area({ tipo: "reuniao", nome: r.nome, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, lotacao: 10, descricao: "Sala Galeno: mesa para 8, quadro branco e câmera de videoconferência. O áudio fica dentro da sala." });
    m.entrada("galeno", [[52, 14], [53, 14]]);
}

function biblioteca(m, R) {
    const r = R.biblioteca, mad = { estilo: "madeira", cor: "#7A2E36" };
    tapete(m, 63.2, 10.6, 5.6, 4.2, "persa");
    [59, 63, 67, 71].forEach((x, k) => m.por("bib-estante", x, 5, { v: { s: k + 1 } }));
    m.por("bib-banco-janela", 61, 5); m.por("bib-banco-janela", 69, 5, { v: { cor: "#7A2E36" } });
    m.por("bib-torso", 65, 5); m.por("bib-globo", 66, 5);
    m.por("bib-escada", 60, 6, { dx: 6 });
    // as estantes do meio, formando corredores
    [60, 62, 68, 70].forEach((x, k) => m.por("bib-estante", x, 9, { v: { s: k + 5 } }));
    // mesas de estudo
    for (const x0 of [60, 69]) {
        m.por("bib-mesa-estudo", x0, 12);
        for (const dx of [0, 2]) { m.por("sl-cadeira-frente", x0 + dx, 11, { v: mad }); m.por("sl-cadeira-costas", x0 + dx, 13, { v: mad }); }
    }
    // o canto de leitura, no meio
    m.por("sl-poltrona", 64, 12, { v: { cor: "#6A2A26" } }); m.por("sl-poltrona", 67, 12, { v: { cor: "#6A2A26" } });
    m.por("sl-mesinha", 65, 12, { dx: 16, v: { em: "revistas" } }); m.por("bib-abajur", 63, 11, { dx: 10, dy: 6 }); m.por("bib-abajur", 68, 11, { dx: -10, dy: 6 });
    m.luz({ tipo: "poca", x: 64.3 * T, y: 12.6 * T, rx: 50, ry: 34, forca: .2, cor: [255, 214, 140] }); m.luz({ tipo: "poca", x: 67.7 * T, y: 12.6 * T, rx: 50, ry: 34, forca: .2, cor: [255, 214, 140] });
    m.por("bib-esqueleto", 72, 7); m.por("bib-carrinho", 59, 8); m.por("vaso-costela", 59, 15); m.por("vaso-planta", 72, 15);
    m.pendurar(VIDRO, { x: 62.5, peca: "letreiro", texto: "BIBLIOTECA" }); m.pendurar(VIDRO, { x: 67.25, peca: "letreiro", texto: "SILÊNCIO", cor: "#C3C7CC" });
    m.pessoa(64, 12, 0, "imperio-medico-jaleco-2"); m.pessoa(62, 11, 0, "imperio-cirurgia-verde"); m.pessoa(69, 13, 3, "imperio-medica-jaleco-2"); m.pessoa(68.5, 6.4, 3, "imperio-dev");
    m.area({ tipo: "silencio", nome: r.nome, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, descricao: "Biblioteca: zona de silêncio. Aqui a conversa por proximidade não abre.", dica: "Zona de silêncio: aqui o áudio não abre. Bom lugar para focar." });
    m.entrada("biblioteca", [[65, 14], [66, 14]]);
}
function estudio(m, R) {
    const r = R.estudio;
    // os cabos pelo chão
    m.decalque(t => {
        const cabo = (pts, cor) => { for (let k = 0; k < pts.length - 1; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], n = Math.hypot(bx - ax, by - ay) * T; for (let q = 0; q <= n; q++) { const u = q / n, x = (ax + (bx - ax) * u) * T + Math.sin(q / 9 + k) * 3, y = (ay + (by - ay) * u) * T + Math.cos(q / 7 + k * 2) * 2; t.ponto(x, y, cor); t.escurecer(x + 1, y + 1, .35); } } };
        cabo([[74.6, 13.4], [75.2, 11], [76.9, 9.9]], C("#1B1B1F")); cabo([[74.8, 13.2], [74.5, 9], [74.6, 7.9]], C("#1B1B1F")); cabo([[76.9, 9.9], [79.3, 9.2], [79.6, 7.9]], C("#D8AE4E")); cabo([[79.4, 11.9], [80.4, 12.6], [81.2, 13.8]], C("#8A2E36"));
    }, -4);
    m.por("est-fundo", 75, 5);
    m.por("est-softbox", 74, 7, { v: { lado: "d" } }); m.por("est-softbox", 79, 7);
    m.por("est-camera", 76, 9, { dx: 16 }); m.por("est-ringlight", 78, 9, { dx: 4 });
    m.luz({ tipo: "poca", x: 77 * T, y: 6.6 * T, rx: 64, ry: 26, forca: .22, cor: [255, 250, 230] });
    // o podcast
    tapete(m, 80.4, 6.8, 4.3, 4.4, "cinza");
    m.por("est-mesa-podcast", 81, 8);
    const tec = { estilo: "sala", cor: "#8A2E36" };
    [[81, 10], [82, 22]].forEach(([x, dx]) => { m.por("sl-cadeira-frente", x, 7, { dx, v: tec }); m.por("sl-cadeira-costas", x, 10, { dx, v: tec }); });
    m.por("est-camera", 79, 11);
    // a ilha de edição
    m.por("est-ilha", 81, 13); m.por("sl-cadeira-costas", 82, 14, { v: { estilo: "exec", cor: "#26262B" } });
    m.por("est-case", 74, 13); m.por("est-case", 74, 14, { dx: 2 }); m.por("est-case", 75, 14, { dx: 6, dy: 2 }); m.por("vaso-costela", 84, 5); m.por("est-banqueta", 77, 13);
    m.pendurar(N, { x: 74.03, peca: "sl-acustico", n: 2, lin: 3, y: 6 });
    m.pendurar(N, { x: 79.1, peca: "sl-no-ar", y: 12 });
    m.pendurar(N, { x: 82.42, peca: "sl-acustico", n: 5, lin: 3, y: 6, cores: ["#34363C", "#34363C", "#8A2E36", "#34363C", "#D8AE4E", "#34363C", "#34363C"] });
    m.pendurar(VIDRO, { x: 76.05, peca: "letreiro", texto: "ESTÚDIO" });
    m.pessoa(76.5, 6.2, 0, "imperio-medica-jaleco"); m.pessoa(76.5, 10, 3, "imperio-marketing");
    m.pessoa(81 + 10 / 32, 7, 0, "imperio-medico-jaleco"); m.pessoa(82 + 22 / 32, 7, 0, "imperio-diretora"); m.pessoa(81 + 10 / 32, 10, 3, "imperio-camiseta"); m.pessoa(82, 14, 3, "imperio-dev-2");
    m.area({ tipo: "reuniao", nome: r.nome, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, lotacao: 8, descricao: "Estúdio: gravação de aulas e podcast. O áudio fica dentro da sala e ela pode ser trancada durante a gravação." });
    m.entrada("estudio", [[78, 14], [79, 14]]);
}
function bemEstar(m, R) {
    const r = R.bemEstar;
    tapete(m, 86.5, 10.5, 4.3, 2.9, "areia");
    m.por("bem-massagem", 86, 6); m.por("sl-mesinha", 87, 6, { v: { em: "planta" } }); m.por("bem-massagem", 88, 6, { v: { cor: "#4A3A30" } });
    m.por("bem-capsula", 93, 5, { dy: 6 }); m.por("bem-bambu", 92, 5, { dx: -4, dy: 4 });
    m.por("bem-biombo", 92, 9); m.por("bem-maca", 93, 11); m.por("bem-aroma", 95, 9); m.por("bem-bambu", 95, 13);
    m.por("bem-ioga", 87, 11, { dx: -6 }); m.por("bem-ioga", 88, 11, { dx: 6, v: { cor: "#3F9AA8" } }); m.por("bem-ioga", 90, 11, { dx: -14, v: { cor: "#D87A5A" } });
    m.por("bem-bola", 86, 9, { v: { cor: "#3F9AA8" } }); m.por("bem-bola", 91, 8, { v: { cor: "#D8AE4E" }, dx: 8 });
    m.por("bem-zafu", 87, 14); m.por("bem-zafu", 88, 14, { dx: 6, v: { cor: "#27365A" } }); m.por("bem-pesos", 93, 15, { dy: -4 });
    m.por("vaso-costela", 86, 15); m.por("vaso-planta", 95, 15); m.por("vaso-palmeira", 91, 5, { dx: -14 });
    m.pendurar(N, { x: 89.95, peca: "sl-espaldar", w: 54 });
    m.pendurar(N, { x: 86.3, peca: "sl-arte", tipo: "paisagem", w: 38, h: 24, y: 12 }); m.pendurar(N, { x: 94.05, peca: "sl-arte", tipo: "paisagem", w: 26, h: 24, y: 12, moldura: "#C39A66" });
    m.pendurar(VIDRO, { x: 87.7, peca: "letreiro", texto: "BEM-ESTAR" });
    m.pessoa(88, 6.7, 0, "imperio-cirurgia-azul"); m.pessoa(86.8, 11.4, 0, "imperio-cs"); m.pessoa(88, 13.9, 0, "imperio-financeiro");
    m.area({ tipo: "bolha", nome: r.nome, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, descricao: "Bem-estar: massagem, soneca e alongamento. Quem está aqui dentro conversa entre si." });
    m.entrada("bem-estar", [[90, 14], [91, 14]]);
}
function auditorio(m, R) {
    const PAREDE = 45; // a parede de tijolo do salão: a frente dela é o fundo do palco
    m.chao(6, 47, 21, 50, "palco");
    m.por("aud-palco-borda", 6, 51);
    m.pendurar(PAREDE, { x: 9.62, peca: "sl-telao", w: 280 });
    m.pendurar(PAREDE, { x: 8.2, peca: "sl-cortina", w: 42, lado: "e" }); m.pendurar(PAREDE, { x: 18.5, peca: "sl-cortina", w: 42, lado: "d" });
    m.pendurar(PAREDE, { x: 4.5, peca: "sl-arte", tipo: "abstrato", w: 26, h: 30 });
    m.por("aud-refletor", 6, 47); m.por("aud-refletor", 19, 47);
    m.por("aud-banner", 4, 51, { dx: 6 }); m.por("aud-banner", 24, 51, { dx: -6 });
    m.por("aud-caixa-som", 6, 50); m.por("aud-caixa-som", 21, 50);
    m.por("aud-pulpito", 10, 49); m.por("aud-retorno", 13, 50); m.por("aud-retorno", 16, 50);
    m.luz({ tipo: "poca", x: 14 * T, y: 49 * T, rx: 230, ry: 56, forca: .22, cor: [255, 236, 190] });
    m.luz({ tipo: "poca", x: 10.5 * T, y: 48.6 * T, rx: 60, ry: 40, forca: .2, cor: [255, 250, 230] });
    // a plateia: 7 fileiras de 14, com corredor no meio
    const cols = [6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 20, 21];
    for (let y = 53; y <= 59; y++) for (const x of cols) m.por("aud-poltrona", x, y);
    // as luzes de balizamento dos corredores
    m.decalque(t => { for (let y = 52; y <= 60; y++) for (const x of [13, 15]) { const px = x * T + (x === 13 ? 1 : -3), py = y * T + 14; t.ret(px, py, 2, 3, C("#F3D98A")); for (let k = 1; k < 4; k++) { t.clarear(px + (x === 13 ? 1 + k : -k), py + 1, [255, 220, 140], .3 - k * .07); } } }, -3);
    m.por("aud-mesa-som", 11, 62); m.por("sl-cadeira-costas", 13, 63, { v: { estilo: "exec", cor: "#26262B" } });
    m.por("vaso-palmeira", 4, 47); m.por("vaso-palmeira", 24, 47); m.por("vaso-planta", 4, 63); m.por("vaso-planta", 24, 63); m.por("lixeira", 24, 62, { dy: -6 });
    // uma palestra acontecendo
    m.pessoa(10, 48.1, 0, "imperio-diretor");
    const sent = sorteio(77);
    for (let y = 53; y <= 59; y++) for (const x of cols) if (sent() < (y < 56 ? .62 : .38)) m.pessoa(x, y, 3);
    m.pessoa(13, 63, 3, "imperio-dev");
    m.area({ tipo: "palco", grupo: "auditorio", nome: "Palco do Auditório", x0: 6, y0: 47, x1: 21, y1: 50, descricao: "Quem sobe no palco é ouvido e visto pelo auditório inteiro." });
    m.area({ tipo: "plateia", grupo: "auditorio", nome: "Plateia do Auditório", x0: 4, y0: 51, x1: 24, y1: 63, descricao: "A plateia ouve o palco. Dá para levantar a mão e usar o chat." });
    m.entrada("auditorio", [[22, 48], [23, 48], [22, 49], [23, 49]]);
    void R;
}
function recepcao(m, R) {
    m.decalque(t => medalhao(t, Math.round(50.5 * T), Math.round(41.2 * T), 56), -6);
    m.por("rec-balcao", 47, 36);
    m.por("rec-totem", 46, 36, { dx: -4 }); m.por("rec-totem", 54, 36, { dx: 4 });
    m.por("rec-fila", 48, 38, { dx: -8 }); m.por("rec-fila", 52, 38, { dx: 8 });
    // a espera, a oeste
    tapete(m, 42.4, 39.7, 4.2, 4.7, "verde");
    m.por("rec-sofa", 43, 40, { v: { cor: "#B8804A" } }); m.por("rec-mesa-centro", 43, 42, { dx: 16, dy: -8 });
    m.por("sl-poltrona-costas", 43, 43, { v: { cor: "#2F5A4A" } }); m.por("sl-poltrona-costas", 45, 43, { v: { cor: "#2F5A4A" } });
    m.por("rec-vaso-alto", 42, 39, { v: { tipo: "pampas" } }); m.por("rec-vaso-alto", 46, 39, { v: { tipo: "orquidea" } });
    // o hall da fama, a leste
    tapete(m, 54.6, 40.6, 4, 3.6, "persa");
    ["taca", "emblema", "estrela", "medalha"].forEach((tipo, k) => m.por("rec-trofeu", 55 + k, 40, { v: { tipo }, dx: -8 + k * 0 }));
    m.por("rec-placa", 54, 42, { dx: 2 }); m.por("rec-banco", 56, 43, { dx: -8 });
    m.luz({ tipo: "poca", x: 56.5 * T, y: 40.6 * T, rx: 76, ry: 30, forca: .16, cor: [255, 230, 170] });
    m.por("rec-vaso-alto", 47, 44, { v: { tipo: "orquidea" }, dy: -4 }); m.por("rec-vaso-alto", 53, 44, { v: { tipo: "orquidea" }, dy: -4 });
    m.por("rec-vaso-alto", 58, 44, { v: { tipo: "pampas" }, dy: -4 }); m.por("vaso-costela", 42, 44, { dy: -4 });
    m.pessoa(50, 36, 0, "imperio-cs"); m.pessoa(50.6, 38.3, 3, "imperio-medica-jaleco"); m.pessoa(44, 40, 0, "imperio-comercial"); m.pessoa(45, 43, 3, "imperio-medico-jaleco"); m.pessoa(56.3, 41.6, 3, "heroi-guardiao-imperio");
    m.area({ tipo: "ponto", nome: "Balcão da Recepção", x0: 47, y0: 35, x1: 53, y1: 38, descricao: "Balcão da recepção: o primeiro lugar de quem chega à Sede.", dica: "Recepção da Sede. Chegue perto de quem está no balcão para conversar." });
    m.area({ tipo: "bolha", nome: "Sala de espera", x0: 42, y0: 40, x1: 46, y1: 44, descricao: "Sofás da recepção: uma roda de conversa para quem está esperando." });
    m.area({ tipo: "ponto", nome: "Hall da Fama", x0: 54, y0: 40, x1: 58, y1: 44, descricao: "Hall da Fama da Império Médico: troféus e conquistas da casa.", dica: "Hall da Fama: as conquistas da Império Médico." });
    m.entrada("recepcao", [[49, 42], [50, 42], [51, 42]]);
    void R;
}

export function mobiliar(m, R) {
    conselho(m, R); hipocrates(m, R); galeno(m, R); biblioteca(m, R); estudio(m, R); bemEstar(m, R); auditorio(m, R); recepcao(m, R);
}
