// O CATÁLOGO DE DECORAÇÃO: o que cada pessoa põe na PRÓPRIA MESA (como no Gather).
//
// Cada peça daqui vira uma imagem solta na "coleção de entidades" da Sede: a pessoa toma uma mesa
// para si, abre o catálogo e põe o que quiser dentro da área dela. Por isso:
//   - todo nome começa com `dec-` e toda peça tem `decor: { rotulo, grupo, tags, cor? }`
//   - peça de TAMPO (vai em cima da mesa): desenhada pequena, encostada no canto de cima-esquerda
//     do pé, sem sombra projetada (só um fio de sombra de contato embaixo)
//   - peça de CHÃO: encostada à esquerda, com a base no pé do ladrilho; o que passa de 32px sobe (`alt`)
//   - a mesma peça em várias cores = várias peças com o MESMO rótulo e `decor.cor` diferente
//
// Quase tudo aqui é desenhado ponto a ponto (mapas de letras): num objeto de 8px, cada ponto conta.
// Somos uma casa de médicos: tem estetoscópio, crânio, esqueleto e jaleco; e tem o patinho de
// borracha do programador, o sino do vendedor, o cofrinho do financeiro e o leque de cores do design.

import { movel } from "../mundo.mjs";
import { rampa, P, esfera, cilindro, folhagem, emblema, alturaDoEmblema, telaAcesa, h2, mistura } from "../arte.mjs";
import { hex } from "../desenho.mjs";

/* ==================== ferramentas ==================== */
const R6 = (cor, letras, f = 1) => Object.fromEntries([...letras].map((ch, i) => [ch, rampa(cor, f)[i]]));
const M = cor => R6(cor, "012345");          // cor principal: 0 sombra funda … 5 brilho
const S = cor => R6(cor, "abcdef");          // segunda cor
const U = cor => R6(cor, "ABCDEF");          // terceira cor
const FIXAS = { w: hex("#FFFFFF"), k: hex(P.preto), q: hex("#2B2724"), "~": [255, 255, 255, 120], "^": [255, 244, 200, 150] };
/** Pinta um mapa de letras: "." é vazio; cada letra é uma cor da paleta `p`. */
function pix(t, x, y, linhas, p = {}) {
    linhas.forEach((l, j) => [...l].forEach((ch, i) => {
        if (ch === "." || ch === " ") return;
        const c = p[ch] ?? FIXAS[ch];
        if (!c) throw new Error(`letra '${ch}' sem cor`);
        t.ponto(x + i, y + j, typeof c === "string" ? hex(c) : c);
    }));
}
/** Fio de sombra de contato sob um objeto de tampo (fica 1px abaixo do contorno). */
const contato = (t, x, y, w) => { t.ret(x + 1, y + 1, w, 1, [30, 18, 40, 40]); t.ret(x + 2, y + 2, Math.max(1, w - 2), 1, [30, 18, 40, 22]); };

/* o emblema, ponto a ponto, para tamanhos em que o ícone reduzido embaça (13×16) */
const EMBLEMA_13 = [
    "......f......",
    "......e......",
    "......e......",
    "......e......",
    ".....fed.....",
    ".f...fed...e.",
    ".fe...e...ed.",
    ".fee..d..edc.",
    ".feee...eedc.",
    ".fe.fe.ed.dc.",
    "fee.fe.ed.dcc",
    ".ed.fe.ed.dc.",
    "....fe.ed....",
    "....feedd....",
    ".....edc.....",
    "......c......"
];

const G = { mesa: "Mesa", tec: "Tecnologia", med: "Medicina", plantas: "Plantas", chao: "Móveis e chão", tapetes: "Tapetes", bichos: "Bichos", lazer: "Diversão" };
/** Peça de tampo. `larg`/`alt` são o tamanho do desenho, para a sombra de contato. */
function tampo(nome, rotulo, grupo, tags, [larg, alt], desenhar, extra = {}) {
    const { cor, ...resto } = extra;
    return movel(`dec-${nome}`, { mascara: ".", sombra: false, margem: 3, ...resto, decor: { rotulo, grupo, tags, lugar: "tampo", ...(cor ? { cor } : {}) } },
        (t, x, y, o) => { desenhar(t, x, y, o); contato(t, x, y + alt, larg - 1); });
}
/** Peça de chão: `alt` é o quanto passa de um ladrilho para cima; desenhar recebe a LINHA DO CHÃO (base). */
function chao(nome, rotulo, grupo, tags, altura, desenhar, extra = {}) {
    const { cor, ...resto } = extra, h = (resto.h ?? 1) * 32;
    return movel(`dec-${nome}`, { mascara: ".", margem: 5, alt: Math.max(0, altura - h + 2), sombra: { teto: 22, forca: 46 }, ...resto, decor: { rotulo, grupo, tags, lugar: "chao", ...(cor ? { cor } : {}) } },
        (t, x, y, o) => desenhar(t, x, y + h - 2, o));
}
const CORES = { vinho: "#8E3440", azul: "#3F6FA8", verde: "#3F7B55", ouro: "#D8AE4E", branco: "#EEE9DF", grafite: "#3C3A3D", rosa: "#D9728F", laranja: "#E08B45", roxo: "#6A4A8A", petroleo: "#2F6E6C" };

/* ==================== EM CIMA DA MESA ==================== */

/* caneca de café (4 cores) */
for (const c of ["branco", "vinho", "azul", "ouro"]) tampo(`caneca-${c}`, "Caneca", G.mesa, ["caneca", "café"], [9, 8], (t, x, y) => {
    pix(t, x, y, [
        ".455554..",
        "4jJjjjj3.",
        "554443233",
        "5544432.3",
        "5544432.3",
        "554433223",
        ".4433221.",
        "..33221.."
    ], { ...M(CORES[c]), j: "#3B2314", J: "#7A4B2A" });
}, { cor: CORES[c] });

/* xícara de café com vapor (o vapor mexe) */
tampo("xicara", "Xícara de café", G.mesa, ["xícara", "café"], [11, 12], (t, x, y, o) => {
    const q = o.quadro ?? 0;
    for (const [bx, f] of [[3, 0], [6, 2]]) for (let k = 0; k < 4; k++) { const dx = [0, 1, 0, -1][(k + q + f) % 4]; t.ponto(x + bx + dx, y + 3 - k, [255, 255, 255, 150 - k * 30]); }
    pix(t, x, y + 5, [
        ".4555543...",
        "4jJjjjj3.33",
        "5544443233.",
        ".54443322..",
        "..443322...",
        "b455554432a",
        ".bccccccba."
    ], { ...M("#F2EEE6"), ...S("#E5DFD3"), j: "#3B2314", J: "#7A4B2A" });
}, { animado: true });

/* garrafa d'água (2 cores) */
for (const [c, cor] of [["azul", "#5FB3D9"], ["rosa", "#E08FA8"]]) tampo(`garrafa-${c}`, "Garrafa d'água", G.mesa, ["garrafa", "água"], [5, 12], (t, x, y) => {
    pix(t, x, y, [
        ".bc..",
        ".cd..",
        ".bc..",
        "34443",
        "45432",
        "4w432",
        "4w432",
        "45432",
        "45432",
        "45432",
        "34432",
        ".332."
    ], { ...M(cor), ...S("#4A4A50") });
}, { cor });

/* copo térmico de aço */
for (const [c, cor] of [["verde", "#3F6B58"], ["grafite", "#3C3A3D"]]) tampo(`termico-${c}`, "Copo térmico", G.mesa, ["copo", "térmico", "café"], [9, 11], (t, x, y) => {
    pix(t, x, y, [
        ".deed....",
        "cfeedc...",
        ".dccb....",
        "4554321..",
        "455432.22",
        "455432..2",
        "455432..2",
        "455432.22",
        ".45432...",
        ".45432...",
        "..3321..."
    ], { ...M(cor), ...S(P.acoClaro) });
}, { cor });

/* suculenta */
tampo("suculenta", "Suculenta", G.plantas, ["planta", "suculenta"], [9, 10], (t, x, y) => {
    pix(t, x, y, [
        "...45....",
        ".4.55.43.",
        "345545432",
        ".34554321",
        "..344321.",
        ".deeeeedc",
        ".cdeeedcb",
        "..cdddcb.",
        "..bcccba.",
        "...bbba.."
    ], { ...M("#6BAF7A"), ...S(P.terracota) });
});
/* cacto com flor */
tampo("cacto", "Cacto", G.plantas, ["planta", "cacto"], [8, 13], (t, x, y) => {
    pix(t, x, y, [
        "...F5...",
        "..F54...",
        "..4543..",
        "..4543.4",
        "4.4543.3",
        "4.454343",
        "43454432",
        ".3345...",
        "..4543..",
        ".eeeeeed",
        ".deeeedc",
        "..deedc.",
        "..cddcb."
    ], { ...M("#4E9A58"), ...S("#EDE8DD"), F: hex(P.flor) });
    // os espinhos: pontinhos claros
    for (const [i, j] of [[3, 3], [4, 6], [3, 8], [0, 5], [7, 4]]) t.ponto(x + i, y + j, rampa("#4E9A58")[5]);
});
/* vasinho com flor (3 cores) */
for (const [c, cor] of [["rosa", P.flor], ["amarela", P.florAmarela], ["lilas", P.lavanda]]) tampo(`flor-${c}`, "Vasinho com flor", G.plantas, ["planta", "flor"], [9, 13], (t, x, y) => {
    pix(t, x, y, [
        ".45...45.",
        "4y4..4y4.",
        ".34.4534.",
        "..g4y4g..",
        "..g.34.g.",
        "h.gg.g.g.",
        "hg.g.ggh.",
        ".hggggh..",
        ".BCDDDCB.",
        ".ABCDCBA.",
        ".ABCDCBA.",
        "..ABCBA..",
        "..AABAA.."
    ], { ...M(cor), ...U("#5E86B8"), y: hex("#F7E08A"), g: rampa(P.folha)[3], h: rampa(P.folha)[4] });
}, { cor });

/* porta-retratos */
tampo("retrato-familia", "Porta-retrato da família", G.mesa, ["foto", "retrato", "família"], [11, 11], (t, x, y) => {
    pix(t, x, y, [
        "cddddddddcb",
        "dSSSSSSSSSb",
        "dSSpSSSpSSb",
        "dSppSSpppSb",
        "dSppSpSppSb",
        "dS11S2S33Sb",
        "dS11222333b",
        "dGGGGGGGGGb",
        "cbbbbbbbbba",
        "...a...a...",
        "..aa...aa.."
    ], { ...S(P.nogueira), S: hex("#A9D8F0"), p: hex("#E8B88F"), 1: hex("#3F6FA8"), 2: hex("#E86B8A"), 3: hex("#F5F1E8"), G: hex("#79B85A") });
});
tampo("retrato-praia", "Porta-retrato da viagem", G.mesa, ["foto", "retrato", "praia"], [12, 10], (t, x, y) => {
    pix(t, x, y, [
        "deeeeeeeeeed",
        "eSSSSSSSYYSc",
        "eSSSSSSSYYSc",
        "eSSwwSSSSSSc",
        "eAAAAAAAAAAc",
        "eABAAABAAAAc",
        "eNNNNNNNNNNc",
        "dcccccccccca",
        "..b......b..",
        ".bb......bb."
    ], { ...S(P.acoClaro), S: hex("#9ED8EA"), Y: hex("#F7E08A"), A: hex("#4FA3C7"), B: hex("#9ED8EA"), N: hex("#E2CF9E") });
});
tampo("diploma", "Diploma na moldura", G.med, ["diploma", "medicina", "quadro"], [13, 10], (t, x, y) => {
    pix(t, x, y, [
        "cdeeeeeeeeedc",
        "dWWWWWWWWWWWb",
        "dWWkkkkkkkWWb",
        "dWWWWWWWWWWWb",
        "dWkkkkkkkkkWb",
        "dWWkkkkkkWrWb",
        "dWWWWWWWWrrWb",
        "cbbbbbbbbbbba",
        "..b.......b..",
        ".bb.......bb."
    ], { ...S(P.ouro), W: hex("#F6F1E3"), k: hex("#8C8474"), r: hex(P.vermelho) });
});

/* luminária articulada de mesa, acesa: o facho cai no tampo */
tampo("luminaria", "Luminária de mesa", G.mesa, ["luz", "luminária", "abajur"], [14, 14], (t, x, y) => {
    for (let j = 0; j < 7; j++) for (let i = -1 - (j >> 1); i <= 6 + (j >> 1); i++) if (((i + j) & 1) === 0 || j < 2) t.ponto(x + i, y + 4 + j, [255, 238, 170, j < 2 ? 120 : j < 4 ? 80 : 44]);
    pix(t, x, y, [
        "..3455........",
        ".345554.......",
        "34555554c.....",
        "3^^^^^43.c....",
        "..........c...",
        "...........c..",
        "...........d..",
        "...........c..",
        "..........c...",
        "..........c...",
        ".........c....",
        ".........c....",
        ".......bdddcb.",
        "......abcccbaa"
    ], { ...M(P.ouro), ...S("#3A3A40") });
});
/* abajur de cúpula */
for (const [c, cor] of [["creme", "#EFE3C4"], ["vinho", "#8E3440"]]) tampo(`abajur-${c}`, "Abajur", G.mesa, ["luz", "abajur"], [11, 15], (t, x, y) => {
    for (let j = 0; j < 4; j++) for (let i = -1 - j; i <= 11 + j; i++) if (((i + j) & 1) === 0) t.ponto(x + i, y + 8 + j, [255, 236, 170, 46 - j * 8]);
    pix(t, x, y, [
        "...45543...",
        "..4555432..",
        "..4555432..",
        ".455554432.",
        ".455554432.",
        "45555544321",
        "4^^^^^^^^21",
        "....de.....",
        "....de.....",
        "...deec....",
        "..deeedc...",
        "..deeedc...",
        "...deec....",
        "..cdddcb...",
        ".bccccccb.."
    ], { ...M(cor), ...S(P.ouro) });
}, { cor });

