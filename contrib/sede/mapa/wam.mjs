// O MAPEAMENTO DA SEDE (o arquivo .wam do WorkAdventure): o que cada pedaço do chão FAZ.
//
// A planta declara áreas com um `tipo` simples (m.area, m.mesa, m.entrada); aqui cada tipo vira as
// propriedades que o WorkAdventure v1.35.2 entende:
//
//   mesa      MESA PESSOAL. A pessoa entra, o jogo pergunta "quer que esta mesa seja sua?", e daí em
//             diante só ela decora ali dentro com o catálogo de decoração (Ctrl+D leva até a mesa).
//   reuniao   sala fechada: áudio e vídeo só entre quem está dentro, câmera aproxima, quem está
//             dentro pode TRANCAR a sala, e ela tem lotação máxima.
//   cabine    o mesmo para 1 ou 2 pessoas (ligação, conversa a dois).
//   bolha     roda de conversa aberta (sofás, fogueira, pérgola): quem pisa no tapete conversa junto,
//             sem o limite de 4 pessoas da conversa por proximidade.
//   palco     quem sobe fala para a plateia inteira.         plateia   ouve o palco e levanta a mão.
//   silencio  zona de silêncio: ali a conversa por proximidade não abre.
//   ponto     ponto de interesse: aparece em "Explorar a sala" e pode mostrar uma dica ao chegar.
//   entrada   (m.entrada) ponto de chegada por link: …/sede#cafe
//
// Os ids saem do nome/posição: o mesmo mapa gera sempre o mesmo arquivo, e a mesa de alguém
// continua sendo a mesma mesa depois de um novo envio (ver juntar.mjs).

import { createHash } from "node:crypto";

