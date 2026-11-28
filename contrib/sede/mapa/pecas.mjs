// O CATÁLOGO DA SEDE: pisos, paredes e móveis, desenhados por código em pixel art (vista de cima,
// "três quartos": vê-se o tampo e a frente de cada coisa).
//
// Cada PEÇA tem um tamanho em ladrilhos (32×32) e uma MÁSCARA por ladrilho:
//   x  bloqueia a passagem (mesa, parede, estante)
//   .  livre (cadeira, tapete): a pessoa passa e "senta"
//   a  fica POR CIMA do personagem (copa de planta, topo de estante): dá profundidade ao andar atrás
// Peças com `camada: "parede"` vão para a camada de enfeites de parede (letreiros, TVs, quadros).

import { hex, tom, escrever, larguraDoTexto } from "./desenho.mjs";

export const T = 32;

/* ---------- a paleta da Império (tons quentes, dourado de assinatura) ---------- */
export const COR = {
    ouro: "#D8B25A", ouroEsc: "#9A6F1F", ouroClaro: "#F0D58C",
    parede: "#3A3128", paredeTopo: "#2A231C", paredeFrente: "#6A5B48", rodape: "#4A3E31",
    madeira: "#A87A4F", madeiraEsc: "#7B5434", madeiraClara: "#C79A6B",
    pedra: "#D9CDB4", pedraEsc: "#CBBD9F",
    branco: "#F4EFE4", cinza: "#8D8A84", grafite: "#3B3A38", preto: "#1E1C1A",
    tela: "#2E6FA8", telaBrilho: "#7FC1EE", folha: "#4E8A4A", folhaClara: "#6DB063", folhaEsc: "#356634",
    vaso: "#B5683F", agua: "#6FB2CF", aguaClara: "#A9DCEB"
};
/* Cada departamento tem uma cor de carpete e de letreiro: é ela que a pessoa reconhece ao andar. */
export const DEPTO = {
    diretoria: { nome: "Diretoria", carpete: "#6E2E33", letreiro: "#D8B25A" },
    tecnologia: { nome: "Tecnologia", carpete: "#3F5874", letreiro: "#7FC1EE" },
    financeiro: { nome: "Financeiro", carpete: "#3F6B4E", letreiro: "#9BD3A6" },
    cs: { nome: "CS · Sucesso do Cliente", carpete: "#2F6E6C", letreiro: "#8EE0D6" },
    comercial: { nome: "Comercial", carpete: "#8A4A2E", letreiro: "#F3B07A" },
    marketing: { nome: "Marketing", carpete: "#5F3F78", letreiro: "#D6A6F2" }
};

const PECAS = [];
const peca = (nome, w, h, mascara, desenhar, extra = {}) => PECAS.push({ nome, w, h, mascara: mascara.replace(/\s/g, ""), desenhar, ...extra });
export const catalogo = () => PECAS;

/* ---------- pedaços reutilizados ---------- */
const C = hex;
function tampo(t, x, y, w, h, cor, frente = 8) {
    t.sombra(x + 1, y + h - 2, w - 2, 8);
    t.ret(x, y, w, h - frente, C(cor));
    t.ret(x, y, w, 1, tom(cor, .25));
    t.ret(x, y + h - frente, w, frente, tom(cor, -.28));
    t.ret(x, y + h - frente, w, 1, tom(cor, -.4));
}
function monitor(t, x, y, deFrente, largo = 14) {
    if (deFrente) {
        t.ret(x + largo / 2 - 2, y + 9, 4, 3, C(COR.grafite));
        t.caixa(x, y, largo, 10, C(COR.tela), C(COR.preto));
        t.ret(x + 2, y + 2, largo - 6, 2, C(COR.telaBrilho, 160));
        t.ret(x + 2, y + 5, largo - 9, 1, C(COR.telaBrilho, 110));
    } else {
        t.caixa(x, y + 1, largo, 9, C(COR.grafite), C(COR.preto));
        t.ret(x + largo / 2 - 2, y + 3, 4, 3, C(COR.cinza));
    }
}
function teclado(t, x, y, rgb = false) {
    t.caixa(x, y, 12, 4, C("#D8D4CC"), C(COR.grafite));
    if (rgb) { t.ret(x + 1, y + 1, 4, 2, C("#E46B9B")); t.ret(x + 5, y + 1, 3, 2, C("#6BC7E4")); t.ret(x + 8, y + 1, 3, 2, C("#9BE46B")); }
}
function cadeiraEscritorio(t, x, y, encosto, cor = "#3B3A38") {
    // encosto: "s" (encosto embaixo: a pessoa olha para cima) ou "n" (encosto em cima)
    t.sombra(x + 7, y + 20, 18, 8);
    t.ret(x + 15, y + 22, 2, 5, C(COR.cinza));
    t.ret(x + 9, y + 26, 14, 2, C(COR.grafite));
    t.caixa(x + 8, y + 11, 16, 12, C(cor), C(tom3(cor, -.4)));
    t.ret(x + 9, y + 12, 14, 2, tom(cor, .2));
    if (encosto === "s") t.caixa(x + 7, y + 19, 18, 7, C(tom3(cor, -.15)), C(COR.preto));
    else t.caixa(x + 7, y + 5, 18, 8, C(tom3(cor, -.15)), C(COR.preto));
}
const tom3 = (h, f) => { const [r, g, b] = tom(h, f); return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join(""); };
function folhagem(t, cx, cy, r, base = COR.folha) {
    t.disco(cx, cy + 2, r, C(COR.folhaEsc));
    t.disco(cx, cy, r - 1, C(base));
    t.disco(cx - r / 3, cy - r / 3, r / 2.4, C(COR.folhaClara));
    t.disco(cx + r / 3, cy + r / 5, r / 3, C(tom3(base, -.15)));
}