/* livros */
tampo("livros", "Pilha de livros", G.mesa, ["livro", "livros"], [13, 10], (t, x, y) => {
    pix(t, x, y, [
        "..DEEEEEEEC..",
        "..CwwwwwwwB..",
        ".4555555553..",
        ".3wwwwwwww2..",
        ".3444444442..",
        "deeeeeeeeeedc",
        "cwwwwwwwwwwwb",
        "cddyddddddddb",
        "bcccccccccccb",
        ".bbbbbbbbbbb."
    ], { ...M(P.vinho), ...S(P.azul), ...U(P.verde), y: hex(P.ouroClaro), w: hex("#EFE9DA") });
});
tampo("livro-aberto", "Livro aberto", G.mesa, ["livro", "leitura"], [15, 8], (t, x, y) => {
    pix(t, x, y, [
        ".wwwwww.wwwwww.",
        "wWkkkkWcWkkkkWw",
        "wWWWWWWcWWWWWWw",
        "wWkkkkWcWkkkWWw",
        "wWWWWWWcWrrWWWw",
        "wWkkkWWcWrrkkWw",
        "2WWWWWWcWWWWWW2",
        "1222222b2222221"
    ], { ...M(P.vinho), ...S("#B9AE98"), W: hex("#F6F1E3"), w: hex("#FFFFFF"), k: hex("#A69C8A"), r: hex("#E08B45") });
});
tampo("caderno", "Caderno e caneta", G.mesa, ["caderno", "anotação", "caneta"], [13, 10], (t, x, y) => {
    pix(t, x, y, [
        "q4555555553..",
        "q455555555d..",
        "q45yyyyy55d.B",
        "q455555555dBC",
        "q455555555BCD",
        "q45555555BCD.",
        "q4555555kCD..",
        "q455555555d..",
        "q344444444c..",
        ".2222222222.."
    ], { ...M(P.petroleo), ...S("#D9D2C2"), ...U(P.ouro), y: hex("#F6F1E3") });
});
tampo("porta-canetas", "Porta-canetas", G.mesa, ["caneta", "lápis"], [8, 12], (t, x, y) => {
    pix(t, x, y, [
        ".r...y..",
        ".R.b.Y.g",
        ".R.B.Y.G",
        ".R.B.Y.G",
        "34455432",
        "45555432",
        "45555432",
        "45555432",
        "45555432",
        "34554321",
        ".344321.",
        "..3321.."
    ], { ...M("#4A4A50"), r: hex("#F29BB0"), R: hex(P.vermelho), b: hex(P.azulClaro), B: hex(P.azul), y: hex("#3C3A3D"), Y: hex(P.florAmarela), g: hex("#C3C7CC"), G: hex(P.verde) });
});
tampo("papeis", "Bandeja de papéis", G.mesa, ["papel", "documento"], [13, 9], (t, x, y) => {
    pix(t, x, y, [
        ".wwwwwwwwww..",
        ".wkkkkkkWWw..",
        "cwwwwwwwwwwc.",
        "dwkkkkWWWWwdc",
        "dwwwwwwwwwwdc",
        "deeeeeeeeeedc",
        "dcccccccccccb",
        "db.........bb",
        "cbbbbbbbbbbba"
    ], { ...S("#4A4A50"), W: hex("#F6F1E3"), k: hex("#A69C8A") });
});
tampo("post-its", "Bloquinhos adesivos", G.mesa, ["post-it", "lembrete"], [11, 7], (t, x, y) => {
    pix(t, x, y, [
        "yyyyy......",
        "yYYYy.ppppp",
        "yYkYy.pPPPp",
        "yYYYyapPkPp",
        "yyyybbpPPPp",
        ".aaaaapppp1",
        "......11111"
    ], { y: hex("#F7E27A"), Y: hex("#FBEE9E"), a: hex("#C9B24E"), b: hex("#9BE0C4"), p: hex("#F29BB0"), P: hex("#F7B9C8"), 1: hex("#C2708A"), k: hex("#6B5A2E") });
});
tampo("placa-dr", "Plaquinha de nome", G.med, ["nome", "placa", "doutor"], [15, 6], (t, x, y) => {
    pix(t, x, y, [
        ".deeeeeeeeeeed.",
        "dqqqqqqqqqqqqqc",
        "dqfqfqqffqfqfqc",
        "dqqqqqqqqqqqqqc",
        "cccccccccccccba",
        ".bbbbbbbbbbbbb."
    ], { ...S(P.ouro) });
});
tampo("calendario", "Calendário de mesa", G.mesa, ["calendário", "data"], [10, 9], (t, x, y) => {
    pix(t, x, y, [
        ".q.q.q.q..",
        "rrrrrrrrr.",
        "rRRRRRRRr.",
        "wWWWWWWWw1",
        "wWkWkWkWw1",
        "wWWWWWWWw1",
        "wWkWrWkWw1",
        "wwwwwwwww1",
        ".111111111"
    ], { r: hex(P.vermelho), R: hex("#E0695E"), W: hex("#F6F1E3"), k: hex("#8C8474"), 1: hex("#B9AE98") });
});
tampo("relogio", "Relógio de mesa", G.mesa, ["relógio", "hora"], [9, 10], (t, x, y) => {
    esfera(t, x + 4.5, y + 4.5, 4.5, 4.5, P.ouro, { chapada: true });
    t.disco(x + 4.5, y + 4.5, 3.2, hex("#F6F1E3"));
    t.ret(x + 4, y + 2, 1, 3, hex(P.preto)); t.ret(x + 4, y + 4, 3, 1, hex(P.preto)); t.ponto(x + 4, y + 4, hex(P.vermelho));
    pix(t, x, y + 8, [".dc...cd.", "dcb...bcd"], S(P.ouro));
});
tampo("ampulheta", "Ampulheta", G.mesa, ["tempo", "ampulheta"], [7, 12], (t, x, y) => {
    pix(t, x, y, [
        "deeeeec",
        "cdddddb",
        ".~www~.",
        ".~yyy~.",
        "..~y~..",
        "...y...",
        "..~y~..",
        ".~.y.~.",
        ".~yyy~.",
        ".yyyyy.",
        "deeeeec",
        "cdddddb"
    ], { ...S(P.nogueira), y: hex("#E8C56B") });
});
tampo("globo", "Globo terrestre", G.mesa, ["globo", "mundo", "viagem"], [11, 14], (t, x, y) => {
    esfera(t, x + 5.5, y + 5, 5, 5, "#4F9BC9");
    const v = rampa("#6BAF5A");
    for (const [i, j, k] of [[3, 2, 4], [4, 2, 4], [2, 3, 4], [3, 3, 3], [4, 4, 3], [3, 5, 3], [6, 5, 3], [7, 4, 4], [7, 6, 2], [6, 7, 2], [4, 7, 3], [8, 3, 3]]) t.ponto(x + i, y + j, v[k]);
    t.ponto(x + 3, y + 1, [255, 255, 255, 190]);
    pix(t, x, y, [
        "...........",
        ".........d.",
        "..........d",
        "..........d",
        "..........d",
        "..........d",
        "..........c",
        ".........c.",
        "........c..",
        "......cc...",
        ".....dc....",
        ".....dc....",
        "...cdddcb..",
        "..bcccccba."
    ], S(P.ouro));
});

/* troféus e marca */
tampo("trofeu", "Troféu dourado", G.mesa, ["troféu", "prêmio", "vendas"], [11, 13], (t, x, y) => {
    pix(t, x, y, [
        "c.deeeedc.b",
        "cdfeeeeddcb",
        "cdfeeeedcab",
        ".cfeeeedc..",
        "..deeedc...",
        "...deec....",
        "....dc.....",
        "....dc.....",
        "...deec....",
        "..qqqqqq...",
        "..qyyyyq...",
        ".qqqqqqqq..",
        ".kkkkkkkk.."
    ], { ...S(P.ouro), y: hex(P.ouroClaro), q: hex("#3A2E26") });
});
tampo("medalha", "Medalha no suporte", G.mesa, ["medalha", "prêmio"], [9, 12], (t, x, y) => {
    pix(t, x, y, [
        "34.....43",
        ".34...43.",
        "..34.43..",
        "...343...",
        "..deeec..",
        ".dfeeedc.",
        ".dewweec.",
        ".deweedc.",
        ".cdeedcb.",
        "..ccccb..",
        "...qqq...",
        "..qqqqq.."
    ], { ...M(P.vinho), ...S(P.ouro) });
});
/* o emblema numa placa escura (o dourado só se lê bem contra o carvão da marca) */
tampo("emblema", "Emblema da Império", G.mesa, ["império", "marca", "emblema"], [17, 23], (t, x, y) => {
    const o = rampa(P.ouro);
    for (let j = 0; j < 20; j++) for (let i = 0; i < 17; i++) {
        const canto = (i === 0 || i === 16) && (j === 0 || j === 19);
        if (!canto) t.ponto(x + i, y + j, hex(i === 0 || j === 0 ? "#3B342E" : i === 16 || j === 19 ? "#14110E" : "#221D19"));
    }
    t.ret(x + 1, y + 1, 15, 1, o[2]); t.ret(x + 1, y + 18, 15, 1, o[1]); t.ret(x + 1, y + 1, 1, 18, o[2]); t.ret(x + 15, y + 1, 1, 18, o[1]);
    pix(t, x + 2, y + 2, EMBLEMA_13, S(P.ouro));
    pix(t, x + 3, y + 20, [".qqqqqqqqq.", "q333333333q", "kkkkkkkkkkk"], { 3: hex("#4A3C32") });
});
tampo("flamula", "Flâmula da Império", G.mesa, ["império", "bandeira", "flâmula"], [11, 15], (t, x, y) => {
    pix(t, x, y, [
        "f.........f",
        "deeeeeeeeed",
        ".o2222222o.",
        ".o2y222y2o.",
        ".o2yy2yy2o.",
        ".o2y2y2y2o.",
        ".o2y222y2o.",
        ".o2222222o.",
        ".o222c222o.",
        ".o22.c.22o.",
        ".o2..c..2o.",
        ".....c.....",
        ".....c.....",
        "..bcdddcb..",
        ".abbbbbbba."
    ], { 2: hex("#2B2622"), o: hex(P.ouroVelho), y: hex(P.ouroClaro), ...S(P.ouro) });
});