const T = 32;
export const idFixo = nome => {
    const h = createHash("sha1").update(`sede:${nome}`).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const retPx = a => ({ x: a.x0 * T, y: a.y0 * T, width: (a.x1 - a.x0 + 1) * T, height: (a.y1 - a.y0 + 1) * T });
const SALA = { startWithAudioMuted: false, startWithVideoMuted: false, disableChat: false, raiseHandEnabled: true };

export function montarWam(m, { enderecoDaSede, colecao, mapa = "sede.tmj" } = {}) {
    const areas = [], usados = new Set();
    const nova = (chave, nome, ret, props) => {
        const id = idFixo(`area:${chave}`);
        if (usados.has(id)) throw new Error(`duas áreas com a mesma chave: ${chave}`);
        usados.add(id);
        areas.push({ id, name: nome, visible: true, ...retPx(ret), properties: props.map(p => ({ id: idFixo(`prop:${chave}:${p.type}`), ...p })) });
        return id;
    };
    const descricao = (a, padrao, buscavel = true) => ({ type: "areaDescriptionProperties", description: a.descricao ?? padrao, searchable: buscavel });

    // o palco primeiro: a plateia aponta para o id dele
    const palcos = {};
    for (const a of m.areas.filter(a => a.tipo === "palco")) {
        palcos[a.grupo ?? "auditorio"] = nova(`palco:${slug(a.nome)}`, a.nome, a, [
            { type: "speakerMegaphone", name: a.grupo ?? "Auditório", chatEnabled: true, seeAttendees: false },
            descricao(a, "Quem sobe no palco é ouvido e visto pela plateia inteira.")
        ]);
    }
    for (const a of m.areas) {
        const chave = `${a.tipo}:${slug(a.nome)}:${a.x0},${a.y0}`;
        if (a.tipo === "palco") continue;
        if (a.tipo === "plateia") {
            const palco = palcos[a.grupo ?? "auditorio"];
            if (!palco) throw new Error(`plateia "${a.nome}" sem palco do grupo ${a.grupo}`);
            nova(chave, a.nome, a, [{ type: "listenerMegaphone", speakerZoneName: palco, chatEnabled: true, allowTalking: false, raiseHandEnabled: true }]);
        } else if (a.tipo === "reuniao" || a.tipo === "cabine") {
            const lot = a.lotacao ?? (a.tipo === "cabine" ? 2 : null);
            nova(chave, a.nome, a, [
                { type: "livekitRoomProperty", roomName: `sede-${slug(a.nome)}`, livekitRoomConfig: SALA },
                { type: "focusable", zoom_margin: a.tipo === "cabine" ? .8 : .35 },
                { type: "lockableAreaPropertyData", allowedTags: [] },
                ...(lot ? [{ type: "maxUsersInAreaPropertyData", maxUsers: lot }] : []),
                descricao(a, `${a.nome}: o áudio fica dentro da sala. Quem está dentro pode trancar.${lot ? ` Até ${lot} pessoas.` : ""}`)
            ]);
        } else if (a.tipo === "bolha") {
            nova(chave, a.nome, a, [
                { type: "livekitRoomProperty", roomName: `sede-${slug(a.nome)}-${a.x0}-${a.y0}`, livekitRoomConfig: SALA },
                ...(a.lotacao ? [{ type: "maxUsersInAreaPropertyData", maxUsers: a.lotacao }] : []),
                descricao(a, `${a.nome}: quem está aqui conversa junto.`)
            ]);
        } else if (a.tipo === "silencio") {
            nova(chave, a.nome, a, [
                { type: "silent" },
                { type: "tooltipPropertyData", content: a.dica ?? `${a.nome}: zona de silêncio. Aqui a conversa não abre sozinha.`, duration: 5 },
                descricao(a, `${a.nome}: zona de silêncio.`)
            ]);
        } else if (a.tipo === "ponto") {
            nova(chave, a.nome, a, [
                ...(a.dica ? [{ type: "tooltipPropertyData", content: a.dica, duration: 5 }] : []),
                descricao(a, a.nome)
            ]);
        } else throw new Error(`tipo de área desconhecido: ${a.tipo} (${a.nome})`);
    }
    // mesas pessoais: o id sai da POSIÇÃO, para a mesa de alguém sobreviver a um mapa novo
    for (const me of m.mesas) {
        const nome = `Mesa ${me.n}${me.bairro ? ` · ${me.bairro}` : ""}`;
        const id = idFixo(`area:mesa:${me.x0},${me.y0}`);
        areas.push({ id, name: nome, visible: true, ...retPx(me), properties: [{ id: idFixo(`prop:mesa:${me.x0},${me.y0}`), type: "personalAreaPropertyData", accessClaimMode: "dynamic", allowedTags: me.tags ?? [], ownerId: null }] });
    }
    // entradas por link (#nome). A recepção é a chegada padrão.
    for (const [nome, pts] of Object.entries(m.entradas)) {
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        areas.push({ id: idFixo(`area:entrada:${nome}`), name: nome, visible: true, ...retPx({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }), properties: [{ id: idFixo(`prop:entrada:${nome}`), type: "start", isDefault: nome === "recepcao" }] });
    }
    return {
        version: "2.1.0",
        mapUrl: `./${mapa}`,
        entities: {},
        areas,
        entityCollections: enderecoDaSede && colecao ? [{ url: `${enderecoDaSede}/map-storage/${colecao}`, type: "file" }] : [],
        metadata: {
            name: "Sede",
            description: "Escritório virtual da comunidade: salão aberto, salas de reunião, auditório, café, jardim e quadra.",
            copyright: "Pisos, paredes, móveis e personagens desenhados por código para a Sede (contrib/sede/mapa).",
            areasSearchable: areas.filter(a => a.properties.some(p => p.searchable)).length
        }
    };
}

/* ---------- o catálogo de decoração (coleção de entidades) ---------- */
/** Devolve { json, imagens: [{ arquivo, tela }] } a partir das peças marcadas com `decor`. */
export function montarColecao(pecas, figura, Tela) {
    const imagens = [], collection = [];
    for (const p of pecas.filter(p => p.decor)) {
        const f = figura(p, {}, 0), junta = new Tela(f.base.w, f.base.h);
        junta.colar(f.base, 0, 0); if (f.frente) junta.colar(f.frente, 0, 0);
        let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
        for (let y = 0; y < junta.h; y++) for (let x = 0; x < junta.w; x++) if (junta.px[(y * junta.w + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
        if (x1 < 0) throw new Error(`peça de decoração vazia: ${p.nome}`);
        const tela = junta.pedaco(x0, y0, x1 - x0 + 1, y1 - y0 + 1), arquivo = `${p.nome}.png`;
        imagens.push({ arquivo, tela, peca: p });
        const bloqueia = p.mascara.includes("x");
        collection.push({
            id: `sede:${p.nome}`, name: p.decor.rotulo ?? p.nome, tags: [p.decor.grupo, ...(p.decor.tags ?? [])].filter(Boolean),
            imagePath: arquivo, direction: "Down", color: p.decor.cor ?? "#D8AE4E",
            // a grade de colisão é por ladrilho de 32px, ancorada no canto da imagem
            ...(bloqueia ? { collisionGrid: [...Array(Math.max(1, Math.round(tela.h / T)))].map((_, j, l) => [...Array(Math.max(1, Math.round(tela.w / T)))].map(() => j === l.length - 1 ? 1 : 0)) } : {}),
            depthOffset: p.decor.fundo ?? 0
        });
    }
    return { json: { collectionName: "Sede", tags: ["sede"], version: "1.0", collection }, imagens };
}
