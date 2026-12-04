// PACOTE ESCRITÓRIO: postos de trabalho, apoio (armários, impressão, quadros) e a mobília do
// salão aberto (oeste e leste), da Diretoria e da alameda.
//
// As MESAS são para a pessoa ESCOLHER: ilha, janela, baia, em L, de pé, de diretor. Mesa e cadeira
// são peças separadas, e toda mesa nasce LIMPA (monitor apagado, tampo vazio): quem toma a mesa
// para si é que a decora. Dois sentidos:
//   "s"  mesa em cima, cadeira embaixo: vemos as costas de quem senta e a tela de frente
//   "n"  cadeira em cima, mesa embaixo: vemos a pessoa de frente e a traseira do monitor

import { movel, enfeite } from "../mundo.mjs";
import { T, rampa, P, caixa3, painel, esfera, cilindro, madeira, vidro, telaAcesa, folhagem, emblema, alturaDoEmblema, h2, pontilhar, mistura } from "../arte.mjs";
import { hex, escrever, larguraDoTexto } from "../desenho.mjs";

/* cada bairro do salão tem a sua cor: carpete, biombo, cadeira, totem */
export const BAIRROS = {
    tecnologia: { nome: "TECNOLOGIA", cor: "#3E5A7A", luz: "#7FB7E6", cadeira: "#34506E", tela: "codigo" },
    financeiro: { nome: "FINANCEIRO", cor: "#3F6B52", luz: "#9BD3A6", cadeira: "#34604A", tela: "planilha" },
    comercial: { nome: "COMERCIAL", cor: "#8C5236", luz: "#F3B07A", cadeira: "#7A4530", tela: "grafico" },
    cs: { nome: "CS", cor: "#2F6F6D", luz: "#8EE0D6", cadeira: "#2A6260", tela: "video" },
    marketing: { nome: "MARKETING", cor: "#614682", luz: "#D6A6F2", cadeira: "#563E74", tela: "design" },
    diretoria: { nome: "DIRETORIA", cor: "#6B2F36", luz: "#F3D98A", cadeira: "#4A2026", tela: "slide" }
};
const TAMPO = "#ECE6DA", METAL = "#8E9299", ESCURO = "#3A3C41";
const A = (c, a) => [c[0], c[1], c[2], a];
const SOMBRA = [30, 20, 40, 80];

/* ==================== pedaços reutilizados ==================== */
/** Tampo visto de cima, com a espessura aparecendo na beira de baixo. */
function tampo(t, x, y, w, prof, cor, esp = 3, fita = P.carvalho) {
    const r = rampa(cor), claro = paraHexClaro(cor);
    t.ret(x, y, w, prof, r[4]);
    t.ret(x, y, w, 1, r[5]); t.ret(x, y + 1, 1, prof - 1, r[5]); t.ret(x + w - 1, y + 1, 1, prof - 1, r[3]);
    t.ret(x + 1, y + prof - 2, w - 2, 1, r[3]);                                              // o tampo escurece perto da beira
    for (let i = 5; i < w - 5; i++) if (h2(i, w, 501) < .1) t.ponto(x + i, y + 2 + (i * 7) % Math.max(1, prof - 5), r[5]);   // brilho do laminado
    if (esp) { const f = rampa(claro ? fita : cor); t.ret(x, y + prof, w, esp, f[claro ? 3 : 2]); t.ret(x, y + prof, w, 1, f[claro ? 5 : 3]); t.ret(x, y + prof + esp - 1, w, 1, f[1]); }
}
const paraHexClaro = cor => { const c = hex(cor); return c[0] + c[1] + c[2] > 600; };
/** Pé de aço com sapata. */
function pe(t, x, y, h, larg = 3) {
    const a = rampa(METAL);
    t.ret(x, y, larg, h, a[2]); t.ret(x, y, 1, h, a[4]); t.ret(x + larg - 1, y, 1, h, a[1]);
    t.ret(x - 1, y + h - 1, larg + 2, 1, a[0]);
}
function monitorFrente(t, cx, baseY, w, h, tipo = "apagada", s = 0) {
    const a = rampa(ESCURO), X = cx - (w >> 1), Y = baseY - 4 - h;
    t.ret(cx - 5, baseY - 1, 10, 2, a[2]); t.ret(cx - 5, baseY - 1, 10, 1, a[4]);
    t.ret(cx - 1, baseY - 5, 3, 4, a[1]); t.ret(cx - 1, baseY - 5, 1, 4, a[3]);
    telaAcesa(t, X, Y, w, h, tipo, s);
    t.ret(X, Y + h, w, 1, a[2]); t.ponto(cx, Y + h, hex(tipo === "apagada" ? "#6A6F76" : P.led));
    return [X, Y];
}
function monitorCostas(t, cx, baseY, w, h) {
    const a = rampa("#33353A"), X = cx - (w >> 1), Y = baseY - 3 - h;
    t.ret(X, Y, w, h, a[3]); t.ret(X, Y, w, 1, a[5]); t.ret(X, Y + 1, 1, h - 1, a[4]); t.ret(X + w - 1, Y + 1, 1, h - 1, a[1]); t.ret(X, Y + h - 1, w, 1, a[1]);
    t.ret(X + 3, Y + 3, w - 6, h - 6, a[2]); t.ret(X + 3, Y + 3, w - 6, 1, a[1]);
    for (let i = 5; i < w - 5; i += 2) t.ponto(X + i, Y + h - 4, a[0]);                       // saída de ar
    t.ret(cx - 1, Y + (h >> 1) - 1, 2, 2, hex(P.ouro));                                       // a marca
    t.ret(cx - 2, baseY - 3, 4, 3, a[1]); t.ret(cx - 6, baseY, 12, 2, a[2]); t.ret(cx - 6, baseY, 12, 1, a[4]);
    t.ponto(X + w - 3, Y + h - 2, hex("#C24A3F"));
}
function teclado(t, x, y, w = 16, rgb = false) {
    const r = rampa(rgb ? "#2B2D31" : "#B5B2AC"), tecla = rgb ? null : rampa("#F2F0EA");
    t.ret(x, y, w, 5, r[2]); t.ret(x, y, w, 1, r[4]); t.ret(x, y + 4, w, 1, r[0]);
    for (let i = 1; i < w - 1; i += 2) {
        t.ponto(x + i, y + 1, rgb ? hex(["#F36FA8", "#7FD0F5", "#7BE38B", "#F3D98A"][(i >> 1) % 4]) : tecla[4]);
        t.ponto(x + i + 1, y + 2, rgb ? hex(["#7FD0F5", "#7BE38B", "#F3D98A", "#F36FA8"][(i >> 1) % 4]) : tecla[4]);
    }
    t.ret(x + 4, y + 3, w - 8, 1, rgb ? r[5] : tecla[4]);
}
function mouse(t, x, y) { const r = rampa("#8A8780"); t.ret(x, y, 3, 5, r[3]); t.ret(x, y, 3, 1, r[5]); t.ponto(x + 1, y + 1, r[1]); t.ret(x, y + 4, 3, 1, r[1]); }
/** Biombo de feltro entre duas mesas que se olham, com dois bilhetes espetados. */
function biombo(t, x, y, w, h, cor, s = 0) {
    const r = rampa(cor), a = rampa(METAL);
    t.ret(x, y, w, h, r[3]); pontilhar(t, x, y + 1, w, h - 1, r[2], .2, 510); pontilhar(t, x, y + 1, w, h - 1, r[4], .1, 511);
    t.ret(x, y, w, 2, a[4]); t.ret(x, y + 1, w, 1, a[2]); t.ret(x, y + h - 1, w, 1, r[1]);
    t.ret(x, y, 1, h, a[4]); t.ret(x + w - 1, y, 1, h, a[1]);
    const notas = [["#F4D35E", 6], ["#F29BB0", w - 13], ["#9ED8EA", w >> 1]];
    for (let k = 0; k < 2; k++) { const [c, dx] = notas[(s + k) % 3]; t.ret(x + dx, y + 4, 5, 5, hex(c)); t.ret(x + dx, y + 8, 5, 1, mistura(c, "#000000", .25)); t.ponto(x + dx + 2, y + 4, hex(P.vermelho)); }
}
/** Estrela de 5 pés com rodízios, vista de cima e de frente. */
function estrela(t, cx, y) {
    const a = rampa("#4A4C52"), m = rampa(METAL);
    t.ret(cx - 1, y - 4, 2, 5, m[2]); t.ret(cx - 1, y - 4, 1, 5, m[4]);
    for (const [dx, dy] of [[-9, 2], [9, 2], [-5, 5], [5, 5], [0, 6]]) {
        t.linha(cx, y, cx + dx, y + dy, a[3]); t.linha(cx, y + 1, cx + dx, y + dy + 1, a[1]);
        t.ret(cx + dx - 1, y + dy + 1, 3, 2, a[0]); t.ponto(cx + dx - 1, y + dy + 1, a[3]);
    }
    t.ret(cx - 2, y - 1, 4, 3, a[3]); t.ret(cx - 2, y - 1, 4, 1, a[5]);
}
/** Almofada de assento (elipse com volume). */
function assento(t, cx, cy, rx, ry, cor) {
    const r = rampa(cor);
    t.elipse(cx, cy + 2, rx, ry, r[1]); t.elipse(cx, cy, rx, ry, r[3]); t.elipse(cx - 1, cy - 1, rx - 2, ry - 2, r[4]);
    t.linha(cx - rx + 3, cy + 1, cx + rx - 3, cy + 1, r[2]);
}
/** Encosto de tela (mesh) de cadeira ergonômica. `frente`: vemos o lado em que a pessoa encosta. */
function encosto(t, x, y, w, h, cor, deFrente) {
    const r = rampa(cor), q = rampa("#2A2B2F");
    t.ret(x + 1, y, w - 2, h, q[2]); t.ret(x, y + 1, w, h - 2, q[2]);
    t.ret(x + 2, y + 1, w - 4, h - 2, r[deFrente ? 3 : 2]);
    for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) if ((i + j) & 1) t.ponto(x + i, y + j, r[deFrente ? 4 : 3]);
    t.ret(x + 2, y + 1, w - 4, 1, r[5]); t.ret(x + 2, y + h - 2, w - 4, 1, r[1]);
    if (deFrente) t.ret(x + 3, y + h - 5, w - 6, 2, r[2]);                                   // apoio lombar
    else { t.ret(x + (w >> 1) - 1, y + 2, 2, h - 3, q[3]); t.ret(x + 3, y + h - 6, w - 6, 2, q[3]); } // espinha da cadeira
}
function bracos(t, x, y, w) { const q = rampa("#2A2B2F"); for (const bx of [x - 2, x + w - 1]) { t.ret(bx, y, 3, 6, q[3]); t.ret(bx, y, 3, 1, q[5]); t.ret(bx + 1, y + 6, 1, 3, q[1]); } }
/** Jardineira comprida: caixa de concreto escuro com filete dourado e folhagem variada. */
function floreira(t, x, y, w, s = 0) {
    const c = rampa("#4A4541"), ouro = rampa(P.ouro);
    caixa3(t, x, y + 8, w, 5, 17, "#4A4541");
    t.ret(x + 2, y + 9, w - 4, 3, rampa("#4A3324")[2]);
    t.ret(x, y + 17, w, 1, ouro[3]); t.ret(x, y + 29, w, 1, c[0]);
    const tipos = [P.folha, "#3E8A52", P.folhaClara, "#4C9A56", P.musgo];
    for (let i = 8, k = 0; i < w - 5; i += 11, k++) {
        const alto = h2(k, s, 520) < .35;
        folhagem(t, x + i, y + (alto ? -2 : 3), alto ? 9 : 8, tipos[(k + s) % tipos.length], k + s * 5);
        if (h2(k, s, 521) < .3) for (const [dx, dy] of [[-3, -2], [2, -4], [4, 1]]) t.ret(x + i + dx, y + (alto ? -4 : 1) + dy, 2, 2, hex([P.flor, P.florAmarela, "#F7F2E4"][(k + s) % 3]));
    }
}

/* ==================== POSTOS DE TRABALHO ==================== */
/* mesa "s": o.tampo cor do tampo, o.tela tipo de tela ("apagada"), o.duplo dois monitores,
   o.biombo cor do feltro (só nas ilhas), o.rgb teclado colorido, o.s semente */
