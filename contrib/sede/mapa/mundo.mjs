// O MUNDO: a planta em memória e a pintura dela.
//
// A Sede é pintada INTEIRA, como um quadro, em duas telas do tamanho do mapa:
//   baixo   tudo o que fica sob os pés: piso, tapete, sombra, parede, móvel
//   alto    tudo o que passa POR CIMA do personagem: verga de porta, copa de árvore, encosto de
//           cadeira, o topo de uma estante quando se anda atrás dela
// Só no fim o quadro é fatiado em ladrilhos de 32px (os repetidos viram um só) para o WorkAdventure.
// Pintar inteiro é o que permite sombra de parede, luz de janela e caminho torto: nada disso cabe
// num ladrilho que se repete.
//
// PAREDE, a convenção (a mesma dos jogos de RPG vistos de cima):
//   horizontal  ocupa DUAS fileiras. Vê-se o topo escuro e, abaixo, a frente com 58px de altura.
//   vertical    ocupa uma coluna e mostra só o topo, uma faixa estreita.
// Tudo ordenado de cima para baixo: o que está mais ao sul cobre o que está mais ao norte.

import { Tela, hex } from "./desenho.mjs";
import { T, rampa, h2, nuvem, P, contornar, sombraDe, mistura, vidro, limita, madeira } from "./arte.mjs";
import { piso as pisoDe, agua } from "./pisos.mjs";

export const ALT_PAREDE = 58, TOPO = 12;