/* ==================== PISOS (1×1) ==================== */
export const PISOS = [];
function piso(nome, desenhar) { PISOS.push({ nome, desenhar }); }
for (let v = 0; v < 4; v++) piso(`madeira-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C(COR.madeiraClara));
    for (let k = 0; k < 4; k++) {
        const yy = y + k * 8, corte = (k * 11 + v * 7) % 32;
        t.ret(x, yy + 7, T, 1, C(COR.madeiraEsc, 90));
        t.ret(x + corte, yy, 1, 7, C(COR.madeiraEsc, 70));
        t.ret(x, yy + 2, T, 1, C("#FFFFFF", 18));
    }
});
for (let v = 0; v < 2; v++) piso(`pedra-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C(v ? COR.pedraEsc : COR.pedra));
    t.ret(x, y, T, 1, C("#FFFFFF", 40)); t.ret(x, y, 1, T, C("#FFFFFF", 40));
    t.ret(x, y + T - 1, T, 1, C("#8C7E64", 60)); t.ret(x + T - 1, y, 1, T, C("#8C7E64", 60));
});
for (const [k, d] of Object.entries(DEPTO)) for (let v = 0; v < 2; v++) piso(`carpete-${k}-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C(d.carpete));
    for (let j = 0; j < T; j += 4) for (let i = (j / 4 + v) % 2 * 2; i < T; i += 4) t.ponto(x + i, y + j, tom(d.carpete, .12));
    if (v) t.ret(x + 15, y + 15, 2, 2, tom(d.carpete, .22));
});
for (let v = 0; v < 2; v++) piso(`reuniao-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C("#5A5650"));
    for (let j = 1; j < T; j += 3) t.ret(x, y + j, T, 1, C(v ? "#625D56" : "#55514B"));
});
for (let v = 0; v < 2; v++) piso(`auditorio-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C("#4A1C22"));
    for (let j = 2; j < T; j += 4) t.ret(x, y + j, T, 1, C(v ? "#55222A" : "#52202A"));
});
for (let v = 0; v < 2; v++) piso(`palco-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C("#9A6A3C"));
    for (let k = 0; k < 4; k++) { t.ret(x, y + k * 8 + 7, T, 1, C("#6E4826")); t.ret(x + ((k * 13 + v * 9) % 30), y + k * 8, 1, 7, C("#7E5530")); }
    t.ret(x, y + 1, T, 1, C("#FFFFFF", 22));
});
piso("palco-borda", (t, x, y) => {
    t.ret(x, y, T, 22, C("#9A6A3C"));
    for (let k = 0; k < 2; k++) t.ret(x, y + k * 8 + 7, T, 1, C("#6E4826"));
    t.ret(x, y + 20, T, 3, C(COR.ouro));
    t.ret(x, y + 23, T, 9, C("#3A2414"));
    t.ret(x + 6, y + 27, 3, 2, C("#F0D58C", 160)); t.ret(x + 22, y + 27, 3, 2, C("#F0D58C", 160));
});
for (let v = 0; v < 2; v++) piso(`cafe-${v}`, (t, x, y) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) t.ret(x + i * 8, y + j * 8, 8, 8, C((i + j + v) % 2 ? "#EADFC8" : "#D8C4A0"));
    for (let k = 0; k < T; k += 8) { t.ret(x + k, y, 1, T, C("#B89D72", 70)); t.ret(x, y + k, T, 1, C("#B89D72", 70)); }
});
for (let v = 0; v < 2; v++) piso(`jogos-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C("#2E3B48"));
    t.ret(x, y + (v ? 0 : 31), T, 1, C("#3E5062"));
    if (v) { t.ret(x + 6, y + 10, 3, 3, C("#E4C270", 90)); t.ret(x + 22, y + 24, 2, 2, C("#7FC1EE", 90)); }
});
for (let v = 0; v < 2; v++) piso(`marmore-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C(v ? "#EDE6D6" : "#F3EDE0"));
    t.linha(x + 3, y + 6 + v * 9, x + 22, y + 16 + v * 5, C("#CFC3A8", 120));
    t.ret(x, y + T - 1, T, 1, C("#D6C9AA")); t.ret(x + T - 1, y, 1, T, C("#D6C9AA"));
});
for (let v = 0; v < 4; v++) piso(`grama-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C("#7FAE5C"));
    for (let k = 0; k < 9; k++) { const i = (k * 13 + v * 5) % 30, j = (k * 7 + v * 11) % 30; t.ret(x + i, y + j, 1, 3, C("#689A48")); }
    if (v === 3) { t.disco(x + 9, y + 9, 2, C("#F6E27A")); t.disco(x + 23, y + 20, 2, C("#F29BB0")); t.ponto(x + 9, y + 9, C("#C9862B")); }
});
for (let v = 0; v < 2; v++) piso(`deck-${v}`, (t, x, y) => {
    t.ret(x, y, T, T, C("#B98A5A"));
    for (let i = 0; i < T; i += 8) t.ret(x + i + 7, y, 1, T, C("#8A6038"));
    t.ret(x + (v ? 3 : 19), y + 12, 1, 1, C("#5E4026"));
});
piso("caminho", (t, x, y) => {
    t.ret(x, y, T, T, C("#7FAE5C"));
    t.elipse(x + 9, y + 9, 7, 6, C("#CDBF9F")); t.elipse(x + 24, y + 13, 6, 6, C("#D8CBAE")); t.elipse(x + 14, y + 25, 8, 5, C("#C9BA98"));
});

/* ==================== PAREDES ==================== */
export const PAREDES = [];
function parede(nome, desenhar) { PAREDES.push({ nome, desenhar }); }
parede("topo", (t, x, y) => { t.ret(x, y, T, T, C(COR.paredeTopo)); t.ret(x, y, T, 2, C(COR.parede)); });
parede("frente", (t, x, y) => {
    t.ret(x, y, T, T, C(COR.paredeTopo));
    t.ret(x, y + 4, T, 28, C(COR.paredeFrente));
    t.ret(x, y + 4, T, 2, C(COR.ouroEsc));
    t.ret(x, y + 26, T, 6, C(COR.rodape));
    t.ret(x, y + 26, T, 1, C("#000000", 50));
});
parede("janela", (t, x, y) => {
    t.ret(x, y, T, T, C(COR.paredeTopo));
    t.ret(x, y + 4, T, 28, C(COR.paredeFrente));
    t.ret(x, y + 4, T, 2, C(COR.ouroEsc));
    t.caixa(x + 3, y + 8, 26, 16, C("#9FD3EA"), C("#E8E0CF"));
    t.ret(x + 15, y + 9, 2, 14, C("#E8E0CF"));
    t.linha(x + 6, y + 21, x + 12, y + 11, C("#FFFFFF", 150));
    t.ret(x, y + 26, T, 6, C(COR.rodape));
});
parede("vidro", (t, x, y) => {
    t.ret(x, y, T, T, C("#BFE3EF", 130));
    t.ret(x, y, T, 3, C(COR.grafite));
    t.ret(x, y + T - 3, T, 3, C(COR.grafite));
    t.ret(x, y, 2, T, C(COR.grafite));
    t.linha(x + 6, y + 24, x + 16, y + 6, C("#FFFFFF", 170));
});
parede("vidro-lado", (t, x, y) => {
    t.ret(x + 12, y, 8, T, C("#BFE3EF", 150));
    t.ret(x + 11, y, 2, T, C(COR.grafite)); t.ret(x + 19, y, 2, T, C(COR.grafite));
});

/* ==================== MÓVEIS ==================== */

/* Postos de trabalho: 2×2, DOIS LUGARES por mesa (um por ladrilho). "posto" = mesa em cima,
   cadeiras embaixo (as telas aparecem de frente). "posto-cima" = cadeiras em cima, mesa embaixo
   (vê-se o fundo dos monitores). Uma sobre a outra fazem uma ilha de 4. O acessório de cada lugar
   muda por departamento: o fone do CS, o telefone do Comercial, a planilha do Financeiro. */
const ACESSORIO = {
    tecnologia: (t, x, y) => { t.ret(x + 22, y + 9, 5, 7, C(COR.grafite)); t.ponto(x + 24, y + 10, C("#6BE46B")); },
    cs: (t, x, y) => { t.disco(x + 25, y + 12, 3.5, C(COR.preto)); t.disco(x + 25, y + 12, 1.5, C(COR.ouro)); },
    comercial: (t, x, y) => { t.caixa(x + 21, y + 9, 8, 6, C(COR.grafite), C(COR.preto)); t.ret(x + 23, y + 11, 4, 1, C("#9BE46B")); },
    financeiro: (t, x, y) => { t.caixa(x + 21, y + 8, 7, 8, C("#F4EFE4"), C(COR.cinza)); t.ret(x + 22, y + 10, 5, 1, C("#6DB063")); t.ret(x + 22, y + 12, 5, 1, C(COR.cinza)); },
    marketing: (t, x, y) => { t.caixa(x + 20, y + 9, 9, 7, C("#F4EFE4"), C(COR.grafite)); t.ret(x + 21, y + 10, 3, 3, C("#E46B9B")); t.ret(x + 25, y + 12, 2, 2, C("#F3B07A")); },
    diretoria: (t, x, y) => { t.ret(x + 25, y + 3, 1, 11, C(COR.ouroEsc)); t.elipse(x + 25, y + 4, 4, 2, C(COR.ouroClaro)); }
};
for (const [dep, acess] of Object.entries(ACESSORIO)) {
    const tampoCor = dep === "diretoria" ? COR.madeiraEsc : dep === "marketing" ? "#E9E2D3" : "#C9B79A";
    const cadeiraCor = { tecnologia: "#2D3E52", cs: "#245856", comercial: "#6E3A23", financeiro: "#2F5640", marketing: "#4C315F", diretoria: "#5A2228" }[dep];
    const rgb = dep === "tecnologia";
    peca(`posto-${dep}`, 2, 2, "xx ..", (t, x, y) => {
        tampo(t, x + 1, y + 2, 62, 24, tampoCor);
        t.ret(x + 32, y + 3, 1, 15, C(tom3(tampoCor, -.2)));
        for (const lx of [0, 32]) {
            monitor(t, x + lx + 4, y + 3, true, 14);
            teclado(t, x + lx + 5, y + 15, rgb);
            acess(t, x + lx, y);
            cadeiraEscritorio(t, x + lx, y + 27, "s", cadeiraCor);
        }
    });
    peca(`posto-cima-${dep}`, 2, 2, ".. xx", (t, x, y) => {
        for (const lx of [0, 32]) cadeiraEscritorio(t, x + lx, y + 4, "n", cadeiraCor);
        tampo(t, x + 1, y + 34, 62, 26, tampoCor);
        t.ret(x + 32, y + 35, 1, 16, C(tom3(tampoCor, -.2)));
        for (const lx of [0, 32]) { monitor(t, x + lx + 4, y + 35, false, 14); acess(t, x + lx, y + 36); }
    });
}

/* Diretoria */
peca("mesa-diretor", 3, 2, "xxx .x.", (t, x, y) => {
    tampo(t, x + 2, y + 4, 92, 30, COR.madeiraEsc, 10);
    t.ret(x + 6, y + 6, 84, 1, C(COR.ouroClaro, 120));
    monitor(t, x + 38, y + 5, true, 20);
    t.caixa(x + 12, y + 10, 14, 10, C("#F4EFE4"), C(COR.cinza));
    t.ret(x + 72, y + 6, 2, 14, C(COR.ouroEsc)); t.elipse(x + 73, y + 7, 6, 3, C(COR.ouroClaro));
    t.sombra(x + 34, y + 44, 28, 10);
    t.caixa(x + 36, y + 36, 24, 18, C("#5A2228"), C(COR.preto));
    t.caixa(x + 34, y + 48, 28, 12, C("#4A1C21"), C(COR.preto));
    t.ret(x + 38, y + 38, 20, 3, C("#7A3038"));
});
peca("cofre", 1, 1, "x", (t, x, y) => {
    t.sombra(x + 3, y + 24, 26, 8);
    t.caixa(x + 4, y + 4, 24, 24, C("#5C5F63"), C(COR.preto));
    t.disco(x + 16, y + 15, 5, C("#3B3E42")); t.disco(x + 16, y + 15, 2, C(COR.ouro));
    t.ret(x + 22, y + 13, 3, 5, C(COR.cinza));
});

/* Reunião */
peca("mesa-reuniao", 4, 2, "xxxx xxxx", (t, x, y) => {
    t.sombra(x + 4, y + 44, 120, 16);
    t.elipse(x + 64, y + 28, 60, 24, C(tom3(COR.madeiraEsc, -.3)));
    t.elipse(x + 64, y + 25, 60, 22, C(COR.madeiraEsc));
    t.elipse(x + 64, y + 24, 56, 18, C(COR.madeira));
    t.ret(x + 30, y + 22, 68, 1, C(COR.ouroClaro, 110));
    t.caixa(x + 56, y + 18, 16, 10, C(COR.grafite), C(COR.preto)); t.disco(x + 64, y + 23, 2, C("#9BE46B"));
    for (const px of [24, 44, 84, 100]) t.caixa(x + px, y + 14, 8, 6, C("#F4EFE4"), C(COR.cinza));
});
for (const dir of ["n", "s", "l", "o"]) peca(`cadeira-${dir}`, 1, 1, ".", (t, x, y) => {
    const cor = "#4A4642";
    t.sombra(x + 6, y + 18, 20, 10);
    if (dir === "n" || dir === "s") cadeiraEscritorio(t, x, y, dir, cor);
    else {
        t.caixa(x + 8, y + 10, 16, 14, C(cor), C(COR.preto));
        if (dir === "l") t.caixa(x + 20, y + 6, 6, 20, C(tom3(cor, -.15)), C(COR.preto));
        else t.caixa(x + 6, y + 6, 6, 20, C(tom3(cor, -.15)), C(COR.preto));
    }
});
peca("tv-parede", 2, 1, "xx", (t, x, y) => {
    t.caixa(x + 4, y + 6, 56, 20, C("#16222E"), C(COR.preto));
    t.ret(x + 8, y + 10, 22, 2, C(COR.telaBrilho, 150)); t.ret(x + 8, y + 14, 34, 2, C(COR.telaBrilho, 90));
    t.ret(x + 8, y + 19, 12, 4, C(COR.ouro));
}, { camada: "parede" });
peca("quadro-branco", 2, 1, "xx", (t, x, y) => {
    t.caixa(x + 2, y + 5, 60, 22, C("#FAFAF7"), C(COR.cinza));
    t.linha(x + 8, y + 12, x + 26, y + 10, C("#2E6FA8")); t.linha(x + 8, y + 16, x + 30, y + 16, C("#2E6FA8"));
    t.linha(x + 36, y + 20, x + 52, y + 10, C("#C2453A")); t.ret(x + 40, y + 13, 6, 6, C("#F6E27A"));
    t.ret(x + 6, y + 25, 52, 2, C(COR.cinza));
}, { camada: "parede" });
peca("kanban", 2, 1, "xx", (t, x, y) => {
    t.caixa(x + 2, y + 4, 60, 24, C("#F4EFE4"), C(COR.madeiraEsc));
    for (let c = 0; c < 3; c++) {
        t.ret(x + 4 + c * 19, y + 6, 18, 2, C([COR.cinza, COR.ouro, "#6DB063"][c]));
        for (let k = 0; k < 3 - c % 2; k++) t.ret(x + 6 + c * 19, y + 10 + k * 6, 12, 4, C(["#F6E27A", "#F29BB0", "#9FD3EA"][(c + k) % 3]));
    }
}, { camada: "parede" });
peca("quadro-arte", 1, 1, "x", (t, x, y) => {
    t.caixa(x + 5, y + 6, 22, 18, C("#E9DFC9"), C(COR.ouroEsc));
    t.disco(x + 12, y + 13, 4, C("#C2453A")); t.ret(x + 15, y + 15, 9, 6, C("#2E6FA8")); t.ret(x + 8, y + 18, 6, 3, C(COR.ouro));
}, { camada: "parede" });
peca("relogio", 1, 1, "x", (t, x, y) => {
    t.disco(x + 16, y + 15, 9, C(COR.grafite)); t.disco(x + 16, y + 15, 7, C(COR.branco));
    t.linha(x + 16, y + 15, x + 16, y + 10, C(COR.preto)); t.linha(x + 16, y + 15, x + 20, y + 15, C(COR.preto));
}, { camada: "parede" });
peca("placar-metas", 3, 1, "xxx", (t, x, y) => {
    t.caixa(x + 3, y + 4, 90, 24, C("#16222E"), C(COR.preto));
    const barras = [16, 12, 18, 9, 14, 17];
    barras.forEach((b, i) => t.ret(x + 10 + i * 13, y + 25 - b, 8, b, C(i === 2 ? COR.ouro : "#6DB063")));
    t.ret(x + 8, y + 7, 30, 2, C(COR.telaBrilho, 160));
}, { camada: "parede" });
peca("mural-nps", 2, 1, "xx", (t, x, y) => {
    t.caixa(x + 2, y + 4, 60, 24, C("#16222E"), C(COR.preto));
    t.disco(x + 18, y + 16, 8, C("#6DB063")); t.disco(x + 18, y + 16, 5, C("#16222E")); t.ret(x + 17, y + 8, 2, 5, C("#16222E"));
    t.ret(x + 32, y + 10, 24, 3, C(COR.telaBrilho, 170)); t.ret(x + 32, y + 16, 18, 3, C("#8EE0D6", 170)); t.ret(x + 32, y + 22, 22, 2, C(COR.ouro));
}, { camada: "parede" });

/* Auditório */
peca("telao", 7, 1, "xxxxxxx", (t, x, y) => {
    const w = 7 * T;
    t.caixa(x + 2, y + 1, w - 4, 30, C("#101820"), C(COR.ouroEsc));
    t.ret(x + 6, y + 4, w - 12, 24, C("#1D2D3E"));
    // o slide: a coroa da Império e um gráfico subindo
    for (const dx of [20, 28, 36]) { t.ret(x + dx, y + 11, 6, 8, C(COR.ouro)); t.disco(x + dx + 3, y + 10, 2, C(COR.ouroClaro)); }
    t.ret(x + 18, y + 19, 26, 2, C(COR.ouro));
    t.ret(x + 56, y + 9, 70, 2, C(COR.telaBrilho, 200)); t.ret(x + 56, y + 14, 50, 2, C(COR.telaBrilho, 130)); t.ret(x + 56, y + 19, 60, 2, C(COR.telaBrilho, 130));
    [6, 9, 8, 12, 15, 18].forEach((b, i) => t.ret(x + 150 + i * 9, y + 25 - b, 6, b, C(i === 5 ? COR.ouro : "#6DB063")));
}, { camada: "parede" });
peca("pulpito", 1, 1, "x", (t, x, y) => {
    t.sombra(x + 4, y + 24, 24, 8);
    t.ret(x + 6, y + 6, 20, 22, C(COR.madeiraEsc)); t.ret(x + 4, y + 4, 24, 5, C(COR.madeira)); t.ret(x + 4, y + 4, 24, 1, C(COR.madeiraClara));
    for (const dx of [12, 15, 18]) { t.ret(x + dx, y + 15, 2, 4, C(COR.ouro)); }
    t.ret(x + 11, y + 19, 10, 2, C(COR.ouro));
    t.linha(x + 16, y + 4, x + 20, y - 2, C(COR.grafite)); t.disco(x + 20, y - 2, 1.5, C(COR.preto));
});
peca("caixa-de-som", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 4, y + 56, 24, 7);
    t.caixa(x + 5, y + 6, 22, 52, C("#232323"), C(COR.preto));
    t.disco(x + 16, y + 18, 6, C("#3A3A3A")); t.disco(x + 16, y + 18, 3, C("#151515"));
    t.disco(x + 16, y + 40, 8, C("#3A3A3A")); t.disco(x + 16, y + 40, 4, C("#151515"));
    t.ret(x + 7, y + 8, 18, 1, C(COR.ouroEsc));
});
peca("poltrona-auditorio", 1, 1, ".", (t, x, y) => {
    t.sombra(x + 4, y + 22, 24, 8);
    t.ret(x + 4, y + 9, 3, 16, C("#3A1418")); t.ret(x + 25, y + 9, 3, 16, C("#3A1418"));
    t.caixa(x + 7, y + 8, 18, 12, C("#9A2E36"), C("#4A1418"));
    t.ret(x + 8, y + 9, 16, 2, C("#B8434C"));
    t.caixa(x + 6, y + 19, 20, 8, C("#7A222A"), C("#3A1418"));
    t.ret(x + 7, y + 20, 18, 1, C(COR.ouroEsc));
});

/* Estantes e arquivos */
peca("estante", 2, 2, "aa xx", (t, x, y) => {
    t.sombra(x + 2, y + 54, 60, 10);
    t.caixa(x + 2, y + 2, 60, 58, C(COR.madeiraEsc), C(COR.preto));
    const cores = ["#C2453A", "#2E6FA8", COR.ouro, "#6DB063", "#E9DFC9", "#5F3F78", "#8A4A2E"];
    for (let p = 0; p < 4; p++) {
        const yy = y + 6 + p * 13;
        t.ret(x + 5, yy + 10, 54, 2, C(COR.madeira));
        let xx = x + 6;
        for (let k = 0; xx < x + 56; k++) { const w = 3 + (k * 5 + p) % 4; t.ret(xx, yy + 1 + (k % 3), w, 9 - (k % 3), C(cores[(k + p * 2) % cores.length])); xx += w + 1; }
    }
});
peca("arquivo", 1, 1, "x", (t, x, y) => {
    t.sombra(x + 4, y + 24, 24, 8);
    t.caixa(x + 5, y + 2, 22, 27, C("#9AA0A6"), C(COR.grafite));
    for (const k of [0, 1, 2]) { t.ret(x + 7, y + 5 + k * 8, 18, 1, C(COR.grafite)); t.ret(x + 13, y + 7 + k * 8, 6, 2, C(COR.grafite)); }
});
peca("rack-servidor", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 2, y + 56, 28, 8);
    t.caixa(x + 4, y + 2, 24, 58, C("#25292E"), C(COR.preto));
    for (let k = 0; k < 9; k++) {
        t.ret(x + 6, y + 6 + k * 6, 20, 4, C("#343A41"));
        t.ponto(x + 8, y + 8 + k * 6, C(k % 3 ? "#6BE46B" : "#E4C26B")); t.ponto(x + 10, y + 8 + k * 6, C("#6BC7E4"));
    }
});
peca("impressora", 1, 1, "x", (t, x, y) => {
    tampo(t, x + 3, y + 10, 26, 18, "#D8D4CC", 6);
    t.ret(x + 8, y + 6, 16, 6, C(COR.branco)); t.ret(x + 6, y + 16, 20, 2, C(COR.grafite)); t.ponto(x + 24, y + 13, C("#6BE46B"));
});
peca("bebedouro", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 6, y + 56, 20, 7);
    t.caixa(x + 9, y + 4, 14, 18, C("#A9DCEB", 200), C("#5E9AB3"));
    t.ret(x + 11, y + 6, 4, 14, C("#FFFFFF", 90));
    t.caixa(x + 7, y + 22, 18, 38, C(COR.branco), C(COR.cinza));
    t.ret(x + 11, y + 28, 3, 3, C("#2E6FA8")); t.ret(x + 18, y + 28, 3, 3, C("#C2453A"));
});
peca("lixeira", 1, 1, "x", (t, x, y) => {
    t.sombra(x + 9, y + 24, 14, 6);
    t.caixa(x + 10, y + 12, 12, 15, C(COR.grafite), C(COR.preto)); t.ret(x + 9, y + 11, 14, 2, C(COR.cinza));
});

/* Plantas */
peca("planta", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 6, y + 56, 20, 7);
    t.ret(x + 10, y + 44, 12, 14, C(COR.vaso)); t.ret(x + 9, y + 43, 14, 3, C(tom3(COR.vaso, .2)));
    t.ret(x + 15, y + 30, 2, 14, C(COR.folhaEsc));
    folhagem(t, x + 16, y + 26, 13);
    folhagem(t, x + 10, y + 34, 7); folhagem(t, x + 22, y + 33, 7);
});
peca("planta-pequena", 1, 1, "x", (t, x, y) => {
    t.sombra(x + 8, y + 24, 16, 6);
    t.ret(x + 11, y + 18, 10, 9, C("#E9DFC9")); t.ret(x + 10, y + 17, 12, 2, C("#FFFFFF"));
    folhagem(t, x + 16, y + 12, 8);
});
peca("palmeira", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 6, y + 56, 20, 7);
    t.ret(x + 9, y + 44, 14, 14, C(COR.grafite)); t.ret(x + 8, y + 43, 16, 3, C(COR.cinza));
    for (const [dx, dy] of [[-12, -4], [12, -4], [-9, 8], [9, 8], [0, -10]]) t.linha(x + 16, y + 34, x + 16 + dx, y + 22 + dy, C(COR.folhaEsc));
    for (const [dx, dy] of [[-11, -3], [11, -3], [-8, 9], [8, 9], [0, -9]]) t.elipse(x + 16 + dx * .8, y + 22 + dy, 6, 3, C(COR.folhaClara));
});
peca("arvore", 2, 2, "aa xx", (t, x, y) => {
    t.sombra(x + 10, y + 50, 44, 12);
    t.ret(x + 28, y + 36, 8, 22, C("#6B4A2E"));
    folhagem(t, x + 32, y + 24, 24, "#4A8A44");
    folhagem(t, x + 18, y + 30, 13, "#58994E"); folhagem(t, x + 46, y + 30, 13, "#58994E");
});
peca("arbusto", 1, 1, "x", (t, x, y) => { t.sombra(x + 3, y + 22, 26, 8); folhagem(t, x + 16, y + 16, 13, "#4F8F45"); });
peca("canteiro-flor", 1, 1, "x", (t, x, y) => {
    t.caixa(x + 2, y + 14, 28, 14, C("#7B5434"), C("#5E4026"));
    folhagem(t, x + 10, y + 13, 6); folhagem(t, x + 22, y + 13, 6);
    for (const [dx, dy, c] of [[7, 9, "#F29BB0"], [14, 12, "#F6E27A"], [21, 8, "#E46B9B"], [25, 14, "#FFFFFF"]]) t.disco(x + dx, y + dy, 2, C(c));
});

/* Sofás e lounge */
for (const cor of [["sofa-ouro", "#B8893A"], ["sofa-verde", "#4F6F5A"], ["sofa-azul", "#3F5874"]]) {
    peca(cor[0], 2, 1, "xx", (t, x, y) => {
        t.sombra(x + 2, y + 22, 60, 10);
        t.caixa(x + 2, y + 2, 60, 12, C(tom3(cor[1], -.2)), C(COR.preto));
        t.caixa(x + 2, y + 12, 60, 16, C(cor[1]), C(COR.preto));
        t.ret(x + 31, y + 13, 2, 14, C(tom3(cor[1], -.25)));
        t.caixa(x, y + 6, 6, 22, C(tom3(cor[1], -.1)), C(COR.preto)); t.caixa(x + 58, y + 6, 6, 22, C(tom3(cor[1], -.1)), C(COR.preto));
    });
}
peca("sofa-ouro-cima", 2, 1, "xx", (t, x, y) => {
    t.sombra(x + 2, y + 22, 60, 10);
    t.caixa(x + 2, y + 4, 60, 16, C("#B8893A"), C(COR.preto));
    t.caixa(x + 2, y + 18, 60, 10, C(tom3("#B8893A", -.2)), C(COR.preto));
    t.caixa(x, y + 4, 6, 22, C(tom3("#B8893A", -.1)), C(COR.preto)); t.caixa(x + 58, y + 4, 6, 22, C(tom3("#B8893A", -.1)), C(COR.preto));
});
peca("poltrona", 1, 1, "x", (t, x, y) => {
    t.sombra(x + 3, y + 22, 26, 9);
    t.caixa(x + 4, y + 3, 24, 11, C("#7A3038"), C(COR.preto));
    t.caixa(x + 4, y + 12, 24, 15, C("#943B45"), C(COR.preto));
    t.caixa(x + 2, y + 8, 5, 19, C("#7A3038"), C(COR.preto)); t.caixa(x + 25, y + 8, 5, 19, C("#7A3038"), C(COR.preto));
});
for (const [n, cor] of [["pufe-ouro", "#D8B25A"], ["pufe-vinho", "#943B45"], ["pufe-azul", "#4F86B5"], ["pufe-verde", "#6DB063"]]) {
    peca(n, 1, 1, ".", (t, x, y) => {
        t.sombra(x + 4, y + 20, 24, 9);
        t.elipse(x + 16, y + 18, 12, 10, C(tom3(cor, -.25)));
        t.elipse(x + 16, y + 16, 11, 9, C(cor));
        t.elipse(x + 13, y + 13, 4, 3, C("#FFFFFF", 60));
    });
}
peca("mesa-centro", 2, 1, "xx", (t, x, y) => {
    tampo(t, x + 8, y + 10, 48, 16, COR.madeira, 5);
    t.disco(x + 22, y + 15, 3, C(COR.branco)); t.ret(x + 34, y + 12, 10, 6, C("#C2453A"));
});
peca("tapete-logo", 3, 2, "... ...", (t, x, y) => {
    t.elipse(x + 48, y + 32, 46, 30, C(COR.ouroEsc));
    t.elipse(x + 48, y + 32, 42, 26, C("#2A231C"));
    t.elipse(x + 48, y + 32, 38, 22, C(COR.ouroEsc, 120));
    // a coroa da Império, simplificada
    t.ret(x + 34, y + 36, 28, 6, C(COR.ouro));
    for (const dx of [34, 44, 54]) { t.ret(x + dx, y + 26, 8, 10, C(COR.ouro)); t.disco(x + dx + 4, y + 24, 3, C(COR.ouroClaro)); }
    t.ret(x + 30, y + 44, 36, 2, C(COR.ouroClaro));
}, { camada: "tapete" });
peca("tapete", 3, 2, "... ...", (t, x, y) => {
    t.caixa(x + 3, y + 5, 90, 54, C("#4A3A2C"), C(COR.ouroEsc));
    t.caixa(x + 7, y + 9, 82, 46, C("#5A4634"), C("#7A6047"));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
        const cx = x + 13 + i * 9 + (j % 2) * 4, cy = y + 15 + j * 10;
        t.ponto(cx, cy - 1, C(COR.ouro, 90)); t.ponto(cx - 1, cy, C(COR.ouro, 90)); t.ponto(cx + 1, cy, C(COR.ouro, 90)); t.ponto(cx, cy + 1, C(COR.ouro, 90));
    }
}, { camada: "tapete" });

/* Café */
peca("balcao", 1, 1, "x", (t, x, y) => {
    t.ret(x, y + 6, T, 26, C("#4A3E31"));
    t.ret(x, y + 4, T, 10, C("#E9DFC9")); t.ret(x, y + 4, T, 1, C("#FFFFFF"));
    t.ret(x, y + 14, T, 2, C(COR.ouroEsc));
});
peca("cafeteira", 1, 1, "x", (t, x, y) => {
    t.ret(x, y + 6, T, 26, C("#4A3E31")); t.ret(x, y + 4, T, 10, C("#E9DFC9")); t.ret(x, y + 14, T, 2, C(COR.ouroEsc));
    t.caixa(x + 8, y - 4 + 4, 16, 14, C(COR.grafite), C(COR.preto)); t.ret(x + 10, y + 2, 12, 3, C("#C2453A"));
    t.caixa(x + 13, y + 9, 6, 4, C(COR.branco), C(COR.cinza));
});
peca("pia", 1, 1, "x", (t, x, y) => {
    t.ret(x, y + 6, T, 26, C("#4A3E31")); t.ret(x, y + 4, T, 10, C("#E9DFC9")); t.ret(x, y + 14, T, 2, C(COR.ouroEsc));
    t.caixa(x + 6, y + 5, 20, 8, C("#B9C3C9"), C(COR.cinza)); t.ret(x + 15, y + 2, 2, 5, C(COR.cinza));
});
peca("micro-ondas", 1, 1, "x", (t, x, y) => {
    t.ret(x, y + 6, T, 26, C("#4A3E31")); t.ret(x, y + 4, T, 10, C("#E9DFC9")); t.ret(x, y + 14, T, 2, C(COR.ouroEsc));
    t.caixa(x + 5, y, 22, 12, C("#D8D4CC"), C(COR.grafite)); t.ret(x + 7, y + 2, 13, 8, C("#2A2A2A")); t.ret(x + 22, y + 3, 3, 2, C("#6BE46B"));
});
peca("geladeira", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 3, y + 56, 26, 8);
    t.caixa(x + 4, y + 2, 24, 58, C("#DADDE0"), C(COR.cinza));
    t.ret(x + 5, y + 22, 22, 1, C(COR.cinza)); t.ret(x + 23, y + 8, 2, 10, C(COR.grafite)); t.ret(x + 23, y + 28, 2, 14, C(COR.grafite));
    t.ret(x + 8, y + 30, 6, 6, C("#F6E27A")); t.ret(x + 10, y + 40, 6, 5, C("#F29BB0"));
});
peca("mesa-bistro", 1, 1, "x", (t, x, y) => {
    t.sombra(x + 6, y + 22, 20, 7);
    t.ret(x + 15, y + 16, 2, 10, C(COR.grafite)); t.ret(x + 10, y + 25, 12, 2, C(COR.grafite));
    t.disco(x + 16, y + 13, 10, C(tom3(COR.madeira, -.25))); t.disco(x + 16, y + 12, 10, C(COR.madeiraClara));
    t.disco(x + 13, y + 10, 2, C(COR.branco)); t.disco(x + 20, y + 13, 2, C(COR.branco));
});
peca("banqueta", 1, 1, ".", (t, x, y) => {
    t.sombra(x + 9, y + 22, 14, 6);
    t.ret(x + 15, y + 16, 2, 9, C(COR.grafite)); t.disco(x + 16, y + 14, 6, C("#943B45")); t.disco(x + 15, y + 13, 3, C("#B34D58"));
});

/* Jogos */
peca("sinuca", 3, 2, "xxx xxx", (t, x, y) => {
    t.sombra(x + 4, y + 50, 88, 12);
    t.caixa(x + 2, y + 4, 92, 52, C("#6B4A2E"), C(COR.preto));
    t.ret(x + 8, y + 10, 80, 40, C("#2F7A4B"));
    for (const [px, py] of [[8, 10], [46, 10], [86, 10], [8, 48], [46, 48], [86, 48]]) t.disco(x + px + 1, y + py + 1, 3, C(COR.preto));
    t.disco(x + 30, y + 30, 3, C(COR.branco));
    [[58, 30, "#F6E27A"], [64, 26, "#C2453A"], [64, 34, "#2E6FA8"], [70, 22, "#6DB063"], [70, 30, COR.preto], [70, 38, "#E46B9B"]].forEach(([px, py, c]) => t.disco(x + px, y + py, 3, C(c)));
    t.linha(x + 10, y + 40, x + 27, y + 31, C("#E9DFC9"));
});
peca("pebolim", 2, 1, "xx", (t, x, y) => {
    t.sombra(x + 2, y + 24, 60, 8);
    t.caixa(x + 4, y + 4, 56, 22, C("#2F7A4B"), C("#6B4A2E"));
    t.ret(x + 31, y + 5, 2, 20, C("#FFFFFF", 120));
    for (let k = 0; k < 6; k++) { t.ret(x + 8 + k * 9, y + 1, 1, 28, C(COR.cinza)); t.ret(x + 7 + k * 9, y + 9 + (k % 2) * 5, 3, 4, C(k < 3 ? "#C2453A" : "#2E6FA8")); }
    t.disco(x + 32, y + 15, 2, C(COR.branco));
});
peca("pingue-pongue", 3, 2, "xxx xxx", (t, x, y) => {
    t.sombra(x + 6, y + 50, 84, 10);
    t.caixa(x + 6, y + 8, 84, 44, C("#2E5E8A"), C("#1E3E5C"));
    t.ret(x + 47, y + 6, 2, 48, C("#E9DFC9"));
    t.ret(x + 8, y + 29, 80, 1, C("#FFFFFF", 160));
    t.disco(x + 30, y + 24, 2, C("#F3B07A"));
    t.elipse(x + 18, y + 40, 4, 5, C("#C2453A")); t.elipse(x + 76, y + 18, 4, 5, C("#1E1C1A"));
});
peca("fliperama", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 3, y + 56, 26, 8);
    t.caixa(x + 4, y + 2, 24, 58, C("#5F3F78"), C(COR.preto));
    t.ret(x + 5, y + 3, 22, 6, C(COR.ouro));
    t.caixa(x + 7, y + 12, 18, 14, C("#16222E"), C(COR.preto));
    t.ret(x + 9, y + 15, 4, 4, C("#6BE46B")); t.ret(x + 16, y + 19, 5, 3, C("#E46B9B"));
    t.ret(x + 6, y + 30, 20, 6, C("#4C315F")); t.disco(x + 11, y + 33, 2, C("#C2453A")); t.disco(x + 18, y + 33, 2, C("#F6E27A")); t.disco(x + 23, y + 33, 2, C("#6BC7E4"));
});
peca("tv-videogame", 3, 1, "xxx", (t, x, y) => {
    t.caixa(x + 6, y + 4, 84, 24, C("#16222E"), C(COR.preto));
    t.ret(x + 12, y + 20, 70, 4, C("#6DB063")); t.ret(x + 30, y + 12, 6, 8, C("#C2453A")); t.ret(x + 58, y + 10, 8, 10, C("#2E6FA8"));
    t.disco(x + 74, y + 9, 3, C("#F6E27A"));
}, { camada: "parede" });
peca("alvo-dardos", 1, 1, "x", (t, x, y) => {
    t.disco(x + 16, y + 15, 10, C(COR.preto)); t.disco(x + 16, y + 15, 8, C("#C2453A")); t.disco(x + 16, y + 15, 5, C("#E9DFC9")); t.disco(x + 16, y + 15, 2, C("#2F7A4B"));
}, { camada: "parede" });

/* Recepção */
peca("balcao-recepcao", 4, 2, "xxxx xxxx", (t, x, y) => {
    t.sombra(x + 4, y + 48, 120, 14);
    t.ret(x + 4, y + 8, 120, 16, C("#E9DFC9")); t.ret(x + 4, y + 8, 120, 1, C("#FFFFFF"));
    t.ret(x + 4, y + 24, 120, 34, C("#2A231C")); t.ret(x + 4, y + 24, 120, 2, C(COR.ouro));
    for (const dx of [52, 60, 68]) { t.ret(x + dx, y + 34, 6, 8, C(COR.ouro)); t.disco(x + dx + 3, y + 33, 2, C(COR.ouroClaro)); }
    t.ret(x + 50, y + 42, 28, 3, C(COR.ouro));
    monitor(t, x + 20, y + 0, false, 16); monitor(t, x + 92, y + 0, false, 16);
});
peca("totem", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 6, y + 56, 20, 7);
    t.caixa(x + 7, y + 4, 18, 54, C("#2A231C"), C(COR.preto));
    t.caixa(x + 9, y + 8, 14, 22, C(COR.tela), C(COR.preto)); t.ret(x + 11, y + 10, 10, 3, C(COR.telaBrilho, 160));
    t.ret(x + 9, y + 40, 14, 3, C(COR.ouro));
});
peca("vaso-alto", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 7, y + 56, 18, 6);
    t.ret(x + 11, y + 36, 10, 22, C("#2A231C")); t.ret(x + 10, y + 35, 12, 2, C(COR.ouro));
    for (const [dx, dy, c] of [[0, -6, "#F29BB0"], [-5, 0, "#F6E27A"], [5, -2, "#FFFFFF"], [-2, 6, "#E46B9B"], [4, 7, "#F3B07A"]]) {
        t.linha(x + 16, y + 36, x + 16 + dx, y + 22 + dy, C(COR.folhaEsc)); t.disco(x + 16 + dx, y + 21 + dy, 3, C(c));
    }
});

/* Comercial e Marketing */
peca("gongo", 1, 2, "a x", (t, x, y) => {
    t.sombra(x + 3, y + 56, 26, 7);
    t.ret(x + 4, y + 8, 3, 52, C("#6B2A1E")); t.ret(x + 25, y + 8, 3, 52, C("#6B2A1E")); t.ret(x + 2, y + 6, 28, 4, C("#8A3A26"));
    t.disco(x + 16, y + 30, 10, C(COR.ouroEsc)); t.disco(x + 16, y + 30, 8, C(COR.ouro)); t.disco(x + 13, y + 27, 3, C(COR.ouroClaro));
    t.ret(x + 15, y + 10, 2, 10, C(COR.grafite));
});
peca("cabine-fone", 1, 2, "x x", (t, x, y) => {
    t.sombra(x + 1, y + 56, 30, 8);
    t.caixa(x + 2, y + 2, 28, 58, C("#3F5874"), C(COR.preto));
    t.ret(x + 5, y + 6, 22, 26, C("#BFE3EF", 170)); t.linha(x + 8, y + 26, x + 18, y + 10, C("#FFFFFF", 170));
    t.ret(x + 22, y + 36, 3, 6, C(COR.ouro)); t.ret(x + 5, y + 46, 22, 2, C("#2A3B4E"));
});
peca("ring-light", 1, 2, "a .", (t, x, y) => {
    t.sombra(x + 8, y + 56, 16, 6);
    for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = Math.hypot(i, j); if (d <= 10 && d >= 6.5) t.ponto(x + 16 + i, y + 14 + j, C(d > 8.5 ? "#D8D4CC" : "#FFFBEA")); }
    t.ret(x + 15, y + 22, 2, 34, C(COR.grafite)); t.linha(x + 16, y + 56, x + 8, y + 60, C(COR.grafite)); t.linha(x + 16, y + 56, x + 24, y + 60, C(COR.grafite));
});
peca("camera-tripe", 1, 1, "x", (t, x, y) => {
    t.caixa(x + 9, y + 4, 14, 9, C(COR.grafite), C(COR.preto)); t.disco(x + 13, y + 8, 3, C("#2E6FA8"));
    t.linha(x + 16, y + 13, x + 8, y + 28, C(COR.grafite)); t.linha(x + 16, y + 13, x + 24, y + 28, C(COR.grafite)); t.linha(x + 16, y + 13, x + 16, y + 28, C(COR.grafite));
});
peca("mural-ideias", 2, 1, "xx", (t, x, y) => {
    t.caixa(x + 2, y + 4, 60, 24, C("#C79A6B"), C(COR.madeiraEsc));
    const cs = ["#F6E27A", "#F29BB0", "#9FD3EA", "#9BE46B", "#F3B07A"];
    for (let k = 0; k < 10; k++) t.ret(x + 6 + (k % 5) * 11, y + 7 + Math.floor(k / 5) * 10, 8, 8, C(cs[(k * 3) % 5]));
}, { camada: "parede" });

/* Jardim */
peca("fonte", 2, 2, "xx xx", (t, x, y) => {
    t.sombra(x + 4, y + 44, 56, 16);
    t.disco(x + 32, y + 32, 28, C("#B9AE98")); t.disco(x + 32, y + 32, 23, C(COR.agua)); t.disco(x + 26, y + 26, 8, C(COR.aguaClara));
    t.disco(x + 32, y + 30, 6, C("#B9AE98")); t.disco(x + 32, y + 26, 3, C(COR.aguaClara));
});
peca("banco", 2, 1, "xx", (t, x, y) => {
    t.sombra(x + 4, y + 22, 56, 8);
    t.ret(x + 6, y + 8, 52, 4, C(COR.madeiraEsc)); t.ret(x + 6, y + 14, 52, 8, C(COR.madeira)); t.ret(x + 6, y + 14, 52, 1, C(COR.madeiraClara));
    t.ret(x + 8, y + 22, 3, 6, C(COR.grafite)); t.ret(x + 53, y + 22, 3, 6, C(COR.grafite));
});
peca("rede", 3, 1, "x.x", (t, x, y) => {
    t.ret(x + 6, y + 4, 4, 26, C("#6B4A2E")); t.ret(x + 86, y + 4, 4, 26, C("#6B4A2E"));
    t.sombra(x + 14, y + 22, 68, 8);
    for (let i = 0; i < 70; i++) { const yy = Math.round(12 + Math.sin(i / 70 * Math.PI) * 8); t.ret(x + 13 + i, y + yy, 1, 6, C(i % 8 < 4 ? "#C2453A" : "#F6E27A")); }
});
peca("mini-golfe", 3, 2, "... ...", (t, x, y) => {
    t.elipse(x + 48, y + 32, 44, 26, C("#3E8A44"));
    t.elipse(x + 48, y + 32, 40, 22, C("#58B05C"));
    t.disco(x + 72, y + 26, 3, C(COR.preto)); t.ret(x + 72, y + 8, 1, 18, C(COR.branco)); t.ret(x + 73, y + 8, 8, 5, C("#C2453A"));
    t.disco(x + 28, y + 38, 2, C(COR.branco));
}, { camada: "tapete" });
peca("guarda-sol", 2, 2, "aa .x", (t, x, y) => {
    t.sombra(x + 20, y + 50, 26, 8);
    t.ret(x + 31, y + 16, 2, 34, C(COR.grafite));
    t.disco(x + 40, y + 50, 7, C(COR.madeiraClara));
    t.elipse(x + 32, y + 16, 28, 13, C("#C2453A")); for (let k = -2; k <= 2; k++) t.linha(x + 32, y + 6, x + 32 + k * 12, y + 26, C("#F4EFE4", 160));
});

/* ---------- letreiro de departamento: largura cabe no nome ---------- */
export function letreiro(nome, corDoTexto) {
    const largura = larguraDoTexto(nome) + 14;
    const w = Math.ceil(largura / T);
    return {
        nome: `letreiro-${nome}`, w, h: 1, mascara: "x".repeat(w), camada: "parede",
        desenhar(t, x, y) {
            const total = w * T, x0 = x + Math.floor((total - largura) / 2);
            t.caixa(x0, y + 8, largura, 15, C("#1E1A15"), C(COR.ouroEsc));
            t.ret(x0 + 1, y + 9, largura - 2, 1, C(COR.ouroClaro, 90));
            escrever(t, x0 + 7, y + 12, nome, C(corDoTexto));
        }
    };
}
