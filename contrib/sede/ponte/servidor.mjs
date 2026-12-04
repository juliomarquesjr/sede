#!/usr/bin/env node
// A ponte da Sede: implementa a "Admin API" do WorkAdventure, o porteiro que o próprio WorkAdventure
// consulta a cada entrada (docs/others/self-hosting/adminAPI.md). Não somos nós que chamamos o
// WorkAdventure: é ele que pergunta, e a ponte responde.
//
// Responde duas perguntas, nesta ordem:
//   1. /api/map         → a Sede está ATIVA nesta comunidade?      (decide a comunidade)
//   2. /api/room/access → ESTA PESSOA pode usar a Sede aqui?         (decide a Comunidade, por pessoa)
//
// Quem sabe a resposta é a Comunidade Médica, nunca a Sede: "o Contas diz quem é e a que tem direito;
// o produto diz o que pode fazer". A ponte só repassa a pergunta (FonteComunidade), com o token da
// própria pessoa, que o WorkAdventure recebe do login pelo Contas e entrega aqui como `accessToken`.
// Enquanto o lado da Comunidade não existe, FonteExemplo lê um arquivo JSON com as mesmas respostas.
//
// Endereço de uma Sede:  {SEDE_URL}/@/{SEDE_ORG}/{slug-da-comunidade}/sede#{área} (a área é opcional: sem ela, recepção)
//   cada comunidade é um "mundo" separado: quem está na Sede de uma não vê quem está na de outra.
//
// Sem dependências: só o Node.

import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";

const env = (k, padrao) => process.env[k] ?? padrao;
const PORTA = Number(env("PORTA", "8090"));
const TOKEN = env("ADMIN_API_TOKEN", "");
const SEDE_URL = env("SEDE_URL", "http://sede.localhost:8088").replace(/\/$/, "");
const SEDE_ORG = env("SEDE_ORG", "imperio-medico");
const MAPA_WAM = env("MAPA_WAM", `${SEDE_URL}/map-storage/sede.wam`);
const WOKA = JSON.parse(readFileSync(env("WOKA_JSON", "/dados/woka.json"), "utf8"));
// Os personagens da Império (jaleco, pijama cirúrgico, terno…), desenhados em mapa/personagens.mjs.
// Entram como a PRIMEIRA coleção da escolha de personagem; os do WorkAdventure continuam depois.
const WOKAS_IMPERIO = JSON.parse(readFileSync(new URL("./marca/wokas/wokas.json", import.meta.url), "utf8"));
const WOKA_PNG = new Map(WOKAS_IMPERIO.map(w => [w.id, readFileSync(new URL(`./marca/wokas/${w.id}.png`, import.meta.url))]));
if (WOKA.woka?.collections) {
    for (const c of WOKA.woka.collections) c.position = (c.position ?? 0) + 1;
    WOKA.woka.collections.unshift({
        name: "Império Médico", position: 0,
        // ⚠️ ENDEREÇO COMPLETO, não "/sede-marca/...": o front junta a base ("/") com o caminho e pede
        // "//sede-marca/...", que o proxy de produção (Caddy) não reconhece e manda para o play (403).
        // Com o Traefik local isso passava, e por isso só apareceu em produção.
        textures: WOKAS_IMPERIO.map((w, i) => ({ id: w.id, name: w.nome, url: `${SEDE_URL}/sede-marca/wokas/${w.id}.png`, position: i }))
    });
}
const COMPANHEIROS = JSON.parse(readFileSync(env("COMPANHEIROS_JSON", "/dados/companions.json"), "utf8"));
const MARCA = `${SEDE_URL}/sede-marca`;

if (!TOKEN) { console.error("ADMIN_API_TOKEN vazio: a ponte não sobe sem segredo."); process.exit(1); }