/* brinquedos de mesa */
tampo("patinho", "Patinho de borracha", G.lazer, ["pato", "programador", "debug"], [9, 8], (t, x, y) => {
    pix(t, x, y, [
        "..455....",
        ".45k5....",
        "oo555....",
        ".4554..5.",
        "45555545.",
        "45555543.",
        "34555432.",
        ".344432.."
    ], { ...M("#F4D03F"), o: hex(P.laranja) });
});
tampo("cubo", "Cubo mágico", G.lazer, ["cubo", "brinquedo"], [8, 8], (t, x, y) => {
    pix(t, x, y, [
        "rrkbbkoo",
        "Rrkbbkoo",
        "kkkkkkkk",
        "ggkwwkrr",
        "ggkwwkrr",
        "kkkkkkkk",
        "yykookbb",
        "yykookbb"
    ], { r: hex(P.vermelho), R: hex("#F08A80"), b: hex("#3F8FD0"), o: hex(P.laranja), g: hex("#4CAF6A"), y: hex(P.florAmarela), w: hex("#F5F1E8"), k: hex("#1E1B1E") });
});
tampo("boneco", "Boneco colecionável", G.lazer, ["boneco", "herói", "coleção"], [8, 13], (t, x, y) => {
    pix(t, x, y, [
        ".qqqqqq.",
        "qqqqqqqq",
        "qppppppq",
        "pkppppkp",
        "pppppppp",
        ".pprrpp.",
        "..4554y.",
        ".455543y",
        "p45y54py",
        ".45554.y",
        ".33.33..",
        ".33.33..",
        "kkkkkkkk"
    ], { ...M(P.azul), p: hex("#E8B88F"), r: hex("#C97B6B"), y: hex(P.vermelho) });
});
tampo("robo", "Robozinho", G.lazer, ["robô", "brinquedo", "tecnologia"], [9, 12], (t, x, y) => {
    pix(t, x, y, [
        "....r....",
        "....c....",
        ".deeeeec.",
        ".dTeeTec.",
        ".deeeeec.",
        "..cdddb..",
        "bdeeeeecb",
        "bdeyyyecb",
        "bdeeeeecb",
        "..cdddb..",
        "..cc.cc..",
        ".bbb.bbb."
    ], { ...S(P.acoClaro), r: hex(P.vermelho), T: hex(P.telaLuz), y: hex(P.ouro) });
});
tampo("balas", "Pote de balas", G.mesa, ["doce", "bala", "pote"], [8, 11], (t, x, y) => {
    pix(t, x, y, [
        "..deec..",
        ".cdddcb.",
        ".VwwwwV.",
        "VwVVVVVV",
        "VrygbryV",
        "VybrgybV",
        "VgrybrgV",
        "VbrgyrbV",
        "VyrbgyrV",
        ".VVVVVV.",
        "..vvvv.."
    ], { ...S(P.vermelho), V: [222, 238, 244, 235], v: [190, 210, 220, 235], r: hex(P.vermelho), y: hex(P.florAmarela), g: hex("#4CAF6A"), b: hex(P.azulClaro) });
});
tampo("marmita", "Marmita", G.mesa, ["almoço", "comida", "marmita"], [12, 8], (t, x, y) => {
    pix(t, x, y, [
        "...qqqqqq...",
        ".4555555553.",
        "455555555532",
        "4yyyyyyyyyy2",
        "344444444432",
        "344444444432",
        "233333333321",
        ".1111111111."
    ], { ...M("#4FA3C7"), y: hex("#F6F1E3") });
});
tampo("bolo", "Fatia de bolo de aniversário", G.lazer, ["bolo", "aniversário", "festa"], [10, 11], (t, x, y) => {
    pix(t, x, y, [
        "....^.....",
        "....y.....",
        "....b.....",
        ".wwwbwww..",
        "wWWrWWWWw.",
        "5pp5pp5pp4",
        "5555555554",
        "4yyyyyyyy3",
        "5555555554",
        "eeeeeeeeed",
        ".dddddddd."
    ], { ...M("#E8B56B"), ...S("#F5F1E8"), W: hex("#FFF7F0"), p: hex("#F29BB0"), r: hex(P.vermelho), y: hex("#C8743A"), b: hex(P.azulClaro) });
});
tampo("cofrinho", "Cofrinho de porquinho", G.mesa, ["financeiro", "dinheiro", "cofre"], [11, 9], (t, x, y) => {
    pix(t, x, y, [
        "..5...yy...",
        ".455.5554..",
        "4555555554.",
        "55k55555543",
        "o555555554.",
        "o5555555543",
        ".455555543.",
        ".44.33.33..",
        ".33..2..2.."
    ], { ...M("#F2A0B4"), o: hex("#E0708F"), y: hex(P.ouro) });
});
tampo("calculadora", "Calculadora e moedas", G.mesa, ["financeiro", "conta", "calculadora"], [12, 10], (t, x, y) => {
    pix(t, x, y, [
        "3444443.....",
        "4LLLLL3.....",
        "4LLLLL3.....",
        "4w4w4r3..ee.",
        "4444443.dfed",
        "4w4w4w3.deec",
        "4444443..cc.",
        "4w4w4o3.dee.",
        "3333332dfeec",
        ".222222.dccb"
    ], { ...M("#3C3A3D"), ...S(P.ouro), L: hex("#B8D4A8"), r: hex(P.vermelho), o: hex(P.laranja) });
});
tampo("sino", "Sino da venda", G.mesa, ["vendas", "comercial", "sino"], [9, 8], (t, x, y) => {
    pix(t, x, y, [
        "....f....",
        "...qeq...",
        "..dfeec..",
        ".dfeeedc.",
        "dfeeeeedc",
        "deeeeeedc",
        "qqqqqqqqq",
        ".kkkkkkk."
    ], S(P.ouro));
});
tampo("telefone", "Telefone de mesa", G.mesa, ["telefone", "vendas", "ramal"], [15, 9], (t, x, y) => {
    pix(t, x, y, [
        ".4554..........",
        "455554333333332",
        "4555543LLLLLL32",
        "455554333333332",
        "4555543w3w3w332",
        "455554333333332",
        "4555543w3w3r332",
        ".45543222222221",
        "..222.11111111."
    ], { ...M("#4A4A52"), L: hex(P.telaLuz), r: hex(P.vermelho) });
});
tampo("leque-cores", "Leque de cores", G.mesa, ["design", "cores", "marketing"], [13, 9], (t, x, y) => {
    pix(t, x, y, [
        ".....yy......",
        "...ooyyyg....",
        "..rooyygggb..",
        ".rrooyyggbbb.",
        ".rrroyygbbbpp",
        "..rrroygbbppp",
        "...rrrkbbpp..",
        ".....kkk.....",
        "......k......"
    ], { r: hex(P.vermelho), o: hex(P.laranja), y: hex(P.florAmarela), g: hex("#4CAF6A"), b: hex(P.azul), p: hex(P.roxo) });
});
tampo("vela", "Vela aromática", G.mesa, ["vela", "aroma"], [7, 10], (t, x, y, o) => {
    const q = o.quadro ?? 0;
    t.ponto(x + 3 + [0, 0, 1, 0][q], y, hex("#FFF2B0")); t.ponto(x + 3, y + 1, hex(q & 1 ? "#F7C948" : "#FFE27A")); t.ponto(x + 3, y + 2, hex(P.laranja));
    t.ponto(x + 2, y + 1, [255, 220, 120, 90]); t.ponto(x + 4, y + 1, [255, 220, 120, 90]);
    pix(t, x, y + 3, [
        "...k...",
        ".45554.",
        "4555543",
        "4ww5543",
        "4555543",
        "3444432",
        ".33322."
    ], M("#E9D8C4"));
}, { animado: true });
tampo("difusor", "Difusor de varetas", G.mesa, ["aroma", "difusor"], [8, 12], (t, x, y) => {
    pix(t, x, y, [
        "c..c...c",
        ".c.c..c.",
        ".c.c..c.",
        "..cc.c..",
        "..cccc..",
        "...dd...",
        "..VwwV..",
        ".VwVVVV.",
        ".VyyyyV.",
        ".VyyyyV.",
        ".VyyyyV.",
        "..vvvv.."
    ], { ...S(P.nogueira), y: hex("#E8C56B"), V: [222, 238, 244, 235], v: [190, 210, 220, 235] });
});
tampo("newton", "Pêndulo de Newton", G.lazer, ["pêndulo", "brinquedo"], [13, 12], (t, x, y, o) => {
    const q = o.quadro ?? 0, g = rampa("#55525A"), m = rampa(P.ebano);
    // a armação: travessa em cima e dois pés
    const fio = c => [c[0], c[1], c[2], 200];              // abaixo de 200 de opacidade a peça não ganha contorno: a armação fica fina
    t.ret(x, y, 13, 1, fio(g[3])); t.ret(x, y + 1, 1, 9, fio(g[3])); t.ret(x + 12, y + 1, 1, 9, fio(g[2]));
    // três bolas de aço encostadas; a da ponta sobe e bate
    for (let k = 0; k < 3; k++) {
        const dx = k === 0 && q === 1 ? -1 : k === 2 && q === 3 ? 1 : 0, sobe = dx ? 2 : 0, cx = x + 3.5 + k * 3 + dx, cy = y + 7 - sobe;
        t.linha(x + 3 + k * 3, y + 1, Math.round(cx - .5), cy - 2, [210, 210, 218, 90]);
        esfera(t, cx, cy, 1.5, 1.5, P.acoClaro, { chapada: true }); t.ponto(cx - 1, cy - 1, hex("#FFFFFF"));
    }
    t.ret(x - 1, y + 10, 15, 2, m[3]); t.ret(x - 1, y + 10, 15, 1, m[5]);
}, { animado: true });
tampo("lava", "Luminária de lava", G.lazer, ["luz", "lava", "retrô"], [7, 14], (t, x, y, o) => {
    const q = o.quadro ?? 0;
    pix(t, x, y, [
        "..dec..",
        ".deedc.",
        ".1222 .".replace(" ", "1"),
        ".12221.",
        "1222221",
        "1222221",
        "1222221",
        "1222221",
        ".12221.",
        ".12221.",
        ".deedc.",
        "deeeedc",
        "deeeedc",
        "cdddccb"
    ], { ...S(P.acoClaro), 1: hex("#6A2E7A"), 2: hex("#8E44A8") });
    const bolha = hex("#FF8FB8"), luz = hex("#FFC2DA");
    for (const [bx, by] of [[3, 3 + (q % 4)], [2, 8 - q], [4, 6 + ((q + 2) % 3)]]) { t.ponto(x + bx, y + by, bolha); t.ponto(x + bx, y + by - 1, luz); t.ponto(x + bx + 1, y + by, bolha); }
}, { animado: true });
tampo("aquario-betta", "Aquário do peixe betta", G.bichos, ["peixe", "aquário", "betta"], [11, 11], (t, x, y, o) => {
    const q = o.quadro ?? 0, a = rampa(P.aguaClara);
    esfera(t, x + 5.5, y + 5.5, 5.5, 5, P.agua);
    t.ret(x + 2, y, 7, 2, [0, 0, 0, 0]);
    for (let i = 2; i < 9; i++) for (let j = 0; j < 2; j++) t.px.fill(0, ((y + j) * t.w + x + i) * 4, ((y + j) * t.w + x + i) * 4 + 4);
    t.ret(x + 2, y + 1, 7, 1, a[5]); t.ret(x + 2, y + 2, 7, 1, a[4]);
    // o peixe vai e volta
    const px = x + [3, 4, 5, 4][q], py = y + 5 + (q & 1);
    t.ret(px, py, 3, 2, hex("#D9485E")); t.ponto(px + 3, py, hex("#F29BB0")); t.ponto(px - 1, py, hex("#8E2A3C")); t.ponto(px - 1, py + 1, hex("#F29BB0")); t.ponto(px + 2, py, hex(P.preto));
    t.ret(x + 3, y + 9, 5, 1, hex("#E2CF9E")); t.ponto(x + 7, y + 8, rampa(P.folha)[4]); t.ponto(x + 7, y + 7, rampa(P.folha)[3]);
    t.ponto(x + 2, y + 4, [255, 255, 255, 200]); t.ponto(x + 2, y + 5, [255, 255, 255, 120]);
}, { animado: true });

/* ==================== TECNOLOGIA ==================== */
tampo("notebook", "Notebook aberto", G.tec, ["notebook", "computador"], [16, 13], (t, x, y, o) => {
    telaAcesa(t, x + 1, y, 14, 9, "codigo", 5);
    pix(t, x, y + 9, [
        ".cdddddddddddc..",
        "dfeeeeeeeeeeedc.",
        "dekekekekekekdc.",
        "cddddddddddddcb."
    ], S(P.acoClaro));
    t.ret(x + 6, y + 12, 4, 1, rampa(P.acoClaro)[4]);
});
tampo("monitor", "Monitor extra", G.tec, ["monitor", "tela"], [16, 15], (t, x, y) => {
    telaAcesa(t, x, y, 16, 11, "grafico", 7);
    pix(t, x + 5, y + 11, ["..dc..", "..dc..", "cdddcb", "bbbbba"], S("#4A4A50"));
});
tampo("monitor-largo", "Monitor ultrawide", G.tec, ["monitor", "ultrawide", "tela"], [28, 14], (t, x, y) => {
    telaAcesa(t, x, y, 28, 10, "codigo", 9);
    t.ret(x + 15, y + 2, 1, 6, [40, 54, 70, 255]);
    for (let b = 0; b < 4; b++) { const hh = [2, 4, 3, 5][b]; t.ret(x + 17 + b * 2, y + 8 - hh, 1, hh, hex(b === 3 ? P.ouro : P.led)); }
    pix(t, x + 10, y + 10, ["...dc...", "...dc...", ".cddddcb", "bbbbbbba"], S("#4A4A50"));
}, {});
tampo("monitor-vertical", "Monitor em pé", G.tec, ["monitor", "vertical", "programador"], [10, 19], (t, x, y) => {
    telaAcesa(t, x, y, 10, 15, "codigo", 13);
    pix(t, x + 2, y + 15, ["..dc..", "..dc..", "cdddcb", "bbbbba"], S("#4A4A50"));
});
tampo("tablet", "Tablet no suporte", G.tec, ["tablet", "tela"], [10, 12], (t, x, y) => {
    telaAcesa(t, x, y, 10, 9, "slide", 3);
    pix(t, x + 1, y + 9, ["..dc....", ".dddc...", "cdddddcb"], S(P.acoClaro));
});
tampo("teclado-rgb", "Teclado mecânico", G.tec, ["teclado", "rgb", "gamer", "programador"], [17, 6], (t, x, y, o) => {
    const q = o.quadro ?? 0, cs = ["#F36FA8", "#F7C948", "#7BE38B", "#7FD0F5", "#B58CF0"];
    pix(t, x, y, [
        ".3444444444444443",
        "4kkkkkkkkkkkkkkk2",
        "4kkkkkkkkkkkkkkk2",
        "4kkkkkkkkkkkkkkk2",
        "32222222222222221",
        ".1111111111111111"
    ], M("#2E2C30"));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) t.ponto(x + 2 + i * 2 + (j & 1), y + 1 + j, hex(cs[(i + j + q) % cs.length]));
    t.ret(x + 5, y + 3, 6, 1, hex("#55525A"));
}, { animado: true });
tampo("mouse", "Mouse e mousepad", G.tec, ["mouse", "mousepad"], [12, 9], (t, x, y) => {
    pix(t, x, y, [
        "122222k22221",
        "233333k33332",
        "2333deec3332",
        "233dfqeec332",
        "233deeedc332",
        "233deeedc332",
        "2333dddc3332",
        "233333333332",
        "122222222221"
    ], { ...M("#2F4A66"), ...S("#E9E6E0") });
});
tampo("fone", "Fone no suporte", G.tec, ["fone", "headset", "música"], [10, 14], (t, x, y) => {
    pix(t, x, y, [
        "..345543..",
        ".34....43.",
        ".3..dc..3.",
        "33..dc..33",
        "45r.dc.r54",
        "45r.dc.r54",
        "34r.dc.r43",
        ".3..dc..3.",
        "....dc....",
        "....dc....",
        "....dc....",
        "..cdddcb..",
        ".bccccba..",
        ".aaaaaaa.."
    ], { ...M("#2E2C30"), ...S(P.acoClaro), r: hex(P.vinho) });
});
tampo("microfone", "Microfone de podcast", G.tec, ["microfone", "podcast", "gravação"], [9, 15], (t, x, y) => {
    pix(t, x, y, [
        "..3443...",
        ".345543..",
        ".3k5k43..",
        ".35k543..",
        ".3k5k43..",
        ".345432.r",
        "..qqqq..d",
        "..3443.d.",
        "d..33.d..",
        "d..dd.d..",
        ".dddddd..",
        "...dc....",
        "...dc....",
        ".cdddcb..",
        ".bbbbbba."
    ], { ...M("#55525A"), ...S(P.acoClaro), r: hex(P.vermelho) });
});
tampo("caixa-som", "Caixinha de som", G.tec, ["som", "música", "caixa"], [8, 10], (t, x, y) => {
    pix(t, x, y, [
        ".444443.",
        "45555532",
        "45344532",
        "45433532",
        "45555532",
        "4344k432",
        "44k33k32",
        "4344k432",
        "34444321",
        ".222221."
    ], M(P.vinho));
    t.ponto(x + 2, y + 1, hex(P.led));
});
tampo("webcam-luz", "Luz de anel", G.tec, ["ring light", "luz", "vídeo", "marketing"], [10, 15], (t, x, y) => {
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i + .5 - .5, j + .5 - .5); if (d <= 5.2 && d >= 3) t.ponto(x + 5 + i, y + 5 + j, d > 4.3 ? hex("#D8D4CC") : hex("#FFF8E0")); }
    t.ret(x + 4, y + 4, 3, 3, hex("#2E2C30")); t.ponto(x + 5, y + 5, hex(P.telaLuz));
    pix(t, x + 2, y + 11, ["...dc..", "...dc..", ".cdddcb", "bbbbbba"], S("#4A4A50"));
});
tampo("console", "Videogame portátil", G.lazer, ["videogame", "jogo"], [14, 7], (t, x, y) => {
    pix(t, x, y, [
        ".rrr44444444bbb.",
        "rRrr4LLLLLL4bBbb",
        "rkRr4LLLLLL4bbyb",
        "rRrr4LLLLLL4bybb",
        "rrkr4LLLLLL4bbBb",
        "rrrr44444444bbbb",
        ".rr1222222221bb."
    ].map(l => l.slice(0, 16)), { ...M("#2E2C30"), r: hex("#E0584E"), R: hex("#F08A80"), b: hex("#3F8FD0"), B: hex("#7FB7E6"), y: hex(P.florAmarela), L: hex("#6BC98A") });
}, { w: 1 });

