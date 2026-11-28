// OS PERSONAGENS DA SEDE — desenhados por código, no formato que o WorkAdventure espera:
// uma folha de 96×128, com 3 quadros de caminhada (pé esquerdo, parado, pé direito) × 4 direções
// (linhas: baixo, esquerda, direita, cima), cada quadro com 32×32.
//
// ⚠️ O QUADRO É FIXO EM 32×32 (o WorkAdventure carrega com `frameWidth: 32` no código do jogo), então
// o detalhe mora DENTRO dele: contorno na cor de cada parte (e não preto chapado), luz à esquerda e
// sombra à direita, olhos com brilho, sobrancelha, orelha, boca, mechas no cabelo, mãos, cinto,
// sapato com brilho, crachá dourado da Império, óculos e barba.
//
// Cada personagem é uma combinação de PELE, CABELO e ROUPA. A roupa diz o papel: jaleco com
// estetoscópio, pijama cirúrgico com touca, terno, moletom com fone, polo com headset — e os HERÓIS:
// originais da Império, no estilo dos filmes de super-herói (capa, máscara, emblema, cinto, botas,
// luvas), sem copiar personagem de ninguém.

import { Tela, hex, tom } from "./desenho.mjs";

const C = hex;
const h3 = (h, f) => "#" + tom(h, f).slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("");
const PELE = { clara: "#F3CBA8", media: "#DCA57D", morena: "#B47A52", negra: "#7C4D31" };