// A IDENTIDADE DA PESSOA DENTRO DA SEDE não pode ser o e-mail. O WorkAdventure grava o `userUuid`
// de quem toma uma MESA PESSOAL dentro do sede.wam, e esse arquivo é lido por qualquer um, sem
// login. Então a Sede conhece cada pessoa por um código que não se desfaz: HMAC do e-mail.
// ⚠️ Trocar SEDE_SEGREDO_DE_IDENTIDADE muda o código de todo mundo: TODAS as mesas ficam sem dono.
const SEGREDO_DE_IDENTIDADE = env("SEDE_SEGREDO_DE_IDENTIDADE", TOKEN);
function identidade(quem) {
    if (!quem || !quem.includes("@")) return quem; // visitante sem login já chega com um código sem sentido
    const h = createHmac("sha256", SEGREDO_DE_IDENTIDADE).update(quem.trim().toLowerCase()).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/* ---------- fontes da resposta ---------- */

// Lê de um arquivo: só para o piloto e para testes. Com uma pessoa anônima (sem login), "lista"
// nunca deixa entrar, que é o mesmo que a Comunidade vai fazer.
class FonteExemplo {
    constructor(caminho) { this.caminho = caminho; }
    async consultar(slug, { email }) {
        const todas = JSON.parse(readFileSync(this.caminho, "utf8")); // relido a cada vez: dá para mudar sem reiniciar
        const c = todas[slug];
        if (!c) return { existe: false };
        const podeUsar = c.quemPode === "todos" || (c.quemPode === "lista" && !!email && (c.pessoas ?? []).includes(email));
        return { existe: true, nome: c.nome, sedeAtiva: !!c.sedeAtiva, podeUsar, podeEditarMapa: !!email && (c.admins ?? []).includes(email) };
    }
}

// Pergunta à Comunidade Médica, com o token da pessoa. Contrato em contrib/sede/README.md.
class FonteComunidade {
    constructor(url) { this.url = url.replace(/\/$/, ""); }
    async consultar(slug, { accessToken }) {
        if (!accessToken) return { existe: true, nome: slug, sedeAtiva: true, podeUsar: false, semLogin: true };
        const r = await fetch(`${this.url}/comunidades/${encodeURIComponent(slug)}/sede/acesso`, {
            headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
            signal: AbortSignal.timeout(5000)
        });
        if (r.status === 404) return { existe: false };
        if (r.status === 401 || r.status === 403) return { existe: true, nome: slug, sedeAtiva: true, podeUsar: false };
        if (!r.ok) throw new Error(`Comunidade respondeu ${r.status}`);
        const d = await r.json();
        return { existe: true, nome: d.comunidade?.nome ?? slug, sedeAtiva: !!d.sede_ativa, podeUsar: !!d.pode_usar, podeEditarMapa: !!d.pode_editar_mapa };
    }
}

const fonte = env("COMUNIDADE_API_URL", "")
    ? new FonteComunidade(env("COMUNIDADE_API_URL"))
    : new FonteExemplo(env("COMUNIDADES_JSON", "/config/comunidades.json"));
console.info(`ponte: respostas vêm de ${fonte.constructor.name}`);

/* ---------- respostas no formato do WorkAdventure ---------- */

function lerSala(playUri) {
    try {
        const m = /^\/@\/([^/]+)\/([^/]+)(?:\/([^/]+))?/.exec(new URL(playUri).pathname);
        if (!m || m[1] !== SEDE_ORG) return null;
        return { org: m[1], slug: decodeURIComponent(m[2]), sala: m[3] ?? "sede" };
    } catch { return null; }
}

const erro = (tipo, code, title, subtitle, details) => ({
    status: "error", type: tipo, code, title, subtitle, details, image: `${MARCA}/porta.svg`, imageLogo: `${MARCA}/logo.svg`,
    ...(tipo === "unauthorized" ? { buttonTitle: "Entrar com outra conta" } : {}),
    ...(tipo === "retry" ? { buttonTitle: "Tentar de novo", timeToRetry: 10000, canRetryManual: true } : {})
});
const SEM_COMUNIDADE = () => erro("error", "SEDE_SEM_COMUNIDADE", "Entre pela sua comunidade",
    "A Sede abre a partir da Comunidade Médica.", "Abra a sua comunidade e clique em Sede, no topo da lista de canais.");
const NAO_EXISTE = () => erro("error", "SEDE_COMUNIDADE_NAO_ENCONTRADA", "Comunidade não encontrada",
    "Este endereço não leva a nenhuma comunidade.", "Confira o link ou entre de novo pela Comunidade Médica.");
const DESATIVADA = nome => erro("error", "SEDE_DESATIVADA", "A Sede está desativada",
    `A comunidade ${nome} não usa a Sede.`, "Quem administra a comunidade pode ativar a Sede nas configurações da comunidade.");
const SEM_PERMISSAO = (nome, semLogin) => erro("unauthorized", "SEDE_SEM_PERMISSAO", "Você não tem acesso à Sede",
    semLogin ? "Entre com a sua conta para continuar." : `Na comunidade ${nome}, a Sede está liberada só para algumas pessoas.`,
    "Fale com quem administra a comunidade se precisar de acesso.");

function detalhesDoMapa(s, c) {
    const titulo = `Sede · ${c.nome}`;
    return {
        wamUrl: MAPA_WAM,
        group: `${s.org}/${s.slug}`,
        roomName: titulo,
        authenticationMandatory: env("LOGIN_OBRIGATORIO", "false") === "true",
        contactPage: null,
        canReport: false,
        showPoweredBy: false,
        enableChat: true,
        enableChatUpload: false,
        enableChatOnlineList: true,
        enableChatDisconnectedList: false,
        enableSay: true,
        enableIssueReport: false,
        loadingLogo: `${MARCA}/logo.svg`,
        loginSceneLogo: `${MARCA}/logo.svg`,
        errorSceneLogo: `${MARCA}/logo.svg`,
        primaryColor: "#9A6F1F",
        backgroundColor: "#1D1810",
        legals: null,
        metatags: {
            // "Sede" puro: é o nome da aba e do app instalado. A página chega sem o token da pessoa, e aí a
            // ponte só conhece o slug (feio no título); o nome de verdade da comunidade fica no roomName.
            title: "Sede", author: "Império Médico", provider: "Império Médico", description: "Escritório virtual da comunidade, na Comunidade Médica.",
            cardImage: `${MARCA}/icone-512.png`,
            appName: "Sede", shortAppName: "Sede", themeColor: "#1D1810",
            favIcons: [{ rel: "icon", sizes: "any", src: `${MARCA}/porta.svg` }],
            // o ícone do app instalado (o navegador pede PNG); sem isto, o ícone seria o do WorkAdventure
            manifestIcons: [
                { src: `${MARCA}/icone-512.png`, sizes: "512x512", type: "image/png" },
                { src: `${MARCA}/icone-192.png`, sizes: "192x192", type: "image/png" }
            ]
        },
        thirdParty: null
    };
}

function texturas(ids) {
    const achadas = new Map();
    for (const parte of Object.values(WOKA)) for (const col of parte?.collections ?? []) for (const t of col.textures) if (ids.includes(t.id)) achadas.set(t.id, t.url);
    return ids.length && achadas.size === ids.length ? [...achadas].map(([id, url]) => ({ id, url })) : null;
}
function companheiro(id) {
    for (const col of COMPANHEIROS) for (const t of col.textures ?? []) if (t.id === id) return { id: t.id, url: t.url };
    return null;
}

/* ---------- servidor ---------- */

const json = (res, status, corpo) => { res.writeHead(status, { "content-type": "application/json; charset=utf-8" }); res.end(JSON.stringify(corpo)); };
const LOGO = readFileSync(new URL("./marca/logo.svg", import.meta.url));
const PORTA_SVG = readFileSync(new URL("./marca/porta.svg", import.meta.url));
// icone-*.png = porta.svg em PNG (o navegador exige PNG no ícone do app instalado)
const ICONES = new Map([192, 512].map(n => [`/sede-marca/icone-${n}.png`, readFileSync(new URL(`./marca/icone-${n}.png`, import.meta.url))]));

createServer(async (req, res) => {
    const url = new URL(req.url, "http://ponte");
    const q = url.searchParams;
    try {
        // marca: pública, o navegador busca direto
        if (url.pathname === "/sede-marca/logo.svg" || url.pathname === "/sede-marca/porta.svg") {
            res.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "public, max-age=3600" });
            return res.end(url.pathname.endsWith("logo.svg") ? LOGO : PORTA_SVG);
        }
        if (ICONES.has(url.pathname)) {
            res.writeHead(200, { "content-type": "image/png", "cache-control": "public, max-age=3600" });
            return res.end(ICONES.get(url.pathname));
        }
        const woka = /^\/sede-marca\/wokas\/([a-z0-9-]+)\.png$/.exec(url.pathname);
        if (woka && WOKA_PNG.has(woka[1])) {
            res.writeHead(200, { "content-type": "image/png", "cache-control": "public, max-age=3600" });
            return res.end(WOKA_PNG.get(woka[1]));
        }
        if (url.pathname === "/saude") return json(res, 200, { ok: true });
        // o WorkAdventure pergunta isto ao subir SEM mandar o segredo (AdminApi.fetchCapabilities); não revela nada
        // "api/woka/list": "v1" faz o WorkAdventure pedir a lista de personagens AQUI (com os da
        // Império); sem isso ele usa a própria lista e os nossos nunca aparecem (AdminApi, WokaService).
        if (url.pathname === "/api/capabilities") return json(res, 200, { "api/woka/list": "v1" });

        // tudo o mais é do WorkAdventure, que se apresenta com o segredo (sem "Bearer")
        if (req.headers.authorization !== TOKEN) return json(res, 403, { erro: "credencial inválida" });

        switch (url.pathname) {
            case "/api/map": {
                const s = lerSala(q.get("playUri"));
                if (!s) return json(res, 200, SEM_COMUNIDADE());
                const c = await fonte.consultar(s.slug, { accessToken: q.get("accessToken") || undefined, email: emailDe(q.get("userId")) });
                if (!c.existe) return json(res, 200, NAO_EXISTE());
                if (!c.sedeAtiva) return json(res, 200, DESATIVADA(c.nome));
                return json(res, 200, detalhesDoMapa(s, c));
            }

            case "/api/room/access": {
                const s = lerSala(q.get("playUri"));
                if (!s) return json(res, 200, SEM_COMUNIDADE());
                const quem = q.get("userIdentifier");
                const c = await fonte.consultar(s.slug, { accessToken: q.get("accessToken") || undefined, email: emailDe(quem) });
                if (!c.existe) return json(res, 200, NAO_EXISTE());
                if (!c.sedeAtiva) return json(res, 200, DESATIVADA(c.nome));
                // ⚠️ ANÔNIMO NÃO É "SEM PERMISSÃO": é "ainda não entrou". Quem guardou uma sessão anônima
                // (de antes do login ser obrigatório) cairia na tela de erro, e o botão dela faz LOGOUT —
                // que quebra com 500 para quem nunca entrou. Manda direto para o login do Contas.
                if (c.semLogin && env("LOGIN_OBRIGATORIO", "false") === "true") {
                    const entrar = new URL("/login-screen", SEDE_URL);
                    entrar.searchParams.set("playUri", q.get("playUri")); // com o #sala: volta para a sala do canal
                    return json(res, 200, { status: "error", type: "redirect", urlToRedirect: entrar.href });
                }
                if (!c.podeUsar) {
                    console.info(`ponte: ${quem} sem permissão em ${s.slug}`);
                    return json(res, 200, SEM_PERMISSAO(c.nome, c.semLogin));
                }
                const ids = [...q.getAll("characterTextureIds[]"), ...q.getAll("characterTextureIds")];
                const wokas = texturas(ids);
                const comp = q.get("companionTextureId") ? companheiro(q.get("companionTextureId")) : null;
                return json(res, 200, {
                    status: "ok",
                    email: emailDe(quem) ?? null,
                    userUuid: identidade(quem),
                    tags: c.podeEditarMapa ? ["editor"] : [],
                    visitCardUrl: null,
                    isCharacterTexturesValid: !!wokas,
                    characterTextures: wokas ?? [],
                    isCompanionTextureValid: !q.get("companionTextureId") || !!comp,
                    companionTexture: comp,
                    applications: [],
                    canEdit: !!c.podeEditarMapa,
                    canRecord: false,
                    world: `${SEDE_URL}/@/${s.org}/${s.slug}/`
                });
            }

            case "/api/woka/list":
                return json(res, 200, WOKA);
            case "/api/companion/list":
                return json(res, 200, COMPANHEIROS);

            // a Sede não guarda nada sobre a pessoa: nome e personagem ficam no navegador dela
            case "/api/save-name":
            case "/api/save-textures":
            case "/api/save-companion-texture":
            case "/api/update-chat-id":
                return json(res, 200, {});

            case "/api/room/tags":
            case "/api/world/tags":
            case "/api/members":
                return json(res, 200, []);

            default:
                console.warn(`ponte: rota não implementada ${req.method} ${url.pathname}`);
                return json(res, 404, { erro: "não implementado" });
        }
    } catch (e) {
        // Falha fechada: se a Comunidade não responde, ninguém entra. Abrir por padrão entregaria a
        // Sede de uma comunidade a quem não tem permissão.
        console.error("ponte:", e);
        return json(res, 200, erro("retry", "SEDE_INDISPONIVEL", "A Sede não conseguiu confirmar seu acesso",
            "Tente de novo em alguns segundos.", String(e.message ?? e)));
    }
}).listen(PORTA, () => console.info(`ponte ouvindo em :${PORTA}`));

function emailDe(identificador) { return identificador && identificador.includes("@") ? identificador : undefined; }
