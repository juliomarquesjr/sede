# Sede em produção

> Estado em **28/11/2026: no ar, falta conferir com gente.** Passos 1 a 7 feitos: Comunidade com a
> Sede (PR #731, promovida na #738) e `COMUNIDADE_SEDE_URL` ligado; cliente `sede` no Keycloak
> (importado pelo console, com o mapeador `portal-backend`); chave no LiveKit; Railway, DNS e mapa.
> Segredos como variáveis compartilhadas, com cópia em `contrib/sede/.env.producao` (fora do git).
> Falta o passo 8 (ligar a Sede numa comunidade e conferir a lista abaixo).

## O desenho

```
navegador ── https://sede.imperiomedico.com.br ──► Railway, projeto "Sede - Comunidade Medica"
                                                     proxy (Caddy) ──► play :3000 e :3001 (/ws/)
                                                                   ──► back :8080 (/api)
                                                                   ──► map-storage :3000 (/map-storage)
                                                                   ──► ponte :8090 (/sede-marca/)
                                                     play, back, map-storage ◄──► redis
                                                     ponte ──► API da Comunidade (token da pessoa)
navegador e back ── wss://livekit.imperiomedico.com.br ──► LiveKit da chamada (Coolify), chave "sede"
login ── https://sso.imperiomedico.com.br/realms/imperio-medico (cliente "sede")
```

- **Projeto novo no Railway, separado da Comunidade.** A Sede é um sistema à parte (AGPL + Commons
  Clause longe do código da Comunidade). Projeto novo também garante rede interna com IPv4: os
  serviços do WorkAdventure escutam gRPC em `0.0.0.0`, e ambientes do Railway criados antes de
  16/10/2025 só têm IPv6 na rede interna.
- **Um proxy na frente** (`proxy/`): o Railway dá um endereço por serviço, ligado a uma porta, e a
  Sede precisa de um endereço só, dividido por caminho. É o mesmo roteamento do Traefik local.
- **O LiveKit é o da chamada da Comunidade**, com uma chave só da Sede. A Comunidade já descarta
  evento de sala que não começa com `comunidade-` (`chamada.ConteinerDaSala`), e as salas da Sede
  nunca começam assim. Versão do servidor: v1.9; o cliente do WorkAdventure (2.23) foi conferido
  contra ela na máquina.
- **Tudo pelo LiveKit (`MAX_USERS_FOR_WEBRTC=1`), sem TURN.** Com 4, as rodas pequenas vão de
  navegador a navegador e precisam de um servidor TURN para quem está atrás de rede corporativa ou
  4G. O LiveKit já tem saída por TCP (7881) para esses casos. O preço é carga no servidor do
  LiveKit, que divide 4 núcleos com a chamada e o gravador.

## Decisões (de quem manda)

1. **Domínio:** `sede.imperiomedico.com.br` (é o que a Comunidade já espera em `COMUNIDADE_SEDE_URL`).
2. **LiveKit:** o da Comunidade com chave própria. ⚠️ Pôr a chave nova pede reiniciar o LiveKit, e
   quem estiver numa chamada da Comunidade cai por alguns segundos: fazer fora do horário.
3. **Cliente `sede` no Keycloak de produção:** cadastrado por quem cuida do Contas.
4. **Tudo pelo LiveKit** (acima) ou montar um TURN.

## A ordem

1. **Comunidade:** juntar a PR ciclanoio/comunidade-medico#731 (develop → main). Sem
   `COMUNIDADE_SEDE_URL`, nada aparece na tela, então ela pode ir antes da Sede.
2. ✅ **Keycloak de produção**, realm `imperio-medico` (feito pelo console: *Clients → Import client*
   com o JSON do cliente, que já leva o mapeador; o segredo, na aba *Credentials*, vai para a variável
   compartilhada `OPENID_CLIENT_SECRET`; o Keycloak novo gera segredo de 86 caracteres): cliente `sede`, confidencial, fluxo padrão,
   PKCE S256, redirect `https://sede.imperiomedico.com.br/*`, web origin
   `https://sede.imperiomedico.com.br`, e o mapeador de audiência `portal-backend` (o mesmo do
   `comunidade-frontend`). Modelo: `../ecossistema/criar-cliente-keycloak.sh`.
3. **LiveKit (Coolify, serviço `livekit-chamada`):** ✅ feito em 28/11/2026. As duas chaves vão
   **numa linha só**, como mapa YAML: `LIVEKIT_KEYS={<chave da Comunidade>: <segredo>, sede: <segredo>}`.
   ⚠️ **Uma chave por linha não serve no Coolify**: ele põe aspas simples em valor multilinha e a
   primeira chave vira `'chave` (ver `deploy/chamada/coolify/LEIA-ME.md` da Comunidade). Antes:
   backup do serviço e das variáveis, ensaio do formato num LiveKit v1.9 local, `ListRooms` para ver
   que não havia chamada aberta. Depois: `is_literal: false`, conferir o `real_value` sem aspas, e
   **`POST /deploy`, nunca `restart`**. Conferido: as duas chaves aceitas, segredo trocado recusado,
   egress e redis de pé.
4. **Railway:** projeto `Sede - Comunidade Medica`, ambiente `production`, os serviços da tabela abaixo, com as
   variáveis de `.env.producao.exemplo`.
5. **DNS (Cloudflare):** `sede` CNAME para o endereço que o Railway der ao `proxy`, sem a nuvem
   laranja (o Railway emite o certificado).
6. **Mapa:** `contrib/sede/mapa/enviar.sh ../.env.producao` (precisa de `SEDE_URL` e `MAPAS_TOKEN`).
   ⚠️ Envie sempre pelo `enviar.sh` (não pelo `/map-storage/` nem por um `curl` à mão): ele manda o
   cabeçalho `X-Map-Storage-Host: sede.imperiomedico.com.br/map-storage` e `directory` vazio. É assim que
   o map-storage monta o endereço igual ao da sala (`https://…/map-storage/sede.wam`). Com ele, o map-storage
   limpa a cópia em memória e quem está conectado recebe "Nova versão do mapa detectada" e recarrega em
   30 s. Sem ele, o endereço não casa: ninguém recarrega, e a próxima gravação do map-storage (a cada 15 s,
   se alguém mexeu no mapa desde que ele subiu) põe o mapa VELHO de volta por cima do enviado. O
   `https` do endereço vem do `X-Forwarded-Proto` que o proxy repassa (`trusted_proxies` no Caddyfile).
7. **Comunidade:** `COMUNIDADE_SEDE_URL=https://sede.imperiomedico.com.br` no backend (Railway) e
   ligar a Sede numa comunidade de teste.
8. **Conferir** (lista abaixo), com duas pessoas de verdade, câmera e microfone ligados.

## Os serviços no Railway

| Serviço | De onde | Porta | Público | Volume |
|---|---|---|---|---|
| `proxy` | repo, Root Directory `contrib/sede/producao/proxy` | `PORT` (Railway) | ✅ `sede.imperiomedico.com.br` | — |
| `play` | repo, Root Directory `contrib/sede/play`, build arg `VERSION=v1.35.2` | 3000, 3001 | — | — |
| `back` | imagem `thecodingmachine/workadventure-back:v1.35.2` | 8080, 50051 | — | — |
| `map-storage` | imagem `thecodingmachine/workadventure-map-storage:v1.35.2` | 3000, 50053 | — | `/maps` |
| `ponte` | repo, Root Directory `/`, `RAILWAY_DOCKERFILE_PATH=contrib/sede/ponte/Dockerfile` | 8090 | — | — |
| `redis` | imagem `redis:6` | 6379 | — | `/data` |

Os nomes dos serviços importam: o proxy e os outros se acham por `<nome>.railway.internal`.

⚠️ **`railway add --repo ... --branch sede/piloto` ignora o ramo** e liga o serviço ao `master` (o
padrão do fork), onde `contrib/sede/` não existe: o build falha com "directory ... does not exist".
Corrige com a mutação `serviceConnect(id, input:{repo:"juliomarquesjr/sede", branch:"sede/piloto"})`
(`railway api`). A pasta (`rootDirectory`) e o `dockerfilePath` vão por `serviceInstanceUpdate`, e as
variáveis compartilhadas por `variableCollectionUpsert` sem `serviceId`.

⚠️ **O map-storage precisa de `RAILWAY_RUN_UID=0`.** O volume do Railway nasce do root (com
`lost+found`) e a imagem roda como usuário comum: sem isso, o envio do mapa dá 500 com `EACCES`.

⚠️ **O map-storage escreve o token do envio no log** ("Bearer authentication received: ...", do
WorkAdventure). O log do Railway é só de quem tem o projeto, mas quem ler ali tem o `MAPAS_TOKEN`.

## Conferir depois de subir

- [ ] `https://sede.imperiomedico.com.br/@/imperio-medico/<comunidade>/sede` pede login no Contas e
      volta para a Sede, na recepção.
- [ ] Comunidade com a Sede desligada: "A Sede está desativada". Pessoa sem permissão: "Você não tem
      acesso à Sede".
- [ ] A linha "Sede" no topo da lista de canais abre a Sede.
- [ ] Duas pessoas se aproximam: abre a roda, uma vê e ouve a outra.
- [ ] Sala Hipócrates: quem está na porta não ouve quem está dentro.
- [ ] Auditório: quem sobe no palco é ouvido no fundo da plateia.
- [ ] Uma chamada da Comunidade, ao mesmo tempo, continua funcionando.
- [ ] O aviso de instalar diz "Instalar o app Sede" e o app instalado tem o ícone da porta.
- [ ] Windows, Mac e Linux; Chrome, Firefox e Safari.