/* ==================== MEDICINA ==================== */
tampo("estetoscopio", "Estetoscópio", G.med, ["estetoscópio", "medicina", "médico"], [13, 10], (t, x, y) => {
    pix(t, x, y, [
        ".e.....e.....",
        ".d.....d.....",
        ".3.....3.....",
        ".3.....3.....",
        ".34...43.....",
        "..34443......",
        "....3....ded.",
        "....3...dfeec",
        "....34..deedc",
        ".....3443ccb."
    ], { ...M("#2E6E8E"), ...S(P.acoClaro) });
});
tampo("cranio", "Crânio de estudo", G.med, ["crânio", "anatomia", "medicina"], [9, 10], (t, x, y) => {
    pix(t, x, y, [
        "..45554..",
        ".4555554.",
        "455555543",
        "45kk5kk43",
        "45kk5kk43",
        "345k5k432",
        ".3455432.",
        ".3k5k5k2.",
        ".3454542.",
        "..33322.."
    ], M("#EDE5D0"));
});
tampo("coracao", "Modelo de coração", G.med, ["coração", "anatomia", "cardiologia"], [10, 13], (t, x, y) => {
    pix(t, x, y, [
        "...b.bb...",
        "..bcbdc...",
        ".455c4554.",
        "4555545554",
        "4555555543",
        "45B5555543",
        "34B5555432",
        ".34B55432.",
        "..344432..",
        "...3432...",
        "....q.....",
        "..qqqqq...",
        ".kkkkkkk.."
    ], { ...M("#C8404E"), ...S("#5E86B8"), B: hex("#5E86B8") });
});
tampo("receituario", "Receituário e carimbo", G.med, ["receita", "carimbo", "medicina"], [15, 10], (t, x, y) => {
    pix(t, x, y, [
        "gggggggggg.....",
        "wWWWWWWWWw.....",
        "wWkkkkkkWw..dc.",
        "wWWWWWWWWw..dc.",
        "wWkkkkkWWw.cddb",
        "wWWWWWWWWw.cddb",
        "wWkkkWuuWw.qqqq",
        "wWWWWuWuWw.....",
        "wwwwwwwwww.....",
        ".111111111....."
    ], { ...S(P.nogueira), W: hex("#F6F1E3"), g: hex("#3F9B6A"), k: hex("#A69C8A"), u: hex(P.azul), 1: hex("#B9AE98") });
});
tampo("alcool-gel", "Álcool em gel", G.med, ["álcool", "higiene"], [6, 12], (t, x, y) => {
    pix(t, x, y, [
        ".wwww.",
        "..ww..",
        "..dd..",
        ".~ww~.",
        "~w~~~~",
        "~w~~~~",
        "~bbbb~",
        "~bwwb~",
        "~bbbb~",
        "~w~~~~",
        "~~~~~~",
        ".~~~~."
    ], { ...S("#C3C7CC"), "~": [200, 232, 240, 230], b: hex("#3F8FD0") });
});
tampo("pressao", "Aparelho de pressão", G.med, ["pressão", "medicina", "consulta"], [14, 9], (t, x, y) => {
    pix(t, x, y, [
        ".3444443......",
        "344444443.....",
        "34555554k..ee.",
        "345555543kdwwc",
        "344444443.dwrc",
        "344444443.dwwc",
        ".3333332..kcc.",
        "..k.......k...",
        "..kkkkkkkkk..."
    ], { ...M("#3A4A66"), ...S(P.acoClaro), r: hex(P.vermelho) });
});
tampo("maleta", "Maleta de médico", G.med, ["maleta", "medicina", "plantão"], [13, 11], (t, x, y) => {
    pix(t, x, y, [
        "....3443.....",
        "...3....3....",
        ".34555555543.",
        "3455555555432",
        "34555yyy55432",
        "34555wrw55432",
        "34555rrr55432",
        "34555wrw55432",
        "3445555554432",
        "2333333333321",
        ".11111111111."
    ], { ...M("#6B3A28"), y: hex(P.ouro), r: hex(P.vermelho) });
});
tampo("martelo", "Martelo de reflexos", G.med, ["neurologia", "exame", "medicina"], [13, 6], (t, x, y) => {
    pix(t, x, y, [
        "r............",
        "rR...........",
        "rRrdeeeeeeeec",
        "rrrdcccccccqq",
        "rr...........",
        "r............"
    ], { ...S(P.acoClaro), r: hex("#C8404E"), R: hex("#F08A94") });
});
tampo("remedios", "Frascos de remédio", G.med, ["remédio", "farmácia", "medicina"], [11, 10], (t, x, y) => {
    pix(t, x, y, [
        ".www.......",
        ".wWw..www..",
        "45554.wWw..",
        "4www4345543",
        "4wrw434www3",
        "4www434wbw3",
        "45554.4www3",
        "34443.45543",
        ".....334443",
        "......2222."
    ], { ...M("#D98A3D"), W: hex("#E9E6E0"), r: hex(P.vermelho), b: hex(P.azul) });
});

/* mais umas coisas de tampo, bem brasileiras */
tampo("orquidea", "Orquídea", G.plantas, ["planta", "flor", "orquídea"], [11, 17], (t, x, y) => {
    pix(t, x, y, [
        "...5w5.....",
        "..5wyw5....",
        "...5w5g....",
        ".......g5w5",
        "......g5wyw",
        ".....g..5w5",
        ".5w5.g.....",
        "5wyw5g.....",
        ".5w5.g.....",
        ".....g.....",
        ".hg..g..gh.",
        ".hhg.g.ghh.",
        "..hhgggh...",
        ".eeeeeeeed.",
        ".deeeeedc..",
        "..deeedc...",
        "..cdddcb..."
    ], { ...M("#C77BD6"), ...S("#EDE8DD"), y: hex(P.florAmarela), g: rampa(P.folhaEscura)[3], h: rampa(P.folha)[3] });
});
tampo("bandeirinha-brasil", "Bandeirinha do Brasil", G.mesa, ["brasil", "bandeira"], [12, 14], (t, x, y) => {
    pix(t, x, y, [
        "f...........",
        "dGGGGGGGGGG.",
        "dGGGGYYGGGG.",
        "dGGYYBBYYGG.",
        "dGYYBwwBYYG.",
        "dGGYYBBYYGG.",
        "dGGGGYYGGGG.",
        "dggggggggg..",
        "d...........",
        "d...........",
        "d...........",
        "d...........",
        "cddc........",
        "bbbba......."
    ], { ...S(P.acoClaro), G: hex("#2E9B4F"), g: hex("#1F7A3A"), Y: hex("#F7D23E"), B: hex("#2A4FA8") });
});
tampo("garrafa-termica", "Garrafa térmica de café", G.mesa, ["café", "térmica", "copa"], [8, 14], (t, x, y) => {
    pix(t, x, y, [
        "..qqq...",
        ".qqqqq..",
        ".deeec..",
        "45555432",
        "4555543.",
        "4wwww43.",
        "4w55w432",
        "4wwww4.2",
        "455554.2",
        "4555543.",
        "4555543.",
        "4555543.",
        "3444432.",
        ".33332.."
    ], { ...M(P.vermelho), ...S(P.acoClaro) });
});
tampo("chimarrao", "Cuia de chimarrão", G.mesa, ["chimarrão", "mate", "sul"], [8, 12], (t, x, y) => {
    pix(t, x, y, [
        "......e.",
        ".....e..",
        "....e...",
        ".gGge...",
        "dGgGed..",
        "4555543.",
        "45555432",
        "45555432",
        "34555432",
        ".344432.",
        "..dddc..",
        ".cdddcb."
    ], { ...M("#7A4A2A"), ...S(P.acoClaro), g: hex("#5E9247"), G: hex("#8DBF5A") });
});
tampo("pao-de-queijo", "Pão de queijo", G.mesa, ["lanche", "pão de queijo", "minas"], [11, 8], (t, x, y) => {
    pix(t, x, y, [
        "....455....",
        "..4554554..",
        ".455545554.",
        ".3454345543",
        "deeeeeeeeec",
        "cdddddddddb",
        ".ccccccccb.",
        "..bbbbbbb.."
    ], { ...M("#E8C56B"), ...S("#F5F1E8") });
});

/* ==================== NO CHÃO ==================== */
const pixB = (t, x, base, linhas, p) => pix(t, x, base - linhas.length, linhas, p);
/** Folha comprida que afina na ponta, da base (x0, y0) à ponta (x1, y1). */
function lamina(t, x0, y0, x1, y1, larg, cor, beira) {
    const r = rampa(cor), n = Math.max(Math.abs(y1 - y0), Math.abs(x1 - x0));
    for (let k = 0; k <= n; k++) {
        const u = k / n, cx = x0 + (x1 - x0) * u, cy = y0 + (y1 - y0) * u, w = Math.max(1, Math.round(larg * (1 - u ** 1.6)));
        for (let i = 0; i < w; i++) {
            const c = i === 0 ? (beira ? hex(beira) : r[5]) : i === w - 1 && w > 1 ? r[1] : (k + i) % 5 === 0 ? r[2] : r[3];
            t.ponto(Math.round(cx - w / 2 + i), Math.round(cy), c);
        }
    }
}
function vaso(t, x, base, w, h, cor, faixa) {
    cilindro(t, x, base - h, w, h, cor, { corBoca: "#2A1F18" });
    const r = rampa(cor);
    t.ret(x, base - h + 1, w, 2, r[4]); t.ret(x, base - h + 3, w, 1, r[1]);
    if (faixa) t.ret(x + 1, base - Math.round(h / 2), w - 2, 2, hex(faixa));
}