movel("esc-mesa-s", { w: 2, h: 1, alt: 22, margem: 6 }, (t, x, y, o) => {
    t.ret(x + 4, y + 26, 56, 5, SOMBRA);
    pe(t, x + 3, y + 25, 6); pe(t, x + 58, y + 25, 6);
    if (o.biombo) biombo(t, x + 1, y - 10, 62, 15, o.biombo, o.s ?? 0);
    tampo(t, x + 1, y + 4, 62, 19, o.tampo ?? TAMPO);
    t.ret(x + 30, y + 6, 4, 2, rampa(ESCURO)[2]);                                             // passa-cabo
    if (o.duplo) { monitorFrente(t, x + 22, y + 11, 18, 14, o.tela, (o.s ?? 0) + 1); monitorFrente(t, x + 42, y + 11, 18, 14, o.tela === "apagada" || !o.tela ? "apagada" : "video", (o.s ?? 0) + 2); }
    else monitorFrente(t, x + 32, y + 11, 22, 15, o.tela, o.s ?? 0);
    teclado(t, x + 24, y + 15, 16, o.rgb); mouse(t, x + 43, y + 16);
});
/* mesa "n": vemos a saia da mesa, o gabinete embaixo e a traseira do monitor */
movel("esc-mesa-n", { w: 2, h: 1, alt: 12, margem: 6 }, (t, x, y, o) => {
    const f = rampa(o.saia ?? "#C9C2B4"), e = rampa(ESCURO);
    t.ret(x + 4, y + 12, 56, 19, SOMBRA);
    pe(t, x + 2, y + 12, 19); pe(t, x + 59, y + 12, 19);
    t.ret(x + 6, y + 13, 37, 13, f[2]); t.ret(x + 6, y + 13, 37, 1, f[0]); t.ret(x + 6, y + 25, 37, 1, f[1]);       // saia perfurada
    for (let j = 16; j < 24; j += 2) for (let i = 8; i < 42; i += 2) t.ponto(x + i + ((j >> 1) & 1), y + j, f[1]);
    t.ret(x + 46, y + 13, 10, 17, e[2]); t.ret(x + 46, y + 13, 1, 17, e[4]); t.ret(x + 55, y + 13, 1, 17, e[0]);   // gabinete
    t.ret(x + 48, y + 16, 6, 1, e[0]); t.ret(x + 48, y + 18, 6, 1, e[0]); t.ponto(x + 53, y + 22, hex(o.tela && o.tela !== "apagada" ? P.led : "#6A6F76")); t.ret(x + 48, y + 25, 6, 3, e[1]);
    t.linha(x + 32, y + 12, x + 35, y + 20, e[0]); t.linha(x + 35, y + 20, x + 46, y + 22, e[0]);                  // cabo
    tampo(t, x + 1, y - 6, 62, 16, o.tampo ?? TAMPO);
    teclado(t, x + 21, y - 4, 22, o.rgb); mouse(t, x + 47, y - 3);
    monitorCostas(t, x + 32, y + 7, 24, 14);
});
/* cadeira ergonômica. "s": a pessoa fica de costas para nós, o encosto e os pés passam por cima dela */
movel("esc-cadeira-s", { w: 1, h: 1, mascara: ".", margem: 6, sombra: { teto: 14 } }, (t, x, y, o) => {
    assento(t, x + 16, y + 17, 9, 6, o.cor ?? ESCURO);
}, (t, x, y, o) => {
    estrela(t, x + 16, y + 25);
    encosto(t, x + 8, y + 9, 16, 15, o.cor ?? ESCURO, false);
    bracos(t, x + 7, y + 15, 18);
});
movel("esc-cadeira-n", { w: 1, h: 1, mascara: ".", margem: 6, sombra: { teto: 14 } }, (t, x, y, o) => {
    estrela(t, x + 16, y + 25);
    encosto(t, x + 8, y + 1, 16, 15, o.cor ?? ESCURO, true);
    assento(t, x + 16, y + 19, 9, 5, o.cor ?? ESCURO);
    bracos(t, x + 7, y + 13, 18);
});

/* mesa em L "s": o retorno desce pela direita, com notebook e gaveteiro embaixo */
movel("esc-mesa-l-s", { w: 3, h: 2, alt: 22, margem: 6, mascara: "xxx..x" }, (t, x, y, o) => {
    const cor = o.tampo ?? TAMPO, r = rampa(cor), a = rampa(METAL);
    t.ret(x + 4, y + 26, 60, 5, SOMBRA); t.ret(x + 68, y + 56, 24, 6, SOMBRA);
    pe(t, x + 3, y + 25, 6); pe(t, x + 68, y + 58, 5); pe(t, x + 91, y + 58, 5);
    // gaveteiro sob o retorno, visto pela ponta
    t.ret(x + 72, y + 53, 18, 9, rampa("#CFC8BA")[2]); t.ret(x + 72, y + 56, 18, 1, rampa("#CFC8BA")[0]); t.ret(x + 79, y + 58, 4, 1, a[4]);
    t.ret(x + 1, y + 4, 94, 19, r[4]); t.ret(x + 66, y + 23, 29, 30, r[4]);
    t.ret(x + 1, y + 4, 94, 1, r[5]); t.ret(x + 1, y + 5, 1, 18, r[5]); t.ret(x + 94, y + 5, 1, 48, r[3]); t.ret(x + 66, y + 23, 1, 30, r[5]);
    t.ret(x + 1, y + 23, 65, 3, r[2]); t.ret(x + 1, y + 23, 65, 1, r[3]); t.ret(x + 1, y + 25, 65, 1, r[1]);
    t.ret(x + 66, y + 53, 29, 3, r[2]); t.ret(x + 66, y + 53, 29, 1, r[3]); t.ret(x + 66, y + 55, 29, 1, r[1]);
    t.ret(x + 30, y + 6, 4, 2, rampa(ESCURO)[2]);
    monitorFrente(t, x + 32, y + 11, 24, 15, o.tela, o.s ?? 0);
    teclado(t, x + 24, y + 15, 16, o.rgb); mouse(t, x + 43, y + 16);
    // notebook aberto no retorno
    const lig = o.tela && o.tela !== "apagada";
    telaAcesa(t, x + 71, y + 27, 19, 11, lig ? "planilha" : "apagada", (o.s ?? 0) + 3);
    t.ret(x + 70, y + 38, 21, 8, a[4]); t.ret(x + 70, y + 38, 21, 1, a[5]); t.ret(x + 70, y + 45, 21, 1, a[1]);
    for (let i = 72; i < 90; i += 2) { t.ponto(x + i, y + 40, a[2]); t.ponto(x + i + 1, y + 42, a[2]); } t.ret(x + 77, y + 43, 7, 2, a[3]);
});

/* mesa de pé (regulável): tampo alto sobre duas colunas, sem cadeira */
function colunas(t, x, y, h) {
    const a = rampa(METAL);
    for (const cx of [x + 8, x + 51]) {
        t.ret(cx, y, 5, h - 3, a[3]); t.ret(cx, y, 1, h - 3, a[5]); t.ret(cx + 4, y, 1, h - 3, a[1]);
        t.ret(cx + 1, y, 3, (h >> 1) - 2, a[4]); t.ret(cx, y + (h >> 1) - 2, 5, 1, a[1]);                  // o tubo de dentro
        t.ret(cx - 4, y + h - 3, 13, 3, a[2]); t.ret(cx - 4, y + h - 3, 13, 1, a[4]); t.ret(cx - 4, y + h, 2, 1, a[0]); t.ret(cx + 7, y + h, 2, 1, a[0]);
    }
    t.ret(x + 13, y + 3, 38, 2, a[1]); t.ret(x + 13, y + 3, 38, 1, a[3]);
}
movel("esc-mesa-pe-s", { w: 2, h: 1, alt: 38, margem: 6 }, (t, x, y, o) => {
    const e = rampa(ESCURO);
    colunas(t, x, y + 2, 27);
    tampo(t, x + 1, y - 16, 62, 16, o.tampo ?? TAMPO);
    t.ret(x + 46, y + 3, 9, 3, e[2]); t.ret(x + 47, y + 4, 3, 1, hex(P.telaLuz)); t.ponto(x + 53, y + 4, hex(P.led));       // o comando de subir e descer
    monitorFrente(t, x + 32, y - 9, 22, 15, o.tela, o.s ?? 0);
    teclado(t, x + 24, y - 6, 16, o.rgb); mouse(t, x + 43, y - 5);
});
movel("esc-mesa-pe-n", { w: 2, h: 1, alt: 34, margem: 6 }, (t, x, y, o) => {
    const a = rampa(METAL);
    colunas(t, x, y, 29);
    tampo(t, x + 1, y - 18, 62, 15, o.tampo ?? TAMPO);
    // notebook visto por trás
    t.ret(x + 23, y - 27, 18, 12, a[3]); t.ret(x + 23, y - 27, 18, 1, a[5]); t.ret(x + 23, y - 26, 1, 11, a[4]); t.ret(x + 40, y - 26, 1, 11, a[1]); t.ret(x + 23, y - 16, 18, 1, a[1]);
    t.ret(x + 31, y - 22, 2, 2, hex(P.ouro)); t.ret(x + 22, y - 15, 20, 2, a[2]);
    t.ret(x + 47, y - 15, 5, 6, hex("#F5F1E8")); t.ret(x + 47, y - 15, 5, 1, hex("#6B4A35"));                               // caneca
});
/* tapete de borracha para quem trabalha de pé */
movel("esc-tapete-pe", { w: 2, h: 1, mascara: "..", rasteiro: true }, (t, x, y) => {
    const r = rampa("#35373C", .7);
    t.ret(x + 7, y + 5, 50, 22, r[2]); t.ret(x + 8, y + 4, 48, 24, r[2]); t.ret(x + 9, y + 6, 46, 20, r[3]);
    for (let j = 8; j < 25; j += 3) for (let i = 11; i < 54; i += 4) t.ret(x + i + ((j / 3) & 1) * 2, y + j, 2, 1, r[4]);
    t.ret(x + 9, y + 25, 46, 1, r[1]);
});
/* banqueta alta */
movel("esc-banqueta", { w: 1, h: 1, mascara: ".", margem: 4, sombra: { teto: 12 } }, (t, x, y, o) => {
    const a = rampa(METAL);
    t.linha(x + 13, y + 14, x + 10, y + 28, a[2]); t.linha(x + 19, y + 14, x + 22, y + 28, a[2]); t.linha(x + 16, y + 14, x + 16, y + 27, a[1]);
    t.ret(x + 11, y + 22, 11, 1, a[4]);
    assento(t, x + 16, y + 11, 7, 4, o.cor ?? P.nogueira);
});

/* baia "s": três painéis de feltro em volta, prateleira com pastas, mesa dentro */
function painelDeBaia(t, x, y, w, h, cor) {
    const r = rampa(cor), a = rampa(METAL);
    t.ret(x, y, w, h, r[3]); pontilhar(t, x + 1, y + 2, w - 2, h - 3, r[2], .22, 530); pontilhar(t, x + 1, y + 2, w - 2, h - 3, r[4], .08, 531);
    t.ret(x, y, w, 2, a[4]); t.ret(x, y + 1, w, 1, a[2]); t.ret(x, y + h - 1, w, 1, a[1]);
    for (let i = 0; i < w; i += 32) t.ret(x + i, y + 2, 1, h - 3, r[1]);
}
function lateralDeBaia(t, x, y, h, cor) {
    const r = rampa(cor), a = rampa(METAL);
    t.ret(x, y, 4, h, r[2]); t.ret(x, y, 1, h, a[4]); t.ret(x + 1, y, 2, h, a[3]); t.ret(x + 3, y, 1, h, r[1]);
    t.ret(x, y + h, 4, 6, r[2]); t.ret(x, y + h, 4, 1, a[2]); t.ret(x, y + h + 5, 4, 1, r[0]);
}
movel("esc-baia-s", { w: 2, h: 2, alt: 28, margem: 6, mascara: "xx.." }, (t, x, y, o) => {
    const cor = o.cor ?? "#6E7480", mad = rampa(P.carvalho);
    lateralDeBaia(t, x, y - 8, 54, cor); lateralDeBaia(t, x + 60, y - 8, 54, cor);
    painelDeBaia(t, x, y - 26, 64, 32, cor);
    t.ret(x + 4, y + 26, 56, 5, SOMBRA);
    // prateleira suspensa com pastas e caixa
    t.ret(x + 6, y - 12, 34, 2, mad[4]); t.ret(x + 6, y - 10, 34, 1, mad[1]);
    const lomb = [P.vermelho, P.azul, P.ouro, P.verde, "#E9E6E0", P.roxo, P.laranja];
    for (let i = 0, px = x + 8; px < x + 30; i++) { const lw = 3 + (i % 2), lh = 8 + ((i + (o.s ?? 0)) % 3); t.ret(px, y - 12 - lh, lw, lh, hex(lomb[(i + (o.s ?? 0)) % lomb.length])); t.ret(px, y - 12 - lh + 2, lw, 1, [255, 255, 255, 120]); px += lw + 1; }
    t.ret(x + 31, y - 18, 8, 6, rampa("#B98A5A")[3]); t.ret(x + 31, y - 18, 8, 1, rampa("#B98A5A")[5]);
    // bilhetes e foto no feltro
    t.ret(x + 45, y - 20, 6, 6, hex("#F4D35E")); t.ret(x + 53, y - 18, 5, 5, hex("#F29BB0")); t.ret(x + 46, y - 12, 9, 7, hex("#F5F1E8")); t.ret(x + 47, y - 11, 7, 4, hex(P.ceu)); t.ret(x + 47, y - 8, 7, 1, hex(P.folha));
    tampo(t, x + 4, y + 6, 56, 17, o.tampo ?? TAMPO);
    monitorFrente(t, x + 32, y + 13, 22, 15, o.tela, o.s ?? 0);
    teclado(t, x + 24, y + 16, 16, o.rgb); mouse(t, x + 43, y + 17);
});
/* baia "n": a pessoa fica atrás do painel; vemos o lado de fora dele e a traseira do monitor */
movel("esc-baia-n", { w: 2, h: 2, alt: 4, margem: 6, mascara: "..xx", corte: 22 }, (t, x, y, o) => {
    const cor = o.cor ?? "#6E7480";
    lateralDeBaia(t, x, y + 2, 54, cor); lateralDeBaia(t, x + 60, y + 2, 54, cor);
    tampo(t, x + 4, y + 23, 56, 13, o.tampo ?? TAMPO, 0);
    teclado(t, x + 21, y + 25, 22, o.rgb);
    monitorCostas(t, x + 32, y + 37, 24, 14);
    painelDeBaia(t, x, y + 35, 64, 27, cor);
    t.ret(x + 8, y + 42, 18, 9, hex("#1B1714")); t.ret(x + 8, y + 42, 18, 1, hex(P.ouroVelho)); t.ret(x + 10, y + 46, 9, 1, hex(P.ouroClaro)); t.ret(x + 10, y + 48, 13, 1, [243, 217, 138, 140]);   // plaquinha com o nome
});

