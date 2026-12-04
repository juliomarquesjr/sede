// A PLANTA DA SEDE (retrabalhada em 04/12/2026).
//
// Pedido do Julio: um mapa bem mais realista, com corredores e passagens largas, setores sem
// tanta parede, área externa com bancos e atividades ao ar livre, mesas que cada pessoa escolhe
// e decora, e mais áreas mapeadas (reunião, silêncio, palco).
//
// O desenho: um prédio em U aberto para o sul.
//
//   norte   salas com janela: Diretoria, Conselho, Hipócrates, Galeno, Biblioteca, Estúdio, Bem-estar
//   alameda corredor de 5 ladrilhos de largura, de ponta a ponta
//   salão   o escritório aberto: bairros de mesas a oeste e a leste, praça e recepção no meio
//   alas    auditório (oeste) e café + jogos (leste), abraçando o pátio de entrada
//   fora    pátio com a fonte do emblema, terraço, jardim com lago, fogueira e pérgola, quadra
//
// Coordenadas em ladrilhos de 32px. O mapa tem 116 × 78.

import { Mundo } from "./mundo.mjs";
import { T, nuvem, ruido, limita, h2 } from "./arte.mjs";
import "./enfeites.mjs";
import "./moveis/comuns.mjs";

// Os pacotes de móveis. Cada um desenha as suas peças e mobília as suas regiões (`mobiliar(m, R)`).
// SEDE_PACOTES=escritorio,jardim carrega só esses (para trabalhar num sem depender dos outros).
const TODOS = ["escritorio", "decoracao", "salas", "convivio", "jardim"];
const PEDIDOS = process.env.SEDE_PACOTES ? process.env.SEDE_PACOTES.split(",") : TODOS;
const PACOTES = [];
for (const nome of TODOS) {
    if (!PEDIDOS.includes(nome)) continue;
    try { PACOTES.push(await import(`./moveis/${nome}.mjs`)); }
    catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND" || !String(e.message).includes(`${nome}.mjs`)) throw e; console.warn(`  (pacote ${nome} ainda não existe)`); }
}

export const W = 116, H = 78;

/* as regiões, para quem precisa saber "onde fica" (áreas de mapeamento, legendas, entradas) */
export const R = {
    diretoria: { x0: 4, y0: 5, x1: 21, y1: 15, nome: "Diretoria" },
    conselho: { x0: 23, y0: 5, x1: 35, y1: 15, nome: "Sala do Conselho" },
    hipocrates: { x0: 37, y0: 5, x1: 46, y1: 15, nome: "Sala Hipócrates" },
    galeno: { x0: 48, y0: 5, x1: 57, y1: 15, nome: "Sala Galeno" },
    biblioteca: { x0: 59, y0: 5, x1: 72, y1: 15, nome: "Biblioteca" },
    estudio: { x0: 74, y0: 5, x1: 84, y1: 15, nome: "Estúdio" },
    bemEstar: { x0: 86, y0: 5, x1: 95, y1: 15, nome: "Bem-estar" },
    alameda: { x0: 4, y0: 18, x1: 95, y1: 22, nome: "Alameda" },
    salaoOeste: { x0: 4, y0: 23, x1: 40, y1: 44, nome: "Salão oeste" },
    praca: { x0: 42, y0: 23, x1: 58, y1: 32, nome: "Praça central" },
    recepcao: { x0: 42, y0: 35, x1: 58, y1: 44, nome: "Recepção" },
    salaoLeste: { x0: 60, y0: 23, x1: 95, y1: 44, nome: "Salão leste" },
    auditorio: { x0: 4, y0: 47, x1: 24, y1: 63, nome: "Auditório" },
    cafe: { x0: 76, y0: 47, x1: 95, y1: 54, nome: "Café" },
    jogos: { x0: 76, y0: 55, x1: 95, y1: 61, nome: "Jogos" },
    patio: { x0: 26, y0: 47, x1: 74, y1: 65, nome: "Pátio" },
    terraco: { x0: 63, y0: 48, x1: 74, y1: 57, nome: "Terraço" },
    quadra: { x0: 100, y0: 8, x1: 111, y1: 31, nome: "Quadra" },
    jardim: { x0: 0, y0: 66, x1: 115, y1: 75, nome: "Jardim" }
};

