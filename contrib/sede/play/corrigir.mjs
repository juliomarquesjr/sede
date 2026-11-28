// AS CORREÇÕES DA SEDE NO FRONT COMPILADO DO WORKADVENTURE (rodado no `docker build` desta pasta).
//
// ⚠️ POR QUE NO COMPILADO, E NÃO NO CÓDIGO-FONTE: tudo o que é nosso mora em `contrib/sede/`, e o
// resto do repositório fica igual ao WorkAdventure para trazer as versões novas sem conflito
// (README). Recompilar o `play` também pede muita memória (o Dockerfile oficial reserva 16 GB).
//
// ⚠️ CADA CORREÇÃO TEM DE CASAR EXATAMENTE UMA VEZ, OU O BUILD FALHA. Numa versão nova do
// WorkAdventure o trecho pode mudar: aí o build para e diz qual correção refazer, em vez de subir
// uma imagem sem ela, calado.
//
// ⚠️ O ARQUIVO CORRIGIDO GANHA UM NOME NOVO (`-sede`), e as referências passam a apontar para ele:
// o service worker e o navegador guardam os chunks pelo nome, e serviriam a versão antiga. O NOME
// ANTIGO CONTINUA EXISTINDO, também corrigido: quem tem o `main` antigo em cache pede o nome antigo,
// e sem ele a Sede quebraria com 404 (visto no teste local, 28/11/2026).

import { readdirSync, readFileSync, writeFileSync, copyFileSync, statSync } from "node:fs";
import { join } from "node:path";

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

const renomear = new Map(); // nome antigo -> nome novo

for (const c of CORRECOES) {
    const achados = readdirSync(ASSETS)
        .filter((n) => n.endsWith(".js"))
        .map((n) => ({ n, texto: readFileSync(join(ASSETS, n), "utf8") }))
        .map(({ n, texto }) => ({ n, texto, vezes: (texto.match(c.procurar) ?? []).length }))
        .filter((a) => a.vezes > 0);
    const total = achados.reduce((s, a) => s + a.vezes, 0);
    if (total !== 1) {
        console.error(`✗ "${c.nome}": o trecho casou ${total} vez(es), e tinha de casar 1.`);
        console.error(`  Arquivos: ${achados.map((a) => `${a.n} (${a.vezes})`).join(", ") || "nenhum"}`);
        console.error("  O WorkAdventure mudou: refaça esta correção em contrib/sede/play/corrigir.mjs.");
        process.exit(1);
    }
    const { n, texto } = achados[0];
    writeFileSync(join(ASSETS, n), texto.replace(c.procurar, c.trocar));
    if (!renomear.has(n)) renomear.set(n, n.replace(/\.js$/, "-sede.js"));
    console.info(`✓ ${c.nome} (${n})`);
}

for (const [antigo, novo] of renomear) {
    copyFileSync(join(ASSETS, antigo), join(ASSETS, novo)); // o antigo fica, já corrigido
    let referencias = 0;
    for (const arq of arquivosDeTexto(PUBLICO)) {
        if (arq.endsWith(antigo) || arq.endsWith(novo)) continue;
        const texto = readFileSync(arq, "utf8");
        if (!texto.includes(antigo)) continue;
        writeFileSync(arq, texto.split(antigo).join(novo));
        referencias++;
    }
    console.info(`✓ ${novo} criado; ${referencias} arquivo(s) passam a apontar para ele (${antigo} fica, corrigido)`);
}