export const PERSONAGENS = [
    // --- a equipe ---
    { id: "imperio-medica-jaleco", nome: "Médica de jaleco", pele: "clara", cabelo: ["longo", "#5A3A22"], roupa: "jaleco", camisa: "#3F5874", cracha: true },
    { id: "imperio-medico-jaleco", nome: "Médico de jaleco", pele: "morena", cabelo: ["curto", "#1E1A17"], roupa: "jaleco", camisa: "#6E2E33", barba: true },
    { id: "imperio-medica-jaleco-2", nome: "Médica de jaleco (coque)", pele: "negra", cabelo: ["coque", "#1E1A17"], roupa: "jaleco", camisa: "#2F6E6C", oculos: true },
    { id: "imperio-medico-jaleco-2", nome: "Médico de jaleco (grisalho)", pele: "clara", cabelo: ["curto", "#B9B4AC"], roupa: "jaleco", camisa: "#3F6B4E", oculos: true },
    { id: "imperio-cirurgia-verde", nome: "Pijama cirúrgico verde", pele: "media", cabelo: ["touca", "#4F8A6A"], roupa: "pijama", cor: "#4F8A6A", cracha: true },
    { id: "imperio-cirurgia-azul", nome: "Pijama cirúrgico azul", pele: "negra", cabelo: ["touca", "#3F6E9A"], roupa: "pijama", cor: "#3F6E9A" },
    { id: "imperio-cirurgia-vinho", nome: "Pijama cirúrgico vinho", pele: "clara", cabelo: ["rabo", "#C28A4A"], roupa: "pijama", cor: "#7A3038" },
    { id: "imperio-diretor", nome: "Diretor de terno", pele: "media", cabelo: ["curto", "#3A2A1E"], roupa: "terno", cor: "#262B36", gravata: "#D8B25A" },
    { id: "imperio-diretora", nome: "Diretora de blazer", pele: "morena", cabelo: ["longo", "#1E1A17"], roupa: "terno", cor: "#4A1C21", gravata: null, cracha: true },
    { id: "imperio-dev", nome: "Dev de moletom", pele: "clara", cabelo: ["cacheado", "#6B3E22"], roupa: "moletom", cor: "#3F5874", fone: true, oculos: true },
    { id: "imperio-dev-2", nome: "Dev de moletom (fone)", pele: "negra", cabelo: ["curto", "#1E1A17"], roupa: "moletom", cor: "#2A231C", fone: true, barba: true },
    { id: "imperio-cs", nome: "CS com headset", pele: "media", cabelo: ["longo", "#3A2A1E"], roupa: "polo", cor: "#2F6E6C", headset: true },
    { id: "imperio-comercial", nome: "Comercial de camisa", pele: "clara", cabelo: ["franja", "#7A5230"], roupa: "camisa", cor: "#F4EFE4", gravata: "#8A4A2E" },
    { id: "imperio-financeiro", nome: "Financeiro de colete", pele: "morena", cabelo: ["careca", "#000000"], roupa: "camisa", cor: "#DCE6EE", colete: "#3F6B4E", oculos: true, barba: true },
    { id: "imperio-marketing", nome: "Marketing criativa", pele: "media", cabelo: ["coque", "#8A3A6A"], roupa: "casual", cor: "#D6A6F2", cracha: true },
    { id: "imperio-camiseta", nome: "Camiseta Império", pele: "negra", cabelo: ["cacheado", "#1E1A17"], roupa: "casual", cor: "#D8B25A" },
    // --- os heróis da Império (originais) ---
    { id: "heroi-capita-plantao", nome: "Capitã Plantão", pele: "clara", cabelo: ["longo", "#8A3A1E"], roupa: "heroi", cor: "#B3262E", detalhe: "#E4C270", capa: "#E4C270", emblema: "cruz", botas: "#E4C270" },
    { id: "heroi-doutor-pulso", nome: "Doutor Pulso", pele: "negra", cabelo: ["curto", "#1E1A17"], roupa: "heroi", cor: "#1F5F78", detalhe: "#9FE3F0", capa: "#B8C0C6", emblema: "pulso", botas: "#16384A", mascara: "#163848" },
    { id: "heroi-vigia-madrugada", nome: "Vigia da Madrugada", pele: "media", cabelo: ["curto", "#2A1E30"], roupa: "heroi", cor: "#2A2238", detalhe: "#B48CF0", capa: "#1C1626", forro: "#6A3FB0", emblema: "lua", botas: "#1C1626", mascara: "#1C1626" },
    { id: "heroi-mulher-estetoscopio", nome: "Mulher Estetoscópio", pele: "morena", cabelo: ["rabo", "#1E1A17"], roupa: "heroi", cor: "#2F7A55", detalhe: "#F4EFE4", capa: "#F4EFE4", emblema: "coracao", botas: "#F4EFE4" },
    { id: "heroi-raio-residente", nome: "Raio Residente", pele: "clara", cabelo: ["franja", "#E0B04A"], roupa: "heroi", cor: "#E8B62C", detalhe: "#1E1A17", emblema: "raio", botas: "#1E1A17", mascara: "#1E1A17" },
    { id: "heroi-guardiao-imperio", nome: "Guardião do Império", pele: "morena", cabelo: ["curto", "#1E1A17"], roupa: "heroi", cor: "#6E2430", detalhe: "#E4C270", capa: "#4A1820", forro: "#E4C270", emblema: "coroa", botas: "#E4C270", barba: true },
    { id: "heroi-doutora-vacina", nome: "Doutora Vacina", pele: "negra", cabelo: ["cacheado", "#1E1A17"], roupa: "heroi", cor: "#D9578A", detalhe: "#F4EFE4", capa: "#F4EFE4", forro: "#D9578A", emblema: "gota", botas: "#F4EFE4", mascara: "#F4EFE4" },
    { id: "heroi-bisturi-veloz", nome: "Bisturi Veloz", pele: "clara", cabelo: ["moicano", "#3A3A44"], roupa: "heroi", cor: "#9AA6B2", detalhe: "#2E6FA8", emblema: "bisturi", botas: "#2E6FA8", mascara: "#2E6FA8" }
];

/* bloco com contorno na cor da própria parte, luz à esquerda/em cima e sombra à direita/embaixo */
function bloco(t, x, y, w, h, cor, { luz = true } = {}) {
    const borda = C(h3(cor, -.5));
    t.ret(x, y, w, h, borda);
    t.ret(x + 1, y + 1, w - 2, h - 2, C(cor));
    if (luz) { t.ret(x + 1, y + 1, 1, h - 2, C(h3(cor, .18))); t.ret(x + 1, y + 1, w - 2, 1, C(h3(cor, .12))); }
    t.ret(x + w - 2, y + 1, 1, h - 2, C(h3(cor, -.14)));
    t.ret(x + 1, y + h - 2, w - 2, 1, C(h3(cor, -.18)));
}