/* ==================== estilos de parede ==================== */
const ESTILOS = {
    // reboco claro com lambri e rodapé de madeira: a parede "de dentro"
    gesso: { topo: "#3B342E", face: (t, X, Y, w, h, o = {}) => faceReboco(t, X, Y, w, h, o.cor ?? "#E7DDC9", o.rodape ?? P.nogueira, o.lambri ?? true) },
    // parede de destaque: carvão com filete dourado (a cor da marca)
    carvao: { topo: "#1E1A17", face: (t, X, Y, w, h) => { faceReboco(t, X, Y, w, h, "#322C28", "#1E1A17", false); t.ret(X, Y + 9, w, 1, hex(P.ouro)); t.ret(X, Y + 10, w, 1, hex(P.ouroVelho)); } },
    // ripado de madeira na vertical
    ripado: { topo: "#3B342E", face: (t, X, Y, w, h) => {
        const r = rampa("#A9764A");
        for (let i = 0; i < w; i++) { const m = (X + i) % 5, k = m === 4 ? 0 : m === 0 ? 5 : m === 3 ? 2 : 3 + (h2((X + i) / 5 | 0, 7, 201) < .3 ? 1 : 0); t.ret(X + i, Y, 1, h, r[k]); }
        t.ret(X, Y, w, 3, rampa("#3B342E")[2]); t.ret(X, Y + h - 5, w, 5, rampa(P.ebano)[2]); t.ret(X, Y + h - 5, w, 1, rampa(P.ebano)[4]);
    } },
    // tijolo aparente com soco de pedra: a fachada, vista do jardim
    tijolo: { topo: "#2A2420", face: (t, X, Y, w, h) => {
        const r = rampa(P.tijolo), q = rampa("#8A5240"), j = hex("#C9B8A3");
        for (let yy = 0; yy < h; yy++) for (let i = 0; i < w; i++) {
            const fila = Math.floor(yy / 6), xx = X + i + (fila & 1) * 8, col = Math.floor(xx / 16), lx = xx - col * 16, ly = yy % 6;
            let c;
            if (ly === 5 || lx === 0) c = j;
            else { const s = h2(col, fila + (Y >> 5) * 9, 202), rm = s > .6 ? q : r; let k = 3 + (s < .22 ? 1 : s > .85 ? -1 : 0); if (ly === 0) k++; if (ly === 4) k--; if (h2(X + i, Y + yy, 203) < .05) k--; c = rm[limita(k, 0, 5)]; }
            t.ponto(X + i, Y + yy, c);
        }
        const p = rampa(P.pedra); t.ret(X, Y, w, 5, p[3]); t.ret(X, Y, w, 1, p[5]); t.ret(X, Y + 4, w, 1, p[1]);
        t.ret(X, Y + h - 9, w, 9, p[2]); t.ret(X, Y + h - 9, w, 1, p[4]);
        for (let i = 0; i < w; i++) if ((X + i) % 24 === 0) t.ret(X + i, Y + h - 8, 1, 8, p[1]);
    } },
    // divisória de vidro do chão ao teto: vê-se o piso do outro lado
    vidro: { topo: "#4A4F56", fino: true, face: (t, X, Y, w, h) => {
        const a = rampa("#33363B");
        // o vidro: um véu azulado mais denso em cima (reflete o teto) e claro embaixo
        for (let j = 0; j < h; j++) t.ret(X, Y + j, w, 1, [176, 222, 236, j < 14 ? 120 : j < 30 ? 86 : 62]);
        for (let i = 0; i < w; i++) {
            const lx = (X + i) % 64;
            // reflexos em diagonal, um par por folha de 64px
            for (let j = 0; j < h; j++) { const d = lx - Math.round((h - j) * .55); if (d === 8 || d === 9) t.ponto(X + i, Y + j, [255, 255, 255, 120]); else if (d === 13) t.ponto(X + i, Y + j, [255, 255, 255, 70]); else if (d === 34 || d === 35 || d === 36) t.ponto(X + i, Y + j, [255, 255, 255, 46]); }
            if (lx === 0 || lx === 63) { t.ret(X + i, Y, 1, h, a[2]); }
            if (lx === 1) t.ret(X + i, Y, 1, h, a[4]);
        }
        t.ret(X, Y, w, 4, a[2]); t.ret(X, Y + 4, w, 1, a[4]);
        t.ret(X, Y + h - 7, w, 7, a[2]); t.ret(X, Y + h - 7, w, 1, a[4]); t.ret(X, Y + h - 1, w, 1, a[0]);
        // faixa jateada à altura dos olhos, com o dourado da marca
        t.ret(X, Y + 24, w, 7, [255, 255, 255, 84]); t.ret(X, Y + 23, w, 1, [216, 174, 78, 190]); t.ret(X, Y + 31, w, 1, [216, 174, 78, 190]);
    } }
};
function faceReboco(t, X, Y, w, h, cor, rodape, lambri) {
    const r = rampa(cor), m = rampa(rodape);
    for (let yy = 0; yy < h; yy++) for (let i = 0; i < w; i++) {
        let k = yy < 3 ? 1 : yy < 6 ? 2 : yy < h * .45 ? 4 : 3;
        // a passagem da parte clara para a de baixo é pontilhada; e a parede tem um grão leve
        if (lambri && yy >= 6 && Math.abs(yy - h * .45) < 2 && ((X + i + yy) & 1)) k = 4;
        if (yy >= 6 && h2(X + i, Y + yy, 211) < .025) k = Math.max(2, k - 1);
        if (lambri && yy > h - 26) k = 3;
        t.ponto(X + i, Y + yy, r[k]);
    }
    if (lambri) {
        const y0 = Y + h - 26;
        t.ret(X, y0, w, 1, r[5]); t.ret(X, y0 + 1, w, 1, r[2]);
        for (let i = 0; i < w; i++) { const lx = (X + i) % 32; if (lx === 3 || lx === 28) t.ret(X + i, y0 + 5, 1, 13, r[2]); if (lx === 4 || lx === 29) t.ret(X + i, y0 + 5, 1, 13, r[5]); if (lx > 3 && lx < 29) { t.ponto(X + i, y0 + 4, r[2]); t.ponto(X + i, y0 + 18, r[5]); } }
    }
    t.ret(X, Y + h - 6, w, 6, m[2]); t.ret(X, Y + h - 6, w, 1, m[4]); t.ret(X, Y + h - 1, w, 1, m[0]);
}
function topoDaParede(t, X, Y, w, d, cor) {
    const r = rampa(cor);
    t.ret(X, Y, w, d, r[3]); t.ret(X, Y, w, 1, r[5]); t.ret(X, Y + 1, w, 1, r[4]); t.ret(X, Y + d - 1, w, 1, r[1]);
}

/* ==================== o catálogo de móveis ==================== */
const CATALOGO = new Map();
/**
 * Registra um móvel.
 *   w, h      tamanho do pé (em ladrilhos): onde ele toca o chão
 *   alt       quantos px ele SOBE acima do pé (o que subir passa por cima de quem anda atrás)
 *   mascara   uma letra por ladrilho do pé: "x" bloqueia, "." deixa passar (cadeira, tapete)
 *   margem    folga lateral em px para desenhar fora do pé (copa de árvore, braço de sofá)
 *   rasteiro  tapete e desenho de chão: vai por baixo de tudo, sem sombra nem contorno
 *   desenhar(t, x, y, o)   (x, y) é o canto de cima-esquerda do pé; `o` são as opções da colocação
 *   frente(t, x, y, o)     opcional: o que fica SEMPRE por cima do personagem (encosto de cadeira)
 *   grupo, rotulo, cores   para o catálogo de decoração que a pessoa usa na própria mesa
 */