/* espada-de-são-jorge */
chao("planta-espada", "Espada-de-são-jorge", G.plantas, ["planta", "espada"], 30, (t, x, b) => {
    for (const [dx, tx, alt, l] of [[4, 1, 17, 3], [10, 13, 18, 3], [5, 4, 26, 3], [9, 10, 24, 3], [7, 7, 28, 4], [3, 0, 11, 2], [11, 14, 12, 2]]) lamina(t, x + dx, b - 9, x + tx, b - 9 - alt, l, "#3E7A4E", "#D6CF6A");
    vaso(t, x + 1, b, 13, 11, "#E9E4D8");
});
/* figueira-lira num cesto de palha */
chao("planta-figueira", "Figueira-lira", G.plantas, ["planta", "árvore", "ficus"], 44, (t, x, b) => {
    const tr = rampa("#6B4A30"), f = rampa("#3F8A4C");
    t.ret(x + 8, b - 34, 2, 24, tr[2]); t.ret(x + 8, b - 34, 1, 24, tr[4]);
    const folhas = [[9, -40, 5, 4, 4], [4, -36, 4, 5, 3], [14, -35, 4, 5, 2], [9, -32, 5, 4, 3], [3, -28, 4, 4, 4], [15, -27, 4, 5, 2], [8, -25, 4, 4, 3], [13, -20, 4, 4, 2], [4, -20, 4, 4, 3], [9, -43, 3, 3, 4]];
    for (const [dx, dy, rx, ry, k] of folhas) {
        t.elipse(x + dx + .5, b + dy + 1, rx, ry, f[Math.max(0, k - 2)]);
        t.elipse(x + dx, b + dy, rx, ry, f[k]);
        t.elipse(x + dx - 1, b + dy - 1, rx - 1.6, ry - 1.6, f[Math.min(5, k + 1)]);
        t.linha(x + dx - rx + 1, b + dy + ry - 2, x + dx + rx - 2, b + dy - ry + 2, f[Math.max(0, k - 2)]);
    }
    // o cesto: palha trançada
    const c = rampa("#C9A66B");
    for (let j = 0; j < 12; j++) for (let i = 0; i < 14; i++) {
        const dentro = !((j > 9 && (i < 1 || i > 12)) || (j > 10 && (i < 2 || i > 11)));
        if (dentro) t.ponto(x + 2 + i, b - 12 + j, c[((i >> 1) + j) & 1 ? (i < 3 ? 5 : i > 10 ? 2 : 4) : (i > 10 ? 1 : 2)]);
    }
    t.ret(x + 2, b - 12, 14, 1, c[5]); t.ret(x + 3, b - 11, 12, 1, hex("#2A1F18"));
});
/* samambaia num suporte de madeira */
chao("planta-samambaia", "Samambaia no suporte", G.plantas, ["planta", "samambaia"], 34, (t, x, b) => {
    const m = rampa(P.nogueira), f = rampa("#4E9A4A");
    // tripé
    t.linha(x + 6, b - 14, x + 3, b - 1, m[3]); t.linha(x + 13, b - 14, x + 16, b - 1, m[2]); t.linha(x + 10, b - 14, x + 10, b - 2, m[1]);
    t.ret(x + 4, b - 8, 12, 1, m[2]);
    vaso(t, x + 4, b - 13, 12, 8, "#EDE8DD");
    // as frondes caem para os lados
    for (const [ang, comp, s] of [[-2.9, 12, 1], [-0.25, 12, 2], [-2.4, 13, 3], [-0.75, 13, 4], [-1.9, 12, 5], [-1.25, 12, 6], [-1.57, 11, 7], [-3.2, 9, 8], [0.05, 9, 9]]) {
        for (let k = 1; k <= comp; k++) {
            const px = x + 10 + Math.cos(ang) * k * .95, py = b - 22 + Math.sin(ang) * k * .8 + (k * k) / 20;
            t.ponto(px, py, f[2]);
            if (k > 1) { t.ponto(px, py - 1, f[k % 2 ? 4 : 3]); t.ponto(px + (Math.cos(ang) < 0 ? 1 : -1) * 0, py + 1, f[(k + s) % 3 ? 3 : 1]); if (k % 2 === 0 && k < comp - 1) { t.ponto(px, py - 2, f[5]); t.ponto(px, py + 2, f[2]); } }
        }
    }
});
/* zamioculca: hastes com folhas pares, bem brilhantes */
chao("planta-zamioculca", "Zamioculca", G.plantas, ["planta", "zamioculca"], 30, (t, x, b) => {
    const f = rampa("#2F7A45");
    for (const [x0, x1, alt] of [[7, 2, 15], [8, 13, 16], [7, 6, 20], [8, 10, 19], [7, 0, 9], [8, 15, 10]]) {
        for (let k = 0; k <= alt; k++) {
            const u = k / alt, px = Math.round(x + x0 + (x1 - x0) * u * u), py = b - 10 - k;
            t.ponto(px, py, f[1]);
            if (k > 2 && k % 3 === 0) { t.ret(px - 3, py - 1, 3, 2, f[4]); t.ponto(px - 3, py - 1, f[5]); t.ret(px + 1, py - 1, 3, 2, f[2]); t.ponto(px + 1, py - 1, f[3]); }
        }
        t.ret(Math.round(x + x1) - 1, b - 12 - alt, 2, 2, f[4]);
    }
    vaso(t, x + 1, b, 14, 11, "#2E2C30", P.ouro);
});
/* cacto grande de chão */
chao("planta-cacto", "Cacto mandacaru", G.plantas, ["planta", "cacto", "sertão"], 34, (t, x, b) => {
    pixB(t, x, b - 9, [
        ".....F.......",
        "....4554.....",
        "....45543....",
        "....45543....",
        "....45543.45.",
        "45..45543.454",
        "454.45543.453",
        "454.45543.453",
        "454.455434543",
        "4544455444432",
        "34444554332..",
        ".333455432...",
        "....45543....",
        "....45543....",
        "....45543....",
        "....45543....",
        "....45543...."
    ], { ...M("#4E9A58"), F: hex(P.flor) });
    for (const [i, j] of [[6, 3], [5, 7], [7, 11], [6, 14], [1, 6], [11, 5], [11, 8]]) t.ponto(x + i, b - 26 + j, rampa("#4E9A58")[5]);
    vaso(t, x + 1, b, 12, 10, P.terracota);
});

/* ---------- tapetes (vão por baixo de tudo) ---------- */
function tapete(nome, rotulo, cor, w, h, pintar, redondo = false) {
    movel(`dec-tapete-${nome}`, { w: Math.ceil((w + 4) / 32), h: 1, mascara: ".".repeat(Math.ceil((w + 4) / 32)), rasteiro: true, sombra: false, margem: 3, decor: { rotulo, grupo: G.tapetes, tags: ["tapete", "chão"], lugar: "chao", cor } }, (t, x, y) => {
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            if (redondo && ((i + .5 - w / 2) / (w / 2)) ** 2 + ((j + .5 - h / 2) / (h / 2)) ** 2 > 1) continue;
            let c = pintar(i, j, w, h);
            const n = h2(i, j, 707);
            if (n < .1) c = mistura(c, "#000000", .1); else if (n > .92) c = mistura(c, "#FFFFFF", .1);
            t.ponto(x + 2 + i, y + j, c);
        }
        // franja nas duas pontas
        if (!redondo) for (let j = 0; j < h; j += 2) { t.ponto(x + 1, y + j, hex("#EDE3CC")); t.ponto(x, y + j, [237, 227, 204, 160]); t.ponto(x + 2 + w, y + j, hex("#D9CDB2")); t.ponto(x + 3 + w, y + j, [217, 205, 178, 160]); }
    });
}
const moldura = (i, j, w, h, n) => Math.min(i, j, w - 1 - i, h - 1 - j) < n;
tapete("persa", "Tapete persa", "#8E3440", 44, 26, (i, j, w, h) => {
    const b = Math.min(i, j, w - 1 - i, h - 1 - j), v = rampa("#8E3440"), o = rampa(P.ouro), a = rampa("#2E4A7A");
    if (b === 0) return v[1];
    if (b === 1 || b === 3) return o[3];
    if (b === 2) return (i + j) % 3 === 0 ? o[5] : a[3];
    const dx = Math.abs(i - (w - 1) / 2), dy = Math.abs(j - (h - 1) / 2), d = dx / 9 + dy / 6;
    if (d < .45) return o[4];
    if (d < .8) return a[3];
    if (d < 1) return o[3];
    if ((i + j) % 6 === 0 || (i - j + 60) % 6 === 0) return v[2];
    if (i % 6 === 3 && j % 6 === 3) return o[4];
    return v[3];
});
tapete("listrado", "Tapete listrado", "#3F6FA8", 44, 26, (i, j, w, h) => {
    const k = j % 9;
    return hex(k < 3 ? "#3F6FA8" : k < 4 ? "#F0E8D6" : k < 6 ? "#7FB7E6" : k < 7 ? "#F0E8D6" : "#2E4A7A");
});
tapete("geometrico", "Tapete geométrico", "#D8AE4E", 44, 26, (i, j, w, h) => {
    if (moldura(i, j, w, h, 1)) return hex("#3A2E26");
    const k = (i + Math.abs((j % 8) - 4) + 200) % 8;
    return hex(k < 2 ? "#3A2E26" : k < 5 ? "#D8AE4E" : "#F0E8D6");
});
tapete("xadrez", "Tapete xadrez", "#3F7B55", 44, 26, (i, j) => {
    const n = ((i >> 2) & 1) + ((j >> 2) & 1);
    return hex(n === 0 ? "#EEF0E4" : n === 1 ? "#8DBF9A" : "#3F7B55");
});
tapete("kilim", "Tapete kilim", "#E08B45", 44, 26, (i, j, w, h) => {
    if (moldura(i, j, w, h, 2)) return hex(((i + j) >> 1) & 1 ? "#E08B45" : "#F0E8D6");
    const d = Math.abs((i % 12) - 6) + Math.abs((j % 12) - 6);
    return hex(["#D9728F", "#F0E8D6", "#E08B45", "#2F6E6C", "#F0E8D6", "#D9728F", "#E08B45"][Math.floor(d / 2) % 7]);
});
tapete("pelego", "Tapete felpudo", "#EFE9DC", 40, 24, (i, j, w, h) => {
    const r = rampa("#EFE9DC");
    return r[h2(i, j >> 1, 708) < .25 ? 2 : h2(i >> 1, j, 709) > .7 ? 5 : 4];
}, true);
for (const [n, c1, c2] of [["trancado-azul", "#3F6FA8", "#7FB7E6"], ["trancado-terra", "#B86B43", "#E8C56B"]]) tapete(n, "Tapete redondo trançado", c1, 30, 20, (i, j, w, h) => {
    const d = Math.sqrt(((i + .5 - w / 2) / (w / 2)) ** 2 + ((j + .5 - h / 2) / (h / 2)) ** 2), anel = Math.floor(d * 6);
    const r = rampa(anel % 2 ? c1 : c2);
    return r[(Math.floor(Math.atan2(j - h / 2, i - w / 2) * 7 + anel) & 1) ? 3 : 4];
}, true);
movel("dec-capacho", { mascara: ".", rasteiro: true, sombra: false, margem: 3, decor: { rotulo: "Capacho", grupo: G.tapetes, tags: ["capacho", "tapete", "entrada"], lugar: "chao" } }, (t, x, y) => {
    const r = rampa("#B08A5A");
    for (let j = 0; j < 13; j++) for (let i = 0; i < 24; i++) t.ponto(x + i, y + j, moldura(i, j, 24, 13, 1) ? hex("#3A2E26") : r[h2(i, j, 710) < .3 ? 2 : h2(i, j, 711) > .8 ? 4 : 3]);
    // "OI!" em letra de 5px
    pix(t, x + 6, y + 4, [".qq..qqq.q", "q..q..q..q", "q..q..q..q", "q..q..q...", ".qq..qqq.q"]);
});