/* ==================== DIRETORIA ==================== */
/* mesa de diretor (sentido "n"): mogno, tampo de couro verde, saia almofadada com o emblema */
movel("esc-mesa-diretor", { w: 3, h: 1, alt: 16, margem: 6 }, (t, x, y, o) => {
    const m = rampa(P.mogno), couro = rampa("#2F5A44"), ouro = rampa(P.ouro);
    caixa3(t, x + 1, y - 8, 94, 19, 19, P.mogno);
    madeira(t, x + 2, y - 7, 92, 17, "#6E4030", { tabua: 6, s: 7, emenda: false });
    t.ret(x + 1, y - 8, 94, 1, m[5]);
    t.ret(x + 26, y - 5, 44, 13, ouro[2]); t.ret(x + 27, y - 4, 42, 11, couro[3]); t.ret(x + 27, y - 4, 42, 1, couro[4]); pontilhar(t, x + 28, y - 3, 40, 9, couro[2], .12, 540);   // o couro
    // saia: três almofadas e o emblema no meio
    for (const [px, pw] of [[4, 28], [34, 28], [64, 28]]) { t.ret(x + px, y + 14, pw, 12, m[1]); t.ret(x + px + 1, y + 15, pw - 2, 10, m[3]); t.ret(x + px + 1, y + 15, pw - 2, 1, m[4]); t.ret(x + px + 1, y + 24, pw - 2, 1, m[2]); }
    emblema(t, x + 44, y + 15, 8, P.ouro, { relevo: false });
    t.ret(x + 1, y + 12, 94, 1, ouro[3]); t.ret(x + 1, y + 28, 94, 2, m[0]);
    // luminária de banqueiro, à esquerda
    t.ret(x + 10, y - 2, 8, 2, ouro[2]); t.ret(x + 13, y - 11, 2, 9, ouro[4]); t.ret(x + 6, y - 16, 16, 6, couro[4]); t.ret(x + 6, y - 16, 16, 1, couro[5]); t.ret(x + 6, y - 11, 16, 1, ouro[4]); t.ret(x + 8, y - 10, 12, 1, [255, 240, 190, 200]);
    // monitor fino, visto por trás, à direita; porta-canetas e plaquinha
    monitorCostas(t, x + 78, y + 4, 20, 13);
    t.ret(x + 60, y - 6, 4, 6, m[1]); t.ret(x + 60, y - 9, 1, 4, hex(P.azul)); t.ret(x + 62, y - 10, 1, 5, ouro[4]);
    t.ret(x + 38, y + 7, 20, 4, ouro[3]); t.ret(x + 38, y + 7, 20, 1, ouro[5]); for (let i = 40; i < 56; i += 2) t.ponto(x + i, y + 9, ouro[0]);
});
/* poltrona de diretor (a pessoa de frente): espaldar alto de couro capitonê */
movel("esc-poltrona-diretor", { w: 1, h: 1, alt: 8, mascara: ".", margem: 6, sombra: { teto: 16 } }, (t, x, y, o) => {
    const c = rampa(o.cor ?? "#4A2026"), ouro = rampa(P.ouro);
    estrela(t, x + 16, y + 26);
    t.ret(x + 7, y - 6, 18, 23, c[1]); t.ret(x + 6, y - 4, 20, 20, c[1]); t.ret(x + 8, y - 5, 16, 21, c[3]); t.ret(x + 8, y - 5, 16, 1, c[5]); t.ret(x + 8, y - 4, 1, 19, c[4]);
    for (let j = -2; j < 14; j += 5) for (let i = 11; i < 23; i += 5) { t.ponto(x + i + ((j + 2) / 5 & 1) * 2, y + j, ouro[4]); t.ponto(x + i + ((j + 2) / 5 & 1) * 2 + 1, y + j + 1, c[1]); }
    assento(t, x + 16, y + 19, 10, 5, o.cor ?? "#4A2026");
    for (const bx of [x + 3, x + 25]) { t.ret(bx, y + 9, 4, 10, c[2]); t.ret(bx, y + 9, 4, 2, c[4]); t.ret(bx, y + 18, 4, 1, c[0]); }
});
/* cadeira de visita (a pessoa de costas para nós): couro, braços de madeira */
movel("esc-cadeira-visita", { w: 1, h: 1, mascara: ".", margem: 6, sombra: { teto: 14 } }, (t, x, y, o) => {
    assento(t, x + 16, y + 16, 9, 6, o.cor ?? "#5A3A2A");
}, (t, x, y, o) => {
    const c = rampa(o.cor ?? "#5A3A2A"), m = rampa(P.nogueira);
    for (const px of [x + 8, x + 22]) { t.ret(px, y + 22, 2, 8, m[2]); t.ret(px, y + 22, 1, 8, m[4]); }
    t.ret(x + 8, y + 10, 16, 14, c[1]); t.ret(x + 9, y + 11, 14, 12, c[2]); t.ret(x + 9, y + 11, 14, 1, c[4]); t.ret(x + 15, y + 12, 1, 10, c[1]);
    for (const bx of [x + 5, x + 24]) { t.ret(bx, y + 14, 3, 8, m[3]); t.ret(bx, y + 14, 3, 1, m[5]); }
});
/* aparador: armário baixo nobre, com máquina de café e xícaras, ou com livros e taça */
movel("esc-aparador", { w: 2, h: 1, alt: 16, margem: 6 }, (t, x, y, o) => {
    const m = rampa(P.nogueira), ouro = rampa(P.ouro), a = rampa(METAL);
    caixa3(t, x + 2, y - 2, 60, 10, 20, P.nogueira);
    for (const px of [4, 23, 42]) { painel(t, x + px, y + 9, 18, 17, P.nogueira, "n"); t.ret(x + px + 15, y + 15, 1, 5, ouro[4]); }
    t.ret(x + 2, y + 27, 60, 2, m[0]); for (const px of [5, 56]) t.ret(x + px, y + 28, 3, 3, ouro[2]);
    if (o.cafe) {
        // máquina de expresso: corpo de aço, grupo, xícaras em cima
        t.ret(x + 8, y - 14, 20, 16, a[3]); t.ret(x + 8, y - 14, 20, 2, a[5]); t.ret(x + 26, y - 12, 2, 14, a[1]); t.ret(x + 10, y - 9, 16, 5, rampa(ESCURO)[2]);
        t.ret(x + 12, y - 4, 4, 3, a[1]); t.ret(x + 20, y - 4, 4, 3, a[1]); t.ret(x + 12, y - 1, 4, 3, hex("#F5F1E8")); t.ponto(x + 24, y - 12, hex(P.led)); t.ponto(x + 22, y - 12, hex(P.vermelho));
        for (const px of [34, 40, 46]) { t.ret(x + px, y - 1, 4, 4, hex("#F5F1E8")); t.ret(x + px, y + 2, 4, 1, hex("#BDB6A8")); }
        t.ret(x + 53, y - 6, 5, 9, rampa("#6B4A35")[3]); t.ret(x + 53, y - 6, 5, 2, ouro[3]);
    } else {
        const lomb = [P.vinho, P.azul, P.verde, P.ouroVelho, "#3B2A22"];
        for (let i = 0; i < 6; i++) { t.ret(x + 7 + i * 4, y - 9 - (i % 2), 3, 10 + (i % 2), hex(lomb[i % lomb.length])); t.ponto(x + 8 + i * 4, y - 6, ouro[4]); }
        t.ret(x + 30, y - 1, 2, 2, hex("#3B2A22"));
        esfera(t, x + 40, y - 6, 6, 6, "#3F6FA8"); t.ret(x + 37, y - 8, 4, 3, rampa(P.folha)[3]); t.ret(x + 41, y - 5, 3, 3, rampa(P.folha)[4]); t.ret(x + 39, y, 3, 2, ouro[2]);           // globo
        t.ret(x + 52, y - 10, 6, 5, ouro[4]); t.ret(x + 50, y - 9, 2, 3, ouro[3]); t.ret(x + 58, y - 9, 2, 3, ouro[3]); t.ret(x + 54, y - 5, 2, 4, ouro[2]); t.ret(x + 52, y - 1, 6, 2, m[1]);  // taça
    }
});