export function movel(nome, def, desenhar, frente) {
    if (CATALOGO.has(nome)) throw new Error(`móvel repetido: ${nome}`);
    const d = { nome, w: 1, h: 1, alt: 0, margem: 8, sombra: true, contorno: true, ...def, desenhar, frente };
    d.mascara = (d.mascara ?? "x".repeat(d.w * d.h)).replace(/\s/g, "");
    if (d.mascara.length !== d.w * d.h) throw new Error(`máscara de ${nome} tem ${d.mascara.length} letras, esperava ${d.w * d.h}`);
    CATALOGO.set(nome, d);
    return d;
}
export const catalogo = () => [...CATALOGO.values()];
export const pecaDe = nome => { const p = CATALOGO.get(nome); if (!p) throw new Error(`móvel desconhecido: ${nome}`); return p; };

const FIGURAS = new Map();
/** A figura pronta de um móvel: { base, frente, ox, oy } com contorno e sombra calculados. */
export function figura(p, o = {}, quadro = 0) {
    const chave = `${p.nome}|${JSON.stringify(o)}|${p.animado ? quadro : 0}`;
    if (FIGURAS.has(chave)) return FIGURAS.get(chave);
    const ox = p.margem, oy = p.alt + p.margem, w = p.w * T + p.margem * 2, h = p.h * T + p.alt + p.margem * 2;
    const base = new Tela(w, h);
    p.desenhar(base, ox, oy, { ...o, quadro });
    if (p.contorno) contornar(base);
    let frente = null;
    if (p.frente) { frente = new Tela(w, h); p.frente(frente, ox, oy, { ...o, quadro }); if (p.contorno) contornar(frente); }
    const sombra = p.sombra && !p.rasteiro ? sombraDe(base, oy + p.h * T - 3, typeof p.sombra === "object" ? p.sombra : {}) : null;
    const f = { base, frente, sombra, ox, oy };
    FIGURAS.set(chave, f);
    return f;
}