/* ---------- assentos e móveis pequenos ---------- */
for (const c of ["vinho", "azul", "ouro", "verde"]) chao(`puff-${c}`, "Puff", G.chao, ["puff", "assento"], 15, (t, x, b) => {
    const r = rampa(CORES[c]);
    esfera(t, x + 9, b - 7, 9, 7, CORES[c]);
    t.ret(x + 2, b - 3, 14, 3, r[1]); t.ret(x + 3, b - 1, 12, 1, r[0]);
    // costura e botão
    for (let i = 2; i < 16; i += 2) t.ponto(x + i, b - 4, r[2]);
    t.ponto(x + 8, b - 11, r[1]); t.ponto(x + 9, b - 11, r[5]);
}, { cor: CORES[c] });
chao("banqueta", "Banqueta de madeira", G.chao, ["banco", "assento"], 15, (t, x, b) => {
    pixB(t, x, b, [
        ".deeeeeeeed..",
        "deeeeeeeeeec.",
        "cddddddddddb.",
        ".c.b....c.b..",
        ".c.b....c.b..",
        ".c.b....c.b..",
        ".cccccccccb..",
        ".c.b....c.b..",
        ".c.b....c.b..",
        ".c.b....c.b..",
        ".c.b....c.b..",
        "cc.b....cc.b."
    ], S(P.carvalho));
});
chao("mesinha", "Mesinha de apoio", G.chao, ["mesa", "apoio"], 18, (t, x, b) => {
    const m = rampa(P.nogueira);
    t.elipse(x + 8, b - 14, 8, 3.2, m[1]); t.elipse(x + 8, b - 15, 8, 3.2, m[4]); t.elipse(x + 7, b - 15.5, 5.5, 1.6, m[5]);
    t.ret(x + 7, b - 12, 2, 10, m[2]); t.ret(x + 7, b - 12, 1, 10, m[3]);
    t.linha(x + 8, b - 3, x + 2, b - 1, m[2]); t.linha(x + 8, b - 3, x + 14, b - 1, m[1]); t.ret(x + 7, b - 2, 2, 2, m[1]);
});
for (const [c, cor] of [["branco", "#E9E6E0"], ["azul", "#3F6FA8"], ["vinho", "#8E3440"]]) chao(`gaveteiro-${c}`, "Gaveteiro com rodinhas", G.chao, ["gaveta", "arquivo", "móvel"], 23, (t, x, b) => {
    const r = rampa(cor), a = rampa(P.acoClaro);
    t.ret(x, b - 22, 15, 5, r[4]); t.ret(x, b - 22, 15, 1, r[5]); t.ret(x + 14, b - 21, 1, 4, r[3]);   // tampo
    t.ret(x, b - 17, 15, 15, r[2]); t.ret(x + 13, b - 17, 2, 15, r[1]);
    for (let k = 0; k < 3; k++) { const gy = b - 16 + k * 5; t.ret(x + 1, gy, 12, 4, r[3]); t.ret(x + 1, gy, 12, 1, r[4]); t.ret(x + 5, gy + 1, 4, 1, a[5]); t.ret(x + 5, gy + 2, 4, 1, a[1]); }
    t.ret(x + 1, b - 2, 3, 2, hex("#2B2724")); t.ret(x + 11, b - 2, 3, 2, hex("#2B2724"));
}, { cor });
chao("estante-baixa", "Estante baixa", G.chao, ["estante", "livros", "móvel"], 26, (t, x, b) => {
    const m = rampa(P.carvalho), cores = [P.vinho, P.azul, P.ouro, P.verde, "#E9E6E0", P.roxo, P.laranja, P.petroleo];
    t.ret(x, b - 25, 30, 4, m[4]); t.ret(x, b - 25, 30, 1, m[5]); t.ret(x + 29, b - 24, 1, 3, m[3]);
    t.ret(x, b - 21, 30, 21, m[2]); t.ret(x + 28, b - 21, 2, 21, m[1]);
    for (let p = 0; p < 2; p++) {
        const py = b - 20 + p * 10;
        t.ret(x + 1, py, 27, 9, hex("#4A3423")); t.ret(x + 1, py, 27, 1, hex("#33241A"));
        let xx = x + 2, k = p * 3;
        while (xx < x + 26) {
            if (p === 1 && k === 7) { // um vasinho na prateleira de baixo
                t.ret(xx + 1, py + 5, 4, 4, rampa(P.terracota)[3]); folhagem(t, xx + 3, py + 3, 3, P.folha, 4, 4); xx += 7; k++; continue;
            }
            const w = 2 + ((k * 7) % 3), alt = 6 + ((k * 5) % 3), r = rampa(cores[k % cores.length]);
            t.ret(xx, py + 9 - alt, w, alt, r[3]); t.ret(xx, py + 9 - alt, 1, alt, r[5]); if (w > 2) t.ret(xx + 1, py + 11 - alt, w - 1, 1, hex(P.ouroClaro));
            xx += w + (k % 4 === 3 ? 2 : 0); k++;
        }
    }
    t.ret(x, b - 1, 30, 1, m[0]);
}, { mascara: "x", margem: 4 });
chao("frigobar", "Frigobar", G.chao, ["geladeira", "bebida", "frigobar"], 26, (t, x, b) => {
    const r = rampa("#D9DDE2"), a = rampa(P.aco);
    t.ret(x, b - 25, 16, 4, r[4]); t.ret(x, b - 25, 16, 1, r[5]);
    t.ret(x, b - 21, 16, 20, r[3]); t.ret(x + 14, b - 21, 2, 20, r[1]); t.ret(x, b - 21, 1, 20, r[5]);
    t.ret(x, b - 14, 14, 1, r[1]); t.ret(x + 11, b - 19, 1, 4, a[1]); t.ret(x + 11, b - 12, 1, 6, a[1]);
    // ímãs e um bilhete
    t.ret(x + 3, b - 19, 2, 2, hex(P.vermelho)); t.ret(x + 6, b - 18, 2, 2, hex(P.florAmarela)); t.ret(x + 3, b - 11, 5, 5, hex("#FBEE9E")); t.ret(x + 4, b - 9, 3, 1, hex("#8C8474")); t.ponto(x + 5, b - 11, hex(P.azul));
    t.ret(x + 1, b - 1, 14, 1, hex("#2B2724"));
});
chao("caixa", "Caixa de mudança", G.chao, ["caixa", "mudança", "papelão"], 16, (t, x, b) => {
    const r = rampa("#C49A62");
    pixB(t, x, b, [
        ".4555555555555554.",
        "455555555555555543",
        "444444tttt44444443",
        "333333tttt33333332",
        "333333tttt33333332",
        "333333333333333332",
        "33rrr3333333333332",
        "33r3r3333333333332",
        "33rrr3333333ww3332",
        "333333333333ww3332",
        "333333333333333332",
        "333333333333333332",
        "233333333333333321",
        ".2222222222222221."
    ], { ...M("#C49A62"), t: hex("#E8D8B0"), r: hex(P.vermelho) });
    t.ret(x + 1, b - 12, 16, 1, r[1]);
});
chao("cesto-aco", "Cesto de papel", G.chao, ["lixo", "cesto"], 14, (t, x, b) => {
    const a = rampa(P.aco);
    for (let j = 0; j < 12; j++) { const rec = j > 8 ? 1 : 0; for (let i = rec; i < 11 - rec; i++) t.ponto(x + i, b - 12 + j, ((i + j) & 1) ? a[i < 3 ? 5 : i > 7 ? 2 : 4] : hex("#3A3A40")); }
    t.ret(x, b - 13, 11, 1, a[5]); t.ret(x, b - 12, 11, 1, a[2]);
    // papel amassado aparecendo
    t.ret(x + 3, b - 15, 4, 2, hex("#F6F1E3")); t.ponto(x + 6, b - 14, hex("#C9C2B2")); t.ponto(x + 7, b - 14, hex("#F6F1E3"));
});
chao("mochila", "Mochila", G.chao, ["mochila", "bolsa"], 18, (t, x, b) => {
    pixB(t, x, b, [
        ".....3443.....",
        "....3....3....",
        "...45555543...",
        "..4555555543..",
        ".455555555543.",
        ".455yy5555543.",
        ".455555555543.",
        ".4qqqqqqqqq43.",
        ".455555555543.",
        ".45eeeeeee543.",
        ".45edddddc543.",
        ".45edddddc543.",
        ".45edd~ddc543.",
        ".45cccccccb43.",
        ".344444444432.",
        "..3333333332.."
    ], { ...M("#3F6FA8"), ...S("#2E4A7A"), y: hex(P.ouro) });
});
chao("bolsa", "Bolsa", G.chao, ["bolsa"], 14, (t, x, b) => {
    pixB(t, x, b, [
        "...dddddd....",
        "..d......d...",
        "..d......d...",
        ".4555555554..",
        "45555555553..",
        "455555555532.",
        "4555yy555532.",
        "4555yy555532.",
        "455555555532.",
        "455555555532.",
        "344444444432.",
        ".3333333332.."
    ], { ...M("#B86B43"), ...S("#6B3A22"), y: hex(P.ouro) });
});
chao("guarda-chuva", "Porta-guarda-chuva", G.chao, ["guarda-chuva", "chuva"], 26, (t, x, b) => {
    pixB(t, x, b, [
        "..dd......",
        ".d..d.....",
        "....d.....",
        "....d..r..",
        "...4d4.r..",
        "...454.R..",
        "...454rRr.",
        "...454rRr.",
        "...454rRr.",
        "...454rRr.",
        "..e454rRe.",
        ".deeeeeedc",
        ".deeeeeedc",
        ".dekekekdc",
        ".deeeeeedc",
        ".dekekekdc",
        ".deeeeeedc",
        ".dekekekdc",
        ".deeeeeedc",
        ".cddddddcb",
        "..cccccc.."
    ], { ...M("#2E4A7A"), ...S(P.acoClaro), r: hex("#A63A3A"), R: hex(P.vermelho) });
});
chao("luminaria-piso", "Luminária de piso", G.chao, ["luz", "luminária"], 46, (t, x, b) => {
    const a = rampa("#3A3A40"), o = rampa(P.ouro);
    // a luz cai da cúpula
    for (let j = 0; j < 14; j++) for (let i = -j * .5 - 1; i <= 7 + j * .5; i++) if (((Math.round(i) + j) & 1) === 0) t.ponto(x + 2 + i, b - 34 + j, [255, 236, 170, 70 - j * 4]);
    t.ret(x + 11, b - 40, 1, 38, a[3]); t.ret(x + 12, b - 40, 1, 38, a[1]);
    t.linha(x + 11, b - 40, x + 6, b - 44, a[3]); t.ret(x + 5, b - 44, 2, 3, a[2]);
    pix(t, x, b - 42, [
        "...deeec...",
        "..dfeeedc..",
        ".dfeeeeedc.",
        "dfeeeeeeedc",
        "d^^^^^^^^^c"
    ], S(P.ouro));
    t.elipse(x + 11.5, b - 2, 5, 2, a[1]); t.elipse(x + 11.5, b - 3, 5, 2, a[3]); t.ret(x + 8, b - 4, 4, 1, a[5]);
    void o;
});
chao("ventilador", "Ventilador de coluna", G.chao, ["ventilador", "calor"], 36, (t, x, b, o) => {
    const q = o.quadro ?? 0, a = rampa(P.acoClaro), g = rampa("#3A3A40"), pa = rampa("#6F8FA8");
    t.ret(x + 7, b - 20, 2, 17, a[3]); t.ret(x + 8, b - 20, 1, 17, a[1]);
    t.elipse(x + 8, b - 2, 6, 2.2, g[1]); t.elipse(x + 8, b - 3, 6, 2.2, g[3]);
    // a grade: aro escuro, fundo cinza-azulado, e as três pás girando
    t.disco(x + 8, b - 28, 8.4, g[2]); t.disco(x + 8, b - 28, 7.2, hex("#C9D6DE"));
    for (let k = 0; k < 3; k++) { const ang = q * .52 + k * 2.094; t.disco(x + 8 + Math.cos(ang) * 3.6, b - 28 + Math.sin(ang) * 3.6, 2.6, pa[3]); t.disco(x + 8 + Math.cos(ang + .3) * 3.2, b - 28 + Math.sin(ang + .3) * 3.2, 1.6, pa[4]); }
    for (let k = 0; k < 12; k++) { const ang = k * .5236; for (const d of [5, 6.6]) t.ponto(x + 8 + Math.cos(ang) * d, b - 28 + Math.sin(ang) * d, [60, 60, 68, 150]); }
    t.disco(x + 8, b - 28, 1.7, g[3]); t.ponto(x + 7, b - 29, a[5]);
}, { animado: true });
chao("aquecedor", "Aquecedor", G.chao, ["aquecedor", "frio"], 17, (t, x, b, o) => {
    const r = rampa("#E9E6E0"), q = o.quadro ?? 0;
    for (let k = 0; k < 6; k++) { t.ret(x + k * 2, b - 14, 2, 12, r[k % 2 ? 3 : 4]); t.ret(x + k * 2, b - 14, 1, 12, r[5]); t.ponto(x + k * 2 + 1, b - 14, r[2]); }
    t.ret(x + 12, b - 15, 4, 13, r[3]); t.ret(x + 15, b - 15, 1, 13, r[1]); t.ret(x + 13, b - 13, 2, 2, hex(q & 1 ? "#FF7A4A" : P.vermelho)); t.ret(x + 13, b - 9, 2, 1, hex("#3A3A40"));
    t.ret(x + 1, b - 2, 2, 2, hex("#2B2724")); t.ret(x + 12, b - 2, 2, 2, hex("#2B2724"));
    for (let k = 0; k < 3; k++) t.ponto(x + 2 + k * 4 + [0, 1, 0, -1][(q + k) % 4], b - 17 - ((q + k) % 3), [255, 160, 110, 120]);
}, { animado: true });
chao("amplificador", "Amplificador", G.lazer, ["música", "guitarra", "som"], 18, (t, x, b) => {
    pixB(t, x, b, [
        "....3443........",
        ".34444444444443.",
        "3yyyyyyyyyyyyyy2",
        "3ykwkwkwkqqqrqy2",
        "3yyyyyyyyyyyyyy2",
        "34a4a4a4a4a4a442",
        "3a4a4a4a4a4a4a42",
        "34a4a4a4a4a4a442",
        "3a4a4a4a4a4a4a42",
        "34a4a4a4a4a4a442",
        "3a4a4a4a4a4a4a42",
        "34a4a4a4a4a4a442",
        "3a4a4a4a4a4a4a42",
        "2333333333333321",
        ".22..........22."
    ], { ...M("#2E2C30"), a: hex("#4A4640"), y: hex(P.ouro), r: hex(P.vermelho) });
});
chao("violao", "Violão no suporte", G.lazer, ["violão", "música"], 34, (t, x, b) => {
    pixB(t, x, b, [
        "....qq......",
        "...qwwq.....",
        "...qwwq.....",
        "....qq......",
        "....ab......",
        "....ab......",
        "....ab......",
        "....ab......",
        "....ab......",
        "....ab......",
        "....ab......",
        "....ab......",
        "...4ab4.....",
        "..455b543...",
        ".45555543...",
        ".45555543...",
        "..455543....",
        "..4kkk43....",
        ".45kkk543...",
        "455kkk5543..",
        "4555555543..",
        "4555w55543..",
        "4555555543..",
        ".45555543...",
        "..344432....",
        "e..e..e.....",
        "e..e..e.....",
        ".e.e.e......",
        "..eee.......",
        ".eeeee......"
    ], { ...M("#C8853F"), a: hex("#5E3626"), b: hex("#3B2A22"), e: hex("#3A3A40") });
});
chao("skate", "Skate encostado", G.lazer, ["skate", "esporte"], 30, (t, x, b) => {
    const r = rampa("#D9A869"), a = rampa(P.acoClaro), arte = [P.vermelho, P.florAmarela, "#3F8FD0"];
    for (let j = 0; j < 27; j++) {
        const pta = Math.min(j, 26 - j), rec = pta === 0 ? 2 : pta === 1 ? 1 : 0;
        for (let i = 1 + rec; i < 8 - rec; i++) {
            let c = i === 1 + rec ? r[5] : i === 7 - rec ? r[1] : r[3];
            if (j > 8 && j < 18 && i > 1 && i < 7) c = hex(arte[Math.floor((i + j) / 3) % 3]);
            t.ponto(x + i, b - 27 + j, c);
        }
    }
    for (const ty of [b - 23, b - 7]) { t.ret(x + 1, ty, 7, 2, a[3]); t.ret(x + 1, ty, 7, 1, a[5]); for (const wx of [x, x + 8]) { t.ret(wx, ty - 1, 1, 4, hex("#F2EDE0")); t.ponto(wx, ty + 2, hex("#B9AE98")); } }
});
for (const [c, cor] of [["azul", "#4F9BC9"], ["rosa", "#D9728F"]]) chao(`bola-pilates-${c}`, "Bola de pilates", G.lazer, ["bola", "pilates", "exercício"], 18, (t, x, b) => {
    esfera(t, x + 8.5, b - 8.5, 8.5, 8.5, cor);
    const r = rampa(cor);
    for (let i = 2; i < 15; i++) t.ponto(x + i, b - 8 + Math.round(Math.sin((i - 2) / 13 * Math.PI) * 2), r[2]);
    t.ponto(x + 5, b - 13, [255, 255, 255, 220]); t.ponto(x + 4, b - 12, [255, 255, 255, 150]);
}, { cor });
chao("halteres", "Halteres e kettlebell", G.lazer, ["exercício", "academia", "peso"], 12, (t, x, b) => {
    pixB(t, x, b, [
        "..........344...",
        ".........3...4..",
        ".........3...4..",
        "45.....45.45554.",
        "453ddd453455554.",
        "453ccc4534555543",
        "45.....45345543.",
        "33.....33.33332."
    ], { ...M("#3C3A3D"), ...S(P.acoClaro) });
});
chao("tapete-yoga", "Tapete de yoga enrolado", G.lazer, ["yoga", "exercício"], 22, (t, x, b) => {
    pixB(t, x, b, [
        ".4554.",
        "45ww54",
        "45w554",
        "455553",
        "455553",
        "qqqqqq",
        "455553",
        "455553",
        "455553",
        "455553",
        "455553",
        "455553",
        "455553",
        "qqqqqq",
        "455553",
        "455553",
        "455553",
        "344432",
        ".3332."
    ], M("#7B5EA8"));
});
chao("prancha-surf", "Prancha de surfe", G.lazer, ["surfe", "praia", "esporte"], 46, (t, x, b) => {
    const r = rampa("#F0EBDD");
    for (let j = 0; j < 44; j++) {
        const u = j / 43, w = Math.round(1 + 4 * Math.sin(Math.min(1, u * 1.25) * Math.PI * .5) * (u > .85 ? 1 - (u - .85) * 2.5 : 1));
        for (let i = -w; i <= w; i++) t.ponto(x + 5 + i, b - 44 + j, i === -w ? r[5] : i === w ? r[1] : r[4]);
        if (j > 6 && j < 40) t.ponto(x + 5, b - 44 + j, hex("#C8743A"));
        if (j > 14 && j < 22) for (let i = -w + 1; i < w; i++) if (i !== 0) t.ponto(x + 5 + i, b - 44 + j, hex(j < 17 ? "#4F9BC9" : j < 19 ? P.florAmarela : P.vermelho));
    }
});

