// PEÇAS COMUNS: o que aparece em toda parte (vasos, lixeira, pilar). Qualquer pacote pode usar.
import { movel } from "../mundo.mjs";
import { rampa, P, folhagem, cilindro, esfera, caixa3 } from "../arte.mjs";

/* vaso de chão com planta cheia: o.v.cor troca a folha, o.v.vaso troca o vaso */
movel("vaso-planta", { w: 1, h: 1, alt: 34, margem: 6 }, (t, x, y, o) => {
    const vaso = o.vaso ?? P.terracota;
    t.ret(x + 15, y + 2, 2, 14, rampa(P.folhaEscura)[1]);
    cilindro(t, x + 9, y + 13, 14, 16, vaso);
    t.ret(x + 8, y + 13, 16, 3, rampa(vaso)[4]); t.ret(x + 8, y + 15, 16, 1, rampa(vaso)[1]);
    folhagem(t, x + 16, y - 10, 15, o.cor ?? P.folha, 1);
    folhagem(t, x + 9, y + 2, 7, o.cor ?? P.folha, 2); folhagem(t, x + 23, y + 1, 7, o.cor ?? P.folha, 3);
});
/* costela-de-adão: folhas grandes e recortadas num vaso cinza */
movel("vaso-costela", { w: 1, h: 1, alt: 30, margem: 8 }, (t, x, y) => {
    const f = rampa("#3E8A52");
    cilindro(t, x + 9, y + 14, 14, 15, "#D9D4CA");
    for (const [dx, dy, rx, ry, k] of [[-9, -6, 9, 6, 2], [9, -8, 9, 6, 3], [0, -18, 8, 7, 3], [-6, -24, 6, 5, 4], [8, -22, 6, 5, 2], [1, -6, 8, 6, 4]]) {
        t.linha(x + 16, y + 14, x + 16 + dx, y + 6 + dy, f[1]);
        t.elipse(x + 16 + dx, y + 6 + dy, rx, ry, f[k]); t.elipse(x + 15 + dx, y + 5 + dy, rx - 2, ry - 2, f[Math.min(5, k + 1)]);
        t.linha(x + 16 + dx - rx + 2, y + 6 + dy, x + 16 + dx + rx - 2, y + 6 + dy, f[1]);
        t.ret(x + 16 + dx - 1, y + 6 + dy - ry, 2, 3, [0, 0, 0, 0]);
    }
});
/* palmeira de interior, alta e fina */
movel("vaso-palmeira", { w: 1, h: 1, alt: 44, margem: 10 }, (t, x, y) => {
    const f = rampa("#4C9A56"), tr = rampa("#7A5A3C");
    cilindro(t, x + 10, y + 16, 12, 13, P.carvao);
    t.ret(x + 15, y - 14, 2, 31, tr[2]); t.ret(x + 15, y - 14, 1, 31, tr[4]);
    for (const [ang, comp] of [[-2.7, 17], [-0.45, 17], [-2.2, 15], [-0.95, 15], [-1.57, 16], [-3.05, 13], [-0.1, 13]]) {
        for (let k = 2; k <= comp; k++) {
            const px = x + 16 + Math.cos(ang) * k, py = y - 14 + Math.sin(ang) * k * .9 + (k * k) / 46;
            t.ret(Math.round(px), Math.round(py), 1, 1, f[1]);
            t.ret(Math.round(px), Math.round(py) - 1, 1, 1, f[k % 3 ? 4 : 3]);
            if (k % 2 === 0) { t.ponto(px, py + 1, f[2]); t.ponto(px, py - 2, f[5]); }
        }
    }
});
/* lixeira de escritório */
movel("lixeira", { w: 1, h: 1, alt: 0, margem: 4, mascara: "x" }, (t, x, y) => {
    cilindro(t, x + 10, y + 10, 12, 16, P.grafite, { corBoca: "#151416" });
    t.ret(x + 10, y + 12, 12, 1, rampa(P.aco)[4]);
});
/* pilar do prédio: quadrado, sobe além do topo das paredes */
movel("pilar", { w: 1, h: 1, alt: 52, margem: 4 }, (t, x, y) => {
    const r = rampa("#D9D0BE"), c = rampa("#3B342E");
    t.ret(x + 5, y - 42, 22, 70, r[3]); t.ret(x + 5, y - 42, 3, 70, r[5]); t.ret(x + 21, y - 42, 6, 70, r[2]);
    t.ret(x + 4, y - 52, 24, 11, c[3]); t.ret(x + 4, y - 52, 24, 1, c[5]); t.ret(x + 4, y - 42, 24, 1, c[1]);
    t.ret(x + 5, y + 22, 22, 6, rampa(P.nogueira)[2]); t.ret(x + 5, y + 22, 22, 1, rampa(P.nogueira)[4]);
});
/* bebedouro de galão */
movel("bebedouro", { w: 1, h: 1, alt: 30, margem: 4 }, (t, x, y) => {
    const b = rampa("#E9E6E0"), a = rampa(P.aguaClara);
    caixa3(t, x + 8, y - 8, 16, 6, 30, "#E9E6E0");
    cilindro(t, x + 10, y - 26, 12, 19, P.aguaClara, { boca: false });
    t.ret(x + 12, y - 24, 2, 14, [255, 255, 255, 140]); t.ret(x + 10, y - 28, 12, 3, a[2]); t.ret(x + 13, y - 30, 6, 3, b[2]);
    t.ret(x + 11, y + 2, 3, 3, rampa(P.azul)[4]); t.ret(x + 18, y + 2, 3, 3, rampa(P.vermelho)[4]);
    t.ret(x + 10, y + 8, 12, 2, rampa(P.grafite)[2]);
});