/* ==================== APOIO ==================== */
/* gaveteiro com rodízio */
movel("esc-gaveteiro", { w: 1, h: 1, alt: 0, margem: 4 }, (t, x, y, o) => {
    const cor = o.cor ?? "#D5CFC2", a = rampa(METAL);
    caixa3(t, x + 6, y + 5, 20, 8, 17, cor);
    for (let k = 0; k < 3; k++) { painel(t, x + 7, y + 14 + k * 5, 18, 5, cor, "n"); t.ret(x + 13, y + 16 + k * 5, 6, 1, a[1]); }
    t.ret(x + 8, y + 30, 2, 1, a[0]); t.ret(x + 22, y + 30, 2, 1, a[0]);
});
/* armário baixo de escritório: três portas, pastas e caixa de arquivo em cima */
movel("esc-armario-baixo", { w: 2, h: 1, alt: 12, margem: 6 }, (t, x, y, o) => {
    const cor = o.cor ?? "#D9D3C6", a = rampa(METAL);
    caixa3(t, x + 2, y - 2, 60, 9, 22, cor);
    for (const px of [3, 23, 43]) { painel(t, x + px, y + 8, 19, 20, cor, "n"); t.ret(x + px + 15, y + 15, 1, 6, a[1]); }
    t.ret(x + 2, y + 29, 60, 1, rampa(cor)[0]);
    const lomb = [P.azul, P.azul, P.vermelho, P.ouro, P.verde, "#E9E6E0", "#E9E6E0"];
    for (let i = 0; i < 7; i++) { t.ret(x + 6 + i * 4, y - 11, 3, 11, hex(lomb[(i + (o.s ?? 0)) % lomb.length])); t.ret(x + 6 + i * 4, y - 8, 3, 2, hex("#F5F1E8")); }
    t.ret(x + 5, y - 1, 30, 1, rampa(cor)[1]);
    caixa3(t, x + 40, y - 9, 16, 4, 7, "#B98A5A"); t.ret(x + 45, y - 3, 6, 2, hex("#F5F1E8"));
});
/* armário de vestiário: quatro portas, respiros, etiqueta. o.cor pinta duas das portas */
movel("esc-locker", { w: 2, h: 1, alt: 44, margem: 6 }, (t, x, y, o) => {
    const base = "#A7ADB4", a = rampa(METAL);
    caixa3(t, x + 2, y - 42, 60, 6, 66, base);
    for (let k = 0; k < 4; k++) {
        const cor = k % 2 ? base : (o.cor ?? "#3E5A7A"), r = rampa(cor), px = x + 3 + k * 15;
        t.ret(px, y - 35, 14, 63, r[1]); t.ret(px + 1, y - 34, 12, 61, r[3]); t.ret(px + 1, y - 34, 12, 1, r[5]); t.ret(px + 1, y - 34, 1, 61, r[4]); t.ret(px + 1, y - 4, 12, 1, r[1]); t.ret(px + 1, y - 3, 12, 1, r[5]);
        for (let j = 0; j < 3; j++) { t.ret(px + 4, y - 30 + j * 2, 6, 1, r[1]); t.ret(px + 4, y + 2 + j * 2, 6, 1, r[1]); }
        t.ret(px + 4, y - 22, 6, 3, hex("#F5F1E8")); t.ret(px + 10, y - 14, 2, 4, a[5]); t.ret(px + 10, y + 12, 2, 4, a[5]); t.ponto(px + 11, y - 9, a[0]);
    }
    t.ret(x + 2, y + 28, 60, 2, rampa(base)[0]);
});
/* estante de escritório: pastas, caixas, planta e troféu */
movel("esc-estante", { w: 2, h: 1, alt: 46, margem: 6 }, (t, x, y, o) => {
    const cor = o.cor ?? P.carvalho, m = rampa(cor), fundo = rampa(cor)[0], s = o.s ?? 0;
    caixa3(t, x + 2, y - 44, 60, 5, 68, cor);
    const lomb = [P.vermelho, P.azul, P.ouro, P.verde, "#E9E6E0", P.roxo, P.laranja, P.petroleo, "#3B2A22"];
    for (let p = 0; p < 4; p++) {
        const py = y - 37 + p * 16;
        t.ret(x + 4, py, 56, 14, fundo); t.ret(x + 4, py, 56, 2, [0, 0, 0, 70]);
        t.ret(x + 4, py + 14, 56, 2, m[4]); t.ret(x + 4, py + 15, 56, 1, m[2]);
        let px = x + 5;
        const tipo = (p + s) % 4;
        for (let i = 0; px < x + (tipo === 1 ? 34 : tipo === 3 ? 40 : 57); i++) {
            const lw = 3 + ((i + p) % 3 === 0 ? 1 : 0), lh = 9 + ((i * 3 + p + s) % 4);
            t.ret(px, py + 14 - lh, lw, lh, hex(lomb[(i + p * 2 + s) % lomb.length])); t.ret(px, py + 16 - lh, lw, 1, [255, 255, 255, 110]); t.ret(px + lw - 1, py + 14 - lh, 1, lh, [0, 0, 0, 50]);
            px += lw + 1;
        }
        if (tipo === 1) { cilindro(t, x + 40, py + 7, 8, 7, "#E9E6E0"); folhagem(t, x + 44, py + 4, 6, P.folha, p + s); t.ret(x + 52, py + 6, 6, 8, rampa("#B98A5A")[3]); t.ret(x + 52, py + 6, 6, 1, rampa("#B98A5A")[5]); }
        if (tipo === 3) { const ouro = rampa(P.ouro); t.ret(x + 46, py + 3, 7, 5, ouro[4]); t.ret(x + 48, py + 8, 3, 3, ouro[2]); t.ret(x + 46, py + 11, 7, 3, rampa(P.ebano)[2]); t.ret(x + 44, py + 4, 2, 3, ouro[3]); t.ret(x + 53, py + 4, 2, 3, ouro[3]); }
    }
    t.ret(x + 2, y + 27, 60, 3, m[0]);
});
/* ilha de impressão: multifuncional sobre armário, resma e caixa de reciclagem */
movel("esc-impressora", { w: 2, h: 1, alt: 26, margem: 6 }, (t, x, y, o) => {
    const b = rampa("#E6E3DD"), e = rampa(ESCURO), cor = "#D9D3C6";
    caixa3(t, x + 2, y + 2, 60, 8, 20, cor);
    painel(t, x + 3, y + 11, 28, 18, cor, "n"); painel(t, x + 32, y + 11, 29, 18, cor, "n"); t.ret(x + 28, y + 17, 1, 6, rampa(METAL)[1]); t.ret(x + 34, y + 17, 1, 6, rampa(METAL)[1]);
    // a máquina
    caixa3(t, x + 6, y - 20, 38, 12, 16, "#E6E3DD");
    t.ret(x + 8, y - 19, 34, 9, e[3]); t.ret(x + 8, y - 19, 34, 1, e[5]); t.ret(x + 10, y - 17, 30, 5, e[2]);                     // tampa do scanner
    t.ret(x + 7, y - 6, 12, 5, e[2]); t.ret(x + 8, y - 5, 6, 3, hex(P.telaLuz)); t.ponto(x + 16, y - 5, hex(P.led)); t.ponto(x + 16, y - 3, hex(P.laranja));
    t.ret(x + 22, y - 4, 20, 2, e[1]);                                                                                           // saída do papel
    t.ret(x + 24, y - 6, 16, 4, hex("#FBF9F4")); t.ret(x + 24, y - 3, 16, 1, hex("#C9C4B8"));
    t.ret(x + 8, y + 2, 34, 3, b[2]); t.ret(x + 20, y + 3, 10, 1, e[1]);                                                          // gaveta
    // resma e reciclagem
    for (let k = 0; k < 4; k++) { t.ret(x + 48, y + 1 - k * 2, 12, 2, hex(k % 2 ? "#F1EEE6" : "#FBF9F4")); t.ret(x + 48, y + 2 - k * 2, 12, 1, hex("#C9C4B8")); }
    t.ret(x + 48, y - 7, 12, 2, hex("#7FB7E6"));
});
/* quadro branco de cavalete, com rodízios. o.tipo: "kanban" (padrão), "fluxo" ou "ideias" */
movel("esc-quadro-cavalete", { w: 2, h: 1, alt: 46, margem: 6 }, (t, x, y, o) => {
    const a = rampa(METAL), tipo = o.tipo ?? "kanban";
    for (const px of [x + 5, x + 56]) { t.ret(px, y - 44, 3, 70, a[2]); t.ret(px, y - 44, 1, 70, a[4]); t.ret(px - 4, y + 25, 11, 3, a[1]); t.ret(px - 4, y + 25, 11, 1, a[3]); t.ret(px - 4, y + 28, 2, 2, rampa(ESCURO)[1]); t.ret(px + 5, y + 28, 2, 2, rampa(ESCURO)[1]); }
    t.ret(x + 8, y + 16, 48, 2, a[1]);
    t.ret(x + 3, y - 42, 58, 40, a[3]); t.ret(x + 3, y - 42, 58, 1, a[5]); t.ret(x + 5, y - 40, 54, 36, hex("#FBFAF6")); t.ret(x + 5, y - 40, 54, 1, hex("#DAD6CC"));
    if (tipo === "kanban") {
        const cs = ["#F4D35E", "#F29BB0", "#9ED8EA", "#B7E08A", "#F3B07A"];
        for (let c = 0; c < 3; c++) {
            t.ret(x + 7 + c * 18, y - 38, 15, 2, hex([P.aco, P.ouro, P.verde][c])); if (c) t.ret(x + 5 + c * 18, y - 39, 1, 34, hex("#C9C4B8"));
            for (let k = 0; k < [4, 2, 3][c]; k++) { t.ret(x + 7 + c * 18 + (k % 2) * 8, y - 34 + (k >> 1) * 9 + (k % 2) * 2, 6, 6, hex(cs[(c * 2 + k) % cs.length])); t.ret(x + 8 + c * 18 + (k % 2) * 8, y - 32 + (k >> 1) * 9 + (k % 2) * 2, 4, 1, [0, 0, 0, 60]); }
        }
    } else if (tipo === "fluxo") {
        const az = hex(P.azul), vm = hex(P.vermelho);
        for (const [bx, by] of [[9, -36], [28, -36], [46, -36], [28, -22]]) { t.ret(x + bx, y + by, 11, 7, az); t.ret(x + bx + 1, y + by + 1, 9, 5, hex("#FBFAF6")); t.ret(x + bx + 2, y + by + 3, 6, 1, az); }
        t.linha(x + 20, y - 33, x + 27, y - 33, az); t.linha(x + 39, y - 33, x + 45, y - 33, az); t.linha(x + 33, y - 29, x + 33, y - 23, az); t.linha(x + 39, y - 19, x + 51, y - 28, vm);
        for (let i = 0; i < 6; i++) t.ret(x + 9 + i * 3, y - 8 - [2, 4, 3, 6, 8, 11][i], 2, [2, 4, 3, 6, 8, 11][i], hex(i === 5 ? P.ouro : P.verde));
        t.elipse(x + 50, y - 13, 6, 5, vm); t.elipse(x + 50, y - 13, 5, 4, hex("#FBFAF6"));
    } else {
        const cs = ["#F4D35E", "#F29BB0", "#9ED8EA", "#B7E08A", "#F3B07A", "#D6A6F2"];
        for (let k = 0; k < 14; k++) { const px = x + 8 + (k % 6) * 8 + ((k * 5) % 3), py = y - 37 + Math.floor(k / 6) * 10 + ((k * 7) % 4); t.ret(px, py, 6, 6, hex(cs[(k * 5) % cs.length])); t.ret(px + 1, py + 2, 4, 1, [0, 0, 0, 60]); }
        t.linha(x + 10, y - 9, x + 30, y - 12, hex(P.roxo)); t.linha(x + 30, y - 12, x + 52, y - 7, hex(P.roxo)); t.disco(x + 52, y - 12, 3, hex(P.neon));
    }
    t.ret(x + 3, y - 3, 58, 3, a[2]); t.ret(x + 3, y - 3, 58, 1, a[4]);
    for (const [px, c] of [[10, P.vermelho], [16, P.azul], [22, P.verde], [28, "#17130F"]]) t.ret(x + px, y - 5, 4, 2, hex(c));
    t.ret(x + 46, y - 6, 8, 3, hex("#3A3C41"));
});
/* arquivo de aço de quatro gavetas */
movel("esc-arquivo", { w: 1, h: 1, alt: 26, margem: 4 }, (t, x, y) => {
    const cor = "#9AA0A6", a = rampa(METAL);
    caixa3(t, x + 5, y - 24, 22, 7, 47, cor);
    for (let k = 0; k < 4; k++) { painel(t, x + 6, y - 16 + k * 11, 20, 11, cor, "n"); t.ret(x + 12, y - 9 + k * 11, 8, 2, a[1]); t.ret(x + 12, y - 9 + k * 11, 8, 1, a[5]); t.ret(x + 13, y - 14 + k * 11, 6, 3, hex("#F5F1E8")); }
});
/* cofre do Financeiro */
movel("esc-cofre", { w: 1, h: 1, alt: 10, margem: 4 }, (t, x, y) => {
    const c = rampa("#55595F"), ouro = rampa(P.ouro);
    caixa3(t, x + 4, y - 8, 24, 7, 30, "#55595F");
    t.ret(x + 6, y + 1, 20, 26, c[1]); t.ret(x + 7, y + 2, 18, 24, c[3]); t.ret(x + 7, y + 2, 18, 1, c[5]); t.ret(x + 7, y + 2, 1, 24, c[4]);
    t.disco(x + 13, y + 12, 4.5, c[1]); t.disco(x + 13, y + 12, 3.5, ouro[3]); t.disco(x + 12.5, y + 11.5, 1.5, ouro[5]); t.ponto(x + 13, y + 8, c[0]);
    t.ret(x + 20, y + 9, 2, 8, ouro[4]); t.ret(x + 19, y + 12, 4, 2, ouro[2]);
    t.ret(x + 23, y + 4, 1, 4, c[0]); t.ret(x + 23, y + 19, 1, 4, c[0]);
    t.ret(x + 9, y + 21, 8, 3, ouro[2]); t.ret(x + 9, y + 21, 8, 1, ouro[4]);
});
/* cabideiro: jaleco com estetoscópio, paletó e chapéu */
movel("esc-cabideiro", { w: 1, h: 1, alt: 44, margem: 8 }, (t, x, y) => {
    const m = rampa(P.nogueira), br = rampa("#F2F0EA"), az = rampa("#2F3F5A");
    for (const [dx, dy] of [[-8, 4], [8, 4], [0, 5]]) t.linha(x + 16, y + 22, x + 16 + dx, y + 24 + dy, m[2]);
    t.ret(x + 15, y - 40, 2, 64, m[3]); t.ret(x + 15, y - 40, 1, 64, m[5]); t.disco(x + 16, y - 41, 2, m[4]);
    for (const dx of [-6, 5]) t.linha(x + 16, y - 34, x + 16 + dx, y - 37, m[2]);
    // jaleco à esquerda
    t.ret(x + 3, y - 34, 11, 30, br[3]); t.ret(x + 3, y - 34, 11, 2, br[5]); t.ret(x + 3, y - 34, 1, 30, br[5]); t.ret(x + 12, y - 30, 2, 26, br[1]); t.ret(x + 8, y - 32, 1, 26, br[2]); t.ret(x + 4, y - 16, 4, 4, br[2]);
    t.linha(x + 6, y - 33, x + 5, y - 24, hex("#3A3C41")); t.linha(x + 10, y - 33, x + 10, y - 25, hex("#3A3C41")); t.disco(x + 7.5, y - 22.5, 1.5, rampa(METAL)[4]);
    // paletó à direita e chapéu
    t.ret(x + 18, y - 34, 10, 24, az[3]); t.ret(x + 18, y - 34, 10, 2, az[5]); t.ret(x + 26, y - 32, 2, 22, az[1]); t.ret(x + 21, y - 32, 1, 20, az[1]); t.ponto(x + 23, y - 24, hex(P.ouro));
    t.elipse(x + 16, y - 43, 7, 2.5, rampa("#6B4A35")[2]); t.ret(x + 12, y - 48, 8, 5, rampa("#6B4A35")[3]); t.ret(x + 12, y - 44, 8, 1, hex(P.ouroVelho));
});
/* banco de corredor: ripas de madeira sobre pés de aço. Dá para sentar. */
movel("esc-banco", { w: 2, h: 1, alt: 0, mascara: "..", margem: 4, sombra: { teto: 10 } }, (t, x, y, o) => {
    const m = rampa(o.cor ?? P.carvalho), a = rampa(ESCURO);
    for (const px of [x + 7, x + 54]) { t.ret(px, y + 20, 3, 9, a[2]); t.ret(px, y + 20, 1, 9, a[4]); t.ret(px - 2, y + 28, 7, 2, a[1]); }
    for (let k = 0; k < 4; k++) { t.ret(x + 3, y + 7 + k * 4, 58, 3, m[k === 0 ? 4 : 3]); t.ret(x + 3, y + 7 + k * 4, 58, 1, m[5]); t.ret(x + 3, y + 10 + k * 4, 58, 1, m[1]); }
    t.ret(x + 3, y + 23, 58, 3, m[2]); t.ret(x + 3, y + 25, 58, 1, m[0]);
    for (const px of [x + 8, x + 55]) for (let k = 0; k < 4; k++) t.ponto(px, y + 8 + k * 4, a[3]);
});
/* jardineiras-divisória */
movel("esc-jardineira", { w: 3, h: 1, alt: 16, margem: 8 }, (t, x, y, o) => floreira(t, x + 1, y, 94, o.s ?? 0));
movel("esc-jardineira-2", { w: 2, h: 1, alt: 16, margem: 8 }, (t, x, y, o) => floreira(t, x + 1, y, 62, (o.s ?? 0) + 3));
/* totem de bairro: placa escura com filete dourado, o emblema e o nome do setor. o.bairro */
movel("esc-totem", { w: 2, h: 1, alt: 34, margem: 10 }, (t, x, y, o) => {
    const b = BAIRROS[o.bairro ?? "tecnologia"], a = rampa(METAL), ouro = rampa(P.ouro), W0 = 80, X = x - 8, Y = y - 30;
    for (const px of [x + 6, x + 55]) { t.ret(px, y - 8, 3, 34, a[2]); t.ret(px, y - 8, 1, 34, a[4]); t.ret(px - 4, y + 25, 11, 3, a[1]); t.ret(px - 4, y + 25, 11, 1, a[3]); }
    t.ret(X, Y, W0, 24, hex("#1B1714")); t.ret(X + 1, Y + 1, W0 - 2, 22, hex("#26201C"));
    t.ret(X, Y, W0, 1, ouro[3]); t.ret(X, Y + 23, W0, 1, ouro[1]); t.ret(X, Y, 1, 24, ouro[3]); t.ret(X + W0 - 1, Y, 1, 24, ouro[1]);
    t.ret(X + 1, Y + 1, W0 - 2, 3, hex(b.cor)); t.ret(X + 1, Y + 3, W0 - 2, 1, hex(b.luz));
    emblema(t, X + 5, Y + 7, 10, P.ouro, { relevo: false });
    const larg = larguraDoTexto(b.nome), tx = X + 18 + Math.max(0, (W0 - 22 - larg) >> 1);
    escrever(t, tx, Y + 10, b.nome, hex(b.luz));
    t.ret(X + 1, Y + 21, W0 - 2, 1, [243, 217, 138, 60]);
});
/* tapete de lounge 4×3: o.cor, o.persa (com medalhão) */
movel("esc-tapete", { w: 4, h: 3, mascara: "............", rasteiro: true }, (t, x, y, o) => {
    const r = rampa(o.cor ?? "#5B5A5E", .7), ouro = rampa(P.ouro, .7), W0 = 124, H0 = 90, X = x + 2, Y = y + 3;
    for (let i = 0; i < W0; i += 3) { t.ret(X + i, Y - 2, 1, 2, r[5]); t.ret(X + i, Y + H0, 1, 2, r[5]); }                           // franja
    t.ret(X, Y, W0, H0, r[2]); t.ret(X + 3, Y + 3, W0 - 6, H0 - 6, r[4]); t.ret(X + 5, Y + 5, W0 - 10, H0 - 10, r[3]);
    for (let j = 6; j < H0 - 6; j++) for (let i = 6; i < W0 - 6; i++) if (h2(i >> 1, j, 550) < .12) t.ponto(X + i, Y + j, r[2]);
    if (o.persa) {
        t.ret(X + 9, Y + 9, W0 - 18, 1, ouro[3]); t.ret(X + 9, Y + H0 - 10, W0 - 18, 1, ouro[3]); t.ret(X + 9, Y + 9, 1, H0 - 18, ouro[3]); t.ret(X + W0 - 10, Y + 9, 1, H0 - 18, ouro[3]);
        for (let i = 12; i < W0 - 12; i += 6) { t.ret(X + i, Y + 12, 2, 2, ouro[2]); t.ret(X + i, Y + H0 - 14, 2, 2, ouro[2]); }
        for (let j = 0; j < 30; j++) for (let i = -30 + j; i <= 30 - j; i++) for (const s of [1, -1]) { const d = 30 - j - Math.abs(i); t.ponto(X + (W0 >> 1) + i, Y + (H0 >> 1) + s * j * .9, d < 2 ? ouro[3] : d < 6 ? r[1] : d < 8 ? ouro[2] : r[2]); }
        t.disco(X + W0 / 2, Y + H0 / 2, 4, ouro[4]);
    } else {
        for (let i = 10; i < W0 - 10; i += 8) for (let j = 10; j < H0 - 8; j += 8) { const cx = X + i + ((j >> 3) & 1) * 4, cy = Y + j; t.ponto(cx, cy - 1, r[5]); t.ponto(cx - 1, cy, r[5]); t.ponto(cx + 1, cy, r[5]); t.ponto(cx, cy + 1, r[5]); }
        t.ret(X + 8, Y + 8, W0 - 16, 1, r[5]); t.ret(X + 8, Y + H0 - 9, W0 - 16, 1, r[5]); t.ret(X + 8, Y + 8, 1, H0 - 16, r[5]); t.ret(X + W0 - 9, Y + 8, 1, H0 - 16, r[5]);
    }
});
/* tapete nobre da sala de diretor 5×3, por baixo da mesa */
movel("esc-tapete-nobre", { w: 5, h: 3, mascara: "...............", rasteiro: true }, (t, x, y, o) => {
    const r = rampa(o.cor ?? "#5A2A30", .7), ouro = rampa(P.ouro, .7), W0 = 154, H0 = 88, X = x + 3, Y = y + 4;
    for (let j = 0; j < H0; j += 3) { t.ret(X - 2, Y + j, 2, 1, r[5]); t.ret(X + W0, Y + j, 2, 1, r[5]); }
    t.ret(X, Y, W0, H0, r[1]); t.ret(X + 2, Y + 2, W0 - 4, H0 - 4, ouro[2]); t.ret(X + 3, Y + 3, W0 - 6, H0 - 6, r[3]);
    for (let j = 5; j < H0 - 5; j++) for (let i = 5; i < W0 - 5; i++) if (h2(i, j >> 1, 551) < .1) t.ponto(X + i, Y + j, r[2]);
    for (let i = 8; i < W0 - 8; i += 7) { t.ret(X + i, Y + 6, 3, 1, ouro[3]); t.ponto(X + i + 1, Y + 7, ouro[3]); t.ret(X + i, Y + H0 - 7, 3, 1, ouro[3]); t.ponto(X + i + 1, Y + H0 - 8, ouro[3]); }
    t.ret(X + 12, Y + 12, W0 - 24, 1, ouro[1]); t.ret(X + 12, Y + H0 - 13, W0 - 24, 1, ouro[1]); t.ret(X + 12, Y + 12, 1, H0 - 24, ouro[1]); t.ret(X + W0 - 13, Y + 12, 1, H0 - 24, ouro[1]);
});
/* luminária de piso: cúpula de tecido com a luz acesa */
movel("esc-luminaria", { w: 1, h: 1, alt: 44, margem: 6 }, (t, x, y) => {
    const a = rampa("#2A2B2F"), c = rampa("#F0E2BE"), ouro = rampa(P.ouro);
    t.elipse(x + 16, y + 26, 7, 2.5, a[2]); t.elipse(x + 16, y + 25, 6, 2, a[4]);
    t.ret(x + 15, y - 22, 2, 47, ouro[2]); t.ret(x + 15, y - 22, 1, 47, ouro[4]);
    for (let j = 0; j < 16; j++) { const meia = 5 + Math.round(j * .45); t.ret(x + 16 - meia, y - 40 + j, meia * 2, 1, c[j < 2 ? 5 : j > 13 ? 2 : j > 9 ? 3 : 4]); t.ponto(x + 16 + meia - 1, y - 40 + j, c[1]); }
    t.ret(x + 11, y - 40, 10, 1, ouro[4]); t.ret(x + 9, y - 25, 14, 1, [255, 244, 200, 230]);
    for (let j = 0; j < 5; j++) t.ret(x + 12 - j, y - 24 + j, 8 + j * 2, 1, [255, 240, 190, 40 - j * 7]);
});
/* rack de servidor da Tecnologia (os leds piscam) */
movel("esc-rack", { w: 1, h: 1, alt: 44, margem: 4, animado: true }, (t, x, y, o) => {
    const c = rampa("#26282C"), q = o.quadro ?? 0;
    caixa3(t, x + 4, y - 42, 24, 6, 66, "#26282C");
    t.ret(x + 6, y - 34, 20, 60, c[0]);
    for (let k = 0; k < 10; k++) {
        const py = y - 33 + k * 6;
        t.ret(x + 7, py, 18, 5, c[k % 4 === 3 ? 2 : 3]); t.ret(x + 7, py, 18, 1, c[4]); t.ret(x + 7, py + 4, 18, 1, c[1]);
        if (k % 4 === 3) { for (let i = 0; i < 7; i++) t.ret(x + 9 + i * 2, py + 2, 1, 2, hex(i % 3 ? "#7FD0F5" : "#F3D98A")); continue; }
        t.ponto(x + 9, py + 2, hex(h2(k, q, 560) < .7 ? P.led : "#1E4028")); t.ponto(x + 11, py + 2, hex(h2(k, q, 561) < .4 ? "#F3D98A" : "#3A3520")); t.ponto(x + 13, py + 2, hex(h2(k, q >> 1, 562) < .5 ? P.telaLuz : "#1E3038"));
        for (let i = 16; i < 24; i += 2) t.ponto(x + i, py + 2, c[1]);
    }
    vidro(t, x + 6, y - 34, 20, 60, { a: 28 });
    t.ret(x + 25, y - 6, 1, 6, rampa(METAL)[4]); t.ret(x + 4, y + 27, 24, 3, c[0]);
});
/* TV de métricas em pedestal com rodízios (o placar do Comercial) */
movel("esc-tv-metricas", { w: 2, h: 1, alt: 46, margem: 6 }, (t, x, y, o) => {
    const a = rampa(ESCURO), ouro = hex(P.ouro), led = hex(P.led);
    t.ret(x + 29, y - 10, 6, 34, a[2]); t.ret(x + 29, y - 10, 2, 34, a[4]);
    t.ret(x + 14, y + 23, 36, 4, a[2]); t.ret(x + 14, y + 23, 36, 1, a[4]); for (const px of [15, 46]) t.ret(x + px, y + 27, 3, 3, a[0]);
    t.ret(x + 20, y + 8, 24, 3, a[3]); t.ret(x + 20, y + 8, 24, 1, a[5]); t.ret(x + 24, y + 4, 10, 4, rampa("#E6E3DD")[3]); t.ponto(x + 32, y + 6, led);
    t.ret(x + 1, y - 46, 62, 38, a[1]); t.ret(x + 2, y - 45, 60, 36, hex("#141C26")); t.ret(x + 2, y - 45, 60, 1, a[4]);
    // painel: meta do mês, barras por vendedor, curva
    t.ret(x + 5, y - 42, 22, 2, ouro); t.ret(x + 5, y - 38, 14, 5, led); t.ret(x + 20, y - 38, 7, 5, hex("#2A3A4C"));
    const bs = [8, 12, 6, 15, 10, 17, 13];
    bs.forEach((b, i) => t.ret(x + 5 + i * 4, y - 12 - b, 3, b, i === 5 ? ouro : hex(i % 2 ? "#4FA3C7" : "#7FD0F5")));
    t.ret(x + 5, y - 12, 28, 1, hex("#3A4A5C"));
    let ant = null; for (let i = 0; i < 24; i++) { const v = y - 16 - Math.round(4 + i * .6 + 3 * Math.sin(i / 2.2)); if (ant !== null) t.linha(x + 35 + i - 1, ant, x + 35 + i, v, hex(P.neon)); ant = v; }
    t.ret(x + 36, y - 42, 12, 1, hex(P.telaLuz)); t.ret(x + 36, y - 39, 22, 1, [127, 208, 245, 150]);
    t.disco(x + 54, y - 39, 3, hex("#2A3A4C")); t.ret(x + 53, y - 41, 2, 3, ouro);
    t.ponto(x + 60, y - 10, hex(P.vermelho));
});
/* o gongo da venda */
movel("esc-gongo", { w: 1, h: 1, alt: 40, margem: 6 }, (t, x, y) => {
    const m = rampa("#7A3B2A"), ouro = rampa(P.ouro);
    for (const px of [x + 3, x + 26]) { t.ret(px, y - 34, 3, 60, m[3]); t.ret(px, y - 34, 1, 60, m[5]); t.ret(px - 2, y + 25, 7, 3, m[1]); }
    t.ret(x + 1, y - 38, 30, 4, m[3]); t.ret(x + 1, y - 38, 30, 1, m[5]); t.ret(x - 1, y - 39, 4, 2, m[4]); t.ret(x + 29, y - 39, 4, 2, m[4]);
    t.ret(x + 10, y - 34, 1, 6, ouro[1]); t.ret(x + 21, y - 34, 1, 6, ouro[1]);
    esfera(t, x + 16, y - 16, 12, 12, P.ouroVelho, { chapada: true });
    t.disco(x + 16, y - 16, 9, ouro[3]); t.disco(x + 15, y - 17, 7, ouro[4]); t.disco(x + 16, y - 16, 3.5, ouro[2]); t.disco(x + 15, y - 17, 2, ouro[5]);
    t.ret(x + 28, y - 8, 2, 16, m[2]); esfera(t, x + 29, y - 10, 3, 3, "#E9DFC9");
});
/* cabine de ligação: nicho acústico com bancada, banqueta e porta de vidro */
movel("esc-cabine", { w: 2, h: 2, alt: 30, margem: 6, mascara: "xx.." }, (t, x, y, o) => {
    const f = rampa(o.cor ?? "#3E5A7A"), m = rampa(P.carvalho), c = rampa("#3B342E");
    // piso de carpete escuro e paredes
    t.ret(x + 3, y + 22, 58, 40, rampa("#4A4B50", .5)[2]); pontilhar(t, x + 3, y + 22, 58, 40, rampa("#4A4B50", .5)[4], .15, 570);
    t.ret(x, y - 30, 64, 8, c[3]); t.ret(x, y - 30, 64, 1, c[5]); t.ret(x, y - 23, 64, 1, c[1]);                                        // o teto, só a beira
    t.ret(x + 3, y - 22, 58, 36, f[3]); for (let i = 3; i < 61; i += 8) { t.ret(x + i, y - 22, 1, 36, f[2]); t.ret(x + i + 1, y - 22, 1, 36, f[4]); }   // feltro em gomos
    t.ret(x + 3, y - 22, 58, 2, [255, 236, 190, 150]); t.ret(x + 3, y - 20, 58, 3, [255, 236, 190, 50]);
    t.ret(x, y - 22, 3, 86, c[2]); t.ret(x, y - 22, 1, 86, c[4]); t.ret(x + 61, y - 22, 3, 86, c[2]); t.ret(x + 63, y - 22, 1, 86, c[0]);
    tampo(t, x + 3, y + 10, 58, 10, P.carvalho);
    t.ret(x + 12, y + 6, 16, 8, rampa(METAL)[4]); t.ret(x + 12, y + 6, 16, 1, rampa(METAL)[5]); telaAcesa(t, x + 13, y - 4, 14, 10, "apagada");
    t.ret(x + 44, y + 8, 5, 6, hex("#F5F1E8")); t.ret(x + 53, y - 10, 2, 20, rampa(P.ouro)[3]); t.ret(x + 50, y - 13, 8, 4, rampa(P.ouro)[4]);
}, (t, x, y, o) => {
    // a frente é aberta: só os montantes, a soleira e a folha de vidro corrida para a esquerda
    const c = rampa("#3B342E"), a = rampa(ESCURO);
    t.ret(x, y + 30, 3, 34, c[2]); t.ret(x, y + 30, 1, 34, c[4]); t.ret(x + 61, y + 30, 3, 34, c[2]); t.ret(x + 63, y + 30, 1, 34, c[0]);
    vidro(t, x + 3, y + 30, 13, 32, { a: 70 }); t.ret(x + 15, y + 30, 1, 32, a[4]); t.ret(x + 3, y + 30, 13, 1, a[3]); t.ret(x + 13, y + 44, 1, 8, rampa(P.ouro)[4]);
    t.ret(x + 3, y + 62, 58, 2, a[2]); t.ret(x + 3, y + 62, 58, 1, a[4]);
});
/* mesa alta redonda para conversa em pé */
movel("esc-mesa-alta", { w: 1, h: 1, alt: 14, margem: 6 }, (t, x, y, o) => {
    const a = rampa(ESCURO), m = rampa(o.cor ?? P.nogueira);
    t.elipse(x + 16, y + 27, 8, 2.5, a[2]); t.ret(x + 14, y + 2, 4, 25, a[3]); t.ret(x + 14, y + 2, 1, 25, a[5]);
    t.elipse(x + 16, y, 14, 7, m[1]); t.elipse(x + 16, y - 2, 14, 7, m[3]); t.elipse(x + 15, y - 3, 11, 5, m[4]);
    t.ret(x + 9, y - 6, 4, 4, hex("#F5F1E8")); t.ret(x + 19, y - 3, 7, 5, rampa(METAL)[4]); t.ret(x + 19, y - 3, 7, 1, hex(P.telaLuz));
});
/* sofá de lounge (de frente para nós, dá para sentar) e poltrona */
function estofado(t, x, y, w, cor, lugares) {
    const r = rampa(cor), m = rampa(P.ebano);
    for (const px of [x + 3, x + w - 5]) t.ret(px, y + 27, 2, 3, m[2]);
    t.ret(x + 2, y + 1, w - 4, 14, r[1]); t.ret(x + 3, y + 2, w - 6, 12, r[3]); t.ret(x + 3, y + 2, w - 6, 2, r[5]);                    // encosto
    t.ret(x + 3, y + 13, w - 6, 11, r[4]); t.ret(x + 3, y + 13, w - 6, 1, r[2]); t.ret(x + 3, y + 23, w - 6, 5, r[2]); t.ret(x + 3, y + 27, w - 6, 1, r[0]);   // assento e frente
    const lw = (w - 10) / lugares;
    for (let k = 1; k < lugares; k++) { t.ret(Math.round(x + 5 + k * lw), y + 3, 1, 21, r[1]); t.ret(Math.round(x + 6 + k * lw), y + 3, 1, 21, r[5]); }
    for (const [bx, lado] of [[x, 1], [x + w - 6, 0]]) { t.ret(bx, y + 7, 6, 21, r[2]); t.ret(bx, y + 7, 6, 2, r[5]); t.ret(bx + (lado ? 5 : 0), y + 9, 1, 19, r[lado ? 1 : 4]); t.ret(bx, y + 27, 6, 1, r[0]); }
}
movel("esc-sofa", { w: 2, h: 1, alt: 2, mascara: "..", margem: 6, sombra: { teto: 16 } }, (t, x, y, o) => {
    estofado(t, x, y, 64, o.cor ?? "#4F6F5A", 2);
    if (o.almofada) { const a = rampa(o.almofada); t.ret(x + 8, y + 8, 9, 8, a[3]); t.ret(x + 8, y + 8, 9, 1, a[5]); t.ret(x + 16, y + 9, 1, 7, a[1]); }
});
movel("esc-poltrona", { w: 1, h: 1, alt: 2, mascara: ".", margem: 6, sombra: { teto: 16 } }, (t, x, y, o) => estofado(t, x, y, 32, o.cor ?? "#7A3038", 1));
movel("esc-pufe", { w: 1, h: 1, mascara: ".", margem: 4, sombra: { teto: 10 } }, (t, x, y, o) => {
    const r = rampa(o.cor ?? P.ouro);
    esfera(t, x + 16, y + 18, 11, 9, o.cor ?? P.ouro);
    t.linha(x + 7, y + 18, x + 25, y + 18, r[2]); t.ponto(x + 16, y + 12, r[1]);
});
/* mesa de centro baixa com revistas e xícara */
movel("esc-mesa-centro", { w: 2, h: 1, alt: 0, margem: 4, sombra: { teto: 10 } }, (t, x, y, o) => {
    const m = rampa(o.cor ?? P.nogueira);
    for (const px of [x + 9, x + 52]) t.ret(px, y + 22, 3, 6, rampa(ESCURO)[2]);
    t.ret(x + 6, y + 6, 52, 14, m[4]); madeira(t, x + 7, y + 7, 50, 12, o.cor ?? P.nogueira, { tabua: 6, s: 3, emenda: false }); t.ret(x + 6, y + 6, 52, 1, m[5]);
    t.ret(x + 6, y + 20, 52, 3, m[2]); t.ret(x + 6, y + 22, 52, 1, m[0]);
    t.ret(x + 12, y + 9, 12, 8, hex("#C24A3F")); t.ret(x + 14, y + 10, 12, 8, hex("#F5F1E8")); t.ret(x + 15, y + 12, 8, 1, hex(P.azul)); t.ret(x + 15, y + 14, 6, 1, hex("#BDB6A8"));
    t.disco(x + 42, y + 13, 4, hex("#F5F1E8")); t.disco(x + 42, y + 13, 2.5, hex("#6B4A35")); t.ret(x + 46, y + 12, 2, 2, hex("#F5F1E8"));
});