/* ---------- bandeiras e marca ---------- */
chao("bandeira-brasil", "Bandeira do Brasil", G.chao, ["brasil", "bandeira"], 40, (t, x, b) => {
    const a = rampa(P.acoClaro), o = rampa(P.ouro);
    t.ret(x + 1, b - 37, 1, 35, a[4]); t.ret(x + 2, b - 37, 1, 35, a[1]);
    t.ret(x, b - 39, 4, 2, o[4]); t.ponto(x + 1, b - 40, o[5]);
    // o pano, com uma dobra
    for (let j = 0; j < 12; j++) for (let i = 0; i < 16; i++) {
        const onda = Math.round(Math.sin(i / 3.2) * 1.2), yy = b - 36 + j + onda, cx = i - 7.5, cy = j - 5.5;
        let c = "#2E9B4F";
        if (Math.abs(cx) / 7 + Math.abs(cy) / 5 < 1) c = "#F7D23E";
        if (cx * cx + cy * cy < 9.5) c = "#2A4FA8";
        if (cx * cx + cy * cy < 9.5 && Math.abs(cy + cx * .25 + .3) < .8) c = "#F5F1E8";
        const dobra = Math.sin(i / 3.2 + 1.2) < -.55;
        t.ponto(x + 3 + i, yy, dobra ? mistura(c, "#0A2A1A", .28) : hex(c));
    }
    t.elipse(x + 2, b - 2, 4, 1.6, a[1]); t.elipse(x + 2, b - 3, 4, 1.6, o[3]);
});
chao("banner-imperio", "Banner da Império", G.chao, ["império", "marca", "banner"], 44, (t, x, b) => {
    const a = rampa(P.acoClaro);
    t.ret(x + 8, b - 6, 1, 5, a[2]); t.linha(x + 8, b - 2, x + 2, b - 1, a[3]); t.linha(x + 8, b - 2, x + 14, b - 1, a[1]);
    t.ret(x, b - 43, 17, 2, a[4]); t.ret(x, b - 42, 17, 1, a[1]);
    for (let j = 0; j < 35; j++) for (let i = 0; i < 15; i++) t.ponto(x + 1 + i, b - 41 + j, hex(i === 0 ? "#3B342E" : i === 14 ? "#14110E" : j > 28 ? "#2B2420" : "#211C18"));
    t.ret(x + 1, b - 41, 15, 1, hex(P.ouro)); t.ret(x + 1, b - 13, 15, 1, hex(P.ouroVelho));
    pix(t, x + 2, b - 36, EMBLEMA_13, S(P.ouro));
    for (let i = 0; i < 9; i += 2) t.ponto(x + 4 + i, b - 16, hex(P.ouroClaro));
    for (let i = 0; i < 7; i += 2) t.ponto(x + 5 + i, b - 10, hex(P.ouroVelho));
    t.ret(x, b - 7, 17, 2, a[3]); t.ret(x, b - 6, 17, 1, a[1]);
});

/* ---------- a casa é de médicos ---------- */
chao("esqueleto", "Esqueleto de estudo", G.med, ["esqueleto", "anatomia", "medicina"], 44, (t, x, b) => {
    const a = rampa(P.aco);
    t.ret(x + 6, b - 43, 1, 41, a[3]); t.ret(x + 5, b - 43, 3, 1, a[4]);
    pixB(t, x, b - 4, [
        "....45554....",
        "...4555554...",
        "...5kk5kk5...",
        "...5kk5kk5...",
        "...455k554...",
        "....5k5k5....",
        "....45554....",
        "......5......",
        "..445555544..",
        ".4..45554..4.",
        ".4.4..5..4.4.",
        ".4..45554..4.",
        ".4.4..5..4.4.",
        ".4..45554..4.",
        ".4....5....4.",
        ".4....5....4.",
        ".5...454...5.",
        ".5..45554..5.",
        ".5.4555554.5.",
        "55.45.5.54.55",
        "...4.....4...",
        "...4.....4...",
        "...4.....4...",
        "...4.....4...",
        "...5.....5...",
        "...5.....5...",
        "...4.....4...",
        "...4.....4...",
        "...4.....4...",
        "...4.....4...",
        "...4.....4...",
        "..55.....55.."
    ], M("#EDE5D0"));
    pixB(t, x, b, ["...ddddddd...", "..dc.....cd..", ".qq.......qq."], S(P.aco));
});
chao("cabideiro", "Cabideiro com jaleco", G.med, ["jaleco", "medicina", "cabide"], 46, (t, x, b) => {
    const m = rampa(P.nogueira);
    t.ret(x + 7, b - 43, 2, 41, m[2]); t.ret(x + 7, b - 43, 1, 41, m[4]);
    t.ret(x + 6, b - 45, 4, 2, m[4]);
    t.linha(x + 7, b - 40, x + 1, b - 43, m[3]); t.linha(x + 8, b - 40, x + 14, b - 43, m[2]);
    t.linha(x + 7, b - 4, x + 2, b - 1, m[3]); t.linha(x + 8, b - 4, x + 13, b - 1, m[1]); t.ret(x + 7, b - 3, 2, 3, m[1]);
    // o jaleco, de frente: gola, mangas caídas, botões e bolsos
    pix(t, x + 2, b - 39, [
        "...4554....",
        "..453554...",
        ".45535554..",
        "4555355554.",
        "45553555543",
        "45253552543",
        "45253552543",
        "45253k52543",
        "45253552543",
        "45253552543",
        "34253k52432",
        ".3553555233",
        "..5535552..",
        "..5535k52..",
        "..5p35pp2..",
        "..5p35pp2..",
        "..5535552..",
        "..5535552..",
        "..5535552..",
        "..4434442..",
        "...33322..."
    ], { ...M("#F4F2EC"), p: rampa("#F4F2EC")[2] });
    // o estetoscópio pendurado no gancho da direita
    pix(t, x + 13, b - 42, [".33.", "3..3", "3..3", "3..3", ".33.", "..3.", "..3.", ".ee.", ".ee."], { 3: hex("#2E6E8E"), e: hex(P.acoClaro) });
}, { margem: 6 });
chao("balanca", "Balança de consultório", G.med, ["balança", "consulta", "medicina"], 40, (t, x, b) => {
    const r = rampa("#E9E6E0"), a = rampa(P.aco);
    t.ret(x + 6, b - 36, 2, 32, r[3]); t.ret(x + 6, b - 36, 1, 32, r[5]);
    t.ret(x + 1, b - 39, 12, 3, r[4]); t.ret(x + 1, b - 37, 12, 1, a[1]); t.ret(x + 4, b - 40, 2, 2, a[2]); t.ret(x + 9, b - 38, 2, 2, hex(P.vermelho));
    t.ret(x + 9, b - 30, 1, 18, a[3]); t.ret(x + 7, b - 30, 3, 1, a[3]);
    t.ret(x, b - 5, 14, 4, r[2]); t.ret(x, b - 6, 14, 2, hex("#3A3A40")); t.ret(x, b - 6, 14, 1, hex("#5A5A62")); t.ret(x + 13, b - 5, 1, 4, r[1]);
});

