// AS CORREÇÕES DA SEDE NO FRONT COMPILADO DO WORKADVENTURE (rodado no `docker build` desta pasta).
//
// ⚠️ POR QUE NO COMPILADO, E NÃO NO CÓDIGO-FONTE: tudo o que é nosso mora em `contrib/sede/`, e o
// resto do repositório fica igual ao WorkAdventure para trazer as versões novas sem conflito
// (README). Recompilar o `play` também pede muita memória (o Dockerfile oficial reserva 16 GB).
//
// ⚠️ CADA CORREÇÃO TEM DE CASAR O NÚMERO CERTO DE VEZES (uma, salvo dito), OU O BUILD FALHA. Numa versão nova do
// WorkAdventure o trecho pode mudar: aí o build para e diz qual correção refazer, em vez de subir
// uma imagem sem ela, calado.
//
// ⚠️ O ARQUIVO CORRIGIDO GANHA UM NOME NOVO (`-sede-<digital>`), e as referências passam a apontar para ele:
// o service worker e o navegador guardam os chunks pelo nome, e serviriam a versão antiga. O NOME
// ANTIGO CONTINUA EXISTINDO, também corrigido: quem tem o `main` antigo em cache pede o nome antigo,
// e sem ele a Sede quebraria com 404 (visto no teste local, 28/11/2026).

import { readdirSync, readFileSync, writeFileSync, copyFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const PUBLICO = process.argv[2] ?? "/usr/src/play/dist/public";
const ASSETS = join(PUBLICO, "assets");

const CORRECOES = [
    {
        nome: "primeira visita: volta para o #sala depois do login",
        // Na volta do login pelo Contas, o endereço chega sem o "#sala" (o pusher redireciona para
        // `playUri + "?token="`, e o playUri mandado ao login não tem o "#"). O endereço completo
        // foi guardado em `lastRoomUrl` logo antes do redirecionamento: devolve o "#" de lá.
        // history.replaceState, e não location.hash, para não disparar "hashchange" no meio da carga.
        //
        // No fonte (v1.35.2): ConnectionManager.initGameConnexion, logo depois de
        // `urlParams.delete("token")`. Compilado: `n!=null&&(this.authToken=n,V.setAuthToken(n),t.delete(`token`));`
        procurar: /(\b\w+\.setAuthToken\(\w+\),\w+\.delete\(`token`\))\)/g,
        trocar: (_, antes) =>
            `${antes},(()=>{try{if(location.hash)return;` +
            `const u=new URL(localStorage.getItem("lastRoomUrl")||"");` +
            `if(!u.hash||u.origin!==location.origin||u.pathname!==location.pathname)return;` +
            `const c=new URL(location.href);c.hash=u.hash;history.replaceState(history.state,"",c.toString())` +
            `}catch(e){console.warn("Sede: não deu para devolver o #sala",e)}})())`,
    },
    {
        nome: "marca: Sede no lugar de WorkAdventure nos textos da tela",
        // Os textos ("Instalar o app WorkAdventure", "Supressão de ruído do WorkAdventure"...) moram
        // nos pedaços de idioma (pt-BR-xxxx.js, en-US-xxxx.js...), que só têm textos: trocar a palavra
        // inteira ali não pega código. \b deixa de fora as chaves como `joinMeetingInWorkAdventure`.
        // Título, ícone e nome do app instalado vêm da ponte (metatags em /api/map), não daqui.
        // Fica de propósito: o "Powered by WorkAdventure" (a ponte já o esconde com showPoweredBy) e
        // os textos do editor de mapa e da API de scripts, que a pessoa comum não vê.
        arquivos: (n) => /^[a-z]{2,3}-[A-Z]{2}-[\w-]+\.js$/.test(n),
        procurar: /\bWorkAdventure\b/g,
        trocar: "Sede",
        // em todo idioma que fala do WorkAdventure; pt-BR e en-US têm de estar entre eles
        exigir: (achados) => ["pt-BR-", "en-US-"].every((p) => achados.some((a) => a.n.startsWith(p))),
    },
    {
        nome: "marca: em português, a Sede é feminina (\"o WorkAdventure\" virou \"a Sede\")",
        arquivos: (n) => n.startsWith("pt-BR-"),
        procurar: /\b(o|O|do|Do|no|No|ao|Ao|pelo|Pelo) Sede\b/g,
        trocar: (_, art) => `${{ o: "a", O: "A", do: "da", Do: "Da", no: "na", No: "Na", ao: "à", Ao: "À", pelo: "pela", Pelo: "Pela" }[art]} Sede`,
        exigir: (achados) => achados.length === 1,
    },
    {
        nome: "marca: as concordâncias que o artigo sozinho não resolve",
        arquivos: (n) => n.startsWith("pt-BR-"),
        procurar: /a Sede separado|executar Sede/g,
        trocar: (t) => ({ "a Sede separado": "a Sede separada", "executar Sede": "abrir a Sede" })[t],
        exigir: (achados) => achados.length === 1 && achados[0].vezes === 2,
    },
    {
        nome: "marca: título da janela que se destaca (vídeo fora da aba)",
        procurar: /(\.document\.title=)`WorkAdventure`/g,
        trocar: (_, antes) => `${antes}\`Sede\``,
    },
];