/* o emblema no peito dos heróis (9×7, desenhado sobre o centro do tronco) */
function emblema(t, cx, cy, tipo, cor, fundo) {
    const p = (dx, dy, c = cor) => t.ponto(cx + dx, cy + dy, C(c));
    t.ret(cx - 4, cy - 3, 9, 7, C(h3(fundo, -.25)));
    t.ret(cx - 3, cy - 2, 7, 5, C(fundo));
    if (tipo === "cruz") { t.ret(cx - 1, cy - 2, 3, 5, C(cor)); t.ret(cx - 3, cy, 7, 1, C(cor)); t.ret(cx - 2, cy - 1, 5, 3, C(cor)); }
    if (tipo === "pulso") { p(-3, 0); p(-2, 0); p(-1, -2); p(-1, -1); p(0, 2); p(0, 1); p(1, -1); p(2, 0); p(3, 0); }
    if (tipo === "lua") { t.disco(cx + .5, cy + .5, 2.6, C(cor)); t.disco(cx + 1.6, cy - .2, 2.1, C(fundo)); p(-3, -2); }
    if (tipo === "coracao") { p(-2, -1); p(-1, -1); p(1, -1); p(2, -1); for (let dx = -2; dx <= 2; dx++) p(dx, 0); p(-1, 1); p(0, 1); p(1, 1); p(0, 2); p(-3, -2); p(3, -2); }
    if (tipo === "raio") { p(1, -2); p(0, -1); p(1, -1); p(-1, 0); p(0, 0); p(1, 0); p(0, 1); p(-1, 2); }
    if (tipo === "coroa") { t.ret(cx - 3, cy, 7, 2, C(cor)); p(-3, -1); p(0, -2); p(0, -1); p(3, -1); p(-2, -1); p(2, -1); }
    if (tipo === "gota") { p(0, -2); p(-1, -1); p(0, -1); p(1, -1); for (let dx = -2; dx <= 2; dx++) { p(dx, 0); p(dx, 1); } p(-1, 2); p(0, 2); p(1, 2); }
    if (tipo === "bisturi") { p(-3, 2); p(-2, 1); p(-1, 0); p(0, -1); p(1, -2); p(2, -2); p(1, -1); }
}