export function construir() {
    const m = new Mundo(W, H);

    /* ==================== 1. O CHÃO ==================== */
    m.chao(0, 0, W - 1, H - 1, "grama");
    // a rua e a calçada, no pé do mapa
    m.chao(0, 76, W - 1, 77, "asfalto");
    m.chao(0, 75, W - 1, 75, "calcada");

    // --- o prédio principal ---
    m.chao(3, 3, 96, 46, "carvalho");
    const piso = (r, nome) => m.chao(r.x0, r.y0, r.x1, r.y1, nome);
    piso(R.diretoria, "espinha-escura");
    piso(R.conselho, "espinha");
    piso(R.hipocrates, "carpete-neutro");
    piso(R.galeno, "carpete-neutro");
    piso(R.biblioteca, "espinha");
    piso(R.estudio, "porcelanato");
    piso(R.bemEstar, "pinho");
    piso(R.alameda, "concreto");
    m.chao(41, 23, 41, 44, "concreto"); m.chao(59, 23, 59, 44, "concreto");      // as duas ruas que descem até a recepção
    piso(R.recepcao, "marmore");
    m.chao(42, 33, 58, 34, "marmore");
    // --- as alas ---
    m.chao(3, 47, 25, 65, "carpete-auditorio");
    m.chao(75, 47, 96, 63, "ladrilho");
    piso(R.jogos, "nogueira");

    // --- o lado de fora ---
    // pátio de entrada: da porta até a calçada, com a rotatória da fonte
    m.chao(47, 47, 53, 74, "pavimento");
    m.pintar("pavimento", [41 * T, 49 * T, 60 * T, 64 * T], (x, y) => Math.hypot(x - 50.5 * T, y - 56.5 * T) < 7.4 * T, { borda: 2, corBorda: "#8F8572" });
    m.chao(26, 47, 74, 48, "pavimento");                                          // a calçada rente à fachada
    // terraço de madeira do café e deck do lado do auditório
    m.chao(63, 49, 74, 57, "deck");
    m.chao(26, 49, 37, 57, "deck");
    // caminhos de laje pelo jardim
    m.caminho([[47, 68], [38, 69.5], [30, 70], [22, 69], [12, 70.5], [5, 69]], 58, "laje");
    m.caminho([[54, 68], [62, 69.5], [72, 69], [82, 70.5], [90, 69]], 58, "laje");
    m.caminho([[97.5, 56], [99, 48], [98.5, 38], [99, 30], [98.5, 6]], 50, "laje");
    m.caminho([[97, 58], [104, 62], [106, 66]], 50, "laje");
    m.caminho([[69, 58], [70, 63], [72, 68]], 46, "laje");
    m.caminho([[31, 58], [31, 64], [30, 69]], 46, "laje");
    // a quadra poliesportiva
    m.chao(100, 7, 112, 32, "quadra-fora");
    m.chao(100, 8, 111, 31, "quadra");
    // cascalho da fogueira e do jardim de pedras
    m.pintar("cascalho", [24 * T, 66 * T, 37 * T, 75 * T], (x, y) => ((x - 30.5 * T) / (4.6 * T)) ** 2 + ((y - 71.5 * T) / (3.1 * T)) ** 2 < 1 + (nuvem(x, y, 20, 311) - .5) * .12, { borda: 2, corBorda: "#9A917E" });
    // o lago, no canto: margem de areia e água que afunda para o meio
    const lago = (x, y) => ((x - 101 * T) / (11.5 * T)) ** 2 + ((y - 70.2 * T) / (4.2 * T)) ** 2 + (nuvem(x, y, 60, 321) - .5) * .28;
    m.pintar("areia", [86 * T, 64 * T, 116 * T, 76 * T], (x, y) => lago(x, y) < 1.16 && y < 75 * T);
    m.pintar("agua", [86 * T, 64 * T, 116 * T, 76 * T], (x, y) => lago(x, y) < 1 && y < 75 * T - 6, { agua: true, bloqueia: true, borda: 1, corBorda: "#2A6E91", fundura: (x, y) => limita((1 - lago(x, y)) * 1.8, 0, 1) });
    // canteiros de terra rente à fachada
    for (const [a, b] of [[27, 45], [55, 62]]) m.pintar("terra", [a * T, 49 * T - 4, (b + 1) * T, 50 * T + 6], (x, y) => y > 49 * T - 2 && y < 50 * T + 2 + (ruido(x, y, 14, 331) - .5) * 5 && x > a * T + 3 && x < (b + 1) * T - 3, { borda: 1, corBorda: "#4A3324" });

    // sob o vidro das salas do norte vê-se o piso de cada sala; a soleira da porta da rua é de mármore
    for (let x = 4; x <= 95; x++) m.piso[16][x] = m.piso[17][x] = m.piso[15][x];
    m.chao(48, 45, 52, 46, "marmore");
    // as outras soleiras levam o piso do lugar para onde a porta dá
    m.chao(84, 45, 87, 46, "ladrilho"); m.chao(20, 45, 23, 46, "carpete-auditorio");
    m.chao(96, 57, 96, 59, "nogueira"); m.chao(84, 62, 86, 63, "nogueira"); m.chao(75, 50, 75, 52, "deck"); m.chao(25, 58, 25, 60, "pavimento");

    /* ==================== 2. AS PAREDES ==================== */
    const JAN = xs => xs.map(x => ({ x, peca: "janela" }));
    const luzDeJanela = xs => xs.forEach(x => m.luz({ tipo: "janela", x: x * T, y: 5 * T, w: 56, comp: 96, travessa: true, forca: .17 }));
    // --- casca do prédio principal ---
    const janelasNorte = [6, 10, 14, 18, 25.1, 29.1, 33.1, 38.6, 43.6, 49.6, 54.6, 61, 65, 69, 76, 80.5, 88, 92];
    m.paredeH(3, 96, 3, { externa: true, enfeites: JAN(janelasNorte) });
    luzDeJanela(janelasNorte);
    m.paredeH(3, 96, 45, { externa: true, estilo: "tijolo", portas: [{ x0: 48, x1: 52, tipo: "entrada" }, { x0: 20, x1: 23, tipo: "vao" }, { x0: 84, x1: 87, tipo: "vao" }],
        enfeites: [...[27.6, 31.6, 35.6, 39.6, 43.1, 55.1, 59.6, 63.6, 67.6, 71.6].map(x => ({ x, peca: "vitrine", w: 88 })),
            { x: 46.15, peca: "placa-fachada", w: 54 }, { x: 53.15, peca: "placa-fachada", w: 54 }, { x: 47.4, peca: "marquise", w: 198 }] });
    m.paredeV(3, 3, 65, { externa: true });
    m.paredeV(96, 3, 63, { externa: true, vaos: [[57, 59]] });
    // --- divisórias das salas do norte (param no vidro da alameda) ---
    for (const x of [22, 36, 47, 58, 73, 85]) m.paredeV(x, 3, 15, { ponta: false });
    // --- a frente de vidro das salas, virada para a alameda ---
    m.paredeH(4, 95, 16, { estilo: "vidro", portas: [[12, 13], [28, 30], [41, 42], [52, 53], [65, 66], [78, 79], [90, 91]].map(([x0, x1]) => ({ x0, x1, tipo: "vao" })) });
    // --- o painel da marca, atrás do balcão da recepção ---
    m.paredeH(45, 55, 33, { estilo: "carvao", enfeites: [{ x: 45.6, peca: "brasao", lado: 34, texto: "IMPÉRIO MÉDICO", sub: "S E D E" }] });
    // --- ala do auditório ---
    m.paredeV(25, 47, 65, { externa: true, vaos: [[58, 60]] });
    m.paredeH(3, 25, 64, { externa: true, estilo: "tijolo", enfeites: [{ x: 6, peca: "vitrine", w: 120 }, { x: 14.5, peca: "vitrine", w: 120 }] });
    // --- ala do café e dos jogos ---
    m.paredeV(75, 47, 63, { externa: true, vaos: [[50, 52]] });
    m.paredeH(75, 96, 62, { externa: true, estilo: "tijolo", portas: [{ x0: 84, x1: 86, tipo: "vidro" }], enfeites: [{ x: 77, peca: "vitrine", w: 150 }, { x: 88.5, peca: "vitrine", w: 150 }] });

    /* ==================== 3. LUZ ==================== */
    // a claraboia da praça central e o lustre da recepção
    m.luz({ tipo: "poca", x: 50.5 * T, y: 28 * T, rx: 150, ry: 96, forca: .2 });
    m.luz({ tipo: "poca", x: 50.5 * T, y: 40.5 * T, rx: 120, ry: 70, forca: .12 });

    /* ==================== 4. MÓVEIS, MESAS E ÁREAS (cada pacote cuida das suas regiões) ==================== */
    for (const p of PACOTES) p.mobiliar?.(m, R);

    // o nome do bairro de cada mesa, por extenso (vira o nome da área: "Mesa 12 · Tecnologia")
    const BAIRRO = { tecnologia: "Tecnologia", financeiro: "Financeiro", comercial: "Comercial", cs: "CS", marketing: "Marketing", diretoria: "Diretoria" };
    for (const me of m.mesas) me.bairro = BAIRRO[me.bairro] ?? me.bairro;

    // um ladrilho de grama cercado por arbusto, cerca ou água não serve para nada: bloqueia (bolsões
    // de até 4 ladrilhos). Bolsão maior é erro de planta, e o gerador avisa.
    {
        const presos = m.ilhados(50, 44), chave = ([x, y]) => y * W + x, resto = new Set(presos.map(chave));
        for (const p of presos) {
            if (!resto.has(chave(p))) continue;
            const grupo = [p], fila = [p]; resto.delete(chave(p));
            while (fila.length) { const [x, y] = fila.pop(); for (const v of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (resto.has(chave(v))) { resto.delete(chave(v)); grupo.push(v); fila.push(v); } }
            if (grupo.length <= 4) for (const [x, y] of grupo) m.bloquear(x, y);
        }
    }

    /* ==================== 5. MESAS JÁ DECORADAS, DE EXEMPLO (só na prévia) ==================== */
    // Mesa sem dono fica limpa, de monitor apagado. Para a prévia mostrar a Sede com vida, umas 4 em
    // cada 10 mesas ganham decoração do catálogo nos pontos livres que cada mesa declara.
    const sugestoes = PACOTES.find(p => p.SUGESTOES)?.SUGESTOES;
    if (sugestoes) for (const me of m.mesas) {
        if (h2(me.x0, me.y0, 900) > .42) continue;
        for (const [px, py, onde] of me.livres ?? []) {
            if (h2(px, py, 901) > .72) continue;
            // no chão, só o que alguém poria de verdade ao pé da mesa (o catálogo tem bem mais)
            if (onde === "chao" && h2(px, py, 903) > .55) continue;
            const lista = onde === "chao" ? sugestoes.chao.filter(n => /planta|puff|mochila|bolsa|cesto|gato|cachorro|violao|pilates|caixa|mesinha|banqueta|amplificador|skate|guarda-chuva|aquecedor|ventilador/.test(n)) : sugestoes.tampo;
            if (lista?.length) m.exemplo(lista[Math.floor(h2(px, py, 902) * lista.length)], px / T, py / T);
        }
    }

    return m;
}