/* ---------- bichos ---------- */
function caminha(t, x, b, cor) {
    const r = rampa(cor), c = rampa("#F0E8D6");
    t.elipse(x + 11, b - 5, 11, 5.5, r[1]); t.elipse(x + 11, b - 6, 11, 5.5, r[3]); t.elipse(x + 10, b - 7, 9, 3.6, r[4]);
    t.elipse(x + 11, b - 6.5, 8.5, 3.6, c[2]); t.elipse(x + 11, b - 6, 8, 3, c[4]);
}
for (const [c, pelo, bed] of [["laranja", "#E0913F", "#3F6FA8"], ["cinza", "#8E8A94", "#8E3440"], ["preto", "#45414A", "#D8AE4E"]]) chao(`gato-${c}`, "Gato dormindo", G.bichos, ["gato", "bicho", "pet"], 15, (t, x, b, o) => {
    caminha(t, x, b, bed);
    const r = rampa(pelo), sobe = (o.quadro ?? 0) > 1 ? 1 : 0;
    // enrolado: o corpo é um feijão, a cabeça fica à esquerda, o rabo abraça
    t.elipse(x + 12, b - 7.5 - sobe * .5, 6.5, 3.4 + sobe * .5, r[2]); t.elipse(x + 12, b - 8 - sobe * .5, 6, 3, r[3]); t.elipse(x + 11, b - 9 - sobe * .5, 4, 1.6, r[4]);
    if (c === "preto") { t.elipse(x + 11, b - 9 - sobe * .5, 3.5, 1.2, r[5]); t.ponto(x + 6, b - 8, r[5]); }
    else for (const i of [10, 13, 16]) t.ret(x + i, b - 10 - sobe, 1, 3, r[1]);                      // listras
    t.disco(x + 6.5, b - 7, 2.8, r[3]); t.ponto(x + 5, b - 10, r[3]); t.ponto(x + 8, b - 10, r[3]); t.ponto(x + 5, b - 9, r[4]); t.ponto(x + 8, b - 9, r[4]);
    t.ponto(x + 5, b - 7, r[0]); t.ponto(x + 8, b - 7, r[0]); t.ponto(x + 6, b - 6, hex("#F29BB0")); t.ponto(x + 7, b - 6, hex("#F29BB0"));
    for (let i = 7; i <= 17; i++) t.ponto(x + i, b - 4 - (i > 15 ? i - 15 : 0), r[i % 4 === 0 ? 1 : 2]);     // o rabo
    if ((o.quadro ?? 0) === 3) { t.ponto(x + 3, b - 13, [255, 255, 255, 200]); t.ponto(x + 2, b - 15, [255, 255, 255, 140]); }   // zzz
}, { cor: pelo, animado: true });
chao("cachorro-caramelo", "Vira-lata caramelo", G.bichos, ["cachorro", "bicho", "pet", "caramelo"], 17, (t, x, b, o) => {
    caminha(t, x, b, "#4E7A5A");
    const r = rampa("#C98A4B"), q = o.quadro ?? 0;
    // o rabo abana atrás
    t.linha(x + 3, b - 7, x + 1 + (q & 1), b - 10 - (q & 1), r[2]); t.ponto(x + 1 + (q & 1), b - 11 - (q & 1), r[4]);
    // deitado, de cabeça erguida para a direita: orelha caída, focinho claro
    pix(t, x + 1, b - 14, [
        "..............12.....",
        ".............123443..",
        "....3333.....12344k43",
        "..334444433..1234444w",
        ".3444444444331234wwwk",
        "34444444444443333www.",
        "33444444444444333....",
        ".3333333333333322....",
        "..ww2......ww2......."
    ], { ...M("#C98A4B"), w: hex("#F2E3C8") });
    if (q === 2) t.ponto(x + 20, b - 8, hex("#F29BB0"));                                            // a linguinha
}, { animado: true });
chao("arranhador", "Arranhador de gato", G.bichos, ["gato", "arranhador", "pet"], 30, (t, x, b) => {
    const c = rampa("#C9A66B"), f = rampa("#8E3440");
    t.ret(x + 5, b - 22, 4, 20, c[3]); t.ret(x + 5, b - 22, 1, 20, c[5]); t.ret(x + 8, b - 22, 1, 20, c[1]);
    for (let j = 0; j < 20; j += 2) t.ret(x + 5, b - 22 + j, 4, 1, c[2]);
    t.ret(x, b - 26, 14, 4, f[3]); t.ret(x, b - 26, 14, 1, f[5]); t.ret(x, b - 23, 14, 1, f[1]);
    t.ret(x, b - 4, 14, 3, f[3]); t.ret(x, b - 4, 14, 1, f[4]); t.ret(x, b - 2, 14, 1, f[1]);
    t.ret(x + 12, b - 22, 1, 5, hex("#D9CDB2")); t.disco(x + 12.5, b - 16, 1.6, hex(P.florAmarela));
});
chao("aquario", "Aquário", G.bichos, ["peixe", "aquário"], 32, (t, x, b, o) => {
    const q = o.quadro ?? 0, m = rampa(P.nogueira), ag = rampa(P.agua);
    // mesinha
    t.ret(x, b - 14, 22, 3, m[4]); t.ret(x, b - 14, 22, 1, m[5]); t.ret(x, b - 11, 22, 10, m[2]); t.ret(x + 20, b - 11, 2, 10, m[1]);
    t.ret(x + 2, b - 9, 8, 7, m[3]); t.ret(x + 12, b - 9, 8, 7, m[3]); t.ponto(x + 9, b - 6, hex(P.ouro)); t.ponto(x + 12, b - 6, hex(P.ouro));
    // o tanque
    t.ret(x + 1, b - 30, 20, 16, hex("#2B2724"));
    for (let j = 0; j < 13; j++) t.ret(x + 2, b - 28 + j, 18, 1, ag[j < 2 ? 5 : j < 6 ? 4 : 3]);
    t.ret(x + 2, b - 17, 18, 2, hex("#E2CF9E")); for (let i = 0; i < 18; i += 3) t.ponto(x + 2 + i, b - 17, hex("#C9B27E"));
    const f = rampa(P.folha);
    for (const [px, alt] of [[4, 6], [6, 4], [16, 7], [18, 5]]) for (let k = 0; k < alt; k++) t.ponto(x + px + ((k + q) & 2 ? 1 : 0) * (k > 2 ? 1 : 0), b - 18 - k, f[k % 2 ? 4 : 3]);
    t.ret(x + 10, b - 19, 3, 2, hex("#8C857A")); t.ponto(x + 11, b - 20, hex("#B9B1A2"));
    // peixes indo e voltando, e bolhas subindo
    const p1 = x + 5 + [0, 2, 4, 2][q], p2 = x + 15 - [0, 2, 3, 1][q];
    t.ret(p1, b - 25, 3, 2, hex(P.laranja)); t.ponto(p1 - 1, b - 25, hex("#F4C27A")); t.ponto(p1 - 1, b - 24, hex("#F4C27A")); t.ponto(p1 + 2, b - 25, hex(P.preto));
    t.ret(p2, b - 22, 3, 1, hex(P.florAmarela)); t.ponto(p2 + 3, b - 22, hex("#F7F2E4")); t.ponto(p2, b - 22, hex(P.preto));
    for (let k = 0; k < 3; k++) t.ponto(x + 12 + (k & 1), b - 20 - ((q * 2 + k * 3) % 8), [255, 255, 255, 190]);
    for (let j = 0; j < 12; j++) t.ponto(x + 3, b - 27 + j, [255, 255, 255, j < 5 ? 130 : 60]);
    t.ret(x + 1, b - 31, 20, 2, hex("#2B2724")); t.ret(x + 2, b - 31, 18, 1, hex("#4A4640"));
}, { animado: true, margem: 4 });

/* ---------- datas e festas ---------- */
chao("arvore-natal", "Árvore de Natal", G.lazer, ["natal", "festa", "árvore"], 38, (t, x, b, o) => {
    const q = o.quadro ?? 0, f = rampa("#2F7A45"), luzes = ["#FF5A5A", "#F7D23E", "#7FD0F5", "#FF9AD0"];
    t.ret(x + 8, b - 7, 3, 4, rampa("#6B4A30")[2]);
    pixB(t, x + 4, b, ["bcdddddcb", "bcdddddcb", ".bcccccb."], S(P.vermelho));
    for (let camada = 0; camada < 4; camada++) {
        const topo = b - 34 + camada * 6, alt = 10, larg = 4 + camada * 2;
        for (let j = 0; j < alt; j++) { const w = Math.round(1 + (larg - 1) * j / (alt - 1)); for (let i = -w; i <= w; i++) t.ponto(x + 9 + i, topo + j, f[i < -w + 2 ? 4 : i > w - 2 ? 1 : j === alt - 1 ? 1 : (i + j) % 4 === 0 ? 2 : 3]); }
    }
    let n = 0;
    for (const [dx, dy] of [[9, -30], [7, -25], [11, -24], [5, -19], [9, -20], [13, -18], [4, -13], [8, -14], [12, -12], [15, -13], [6, -9], [11, -8]]) { const c = luzes[(n + q) % 4]; t.ponto(x + dx, b + dy, hex(c)); if ((n + q) % 2 === 0) t.ponto(x + dx, b + dy - 1, [255, 255, 255, 120]); n++; }
    pix(t, x + 7, b - 39, ["..y..", ".yYy.", "yYYYy", ".yYy.", ".y.y."], { y: hex(P.ouro), Y: hex(P.ouroClaro) });
}, { animado: true });
chao("presentes", "Presentes", G.lazer, ["presente", "festa", "aniversário"], 16, (t, x, b) => {
    pixB(t, x, b, [
        ".......y.y......",
        "........y.......",
        ".....DEEyEEC....",
        ".....DEEyEEC....",
        "..w.wCDDyDDB....",
        "...w.CDDyDDB....",
        "45w55CDDyDDB....",
        "45w554CCyCC.....",
        "wwwwww3.........",
        "45w5543.........",
        "45w5543.........",
        "34w4432.........",
        ".33333.........."
    ], { ...M(P.vermelho), ...U("#3F6FA8"), y: hex(P.ouro) });
});
chao("baloes", "Balões de festa", G.lazer, ["balão", "festa", "aniversário"], 40, (t, x, b) => {
    for (const [dx, dy, cor] of [[5, -33, P.vermelho], [12, -36, P.ouro], [9, -27, "#4F9BC9"]]) {
        t.linha(x + dx, b + dy + 6, x + 8, b - 4, [235, 230, 220, 190]);
        esfera(t, x + dx, b + dy, 4.5, 5.5, cor); t.ponto(x + dx, b + dy + 6, rampa(cor)[1]);
        t.ponto(x + dx - 2, b + dy - 3, [255, 255, 255, 220]);
    }
    pixB(t, x + 6, b, [".ee.", "deec", "cddb"], S(P.ouro));
});

/* ---------- para quem cria ---------- */
chao("cavalete", "Cavalete com quadro", G.lazer, ["arte", "pintura", "design"], 38, (t, x, b) => {
    const m = rampa(P.pinho);
    t.linha(x + 3, b - 36, x, b - 1, m[2]); t.linha(x + 13, b - 36, x + 16, b - 1, m[1]); t.linha(x + 8, b - 30, x + 8, b - 3, m[0]);
    t.ret(x + 1, b - 34, 15, 19, hex("#F6F1E3")); t.ret(x + 1, b - 34, 15, 1, m[5]); t.ret(x + 15, b - 34, 1, 19, m[1]); t.ret(x + 1, b - 34, 1, 19, m[4]);
    // uma paisagem em andamento
    for (let j = 0; j < 9; j++) t.ret(x + 2, b - 33 + j, 13, 1, hex(j < 5 ? "#A9D8F0" : "#F4C27A"));
    t.disco(x + 11, b - 28, 2, hex("#F7D23E")); t.ret(x + 2, b - 24, 13, 4, hex("#4F9BC9")); t.ret(x + 2, b - 20, 13, 4, hex("#79B85A"));
    t.ret(x + 4, b - 26, 3, 4, hex("#3F7B55")); t.ponto(x + 5, b - 27, hex("#3F7B55"));
    t.ret(x, b - 15, 17, 2, m[3]); t.ret(x, b - 15, 17, 1, m[5]);
    t.ponto(x + 3, b - 16, hex(P.vermelho)); t.ponto(x + 5, b - 16, hex(P.azul));
});
chao("flipchart", "Flipchart", G.chao, ["quadro", "reunião", "ideias"], 40, (t, x, b) => {
    const a = rampa(P.aco);
    t.linha(x + 3, b - 14, x + 1, b - 1, a[3]); t.linha(x + 13, b - 14, x + 15, b - 1, a[1]); t.ret(x + 8, b - 14, 1, 12, a[0]);
    t.ret(x, b - 38, 17, 25, hex("#FAF8F2")); t.ret(x, b - 38, 17, 2, a[2]); t.ret(x + 16, b - 36, 1, 23, hex("#C9C2B2")); t.ret(x, b - 14, 17, 1, hex("#C9C2B2"));
    t.ret(x + 2, b - 34, 9, 1, hex(P.vermelho)); t.ret(x + 2, b - 31, 12, 1, hex("#55525A")); t.ret(x + 2, b - 29, 10, 1, hex("#55525A"));
    t.linha(x + 2, b - 18, x + 6, b - 22, hex(P.azul)); t.linha(x + 6, b - 22, x + 9, b - 20, hex(P.azul)); t.linha(x + 9, b - 20, x + 14, b - 26, hex(P.azul));
    t.ret(x + 12, b - 26, 3, 1, hex(P.azul)); t.ret(x + 14, b - 26, 1, 3, hex(P.azul));
    t.ret(x + 2, b - 13, 13, 2, a[4]); t.ret(x + 4, b - 14, 3, 1, hex(P.vermelho)); t.ret(x + 9, b - 14, 3, 1, hex(P.azul));
});

/** As peças boas para decorar uma mesa de exemplo (o que aparece na prévia do mapa). */
export const SUGESTOES = {
    tampo: [
        "dec-caneca-branco", "dec-caneca-vinho", "dec-caneca-azul", "dec-caneca-ouro", "dec-xicara", "dec-garrafa-azul", "dec-termico-verde",
        "dec-suculenta", "dec-cacto", "dec-flor-rosa", "dec-flor-amarela", "dec-orquidea", "dec-retrato-familia", "dec-retrato-praia",
        "dec-luminaria", "dec-abajur-creme", "dec-livros", "dec-caderno", "dec-porta-canetas", "dec-papeis", "dec-post-its", "dec-calendario",
        "dec-globo", "dec-trofeu", "dec-emblema", "dec-flamula", "dec-patinho", "dec-cubo", "dec-boneco", "dec-robo", "dec-cofrinho",
        "dec-calculadora", "dec-sino", "dec-leque-cores", "dec-notebook", "dec-monitor", "dec-monitor-vertical", "dec-tablet", "dec-teclado-rgb",
        "dec-fone", "dec-microfone", "dec-estetoscopio", "dec-cranio", "dec-coracao", "dec-receituario", "dec-alcool-gel", "dec-maleta",
        "dec-garrafa-termica", "dec-chimarrao", "dec-pao-de-queijo", "dec-bandeirinha-brasil", "dec-aquario-betta", "dec-lava"
    ],
    chao: [
        "dec-planta-espada", "dec-planta-figueira", "dec-planta-samambaia", "dec-planta-zamioculca", "dec-planta-cacto",
        "dec-puff-vinho", "dec-puff-azul", "dec-puff-ouro", "dec-gaveteiro-branco", "dec-gaveteiro-azul", "dec-mochila", "dec-bolsa",
        "dec-cesto-aco", "dec-luminaria-piso", "dec-gato-laranja", "dec-gato-cinza", "dec-cachorro-caramelo", "dec-violao", "dec-skate",
        "dec-bola-pilates-azul", "dec-bandeira-brasil", "dec-banner-imperio", "dec-esqueleto", "dec-cabideiro", "dec-caixa", "dec-guarda-chuva",
        "dec-ventilador", "dec-frigobar", "dec-aquario", "dec-mesinha"
    ],
    tapete: ["dec-tapete-persa", "dec-tapete-listrado", "dec-tapete-geometrico", "dec-tapete-xadrez", "dec-tapete-kilim", "dec-tapete-pelego", "dec-tapete-trancado-azul", "dec-tapete-trancado-terra", "dec-capacho"]
};
