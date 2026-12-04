// FATIAR: o quadro pintado vira ladrilhos de 32px para o WorkAdventure.
//
// - ladrilho repetido vira um só (o piso de carpete repete; a tábua de madeira, quase nunca)
// - o que muda de um quadro para o outro (água, fogo, tela) vira ladrilho ANIMADO
// - cada ladrilho vai para a folha com 1px de borda repetida em volta ("extrusão"): sem isso, no
//   zoom quebrado aparece um risco da cor do ladrilho vizinho da folha
import { createHash } from "node:crypto";
import { Tela } from "./desenho.mjs";

export const T = 32, COLUNAS = 60, POR_FOLHA = COLUNAS * 60, PASSO = T + 2;

const bloco = (tela, cx, cy) => {
    const b = Buffer.alloc(T * T * 4);
    for (let j = 0; j < T; j++) b.set(tela.px.subarray(((cy * T + j) * tela.w + cx * T) * 4, ((cy * T + j) * tela.w + cx * T + T) * 4), j * T * 4);
    return b;
};
const vazio = b => { for (let i = 3; i < b.length; i += 4) if (b[i]) return false; return true; };
const marca = b => createHash("md5").update(b).digest("base64");

/**
 * quadros: [{ baixo, alto }] (o quadro 0 é o mapa parado). Devolve as camadas (gids), as folhas de
 * ladrilhos (Telas) e a descrição das folhas para o .tmj.
 */
export function fatiar(quadros, W, H, duracao = 220) {
    const ladrilhos = [];                 // Buffer de cada ladrilho, na ordem do id
    const animacao = new Map();           // id -> [ids dos quadros]
    const porMarca = new Map();
    const novo = b => { ladrilhos.push(b); return ladrilhos.length - 1; };
    const estatico = b => { const m = marca(b); if (!porMarca.has(m)) porMarca.set(m, novo(b)); return porMarca.get(m); };
    // id 0: o ladrilho de colisão (transparente)
    const COLISAO = novo(Buffer.alloc(T * T * 4));
    // id 1: marca invisível (para a camada de chegada)
    const MARCA = novo(Buffer.alloc(T * T * 4));
    const camadas = { baixo: new Array(W * H).fill(0), alto: new Array(W * H).fill(0) };
    // 1º os animados, para caberem todos na primeira folha (a animação não atravessa folhas)
    const pendentes = [];
    for (const nome of ["baixo", "alto"]) for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
        const blocos = quadros.map(q => bloco(q[nome], cx, cy));
        if (blocos.every(vazio)) continue;
        const marcas = blocos.map(marca);
        if (marcas.every(m => m === marcas[0])) { pendentes.push([nome, cy * W + cx, blocos[0]]); continue; }
        const chave = "anim:" + marcas.join("|");
        if (!porMarca.has(chave)) {
            const ids = blocos.map(b => novo(b));
            porMarca.set(chave, ids[0]);
            animacao.set(ids[0], ids);
        }
        camadas[nome][cy * W + cx] = porMarca.get(chave) + 1;
    }
    const animados = ladrilhos.length;
    if (animados > POR_FOLHA) throw new Error(`ladrilhos animados demais (${animados}): não cabem numa folha`);
    for (const [nome, i, b] of pendentes) camadas[nome][i] = estatico(b) + 1;

    // as folhas
    const folhas = [];
    for (let f = 0; f * POR_FOLHA < ladrilhos.length; f++) {
        const n = Math.min(POR_FOLHA, ladrilhos.length - f * POR_FOLHA), linhas = Math.ceil(n / COLUNAS);
        const tela = new Tela(COLUNAS * PASSO, linhas * PASSO);
        for (let k = 0; k < n; k++) {
            const b = ladrilhos[f * POR_FOLHA + k], ox = (k % COLUNAS) * PASSO, oy = Math.floor(k / COLUNAS) * PASSO;
            for (let j = -1; j <= T; j++) for (let i = -1; i <= T; i++) {
                const sj = Math.max(0, Math.min(T - 1, j)), si = Math.max(0, Math.min(T - 1, i)), s = (sj * T + si) * 4, d = ((oy + 1 + j) * tela.w + ox + 1 + i) * 4;
                tela.px[d] = b[s]; tela.px[d + 1] = b[s + 1]; tela.px[d + 2] = b[s + 2]; tela.px[d + 3] = b[s + 3];
            }
        }
        const tiles = [];
        if (f === 0) {
            tiles.push({ id: COLISAO, properties: [{ name: "collides", type: "bool", value: true }] });
            for (const [id, ids] of animacao) tiles.push({ id, animation: ids.map(tileid => ({ tileid, duration: duracao })) });
        }
        folhas.push({ tela, desc: { firstgid: f * POR_FOLHA + 1, name: `sede-${f + 1}`, image: `sede-tiles-${f + 1}.png`, imagewidth: tela.w, imageheight: tela.h, columns: COLUNAS, tilecount: n, tilewidth: T, tileheight: T, margin: 1, spacing: 2, ...(tiles.length ? { tiles } : {}) } });
    }
    return { camadas, folhas, gidDaColisao: COLISAO + 1, gidDaMarca: MARCA + 1, total: ladrilhos.length, animados };
}
