// ENFEITES DE PAREDE: o que vai pendurado na frente das paredes horizontais (58px de altura).
// Cada um recebe (t, X, Y, o): X é o px da esquerda, Y é o topo da frente da parede.
import { enfeite } from "./mundo.mjs";
import { rampa, P, vidro, h2, emblema, telaAcesa, folhagem, mistura } from "./arte.mjs";
import { hex, escrever, larguraDoTexto } from "./desenho.mjs";

/* janela para fora: vê-se o céu e a copa das árvores. o.w em px (padrão 56) */
enfeite("janela", (t, X, Y, o) => {
    const w = o.w ?? 56, h = 34, y = Y + 9, m = rampa(o.cor ?? "#F1EBDD"), ceu = rampa(P.ceu);
    t.ret(X - 2, y - 2, w + 4, h + 4, m[1]); t.ret(X - 1, y - 1, w + 2, h + 2, m[4]);
    for (let j = 0; j < h; j++) t.ret(X, y + j, w, 1, ceu[j < 8 ? 5 : j < 18 ? 4 : 3]);
    // nuvem e copas lá fora
    t.elipse(X + w * .3, y + 8, 7, 2.5, [255, 255, 255, 200]); t.elipse(X + w * .42, y + 7, 5, 2.5, [255, 255, 255, 220]);
    const f = rampa(P.folha);
    for (let i = 0; i < w; i++) { const a = 6 + Math.round(4 * Math.sin((X + i) / 5) + 3 * h2(X + i, 1, 401)); t.ret(X + i, y + h - a, 1, a, f[(i + (X >> 3)) % 7 < 2 ? 4 : 3]); if (h2(X + i, 2, 402) < .3) t.ponto(X + i, y + h - a, f[5]); }
    // caixilho
    t.ret(X + (w >> 1) - 1, y, 2, h, m[4]); t.ret(X, y + 11, w, 1, m[4]); t.ret(X + (w >> 1) + 1, y, 1, h, m[1]);
    // reflexo
    for (let j = 0; j < h; j++) { const i = Math.round(6 + (h - j) * .5); if (i < w) t.ponto(X + i, y + j, [255, 255, 255, 120]); if (i + 1 < w) t.ponto(X + i + 1, y + j, [255, 255, 255, 70]); }
    // peitoril
    t.ret(X - 3, y + h + 1, w + 6, 3, m[5]); t.ret(X - 3, y + h + 3, w + 6, 1, m[1]);
});
/* vitrine da fachada (vista do jardim): vidro escuro que reflete o céu */
enfeite("vitrine", (t, X, Y, o) => {
    const w = o.w ?? 88, h = 40, y = Y + 8, a = rampa("#2F3338");
    t.ret(X - 2, y - 2, w + 4, h + 4, a[1]);
    for (let j = 0; j < h; j++) t.ret(X, y + j, w, 1, mistura("#5E8FA8", "#243846", j / h));
    for (let j = 0; j < h; j++) for (const [o0, l, al] of [[4, 5, 90], [14, 2, 60], [w * .6, 7, 50]]) for (let k = 0; k < l; k++) { const i = Math.round(o0 + (h - j) * .7 + k); if (i < w) t.ponto(X + i, y + j, [255, 255, 255, al]); }
    for (let i = 0; i <= w; i += Math.round(w / Math.max(1, Math.round(w / 30)))) t.ret(X + Math.min(i, w - 2), y, 2, h, a[2]);
    t.ret(X, y + h - 1, w, 1, a[0]); t.ret(X - 3, y + h + 2, w + 6, 3, rampa(P.pedra)[4]); t.ret(X - 3, y + h + 4, w + 6, 1, rampa(P.pedra)[1]);
    // luz quente de dentro, embaixo
    for (let i = 2; i < w - 2; i++) if (h2(X + i, 5, 403) < .5) t.ponto(X + i, y + h - 3, [243, 217, 138, 120]);
});
/* letreiro: placa escura com filete dourado e o nome em letra de pixel */
enfeite("letreiro", (t, X, Y, o) => {
    const esc = o.esc ?? 1, w = larguraDoTexto(o.texto, esc) + 14, y = Y + (o.y ?? 12);
    t.ret(X, y, w, 9 * esc + 8, hex("#1B1714")); t.ret(X, y, w, 1, hex(P.ouroVelho)); t.ret(X, y + 9 * esc + 7, w, 1, hex(P.ouroVelho)); t.ret(X, y, 1, 9 * esc + 8, hex(P.ouroVelho)); t.ret(X + w - 1, y, 1, 9 * esc + 8, hex(P.ouroVelho));
    t.ret(X + 1, y + 1, w - 2, 1, [243, 217, 138, 70]);
    escrever(t, X + 7, y + 5 + esc, o.texto, hex(o.cor ?? P.ouroClaro), esc);
});
/* o brasão: o emblema dourado em relevo, com o nome da casa ao lado */
enfeite("brasao", (t, X, Y, o) => {
    const lado = o.lado ?? 34;
    emblema(t, X, Y + 9, lado, P.ouro);
    if (o.texto) { escrever(t, X + lado + 10, Y + 16, o.texto, hex(P.ouroClaro), 2); if (o.sub) escrever(t, X + lado + 11, Y + 36, o.sub, hex(P.ouroVelho), 1); }
});

/* placa da fachada, ao lado da porta da rua: o emblema em relevo sobre pedra escura */
enfeite("placa-fachada", (t, X, Y, o) => {
    const w = o.w ?? 56, c = rampa("#2A2522"), ouro = rampa(P.ouro), lado = 22;
    t.ret(X, Y + 7, w, 42, c[1]); t.ret(X + 1, Y + 8, w - 2, 40, c[3]); t.ret(X + 1, Y + 8, w - 2, 1, c[5]); t.ret(X + 1, Y + 47, w - 2, 1, c[0]);
    t.ret(X + 3, Y + 10, w - 6, 1, ouro[2]); t.ret(X + 3, Y + 45, w - 6, 1, ouro[2]); t.ret(X + 3, Y + 10, 1, 36, ouro[2]); t.ret(X + w - 4, Y + 10, 1, 36, ouro[2]);
    emblema(t, X + ((w - lado) >> 1), Y + 13, lado, P.ouro);
    if (o.texto) escrever(t, X + ((w - larguraDoTexto(o.texto)) >> 1), Y + 13 + 28, o.texto, hex(P.ouroClaro));
});
/* marquise da porta da rua: laje escura com filete dourado e o nome da casa (fica por cima de quem entra) */
enfeite("marquise", (t, X, Y, o) => {
    const w = o.w ?? 200, c = rampa("#25211E"), ouro = rampa(P.ouro);
    t.ret(X, Y - 20, w, 24, c[2]); t.ret(X, Y - 20, w, 2, c[5]); t.ret(X, Y - 18, w, 1, c[4]); t.ret(X, Y + 1, w, 3, c[0]);
    t.ret(X, Y - 5, w, 2, ouro[3]); t.ret(X, Y - 5, w, 1, ouro[5]);
    const txt = o.texto ?? "IMPÉRIO MÉDICO";
    escrever(t, X + ((w - larguraDoTexto(txt)) >> 1), Y - 15, txt, hex(P.ouroClaro));
    // luzes embutidas embaixo
    for (let i = 14; i < w - 8; i += 24) { t.ret(X + i, Y + 2, 4, 1, [255, 240, 190, 255]); }
});