function arquivosDeTexto(pasta) {
    const lista = [];
    for (const nome of readdirSync(pasta)) {
        const caminho = join(pasta, nome);
        if (statSync(caminho).isDirectory()) lista.push(...arquivosDeTexto(caminho));
        else if (/\.(js|html|json|css|map|tmpl)$/.test(nome)) lista.push(caminho);
    }
    return lista;
}

// O sufixo leva a impressão digital DESTE arquivo: mudou uma correção, mudam os nomes. Com um sufixo
// fixo ("-sede"), o navegador reaproveitava o "-sede" do build anterior, guardado por 1 ano.
const DIGITAL = createHash("sha1").update(readFileSync(new URL(import.meta.url))).digest("hex").slice(0, 8);
const nomeNovo = (nome) => nome.replace(/\.(js|css)$/, `-sede-${DIGITAL}.$1`);
const renomear = new Map(); // nome antigo -> nome novo

for (const c of CORRECOES) {
    const achados = readdirSync(ASSETS)
        .filter((n) => n.endsWith(".js") && (c.arquivos ?? (() => true))(n))
        .map((n) => ({ n, texto: readFileSync(join(ASSETS, n), "utf8") }))
        .map(({ n, texto }) => ({ n, texto, vezes: (texto.match(c.procurar) ?? []).length }))
        .filter((a) => a.vezes > 0);
    const total = achados.reduce((s, a) => s + a.vezes, 0);
    if (c.exigir ? !c.exigir(achados) : total !== 1) {
        console.error(`✗ "${c.nome}": o trecho casou ${total} vez(es), não o que se esperava.`);
        console.error(`  Arquivos: ${achados.map((a) => `${a.n} (${a.vezes})`).join(", ") || "nenhum"}`);
        console.error("  O WorkAdventure mudou: refaça esta correção em contrib/sede/play/corrigir.mjs.");
        process.exit(1);
    }
    for (const { n, texto } of achados) {
        writeFileSync(join(ASSETS, n), texto.replace(c.procurar, c.trocar));
        if (!renomear.has(n)) renomear.set(n, nomeNovo(n));
    }
    console.info(`✓ ${c.nome} (${total}× em ${achados.map((a) => a.n).join(", ")})`);
}

// ⚠️ EM CASCATA: quem passou a apontar para um nome novo também mudou de conteúdo, e o navegador
// guarda os assets por 1 ano sem perguntar de novo. Se ele mantivesse o nome, o navegador seguiria
// usando a cópia velha, que aponta para o arquivo velho (visto no teste local com a marca, 28/11/2026).
// Então ele também ganha nome novo. O for-of de um Map visita o que entra durante a volta.
const renomeavel = (nome) => /\.(js|css)$/.test(nome) && !nome.includes(`-sede-${DIGITAL}.`);
for (const [antigo, novo] of renomear) {
    copyFileSync(join(ASSETS, antigo), join(ASSETS, novo)); // o antigo fica, já corrigido
    let referencias = 0;
    for (const arq of arquivosDeTexto(PUBLICO)) {
        if (arq.endsWith(antigo) || arq.endsWith(novo)) continue;
        const texto = readFileSync(arq, "utf8");
        if (!texto.includes(antigo)) continue;
        writeFileSync(arq, texto.split(antigo).join(novo));
        referencias++;
        const nome = arq.slice(ASSETS.length + 1);
        if (arq.startsWith(ASSETS + "/") && !nome.includes("/") && renomeavel(nome) && !renomear.has(nome))
            renomear.set(nome, nomeNovo(nome));
    }
    console.info(`✓ ${novo} criado; ${referencias} arquivo(s) passam a apontar para ele (${antigo} fica, corrigido)`);
}
console.info(`✓ ${renomear.size} arquivo(s) com nome novo, contando a cascata`);