/* ==================== enfeites de parede da Diretoria ==================== */
enfeite("esc-diplomas", (t, X, Y) => {
    const m = rampa(P.nogueira), ouro = rampa(P.ouro);
    for (const [dx, dy, w, h] of [[0, 8, 17, 13], [20, 6, 20, 15], [43, 8, 17, 13]]) {
        t.ret(X + dx, Y + dy, w, h, m[1]); t.ret(X + dx + 1, Y + dy + 1, w - 2, h - 2, m[4]); t.ret(X + dx + 2, Y + dy + 2, w - 4, h - 4, hex("#F7F2E4"));
        t.ret(X + dx + 4, Y + dy + 4, w - 8, 1, hex("#3B2A22")); t.ret(X + dx + 5, Y + dy + 6, w - 10, 1, hex("#BDB6A8")); t.ret(X + dx + 4, Y + dy + 8, w - 9, 1, hex("#BDB6A8"));
        t.disco(X + dx + w - 5, Y + dy + h - 4.5, 1.5, ouro[3]); t.ponto(X + dx + 1, Y + dy + 1, m[5]);
        t.ret(X + dx + 1, Y + dy + h, w - 1, 1, [0, 0, 0, 50]);
    }
});
enfeite("esc-quadro-ouro", (t, X, Y) => {
    const ouro = rampa(P.ouro);
    t.ret(X, Y + 6, 44, 22, ouro[1]); t.ret(X + 1, Y + 7, 42, 20, ouro[4]); t.ret(X + 1, Y + 7, 42, 1, ouro[5]); t.ret(X + 3, Y + 9, 38, 16, hex("#22303C"));
    for (let i = 0; i < 38; i++) { const a = 5 + Math.round(3 * Math.sin(i / 4) + 2 * Math.sin(i / 1.7)); t.ret(X + 3 + i, Y + 25 - a, 1, a, hex(i % 9 < 4 ? "#3A5068" : "#2E4258")); }
    t.disco(X + 31, Y + 13, 3, ouro[4]); t.ret(X + 3, Y + 22, 38, 3, hex("#7A2E38")); t.ret(X + 3, Y + 21, 38, 1, ouro[2]);
    t.ret(X + 1, Y + 28, 43, 1, [0, 0, 0, 50]);
});
enfeite("esc-relogio", (t, X, Y) => {
    const ouro = rampa(P.ouro);
    t.disco(X + 12, Y + 18, 10.5, ouro[1]); t.disco(X + 12, Y + 18, 9.5, ouro[4]); t.disco(X + 12, Y + 18, 8, hex("#F7F2E4"));
    for (let k = 0; k < 12; k++) t.ponto(X + 12 + Math.round(Math.sin(k * Math.PI / 6) * 6.6), Y + 18 - Math.round(Math.cos(k * Math.PI / 6) * 6.6), hex(k % 3 ? "#BDB6A8" : "#3B2A22"));
    t.linha(X + 12, Y + 18, X + 12, Y + 13, hex("#17130F")); t.linha(X + 12, Y + 18, X + 16, Y + 20, hex("#17130F")); t.ponto(X + 12, Y + 18, ouro[2]);
});