/* ==================== o mundo ==================== */
export class Mundo {
    constructor(W, H) {
        this.W = W; this.H = H;
        this.piso = [...Array(H)].map(() => Array(W).fill(null));
        this.bloq = new Uint8Array(W * H);
        this.fundura = null;          // por px: 0 = não é água; 1..255 = fundura
        this.pinturas = [];           // pisos pintados por px (caminho torto, lago)
        this.decalques = [];          // desenhos de chão soltos (linhas da quadra, mosaico)
        this.luzes = [];
        this.paredes = [];
        this.itens = [];
        this.areas = [];              // áreas de mapeamento (viram o .wam)
        this.entradas = {};
        this.rotulos = [];            // nomes das regiões (para a prévia e a planta)
        this.molhado = new Set();     // ladrilhos bloqueados por água pintada
        this.divisas = new Set();     // ladrilhos sob parede vertical: o piso vem meio de cada lado
        this.mesas = [];              // mesas pessoais: cada uma vira uma área que a pessoa toma para si
        this.exemplos = [];           // decoração de EXEMPLO: só aparece na prévia, não vai para o mapa
        this.gente = [];              // gente de EXEMPLO na prévia
    }
    dentroDoMapa(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
    bloqueado(x, y) { return !this.dentroDoMapa(x, y) || !!this.bloq[y * this.W + x]; }
    bloquear(x, y, v = 1) { if (this.dentroDoMapa(x, y)) this.bloq[y * this.W + x] = v; }

    /** Pinta um retângulo de piso (em ladrilhos, inclusive). */
    chao(x0, y0, x1, y1, nome) {
        const def = pisoDe(nome);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!this.dentroDoMapa(x, y)) continue; this.piso[y][x] = nome; this.bloq[y * this.W + x] = def.bloqueia ? 1 : 0; }
    }
    /**
     * Piso pintado por px, com forma livre. `dentro(x, y)` devolve true onde o piso vale; `caixa`
     * é [x0, y0, x1, y1] em px. `borda` (px) desenha um friso escuro em volta.
     */
    pintar(nome, caixa, dentro, { borda = 0, corBorda = "#8C7E64", bloqueia = false, agua: ehAgua = false, fundura } = {}) {
        this.pinturas.push({ nome, caixa, dentro, borda, corBorda: hex(corBorda), bloqueia, ehAgua, fundura });
        // o bloqueio vale já (o aviso de "ladrilho sem acesso" tem de enxergar o lago). Piso seco
        // pintado depois POR CIMA de água libera o ladrilho: é assim que se faz um píer.
        const [x0, y0, x1, y1] = caixa.map(v => Math.floor(v / T));
        for (let cy = Math.max(0, y0); cy <= Math.min(this.H - 1, y1); cy++) for (let cx = Math.max(0, x0); cx <= Math.min(this.W - 1, x1); cx++) {
            if (!dentro(cx * T + 16, cy * T + 16)) continue;
            const i = cy * this.W + cx;
            if (bloqueia) { this.bloq[i] = 1; this.molhado.add(i); }
            else if (this.molhado.has(i)) { this.bloq[i] = 0; this.molhado.delete(i); }
        }
    }
    /** Caminho torto: uma linha de pontos (em ladrilhos) com largura em px. */
    caminho(pontos, largura, nome, o = {}) {
        const pts = pontos.map(([x, y]) => [x * T, y * T]), raio = largura / 2;
        const caixa = [Math.min(...pts.map(p => p[0])) - raio - 6, Math.min(...pts.map(p => p[1])) - raio - 6, Math.max(...pts.map(p => p[0])) + raio + 6, Math.max(...pts.map(p => p[1])) + raio + 6];
        const dist = (x, y) => {
            let d = 1e9;
            for (let k = 0; k < pts.length - 1; k++) {
                const [ax, ay] = pts[k], [bx, by] = pts[k + 1], vx = bx - ax, vy = by - ay;
                const u = limita(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1);
                d = Math.min(d, Math.hypot(x - ax - vx * u, y - ay - vy * u));
            }
            return d;
        };
        // a beira ondula um pouco: caminho de jardim não é régua
        this.pintar(nome, caixa, (x, y) => dist(x, y) < raio + (nuvem(x, y, 18, 301) - .5) * (o.ondula ?? 5), { borda: 1, ...o });
    }
    /** Desenho solto no chão (por baixo dos móveis). `desenhar(t, quadro)` pinta direto na tela do mundo. */
    decalque(desenhar, ordem = 0) { this.decalques.push({ desenhar, ordem }); }

    /**
     * Parede horizontal: ocupa as fileiras y e y+1, de x0 a x1.
     *   portas     [{ x0, x1, tipo }]: vãos por onde se passa. tipo "vao", "vidro" ou "entrada"
     *   enfeites   [{ x, peca, ...opções }]: o que vai pendurado na frente (x em ladrilhos)
     */
    paredeH(x0, x1, y, { estilo = "gesso", portas = [], enfeites = [], opcoes = {}, externa = false } = {}) {
        const livre = new Set();
        for (const p of portas) for (let x = p.x0; x <= p.x1; x++) livre.add(x);
        for (let x = x0; x <= x1; x++) for (const yy of [y, y + 1]) {
            if (!this.dentroDoMapa(x, yy)) continue;
            if (!this.piso[yy][x]) this.piso[yy][x] = this.piso[y - 1]?.[x] ?? this.piso[y + 2]?.[x] ?? "concreto";
            this.bloq[yy * this.W + x] = livre.has(x) ? 0 : 1;
        }
        this.paredes.push({ tipo: "h", x0, x1, y, estilo, portas, enfeites, opcoes, externa });
    }
    /** Parede vertical: ocupa a coluna x, de y0 a y1. `vaos` são trechos [ya, yb] por onde se passa. */
    paredeV(x, y0, y1, { estilo = "gesso", vaos = [], externa = false, ponta = true } = {}) {
        const livre = new Set();
        for (const [a, b] of vaos) for (let y = a; y <= b; y++) livre.add(y);
        for (let y = y0; y <= y1; y++) {
            if (!this.dentroDoMapa(x, y)) continue;
            if (!this.piso[y][x]) this.piso[y][x] = this.piso[y][x - 1] ?? this.piso[y][x + 1] ?? "concreto";
            if (!livre.has(y)) { this.bloq[y * this.W + x] = 1; this.divisas.add(y * this.W + x); }
        }
        this.paredes.push({ tipo: "v", x, y0, y1, estilo, vaos, externa, pontaLivre: ponta });
    }

    /** Põe um móvel com o canto do pé em (x, y), em ladrilhos. `o.dx`/`o.dy` empurram em px sem mudar a colisão. */
    por(nome, x, y, o = {}) {
        const p = pecaDe(nome);
        for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
            if (p.mascara[j * p.w + i] !== "x") continue;
            if (!this.dentroDoMapa(x + i, y + j)) throw new Error(`${nome} em (${x},${y}) sai do mapa`);
            this.bloq[(y + j) * this.W + x + i] = 1;
        }
        const item = { peca: p, x, y, o };
        this.itens.push(item);
        return item;
    }
    /**
     * MESA PESSOAL: o retângulo (em ladrilhos, inclusive) que a pessoa toma para si e decora.
     * Tem de conter a mesa, a cadeira e um espaço livre. `bairro` é o nome do setor (para a legenda).
     */
    mesa(x0, y0, x1, y1, o = {}) { const mesa = { n: this.mesas.length + 1, x0, y0, x1, y1, ...o }; this.mesas.push(mesa); return mesa; }
    /**
     * Decoração de EXEMPLO (só na prévia): mostra como fica uma mesa que alguém já decorou.
     * (x, y) em ladrilhos, podem ser quebrados (10.5); não bloqueia a passagem.
     */
    exemplo(nome, x, y, o = {}) { this.exemplos.push({ peca: pecaDe(nome), x, y, o }); }
    /** Gente de EXEMPLO na prévia. dir: 0 de frente, 1 para a esquerda, 2 para a direita, 3 de costas. */
    pessoa(x, y, dir = 0, quem) { this.gente.push({ x, y, dir, quem }); }
    /**
     * Pendura um enfeite na frente de uma parede horizontal que já existe: `y` é a 1ª fileira da
     * parede e `e.x` (em ladrilhos, pode ser quebrado) tem de cair dentro dela.
     */
    pendurar(y, e) {
        const p = this.paredes.find(p => p.tipo === "h" && p.y === y && e.x >= p.x0 && e.x <= p.x1 + 1);
        if (!p) throw new Error(`não há parede horizontal na fileira ${y} em x=${e.x}`);
        p.enfeites.push(e);
    }
    /** Ladrilhos livres que NÃO se alcançam andando a partir de (x, y): devolve a lista [x, y]. */
    ilhados(x, y) {
        const { W, H } = this, visto = new Uint8Array(W * H), fila = [[x, y]];
        visto[y * W + x] = 1;
        while (fila.length) { const [cx, cy] = fila.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (!this.dentroDoMapa(nx, ny) || visto[ny * W + nx] || this.bloq[ny * W + nx]) continue; visto[ny * W + nx] = 1; fila.push([nx, ny]); } }
        const fora = [];
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!visto[j * W + i] && !this.bloq[j * W + i]) fora.push([i, j]);
        return fora;
    }
    /** Luz no chão. tipo "janela": faixa que desce da parede; tipo "poca": elipse (claraboia, abajur). */
    luz(l) { this.luzes.push(l); }
    area(a) { this.areas.push(a); return a; }
    rotulo(nome, x, y, o = {}) { this.rotulos.push({ nome, x, y, ...o }); }
    entrada(nome, pontos) { this.entradas[nome] = pontos; }

    /* ---------------- pintura ---------------- */
    /** Pinta o mundo no quadro `q` (0 a 3) e devolve { baixo, alto }. */
    pintarTudo(q = 0, { exemplos = false } = {}) {
        const { W, H } = this, baixo = new Tela(W * T, H * T), alto = new Tela(W * T, H * T);
        this._piso(baixo, q);
        for (const d of [...this.decalques].sort((a, b) => a.ordem - b.ordem)) d.desenhar(baixo, q);
        this._sombrasDeParede(baixo);
        this._luzes(baixo);
        // de cima para baixo: quem está mais ao sul cobre quem está mais ao norte
        const fila = [];
        for (const p of this.paredes) fila.push({ base: p.tipo === "h" ? (p.y + 2) * T : (p.y1 + 1) * T - 1, parede: p });
        for (const it of exemplos ? [...this.itens, ...this.exemplos] : this.itens) fila.push({ base: it.peca.rasteiro ? -1e6 + (it.o.ordem ?? 0) : (it.y + it.peca.h) * T + (it.o.ordem ?? 0), item: it });
        fila.sort((a, b) => a.base - b.base);
        for (const f of fila) f.parede ? this._parede(f.parede, baixo, alto) : this._item(f.item, baixo, alto, q);
        return { baixo, alto };
    }

    _piso(t, q) {
        const { W, H } = this;
        // o piso em quadros anteriores é igual, a não ser a água: guardamos o primeiro e só refazemos a água
        if (this._pisoPronto) {
            t.px.set(this._pisoPronto.px);
            if (q) for (let i = 0; i < this.fundura.length; i++) if (this.fundura[i]) { const x = i % t.w, y = (i / t.w) | 0, c = agua(x, y, q, this.fundura[i] / 255); const k = i * 4; t.px[k] = c[0]; t.px[k + 1] = c[1]; t.px[k + 2] = c[2]; t.px[k + 3] = 255; }
            return;
        }
        this.fundura = new Uint8Array(t.w * t.h);
        for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
            const nome = this.piso[cy][cx];
            if (!nome) continue;
            const f = pisoDe(nome).cor, bx = cx * T, by = cy * T;
            // sob parede vertical, o piso de cada lado vai até o meio (a faixa da parede cobre a emenda)
            const div = this.divisas.has(cy * W + cx), fE = div && this.piso[cy][cx - 1] ? pisoDe(this.piso[cy][cx - 1]).cor : f, fD = div && this.piso[cy][cx + 1] ? pisoDe(this.piso[cy][cx + 1]).cor : f;
            for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
                const c = (div ? (i < 16 ? fE : fD) : f)(bx + i, by + j), k = ((by + j) * t.w + bx + i) * 4;
                t.px[k] = c[0]; t.px[k + 1] = c[1]; t.px[k + 2] = c[2]; t.px[k + 3] = 255;
            }
        }
        for (const p of this.pinturas) {
            const f = pisoDe(p.nome).cor, [x0, y0, x1, y1] = p.caixa.map(Math.round);
            const dentro = (x, y) => x >= 0 && y >= 0 && x < t.w && y < t.h && p.dentro(x, y);
            for (let y = Math.max(0, y0); y <= Math.min(t.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(t.w - 1, x1); x++) {
                if (!p.dentro(x, y)) continue;
                const k = (y * t.w + x) * 4;
                let c;
                if (p.ehAgua) { const fu = p.fundura ? limita(p.fundura(x, y), 0.02, 1) : 1; this.fundura[y * t.w + x] = Math.max(1, Math.round(fu * 255)); c = agua(x, y, 0, fu); }
                else { c = f(x, y); this.fundura[y * t.w + x] = 0; }
                if (p.borda && (!dentro(x - 1, y) || !dentro(x + 1, y) || !dentro(x, y - 1) || !dentro(x, y + 1) || (p.borda > 1 && (!dentro(x - 2, y) || !dentro(x + 2, y) || !dentro(x, y - 2) || !dentro(x, y + 2))))) c = p.corBorda;
                t.px[k] = c[0]; t.px[k + 1] = c[1]; t.px[k + 2] = c[2]; t.px[k + 3] = 255;
            }
        }
        this._pisoPronto = new Tela(t.w, t.h); this._pisoPronto.px.set(t.px);
    }

    /** Sombra que a parede joga no chão: abaixo da frente e à direita das verticais. */
    _sombrasDeParede(t) {
        for (const p of this.paredes) {
            if (p.tipo === "h") {
                const gy = (p.y + 2) * T, fecha = x => !p.portas.some(d => x >= d.x0 && x <= d.x1), forte = ESTILOS[p.estilo].fino ? .5 : 1;
                for (let cx = p.x0; cx <= p.x1; cx++) {
                    const solido = fecha(cx);
                    for (let i = 0; i < T; i++) for (let j = 0; j < (solido ? 14 : 7); j++) {
                        const f = solido ? [.34, .30, .26, .22, .18, .15, .12, .10, .08, .06, .05, .04, .03, .02][j] * forte : [.16, .12, .09, .07, .05, .03, .02][j];
                        t.escurecer(cx * T + i, gy + j - (solido ? 0 : 2 * T), f);
                    }
                }
            } else {
                const larg = p.externa ? 16 : ESTILOS[p.estilo].fino ? 6 : TOPO, xd = p.x * T + ((T + larg) >> 1);
                const livre = y => p.vaos.some(([a, b]) => y >= a && y <= b);
                for (let cy = p.y0; cy <= p.y1; cy++) if (!livre(cy)) for (let j = 0; j < T; j++) for (let i = 0; i < 9; i++) t.escurecer(xd + i, cy * T + j, [.30, .25, .20, .15, .11, .08, .05, .03, .02][i] * (ESTILOS[p.estilo].fino ? .5 : 1));
            }
        }
    }
    _luzes(t) {
        for (const l of this.luzes) {
            const cor = l.cor ?? [255, 236, 190];
            if (l.tipo === "janela") {
                // a luz entra pela janela (de x a x+w, em px) e desce `comp` px, inclinada para a direita
                const { x, y, w, comp = 84, inclina = .32, forca = .2 } = l;
                for (let j = 0; j < comp; j++) {
                    const des = Math.round(j * inclina), cai = 1 - j / comp, f = forca * (cai * .75 + .25) * cai ** .5;
                    for (let i = -2; i < w + 2; i++) {
                        const naBorda = i < 0 || i >= w ? .45 : 1, travessa = l.travessa && Math.abs(i - w / 2) < 1.2 ? .35 : 1;
                        t.clarear(x + i + des, y + j, cor, f * naBorda * travessa);
                    }
                }
            } else {
                const { x, y, rx, ry, forca = .2 } = l;
                for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
                    const d = (i / rx) ** 2 + (j / ry) ** 2;
                    if (d > 1) continue;
                    const f = d < .35 ? 1 : d < .6 ? ((i + j) & 1 ? 1 : .7) : d < .82 ? .55 : ((i + j) & 1 ? .45 : .2);
                    t.clarear(x + i, y + j, cor, forca * f);
                }
            }
        }
    }

    _parede(p, baixo, alto) {
        const est = ESTILOS[p.estilo], { W } = this, tmp = this._tmp ??= new Tela(baixo.w, baixo.h);
        // pinta numa tela à parte só a faixa desta parede, e depois reparte entre baixo e alto
        let cx0, cy0, cx1, cy1;
        if (p.tipo === "h") { cx0 = p.x0 * T; cx1 = (p.x1 + 1) * T; cy0 = p.y * T - 30; cy1 = (p.y + 2) * T; }
        else { cx0 = p.x * T; cx1 = (p.x + 1) * T; cy0 = p.y0 * T - 2; cy1 = (p.y1 + 1) * T + 8; }
        for (let y = Math.max(0, cy0); y < Math.min(tmp.h, cy1); y++) tmp.px.fill(0, (y * tmp.w + cx0) * 4, (y * tmp.w + cx1) * 4);
        if (p.tipo === "h") {
            const d = est.fino ? 5 : p.externa ? 14 : TOPO, gy = (p.y + 2) * T, fy = gy - ALT_PAREDE, ty = fy - d;
            // trechos fechados entre as portas
            const portas = [...p.portas].sort((a, b) => a.x0 - b.x0);
            let x = p.x0;
            const trechos = [];
            for (const pt of portas) { if (pt.x0 > x) trechos.push([x, pt.x0 - 1]); x = pt.x1 + 1; }
            if (x <= p.x1) trechos.push([x, p.x1]);
            for (const [a, b] of trechos) {
                const X = a * T, w = (b - a + 1) * T;
                est.face(tmp, X, fy, w, ALT_PAREDE, p.opcoes);
                topoDaParede(tmp, X, ty, w, d, est.topo);
            }
            for (const pt of portas) this._porta(tmp, pt, p, fy, ty, d, est);
            for (const e of p.enfeites) {
                const f = ENFEITES[e.peca];
                if (!f) throw new Error(`enfeite de parede desconhecido: ${e.peca}`);
                f(tmp, Math.round(e.x * T), fy, e);
            }
        } else {
            const larg = p.externa ? 16 : est.fino ? 6 : TOPO, X = p.x * T + ((T - larg) >> 1), r = rampa(est.topo);
            const livre = y => p.vaos.some(([a, b]) => y >= a && y <= b);
            for (let y = p.y0; y <= p.y1; y++) {
                if (livre(y)) continue;
                const Y = y * T, topoLivre = y === p.y0 || livre(y - 1), fimLivre = y === p.y1 || livre(y + 1);
                tmp.ret(X, Y, larg, T, r[3]); tmp.ret(X, Y, 1, T, r[5]); tmp.ret(X + 1, Y, 1, T, r[4]); tmp.ret(X + larg - 1, Y, 1, T, r[1]);
                if (est.fino) { tmp.ret(X + 1, Y, larg - 2, T, [158, 216, 234, 150]); if (Y % 64 === 0) tmp.ret(X, Y, larg, 2, r[2]); }
                if (topoLivre && y !== p.y0) tmp.ret(X, Y, larg, 1, r[5]);
                if (fimLivre && (y !== p.y1 || p.pontaLivre !== false)) {
                    // a ponta da parede: uma testa pequena, para ela não parecer cortada
                    const f = est.fino ? rampa("#3A3D42") : rampa(p.estilo === "tijolo" ? P.tijolo : "#D8CDB8");
                    tmp.ret(X, Y + T - 1, larg, 7, f[2]); tmp.ret(X, Y + T - 1, larg, 1, r[1]); tmp.ret(X, Y + T + 5, larg, 1, f[0]); tmp.ret(X, Y + T, 1, 6, f[4]);
                }
            }
        }
        // reparte: o que cai sobre ladrilho livre (beiral, verga) passa por cima do personagem
        for (let y = Math.max(0, cy0); y < Math.min(tmp.h, cy1); y++) for (let x = cx0; x < cx1; x++) {
            const k = (y * tmp.w + x) * 4, a = tmp.px[k + 3];
            if (!a) continue;
            const livre = !this.bloq[((y / T) | 0) * W + ((x / T) | 0)], dest = livre && p.tipo === "h" ? alto : baixo;
            dest.ponto(x, y, [tmp.px[k], tmp.px[k + 1], tmp.px[k + 2], a]);
        }
    }
    _porta(t, pt, p, fy, ty, d, est) {
        const X = pt.x0 * T, w = (pt.x1 - pt.x0 + 1) * T, gy = fy + ALT_PAREDE;
        const m = rampa(pt.tipo === "vao" ? (est.fino ? "#3A3D42" : P.nogueira) : "#3A3D42"), tp = rampa(est.topo);
        // a verga: a parede continua por cima do vão (quem passa, passa por baixo)
        const vergaAlt = 16;
        if (est.fino) { t.ret(X, ty, w, d, tp[3]); t.ret(X, ty, w, 1, tp[5]); t.ret(X, fy, w, 4, m[2]); }
        else {
            topoDaParede(t, X, ty, w, d, est.topo);
            const cor = p.estilo === "tijolo" ? rampa(P.pedra) : p.estilo === "carvao" ? rampa("#322C28") : p.estilo === "ripado" ? rampa("#A9764A") : rampa(p.opcoes?.cor ?? "#E7DDC9");
            t.ret(X, fy, w, vergaAlt, cor[3]); t.ret(X, fy, w, 2, cor[1]); t.ret(X, fy + vergaAlt - 3, w, 3, m[2]); t.ret(X, fy + vergaAlt - 3, w, 1, m[4]); t.ret(X, fy + vergaAlt - 1, w, 1, m[0]);
        }
        // os batentes, de cima a baixo
        for (const bx of [X, X + w - 3]) { t.ret(bx, fy + (est.fino ? 4 : vergaAlt), 3, ALT_PAREDE - (est.fino ? 4 : vergaAlt), m[2]); t.ret(bx, fy + vergaAlt, 1, ALT_PAREDE - vergaAlt, m[4]); t.ret(bx + 2, fy + vergaAlt, 1, ALT_PAREDE - vergaAlt, m[0]); }
        if (pt.tipo === "vidro" || pt.tipo === "entrada") {
            // folhas de vidro corridas para os lados
            const folha = pt.tipo === "entrada" ? 14 : 9, a = rampa("#3A3D42"), ouro = rampa(P.ouro);
            for (const [fx, lado] of [[X + 3, 1], [X + w - 3 - folha, -1]]) {
                vidro(t, fx, fy + 6, folha, ALT_PAREDE - 8, { a: 95 });
                t.ret(fx, fy + 6, folha, 2, a[3]); t.ret(fx, gy - 4, folha, 3, a[2]);
                t.ret(lado > 0 ? fx + folha - 1 : fx, fy + 6, 1, ALT_PAREDE - 8, a[4]);
                t.ret(lado > 0 ? fx + folha - 3 : fx + 2, fy + 30, 1, 10, ouro[4]);
            }
        }
    }

    _item(it, baixo, alto, q) {
        const p = it.peca, f = figura(p, it.o.v ?? {}, q), X = it.x * T + (it.o.dx ?? 0) - f.ox, Y = it.y * T + (it.o.dy ?? 0) - f.oy;
        if (f.sombra) for (let j = 0; j < f.sombra.h; j++) for (let i = 0; i < f.sombra.w; i++) { const a = f.sombra.px[(j * f.sombra.w + i) * 4 + 3]; if (a) baixo.escurecer(X + i, Y + j, a / 255); }
        const corte = p.rasteiro ? 0 : p.tudoAcima ? f.base.h : f.oy + (p.corte ?? 0); // linhas acima do pé vão para o alto
        if (corte > 0) alto.colar(f.base, X, Y, 0, 0, f.base.w, Math.min(corte, f.base.h));
        if (corte < f.base.h) baixo.colar(f.base, X, Y + corte, 0, corte, f.base.w, f.base.h - corte);
        if (f.frente) alto.colar(f.frente, X, Y);
    }
}

/* ==================== enfeites de parede ==================== */
// Cada um recebe (t, X, Y, opções): X é o px da esquerda, Y é o topo da frente da parede (58px de altura).
export const ENFEITES = {};
export function enfeite(nome, desenhar) { ENFEITES[nome] = desenhar; }