/* um quadro 32×32: direção 0 baixo, 1 esquerda, 2 direita, 3 cima; passo -1, 0, 1 */
function quadro(t, ox, oy, p, dir, passo) {
    const pele = PELE[p.pele], [estilo, corCabelo] = p.cabelo;
    const y0 = oy + (passo === 0 ? 0 : -1);
    const lado = dir === 1 || dir === 2, esq = dir === 1;
    const heroi = p.roupa === "heroi";

    const corTronco = p.roupa === "jaleco" ? "#F7F5F0" : p.cor;
    const corCalca = heroi ? p.cor : p.roupa === "pijama" ? h3(p.cor, -.08) : p.roupa === "terno" ? h3(p.cor, -.1) : p.roupa === "jaleco" ? "#3A4256" : "#34425C";
    const corSapato = heroi ? p.botas : p.roupa === "pijama" ? "#E9E5DC" : p.roupa === "terno" ? "#1E1A17" : "#4A3A2C";

    // sombra no chão
    t.elipse(ox + 16, oy + 30.5, 8, 2.2, C("#000000", 70));

    // capa por trás (baixo e lados)
    if (heroi && p.capa && dir !== 3) {
        const balanca = passo * (lado ? 2 : 0);
        if (!lado) { bloco(t, ox + 8, y0 + 15, 16, 13, p.capa, { luz: false }); if (p.forro) t.ret(ox + 9, y0 + 25, 14, 2, C(p.forro)); }
        else { const cx = esq ? ox + 17 + balanca : ox + 7 - balanca; bloco(t, cx, y0 + 15, 8, 13, p.capa, { luz: false }); if (p.forro) t.ret(esq ? cx + 1 : cx + 1, y0 + 16, 2, 11, C(p.forro)); }
    }

    // pernas e sapatos
    if (!lado) {
        const sobeE = passo === -1 ? 1 : 0, sobeD = passo === 1 ? 1 : 0;
        bloco(t, ox + 10, y0 + 23, 5, 6 - sobeE, corCalca);
        bloco(t, ox + 17, y0 + 23, 5, 6 - sobeD, corCalca);
        if (heroi) { bloco(t, ox + 10, y0 + 26 - sobeE, 5, 3, p.botas); bloco(t, ox + 17, y0 + 26 - sobeD, 5, 3, p.botas); }
        bloco(t, ox + 9, y0 + 28 - sobeE, 6, 3, corSapato); bloco(t, ox + 17, y0 + 28 - sobeD, 6, 3, corSapato);
        t.ponto(ox + 10, y0 + 29 - sobeE, C(h3(corSapato, .35))); t.ponto(ox + 18, y0 + 29 - sobeD, C(h3(corSapato, .35)));
    } else {
        const a = passo * 2, f = esq ? -1 : 1;
        bloco(t, ox + 13 - a, y0 + 23, 5, 6, h3(corCalca, -.15));   // perna de trás
        bloco(t, ox + 13 + a, y0 + 23, 5, 6, corCalca);              // perna da frente
        if (heroi) { bloco(t, ox + 13 - a, y0 + 26, 5, 3, h3(p.botas, -.15)); bloco(t, ox + 13 + a, y0 + 26, 5, 3, p.botas); }
        bloco(t, ox + 13 - a + (f > 0 ? 0 : -1), y0 + 28, 6, 3, h3(corSapato, -.1));
        bloco(t, ox + 13 + a + (f > 0 ? 0 : -1), y0 + 28, 6, 3, corSapato);
        t.ponto(ox + 13 + a + (f > 0 ? 4 : 0), y0 + 29, C(h3(corSapato, .35)));
    }

    // braço de trás (só de lado)
    const braco = (x, y, corManga, curta) => {
        bloco(t, x, y, 4, 8, curta ? pele : corManga);
        if (curta) bloco(t, x, y, 4, 4, corManga);
        bloco(t, x, y + 7, 4, 3, heroi && p.detalhe ? p.detalhe : pele);
    };
    const mangaCurta = ["pijama", "polo", "casual"].includes(p.roupa);
    const corManga = p.roupa === "jaleco" ? "#F7F5F0" : corTronco;
    if (lado) braco(ox + 14 + passo * 2, y0 + 16, h3(corManga, -.12), mangaCurta);

    // tronco
    const tw = lado ? 10 : 14, tx = ox + 16 - tw / 2;
    bloco(t, tx, y0 + 14, tw, 10, corTronco);
    if (dir === 0) {
        const cx = ox + 16;
        if (p.roupa === "jaleco") {
            t.ret(cx - 2, y0 + 15, 4, 8, C(p.camisa)); t.ret(cx - 1, y0 + 15, 2, 2, C(h3(p.camisa, .25)));
            t.ret(cx - 3, y0 + 15, 1, 8, C("#D9D4C8")); t.ret(cx + 2, y0 + 15, 1, 8, C("#D9D4C8"));
            t.ret(tx + 2, y0 + 19, 3, 2, C("#D9D4C8"));                       // bolso
            t.ret(tx + 2, y0 + 18, 1, 2, C("#2E6FA8"));                        // caneta
            // estetoscópio no pescoço
            for (const [dx, dy] of [[-4, 0], [-4, 1], [-3, 2], [-2, 3], [3, 0], [3, 1], [2, 2], [1, 3]]) t.ponto(cx + dx, y0 + 15 + dy, C("#2A2A2A"));
            t.ret(cx - 1, y0 + 19, 2, 2, C("#B9C3C9")); t.ponto(cx - 1, y0 + 19, C("#FFFFFF"));
        }
        if (p.roupa === "pijama") { t.ret(cx - 2, y0 + 15, 4, 2, C(pele)); t.ponto(cx - 1, y0 + 17, C(pele)); t.ponto(cx, y0 + 17, C(pele)); bloco(t, tx + 2, y0 + 18, 4, 3, h3(p.cor, -.1), { luz: false }); }
        if (p.roupa === "terno") {
            t.ret(cx - 2, y0 + 15, 4, 5, C("#F4EFE4"));
            if (p.gravata) { t.ret(cx - 1, y0 + 15, 2, 6, C(p.gravata)); t.ponto(cx - 1, y0 + 15, C(h3(p.gravata, .3))); }
            t.linha(cx - 3, y0 + 15, cx - 1, y0 + 20, C(h3(p.cor, -.4))); t.linha(cx + 2, y0 + 15, cx, y0 + 20, C(h3(p.cor, -.4)));
            t.ponto(cx, y0 + 21, C(p.gravata ?? "#D8B25A")); t.ret(tx + 2, y0 + 16, 2, 1, C("#F4EFE4"));
        }
        if (p.roupa === "moletom") { bloco(t, tx + 3, y0 + 19, tw - 6, 4, h3(p.cor, -.12), { luz: false }); t.ret(cx - 2, y0 + 15, 1, 4, C("#F4EFE4")); t.ret(cx + 1, y0 + 15, 1, 4, C("#F4EFE4")); }
        if (p.roupa === "polo") { t.ret(cx - 2, y0 + 15, 4, 2, C(h3(p.cor, .35))); t.ret(cx, y0 + 16, 1, 3, C(h3(p.cor, -.35))); t.ret(tx + 9, y0 + 17, 3, 2, C("#D8B25A")); }
        if (p.roupa === "camisa") {
            t.ret(cx, y0 + 15, 1, 8, C(h3(p.cor, -.18)));
            for (const by of [17, 19, 21]) t.ponto(cx + 1, y0 + by, C(h3(p.cor, -.3)));
            if (p.gravata) { t.ret(cx - 1, y0 + 15, 2, 6, C(p.gravata)); t.ponto(cx - 1, y0 + 15, C(h3(p.gravata, .3))); }
            if (p.colete) { bloco(t, tx + 1, y0 + 16, 5, 7, p.colete, { luz: false }); bloco(t, tx + tw - 6, y0 + 16, 5, 7, p.colete, { luz: false }); }
        }
        if (p.roupa === "casual") { t.ret(cx - 2, y0 + 15, 4, 1, C(pele)); bloco(t, cx - 3, y0 + 17, 6, 4, h3(p.cor, -.25), { luz: false }); t.ret(cx - 1, y0 + 18, 2, 2, C(h3(p.cor, .4))); }
        if (heroi) {
            emblema(t, cx, y0 + 18, p.emblema, p.detalhe, h3(p.cor, -.1));
            t.ret(tx + 1, y0 + 22, tw - 2, 2, C(p.detalhe)); t.ret(cx - 1, y0 + 22, 2, 2, C(h3(p.detalhe, -.3)));   // cinto
            if (p.capa) { t.ret(tx + 1, y0 + 14, 2, 2, C(p.capa)); t.ret(tx + tw - 3, y0 + 14, 2, 2, C(p.capa)); } // presilha da capa
        }
        if (p.cracha && !heroi) { t.linha(cx - 3, y0 + 15, cx - 3, y0 + 18, C("#D8B25A")); bloco(t, cx - 5, y0 + 19, 4, 4, "#F4EFE4", { luz: false }); t.ret(cx - 4, y0 + 20, 2, 1, C("#D8B25A")); }
    }
    if (dir === 3) {
        if (p.roupa === "moletom") bloco(t, ox + 11, y0 + 14, 10, 5, h3(p.cor, -.12), { luz: false });   // capuz
        if (p.roupa === "jaleco") t.ret(ox + 16, y0 + 18, 1, 6, C("#D9D4C8"));
        if (heroi && p.capa) { bloco(t, ox + 8, y0 + 14, 16, 14, p.capa); if (p.forro) t.ret(ox + 9, y0 + 26, 14, 1, C(p.forro)); }
    }
    if (lado && heroi) t.ret(tx + 1, y0 + 22, tw - 2, 2, C(p.detalhe));

    // braços da frente
    if (!lado) {
        braco(ox + 6, y0 + 15 + passo, corManga, mangaCurta);
        braco(ox + 22, y0 + 15 - passo, corManga, mangaCurta);
    } else braco(ox + 14 - passo * 2, y0 + 16, corManga, mangaCurta);

    // cabeça
    const hx = ox + 9, hy = y0 + 1, hw = 14, hh = 13;
    bloco(t, hx, hy, hw, hh, pele);
    t.ret(hx + 5, hy + hh, 4, 1, C(h3(pele, -.25)));                // sombra do pescoço
    if (dir === 0) {
        // orelhas
        t.ret(hx - 1, hy + 6, 1, 3, C(h3(pele, -.1))); t.ret(hx + hw, hy + 6, 1, 3, C(h3(pele, -.1)));
        // olhos com brilho e sobrancelha
        for (const ex of [hx + 3, hx + 9]) {
            t.ret(ex, hy + 6, 2, 3, C("#2A1E17")); t.ponto(ex, hy + 6, C("#FFFFFF"));
            t.ret(ex - 1, hy + 4, 3, 1, C(h3(estilo === "careca" ? pele : corCabelo, -.2)));
        }
        t.ponto(hx + 7, hy + 9, C(h3(pele, -.22)));                                  // nariz
        t.ret(hx + 6, hy + 11, 3, 1, C("#9A4A3A")); t.ponto(hx + 5, hy + 10, C("#9A4A3A", 120)); t.ponto(hx + 9, hy + 10, C("#9A4A3A", 120));
        t.ret(hx + 1, hy + 9, 2, 1, C("#E8867A", 110)); t.ret(hx + 11, hy + 9, 2, 1, C("#E8867A", 110));
        if (p.mascara) { t.ret(hx + 1, hy + 5, 12, 4, C(p.mascara)); for (const ex of [hx + 3, hx + 9]) { t.ret(ex, hy + 6, 2, 2, C("#FFFFFF")); t.ponto(ex + 1, hy + 7, C("#2A1E17")); } }
        if (p.oculos) { for (const ex of [hx + 2, hx + 8]) { t.ret(ex, hy + 5, 4, 1, C("#2A2A2A")); t.ret(ex, hy + 8, 4, 1, C("#2A2A2A")); t.ponto(ex, hy + 6, C("#2A2A2A")); t.ponto(ex, hy + 7, C("#2A2A2A")); t.ponto(ex + 3, hy + 6, C("#2A2A2A")); t.ponto(ex + 3, hy + 7, C("#2A2A2A")); } t.ret(hx + 6, hy + 6, 2, 1, C("#2A2A2A")); }
        if (p.barba) { t.ret(hx + 1, hy + 9, 12, 3, C(h3(corCabelo, .05))); t.ret(hx + 2, hy + 12, 10, 1, C(h3(corCabelo, -.1))); t.ret(hx + 6, hy + 11, 3, 1, C("#9A4A3A")); }
    } else if (lado) {
        const frente = esq ? hx : hx + hw - 1;
        t.ponto(esq ? hx - 1 : hx + hw, hy + 8, C(pele));                              // nariz de perfil
        const ex = esq ? hx + 2 : hx + hw - 4;
        t.ret(ex, hy + 6, 2, 3, C("#2A1E17")); t.ponto(esq ? ex : ex + 1, hy + 6, C("#FFFFFF"));
        t.ret(ex - (esq ? 0 : 1), hy + 4, 3, 1, C(h3(estilo === "careca" ? pele : corCabelo, -.2)));
        t.ret(esq ? hx + 7 : hx + 5, hy + 6, 2, 3, C(h3(pele, -.12)));                // orelha
        t.ret(esq ? hx + 1 : hx + hw - 3, hy + 11, 2, 1, C("#9A4A3A"));
        if (p.mascara) { t.ret(esq ? hx : hx + 6, hy + 5, 8, 4, C(p.mascara)); t.ret(ex, hy + 6, 2, 2, C("#FFFFFF")); }
        if (p.oculos) { t.ret(esq ? hx : hx + hw - 6, hy + 5, 6, 1, C("#2A2A2A")); t.ret(ex - 1, hy + 8, 4, 1, C("#2A2A2A")); }
        if (p.barba) t.ret(esq ? hx + 1 : hx + 4, hy + 9, 9, 3, C(corCabelo));
        void frente;
    }

    // cabelo
    const cab = corCabelo, luzCab = h3(cab, .25), sombraCab = h3(cab, -.25);
    if (estilo === "touca") {
        bloco(t, hx - 1, hy - 1, hw + 2, 6, cab);
        for (let k = 0; k < 4; k++) t.ponto(hx + 2 + k * 3, hy + 1, C(h3(cab, .35)));
        if (dir === 3) bloco(t, hx, hy + 4, hw, 7, cab);
        if (lado) t.ret(esq ? hx + 8 : hx, hy + 4, 6, 3, C(cab));
    } else if (estilo !== "careca") {
        bloco(t, hx - 1, hy - 1, hw + 2, 5, cab);
        t.ret(hx + 2, hy, 6, 1, C(luzCab)); t.ret(hx + 9, hy + 1, 2, 1, C(luzCab));
        const longo = estilo === "longo";
        if (dir === 0) {
            t.ret(hx - 1, hy + 3, 2, longo ? 12 : 4, C(cab)); t.ret(hx + hw - 1, hy + 3, 2, longo ? 12 : 4, C(cab));
            if (estilo === "franja") t.ret(hx + 1, hy + 3, 8, 2, C(sombraCab)); else t.ret(hx + 2, hy + 3, 4, 1, C(sombraCab));
            if (longo) { t.ret(hx - 1, hy + 14, 2, 1, C(sombraCab)); t.ret(hx + hw - 1, hy + 14, 2, 1, C(sombraCab)); }
        }
        if (dir === 3) { bloco(t, hx - 1, hy + 2, hw + 2, longo ? 13 : 9, cab); t.ret(hx + 3, hy + 4, 1, longo ? 9 : 5, C(luzCab)); t.ret(hx + 9, hy + 5, 1, longo ? 8 : 4, C(sombraCab)); }
        if (lado) {
            const atras = esq ? hx + 7 : hx - 1;
            bloco(t, atras, hy + 2, 8, longo ? 13 : 8, cab);
            t.ret(esq ? hx : hx + 6, hy + 3, 8, 2, C(sombraCab));
        }
        if (estilo === "coque") { const bx = dir === 1 ? hx + 11 : dir === 2 ? hx + 2 : hx + 7; t.disco(bx, hy - 2, 3.4, C(sombraCab)); t.disco(bx, hy - 2.4, 2.8, C(cab)); t.ponto(bx - 1, hy - 3, C(luzCab)); }
        if (estilo === "rabo") {
            if (dir === 3) { bloco(t, hx + 5, hy + 10, 4, 7, cab); t.ret(hx + 5, hy + 9, 4, 1, C("#D8B25A")); }
            if (lado) { const rx = esq ? hx + 13 : hx - 3; bloco(t, rx, hy + 4, 4, 8, cab); t.ret(rx, hy + 4, 4, 1, C("#D8B25A")); }
        }
        if (estilo === "cacheado") for (const [dx, dy] of [[-1, 1], [hw, 1], [1, -2], [5, -2.5], [9, -2.5], [13, -1], [-1, 5], [hw, 5]]) { t.disco(hx + dx, hy + dy, 2.4, C(cab)); t.ponto(hx + dx - 1, hy + dy - 1, C(luzCab)); }
        if (estilo === "moicano") { t.ret(hx + 5, hy - 4, 4, 5, C(cab)); t.ret(hx + 6, hy - 4, 1, 4, C(luzCab)); }
    } else {
        t.ret(hx + 3, hy + 1, 6, 1, C(h3(pele, .25)));
    }

    // fone (dev) e headset (CS)
    if (p.fone) {
        t.ret(hx - 1, hy - 2, hw + 2, 2, C("#2A2A2A")); t.ret(hx + 2, hy - 2, 4, 1, C("#4A4A4A"));
        if (!lado) { bloco(t, hx - 2, hy + 4, 3, 5, "#2A2A2A"); bloco(t, hx + hw - 1, hy + 4, 3, 5, "#2A2A2A"); t.ponto(hx - 1, hy + 5, C("#E46B9B")); t.ponto(hx + hw, hy + 5, C("#6BC7E4")); }
        else bloco(t, esq ? hx + 7 : hx + 3, hy + 4, 4, 5, "#2A2A2A");
    }
    if (p.headset && dir !== 3) {
        t.ret(hx - 1, hy - 1, hw + 2, 1, C("#2A2A2A"));
        const lx = esq ? hx + 10 : hx - 1;
        bloco(t, lx, hy + 4, 3, 5, "#2A2A2A");
        t.linha(lx + 1, hy + 9, esq ? hx + 7 : hx + 4, hy + 11, C("#2A2A2A")); t.ponto(esq ? hx + 7 : hx + 4, hy + 11, C("#D8B25A"));
    }
}

export function folhaDoPersonagem(p) {
    const t = new Tela(96, 128);
    for (let dir = 0; dir < 4; dir++) for (let f = 0; f < 3; f++) {
        t.recorte = [f * 32, dir * 32, 32, 32];
        quadro(t, f * 32, dir * 32, p, dir, f - 1);
    }
    t.recorte = null;
    return t;
}