/* a tela acesa de quem está trabalhando: só para a prévia (exemplo), por cima do monitor de "esc-mesa-s" */
movel("esc-tela-ligada", { w: 2, h: 1, alt: 22, margem: 6, sombra: false, contorno: false, mascara: ".." }, (t, x, y, o) => {
    if (o.pe) telaAcesa(t, x + 21, y - 28, 22, 15, o.tela, o.s ?? 0);
    else if (o.baia) telaAcesa(t, x + 21, y - 6, 22, 15, o.tela, o.s ?? 0);
    else if (o.duplo) { telaAcesa(t, x + 13, y - 7, 18, 14, o.tela, (o.s ?? 0) + 1); telaAcesa(t, x + 33, y - 7, 18, 14, "video", (o.s ?? 0) + 2); }
    else telaAcesa(t, x + (o.l ? 20 : 21), y - 8, o.l ? 24 : 22, 15, o.tela, o.s ?? 0);
});

/* ==================== A MOBÍLIA ==================== */
export function mobiliar(m, R) {
    const sorte = (a, b, s = 0) => h2(a, b, 900 + s);
    const px = v => Math.round(v * T);

    /* ---------- 1. carpete dos bairros (antes dos móveis: trocar o piso libera o ladrilho) ---------- */
    const campos = [["tecnologia", 4, 24, 21, 36], ["financeiro", 25, 24, 40, 36], ["comercial", 60, 24, 75, 36], ["cs", 78, 24, 86, 36], ["marketing", 89, 24, 95, 36]];
    for (const [b, x0, y0, x1, y1] of campos) m.chao(x0, y0, x1, y1, `carpete-${b}`);
    // friso de latão na emenda do carpete com a madeira
    m.decalque(t => {
        const lat = rampa(P.ouroVelho, .7);
        for (const [, x0, y0, x1, y1] of campos) {
            const X0 = x0 * T, Y0 = y0 * T, X1 = (x1 + 1) * T - 1, Y1 = (y1 + 1) * T - 1;
            for (const [a, b, w, h] of [[X0, Y0, X1 - X0 + 1, 2], [X0, Y1 - 1, X1 - X0 + 1, 2], [X0, Y0, 2, Y1 - Y0 + 1], [X1 - 1, Y0, 2, Y1 - Y0 + 1]]) { t.ret(a, b, w, h, lat[3]); }
            t.ret(X0, Y0, X1 - X0 + 1, 1, lat[5]); t.ret(X0, Y0, 1, Y1 - Y0 + 1, lat[5]); t.ret(X0, Y1, X1 - X0 + 1, 1, lat[1]); t.ret(X1, Y0, 1, Y1 - Y0 + 1, lat[1]);
        }
    });

    /* ---------- 2. as mesas ---------- */
    const ocupar = (bairro, n) => sorte(n, bairro.length, 1) < .42;      // ~40% das mesas com gente
    let conta = 0;
    /** registra a mesa pessoal, e às vezes põe alguém trabalhando nela (só na prévia) */
    function registrar(x0, y0, x1, y1, o, gente) {
        const n = ++conta;
        m.mesa(x0, y0, x1, y1, o);
        if (gente && ocupar(o.bairro, n)) gente(n);
    }
    // `lado` é a coluna livre ao lado da mesa (ou null: mesa do meio da ilha); `gav` diz se há gaveteiro nela
    const livresS = (dx, dy, lado, atras, gav) => [[px(dx) + 4, px(dy) + 2, "tampo"], [px(dx) + 48, px(dy) + 2, "tampo"],
        ...(lado === null ? [] : gav ? [[px(lado) + 10, px(dy) - 3, "tampo"], [px(lado) + 2, px(dy + 1) + 2, "chao"]] : [[px(lado) + 2, px(dy) + 2, "chao"]]), [px(dx) + 2, px(atras) + 3, "chao"]];
    const livresN = (dx, dy, lado, atras, gav) => [[px(dx) + 4, px(dy) - 10, "tampo"], [px(dx) + 50, px(dy) - 10, "tampo"],
        ...(lado === null ? [] : gav ? [[px(lado) + 10, px(dy) - 3, "tampo"], [px(lado) + 2, px(dy - 1) + 2, "chao"]] : [[px(lado) + 2, px(dy) + 2, "chao"]]), [px(dx) + 34, px(atras) + 3, "chao"]];
    const ladoDe = (dx, x0, x1) => x0 < dx ? x0 : x1 > dx + 1 ? x1 : null;
    /** posto "s": mesa em (dx, dy), cadeira embaixo. Área de x0 a x1, de dy a dy+2. */
    function postoS(dx, dy, x0, x1, bairro, tipo = "ilha", v = {}) {
        const b = BAIRROS[bairro], s = conta + 1;
        const { gaveteiro: _g, ...vm } = v;
        m.por("esc-mesa-s", dx, dy, { v: { s, ...vm } });
        m.por("esc-cadeira-s", dx + .5, dy + 1, { v: { cor: b.cadeira } });
        const lado = ladoDe(dx, x0, x1);
        if (v.gaveteiro && lado !== null) m.por("esc-gaveteiro", lado, dy);
        registrar(x0, dy, x1, dy + 2, { bairro, face: "s", tipo, livres: livresS(dx, dy, lado, dy + 2, v.gaveteiro) }, n => {
            m.pessoa(dx + .5, dy + 1, 3);
            m.exemplo("esc-tela-ligada", dx, dy, { v: { tela: b.tela, s: n, duplo: v.duplo }, ordem: 1 });
        });
    }
    /** posto "n": cadeira em (dx, dy+1), mesa em dy+2. Área de dy a dy+2. */
    function postoN(dx, dy, x0, x1, bairro, tipo = "ilha", v = {}) {
        const b = BAIRROS[bairro];
        m.por("esc-cadeira-n", dx + .5, dy + 1, { v: { cor: b.cadeira } });
        const { gaveteiro: _g, biombo: _b, duplo: _d, ...vm } = v;
        m.por("esc-mesa-n", dx, dy + 2, { v: { s: conta + 1, ...vm } });
        const lado = ladoDe(dx, x0, x1);
        if (v.gaveteiro && lado !== null) m.por("esc-gaveteiro", lado, dy + 2);
        registrar(x0, dy, x1, dy + 2, { bairro, face: "n", tipo, livres: livresN(dx, dy + 2, lado, dy, v.gaveteiro) }, () => m.pessoa(dx + .5, dy + 1, 0));
    }
    /** ilha: `n` mesas por lado (2 ou 3), costas com costas. x é a 1ª mesa; ocupa de y a y+5. */
    function ilha(x, y, n, bairro, v = {}) {
        const b = BAIRROS[bairro];
        for (let k = 0; k < n; k++) {
            const dx = x + k * 2, x0 = k === 0 ? dx - 1 : dx, x1 = k === n - 1 ? dx + 2 : dx + 1;
            postoN(dx, y, x0, x1, bairro, "ilha", { gaveteiro: true, ...v });
            postoS(dx, y + 3, x0, x1, bairro, "ilha", { gaveteiro: true, ...v, biombo: b.cor, duplo: !!v.duplo && k % 2 === 0 });
        }
    }
    /** ilha de baias: 2 por lado */
    function ilhaDeBaias(x, y, bairro) {
        const b = BAIRROS[bairro], cor = mistura(b.cor, "#8A8D92", .45), hexDe = c => "#" + c.slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("");
        const feltro = hexDe(cor);
        for (let k = 0; k < 2; k++) {
            const dx = x + k * 2, x0 = k === 0 ? dx - 1 : dx, x1 = k === 1 ? dx + 2 : dx + 1;
            m.por("esc-baia-n", dx, y + 1, { v: { cor: feltro } });
            m.por("esc-cadeira-n", dx + .5, y + 1, { v: { cor: b.cadeira } });
            registrar(x0, y, x1, y + 2, { bairro, face: "n", tipo: "baia", livres: [[px(dx) + 6, px(y + 2) - 8, "tampo"], [px(dx) + 48, px(y + 2) - 8, "tampo"], [px(k ? x1 : x0) + 2, px(y + 1) + 2, "chao"]] }, () => m.pessoa(dx + .5, y + 1, 0));
            m.por("esc-baia-s", dx, y + 3, { v: { cor: feltro, s: conta + 1 } });
            m.por("esc-cadeira-s", dx + .5, y + 4, { v: { cor: b.cadeira } });
            registrar(x0, y + 3, x1, y + 5, { bairro, face: "s", tipo: "baia", livres: [[px(dx) + 7, px(y + 3) + 8, "tampo"], [px(dx) + 46, px(y + 3) + 8, "tampo"], [px(k ? x1 : x0) + 2, px(y + 4) + 2, "chao"], [px(dx) + 2, px(y + 5) + 3, "chao"]] }, n => {
                m.pessoa(dx + .5, y + 4, 3);
                m.exemplo("esc-tela-ligada", dx, y + 3, { v: { tela: b.tela, s: n, baia: true }, ordem: 1 });
            });
        }
    }
    /** mesa em L "s" em (x, y): ocupa 3×2; área 3×3 */
    function postoL(x, y, bairro) {
        const b = BAIRROS[bairro];
        m.por("esc-mesa-l-s", x, y, { v: { s: conta + 1 } });
        m.por("esc-cadeira-s", x + .5, y + 1, { v: { cor: b.cadeira } });
        registrar(x, y, x + 2, y + 2, { bairro, face: "s", tipo: "L", livres: [[px(x) + 4, px(y) + 7, "tampo"], [px(x) + 50, px(y) + 6, "tampo"], [px(x + 2) + 6, px(y) + 7, "tampo"], [px(x) + 2, px(y + 2) + 3, "chao"], [px(x + 2) + 2, px(y + 2) + 3, "chao"]] }, n => {
            m.pessoa(x + .5, y + 1, 3);
            m.exemplo("esc-tela-ligada", x, y, { v: { tela: b.tela, s: n, l: true }, ordem: 1 });
        });
    }
    /** mesa de pé "s" em (dx, y): área de x0 a x1, de y a y+2 */
    function postoDePe(dx, y, x0, x1, bairro) {
        const b = BAIRROS[bairro];
        m.por("esc-mesa-pe-s", dx, y, { v: { s: conta + 1 } });
        m.por("esc-tapete-pe", dx, y + 1);
        registrar(x0, y, x1, y + 2, { bairro, face: "s", tipo: "pe", livres: [[px(dx) + 4, px(y) - 13, "tampo"], [px(dx) + 49, px(y) - 14, "tampo"], [px(x0 < dx ? x0 : x1) + 2, px(y) + 2, "chao"], [px(dx) + 2, px(y + 2) + 3, "chao"]] }, n => {
            m.pessoa(dx + .5, y + 1, 3);
            m.exemplo("esc-tela-ligada", dx, y, { v: { tela: b.tela, s: n, pe: true }, ordem: 1 });
        });
    }
    /** mesa de janela "n": rente à parede sul; área 3×3 em (x, 42) */
    function postoDeJanela(x, bairro) { postoN(x, 42, x, x + 2, bairro, "janela", { tampo: P.pinho, saia: "#B99A6C", gaveteiro: true }); }
    const bairroDaJanela = x => x < 20 ? "tecnologia" : x < 41 ? "financeiro" : x < 69 ? "comercial" : x < 81 ? "cs" : "marketing";

    // ---- salão oeste ----
    ilha(6, 24, 3, "tecnologia", { rgb: true, duplo: true }); ilha(17, 24, 2, "tecnologia", { rgb: true });
    ilha(26, 24, 2, "financeiro"); ilha(35, 24, 2, "financeiro");
    ilhaDeBaias(6, 31, "tecnologia"); ilha(15, 31, 2, "tecnologia", { rgb: true, duplo: true });
    ilha(26, 31, 3, "financeiro");
    postoDePe(13, 38, 12, 14, "tecnologia"); postoDePe(16, 38, 15, 17, "tecnologia");
    postoL(26, 38, "financeiro"); postoL(30, 38, "financeiro");
    for (const x of [4, 7, 10, 13, 16, 25, 28, 31, 34, 37]) postoDeJanela(x, bairroDaJanela(x));
    // ---- salão leste ----
    ilha(61, 24, 2, "comercial"); ilha(70, 24, 2, "comercial"); ilha(79, 24, 3, "cs"); ilha(90, 24, 2, "marketing", { duplo: true });
    ilha(61, 31, 3, "comercial"); ilhaDeBaias(79, 31, "cs"); ilha(90, 31, 2, "marketing", { duplo: true });
    postoDePe(61, 38, 60, 62, "comercial"); postoDePe(64, 38, 63, 65, "comercial");
    postoL(89, 38, "marketing"); postoL(93, 38, "marketing");
    for (const x of [60, 63, 66, 69, 72, 75, 78, 89, 92]) postoDeJanela(x, bairroDaJanela(x));

    /* ---------- 3. apoio e lounges do salão ---------- */
    const lounge = (x, y, bairro, nome, cores) => {
        m.por("esc-tapete", x, y, { v: { cor: BAIRROS[bairro].cor } });
        m.por("esc-sofa", x + 1, y, { v: { cor: cores[0], almofada: cores[2] } });
        m.por("esc-mesa-centro", x + 1, y + 1);
        m.por("esc-pufe", x, y + 2, { v: { cor: cores[1] } }); m.por("esc-pufe", x + 3, y + 2, { v: { cor: cores[2] } });
        m.por("esc-poltrona", x, y + 1, { v: { cor: cores[0] }, dy: -8 });
        m.area({ tipo: "bolha", nome, x0: x, y0: y, x1: x + 3, y1: y + 2, lotacao: 6, descricao: `${nome}: roda de conversa aberta; o áudio fica entre quem está no tapete.` });
    };
    // Tecnologia: lounge, quadro de tarefas, racks
    lounge(5, 38, "tecnologia", "Lounge da Tecnologia", ["#3F5874", P.ouro, "#7FB7E6"]);
    m.por("esc-luminaria", 9, 38); m.luz({ tipo: "poca", x: 9.5 * T, y: 39.3 * T, rx: 62, ry: 40, forca: .14 });
    m.por("vaso-costela", 4, 38); m.por("esc-quadro-cavalete", 10, 38, { v: { tipo: "kanban" } });
    m.pessoa(6, 38, 0); m.pessoa(8, 40, 1);
    m.por("esc-rack", 4, 32); m.por("esc-rack", 4, 33); m.por("esc-quadro-cavalete", 11, 33, { v: { tipo: "fluxo" } });
    m.por("vaso-palmeira", 4, 23); m.por("esc-cabideiro", 22, 37);
    // Financeiro: arquivo, cofre, impressão, lounge
    m.por("esc-locker", 35, 32, { v: { cor: BAIRROS.financeiro.cor } }); m.por("esc-locker", 37, 32, { v: { cor: BAIRROS.financeiro.cor } }); m.por("esc-arquivo", 39, 32); m.por("esc-arquivo", 40, 32);
    m.por("esc-impressora", 35, 35); m.por("lixeira", 37, 35); m.por("esc-cofre", 38, 35); m.por("esc-armario-baixo", 39, 35, { v: { s: 2 } });
    lounge(35, 38, "financeiro", "Lounge do Financeiro", ["#4F6F5A", "#9BD3A6", P.ouro]);
    m.por("esc-luminaria", 39, 38); m.luz({ tipo: "poca", x: 39.5 * T, y: 39.3 * T, rx: 62, ry: 40, forca: .14 });
    m.por("vaso-planta", 40, 40); m.por("bebedouro", 23, 37); m.por("lixeira", 24, 37);
    m.por("vaso-planta", 40, 23); m.pessoa(36, 38, 0);
    // Comercial: a arena de vendas (placar, gongo, mesa alta)
    m.por("esc-tv-metricas", 71, 32); m.por("esc-gongo", 74, 32); m.por("vaso-costela", 70, 32);
    m.por("esc-mesa-alta", 72, 34); m.por("esc-banqueta", 71, 34); m.por("esc-banqueta", 73, 34); m.por("esc-banqueta", 72, 35);
    m.area({ tipo: "bolha", nome: "Arena de vendas", x0: 70, y0: 33, x1: 74, y1: 36, lotacao: 8, descricao: "Arena de vendas: o placar do mês, a mesa da reunião em pé e o gongo de quem fechou negócio." });
    m.area({ tipo: "ponto", nome: "Gongo da venda", x0: 74, y0: 33, x1: 75, y1: 33, dica: "Fechou negócio? Bate o gongo!" });
    m.pessoa(71, 34, 2); m.pessoa(73, 34, 1);
    // CS: lounge e cabines de ligação
    lounge(69, 38, "cs", "Lounge do CS", ["#2F6F6D", "#8EE0D6", P.ouro]);
    m.por("esc-luminaria", 73, 38); m.luz({ tipo: "poca", x: 73.5 * T, y: 39.3 * T, rx: 62, ry: 40, forca: .14 });
    m.por("vaso-planta", 68, 38);
    for (const [k, x] of [[1, 76], [2, 78]]) {
        m.por("esc-cabine", x, 38, { v: { cor: BAIRROS.cs.cor } }); m.por("esc-banqueta", x + .5, 39, { v: { cor: "#3A3C41" }, dy: -4 });
        m.area({ tipo: "cabine", nome: `Cabine ${k}`, x0: x, y0: 39, x1: x + 1, y1: 39, lotacao: 2, descricao: "Cabine de ligação: para uma chamada ou uma conversa a dois, sem atrapalhar o salão." });
    }
    m.por("esc-impressora", 80, 38); m.por("lixeira", 82, 38);
    m.por("bebedouro", 76, 31); m.por("esc-cabideiro", 77, 36);
    // Marketing: quadro de ideias e armário
    m.por("esc-quadro-cavalete", 87, 37, { v: { tipo: "ideias" } }); m.por("esc-estante", 87, 32, { v: { s: 1, cor: "#E9E3D6" } });
    m.por("vaso-palmeira", 95, 23); m.por("vaso-planta", 60, 23); m.por("vaso-costela", 95, 37);
    m.por("esc-armario-baixo", 66, 38, { v: { s: 4 } });

    // os pilares do salão, no corredor entre as duas fileiras de ilhas
    for (const x of [13, 32, 68, 87]) m.por("pilar", x, 30);

    /* ---------- 4. a alameda: pilares, totens, bancos e jardineiras ---------- */
    for (const x of [9, 18, 27, 36, 45, 55, 64, 73, 82, 91]) m.por("pilar", x, 22);
    for (const [b, x] of [["tecnologia", 12], ["financeiro", 30], ["comercial", 66], ["cs", 79], ["marketing", 93]]) m.por("esc-totem", x, 22, { v: { bairro: b } });
    [[20, 0], [32, 1], [60, 2], [69, 3], [86, 4]].forEach(([x, s]) => m.por("esc-jardineira", x, 22, { v: { s } }));
    for (const x of [6, 22, 37, 49, 61, 74, 83, 94]) m.por("esc-banco", x, 18);
    [[16, 5], [33, 6], [45, 7], [56, 8], [70, 9], [86, 10]].forEach(([x, s]) => m.por("esc-jardineira", x, 18, { v: { s } }));
    for (const x of [9, 26, 68, 81]) m.por("vaso-palmeira", x, 18);
    m.pessoa(6, 18, 0); m.pessoa(22.6, 18, 0); m.pessoa(30, 20, 2); m.pessoa(31, 20, 1); m.pessoa(47, 21, 3); m.pessoa(62, 20, 2); m.pessoa(76, 19.5, 1); m.pessoa(88, 21, 0);
    m.pessoa(23, 30, 3); m.pessoa(32, 37, 2); m.pessoa(77, 30, 0); m.pessoa(87.5, 29.6, 3); m.pessoa(14.6, 30, 2);

    /* ---------- 5. a Diretoria: três salas de vidro e a antessala ---------- */
    m.paredeV(9, 5, 9, { estilo: "vidro", ponta: false }); m.paredeV(16, 5, 9, { estilo: "vidro", ponta: false });
    m.paredeH(4, 21, 10, { estilo: "vidro", portas: [[6, 7], [12, 13], [18, 19]].map(([x0, x1]) => ({ x0, x1, tipo: "vao" })) });
    const sala = (x0, x1, mx, nome, n) => {
        m.por("esc-tapete-nobre", Math.min(mx - 1, x1 - 4), 5, { dx: x1 - x0 === 4 ? 0 : 0 });
        m.por("esc-poltrona-diretor", mx + 1, 5);
        m.por("esc-mesa-diretor", mx, 6);
        m.por("esc-cadeira-visita", mx, 7, { dy: 4 }); m.por("esc-cadeira-visita", mx + 2, 7, { dy: 4 });
        m.mesa(x0, 5, x1, 9, { bairro: "diretoria", face: "n", tipo: "diretor", livres: [[px(mx) + 30, px(6) - 2, "tampo"], [px(mx) + 62, px(6) - 4, "tampo"], [px(x0) + 2, px(9) + 2, "chao"], [px(x1) + 2, px(9) + 2, "chao"], [px(x0) + 2, px(8) + 2, "chao"]] });
        m.area({ tipo: "reuniao", nome, x0, y0: 5, x1, y1: 9, lotacao: 4, descricao: `${nome}: sala de vidro, o áudio fica dentro.` });
        if (n % 2) { m.pessoa(mx + 1, 5, 0); if (n === 1) m.pessoa(mx, 7.1, 3); }
    };
    sala(4, 8, 5, "Sala da Diretoria 1", 1); sala(10, 15, 11, "Sala da Diretoria 2", 2); sala(17, 21, 18, "Sala da Diretoria 3", 3);
    m.por("vaso-planta", 4, 9); m.por("esc-luminaria", 8, 9); m.luz({ tipo: "poca", x: 8.3 * T, y: 9.4 * T, rx: 52, ry: 34, forca: .14 });
    m.por("esc-aparador", 14, 9, { v: {} }); m.por("vaso-costela", 10, 9);
    m.por("vaso-palmeira", 21, 9); m.por("esc-luminaria", 17, 9); m.luz({ tipo: "poca", x: 17.6 * T, y: 9.4 * T, rx: 52, ry: 34, forca: .14 });
    // antessala: assistente, espera, café
    m.por("esc-tapete", 15, 12, { v: { cor: "#5A2A30", persa: true } });
    m.por("esc-sofa", 16, 12, { v: { cor: "#5A3A2A", almofada: P.ouro } }); m.por("esc-mesa-centro", 16, 13, { v: { cor: P.mogno } });
    m.por("esc-poltrona", 15, 13, { v: { cor: "#5A3A2A" }, dy: 6 }); m.por("esc-poltrona", 18, 13, { v: { cor: "#5A3A2A" }, dy: 6 });
    m.por("esc-aparador", 20, 14, { v: { cafe: true } }); m.por("vaso-palmeira", 21, 12); m.por("vaso-planta", 4, 15);
    m.por("esc-mesa-s", 5, 13, { v: { tampo: P.nogueira, s: 77 } }); m.por("esc-cadeira-s", 5.5, 14, { v: { cor: BAIRROS.diretoria.cadeira } });
    m.mesa(4, 13, 7, 15, { bairro: "diretoria", face: "s", tipo: "ilha", livres: livresS(5, 13, 7, 15, false) });
    m.pessoa(5.5, 14, 3); m.exemplo("esc-tela-ligada", 5, 13, { v: { tela: "planilha", s: 5 }, ordem: 1 });
    m.por("esc-armario-baixo", 8, 15, { v: { cor: P.nogueira, s: 1 } }); m.por("esc-cabideiro", 10, 12);
    m.area({ tipo: "ponto", nome: "Antessala da Diretoria", x0: 14, y0: 12, x1: 19, y1: 15, dica: "Antessala da Diretoria: fique à vontade, tem café." });
    m.pessoa(16.5, 12, 0);
    // parede norte e letreiro
    m.pendurar(3, { x: 4.25, peca: "esc-diplomas" }); m.pendurar(3, { x: 8.0, peca: "esc-relogio" });
    m.pendurar(3, { x: 12.2, peca: "esc-quadro-ouro" }); m.pendurar(3, { x: 20.35, peca: "esc-diplomas" });
    m.pendurar(16, { x: 14.3, peca: "letreiro", texto: "DIRETORIA" });

    /* ---------- 6. entradas por link ---------- */
    m.entrada("diretoria", [[12, 14], [13, 14]]);
    m.entrada("tecnologia", [[14, 23], [15, 23]]); m.entrada("financeiro", [[32, 23], [33, 23]]);
    m.entrada("comercial", [[68, 23], [69, 23]]); m.entrada("cs", [[81, 23], [83, 23]]); m.entrada("marketing", [[90, 23], [91, 23]]);
}
