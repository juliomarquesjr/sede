# Sede — o escritório virtual da Império Médico

A Sede é o nosso fork do [WorkAdventure](https://github.com/workadventure/workadventure): um mapa 2D
onde cada pessoa anda com um personagem, e áudio e vídeo abrem sozinhos quando ela chega perto de
alguém. **Tudo o que é nosso mora nesta pasta (`contrib/sede/`)**. O resto do repositório é o
WorkAdventure original, sem mudança, para trazer as versões novas sem conflito.

> **Estado em 28/11/2026: piloto local.** Roda na máquina com as imagens oficiais `v1.35.2` e o
> mapa da Sede. Com o ecossistema local, já entra pelo login do Contas e pergunta à Comunidade de
> verdade (veja "Rodar com o ecossistema local"). Produção: preparada e ensaiada na máquina, não
> subida; roteiro em [`producao/README.md`](producao/README.md).

## Como a pessoa chega (direção aprovada em 28/11/2026)

Proposta **B + recepção da C** (artefato "Chegada à Sede"):

- **A Sede é da comunidade** (correção do Julio no mesmo dia: os canais não precisam de sala). Na
  Comunidade, a linha "Sede" no topo da lista de canais leva à recepção do escritório, que é
  dividido por departamentos.
- **Na primeira visita, a recepção:** escolha do personagem e conferência de câmera e microfone.
  Essas telas já vêm prontas no WorkAdventure, e ele lembra a escolha nas visitas seguintes.

## Rodar o piloto

Pré-requisitos: Docker e Node 24.

```bash
cp contrib/sede/.env.exemplo contrib/sede/.env   # e troque os segredos (openssl rand -hex 32)
cd contrib/sede
docker compose up -d --build
mapa/enviar.sh                                    # gera o mapa e envia ao map-storage
```

Abra no Chrome ou no Firefox (`*.localhost` dispensa HTTPS, então câmera e microfone funcionam):

| Endereço | O que mostra |
|---|---|
| `http://sede.localhost:8088/@/imperio-medico/imperio-medico/sede` | Sede ativa, todos podem usar |
| `…/imperio-medico/imperio-medico/sede#tecnologia` | chega direto numa área (vale `diretoria`, `financeiro`, `cs`, `comercial`, `marketing`, `cafe`, `jogos`, `jardim`, `auditorio` e as salas `hipocrates` e `galeno`) |
| `…/imperio-medico/mentoria-2027/sede` | comunidade com a Sede **desativada** |
| `…/imperio-medico/residencia-clinica/sede` | Sede ativa, mas a pessoa **não tem permissão** |
| `http://sede.localhost:8088/map-storage/` | lista de mapas (usuário e senha do `.env`) |

Para testar com duas pessoas, abra uma segunda janela anônima e ande até perto do outro personagem.

## Rodar com o ecossistema local (login de verdade + Comunidade de verdade)

**Nada sobe para produção sem passar por aqui.** Usa o ecossistema de `~/ComandoImperial` (Keycloak,
Contas e Comunidade; ver `dash_comandoimperial/docs/architecture/ambiente-sso-local.md`).

O ecossistema roda no **modo HTTPS** (`./eco.sh up --https`): o Keycloak se anuncia como
`https://sso.imperiomedico.test` (o `iss` dos tokens), e o `/etc/hosts` aponta `*.imperiomedico.test`
para a máquina.

```bash
cd ~/ComandoImperial && ./eco.sh up --https && ./eco.sh semear  # Keycloak 8080, Contas, Comunidade 8094
cd ~/ComandoImperial/sede/contrib/sede
cp .env.exemplo .env                                          # só na primeira vez; troque os segredos
ecossistema/criar-cliente-keycloak.sh                         # cliente OIDC `sede`, segredo e emissor no .env
docker compose -f docker-compose.yaml -f docker-compose.ecossistema.yaml up -d --build
mapa/enviar.sh
```

Abra `http://sede.localhost:8088/@/imperio-medico/<slug da comunidade>/sede`. O login passa pelo
`https://sso.imperiomedico.test`, com o certificado da CA local: use o Chrome do `./eco.sh browser`,
que já confia nela (outro navegador avisa do certificado no login).

- **O emissor no `.env`:** o `criar-cliente-keycloak.sh` grava em `OPENID_CLIENT_ISSUER` o `issuer`
  que o Keycloak anuncia. No modo HTTPS é `https://sso.imperiomedico.test/realms/portal-aluno`; no
  modo localhost (`./eco.sh up`), é `http://localhost:8080/realms/portal-aluno`. Trocou o modo do
  ecossistema? Rode o script de novo e recrie o `play`.
- **Como o `play` chega ao Keycloak:** no modo HTTPS, o `docker-compose.ecossistema.yaml` aponta
  `sso.imperiomedico.test` para a máquina (o proxy do ecossistema na 443) e faz o `play` confiar na CA
  local (`~/ComandoImperial/imperio-local-ca.crt`; outro caminho em `SEDE_CA_LOCAL`). No modo
  localhost quem faz isso é o `localhost-sso.mjs` (abaixo).
- A ponte pergunta à Comunidade em `COMUNIDADE_API_URL`. Deixe vazio no `.env` para usar a API do
  ecossistema (`http://host.docker.internal:8094/api/v1`). Para testar uma branch, suba a API dela
  noutra porta e aponte o `.env` para ela.
- **A Comunidade depende do Contas:** se o Contas estiver fora do ar, toda pergunta da ponte volta
  503 (`indisponivel`) e ninguém entra na Sede ("tente de novo").
- Na Comunidade: ligue a Sede em **Configurações da comunidade → Sede**. A linha "Sede" só
  aparece com `COMUNIDADE_SEDE_URL=http://sede.localhost:8088` na API.
- Contas de teste: `portal-aluno/docs/usuarios-de-teste.md`.

**Conferido em 28/11/2026** (Linux, Chromium), os três casos de ponta a ponta:

| Caso | Comunidade | Sede |
|---|---|---|
| ligada, pessoa com `usar_sede` | a linha "Sede" aparece | entra sem pedir a senha de novo |
| desligada | o botão some | "A Sede está desativada" |
| membro sem `usar_sede` | o botão some | "Você não tem acesso à Sede" |
| primeira visita pelo `#mentoria` | — | login, recepção (nome, personagem, câmera) e chega **na sala da Mentoria** |

⚠️ **O que só existe no ambiente local:**

- **`ecossistema/localhost-sso.mjs`** (só no modo localhost do ecossistema): o navegador e o `play`
  têm de ver o Keycloak pelo mesmo endereço (`http://localhost:8080`, que é o `iss` do token). O script roda **dentro** do `play`
  (`STARTUP_COMMAND`) e repassa a 8080 dele para o Keycloak da máquina. Ele foi primeiro um
  container vizinho (`network_mode: service:play`), mas ficava preso à rede antiga sempre que o
  `play` era recriado, e o login quebrava com 500. Em produção o emissor é HTTPS público, e isso
  não existe.
- **O Contas precisa aceitar a origem do site** que você usa (`CORS_ORIGINS`), e o cliente
  `comunidade-frontend` do Keycloak precisa da porta nos `redirectUris`. As portas do ecossistema
  (5176) já vêm liberadas.

**A primeira visita também respeita o `#área` do endereço** (corrigido e conferido em 28/11/2026). O login do
WorkAdventure devolvia a pessoa sem o `#sala` (`AuthenticateController` faz `playUri + "?token="`, e
o front tira o `#` antes de mandar ao login), e ela caía sempre na Recepção. A correção mora em
`play/` (veja "O `play` da Sede", abaixo).

## As peças

```
contrib/sede/
├── docker-compose.yaml   o compose oficial, adaptado para rodar local (HTTP na porta 8088)
├── docker-compose.ecossistema.yaml   liga a Sede ao Keycloak e à Comunidade do ecossistema local
├── ecossistema/          cliente OIDC no Keycloak local e o repasse localhost:8080 de dentro do play
├── play/                 a imagem do play: a oficial + as nossas correções no front (corrigir.mjs)
├── producao/             o roteiro de produção (Railway), as variáveis e o proxy (Caddy)
├── .env.exemplo          variáveis; o .env de verdade fica fora do git
├── mapa/
│   ├── gerar.mjs         pinta o mapa e monta os ladrilhos (formato Tiled), o mapeamento (.wam) e o catálogo de decoração
│   └── enviar.sh         gera e envia o mapa ao map-storage
└── ponte/                o porteiro (Admin API do WorkAdventure); o build parte da raiz do repo
    ├── servidor.mjs
    ├── comunidades.exemplo.json   respostas de exemplo enquanto a Comunidade não responde
    └── marca/            logo e ícone da Sede
```

### O mapa

> **Retrabalhado em 04/12/2026** (ramo `sede/mapa-realista`): planta nova de 116×78, motor de
> desenho novo e mesas pessoais. Aprovação no artefato "Sede, o mapa novo". Ainda **não rodou dentro
> do WorkAdventure** nem foi enviado.

Tudo é desenhado por código, sem arte de terceiros, então não há licença de arte a cuidar. O mapa é
**pintado inteiro**, como um quadro, e só no fim é fatiado em ladrilhos de 32px. É isso que permite
sombra de parede, luz de janela, caminho torto e piso que não repete.

- **`mapa/desenho.mjs`**: a tela em memória, o codificador de PNG e a fonte de pixel 5×7;
- **`mapa/arte.mjs`**: o kit de pixel art. Rampa de 6 tons por material (a sombra esfria, a luz
  esquenta), luz sempre de cima e da esquerda, contorno automático na cor da peça, sombra projetada
  no chão, e o **emblema da Império**, tirado do ícone de verdade (`mapa/marca/emblema.png`);
- **`mapa/pisos.mjs`**: cada piso é uma função (x, y) → cor em px do mundo (tábua, espinha de peixe,
  carpete, mármore, ladrilho hidráulico, grama, laje, água animada…);
- **`mapa/mundo.mjs`**: a planta em memória e a pintura. Parede horizontal ocupa duas fileiras e
  mostra a frente com 58px; a vertical mostra só o topo. Um móvel declara o pé (onde toca o chão), a
  máscara de bloqueio e quanto sobe: o que passa do pé vai por cima de quem anda atrás;
- **`mapa/moveis/*.mjs`**: as peças e a mobília de cada região (`mobiliar(m, R)`): `escritorio`
  (salão, Diretoria, alameda e as mesas), `salas` (salas do norte, auditório, recepção), `convivio`
  (praça, café, jogos, terraço), `jardim` (tudo o que é de fora) e `decoracao` (o catálogo pessoal);
- **`mapa/planta.mjs`**: a planta. Um prédio em U aberto para o sul: salas com janela ao norte, uma
  alameda de 5 ladrilhos, o salão aberto com os bairros (Tecnologia, Financeiro, Comercial, CS,
  Marketing), praça central e recepção; alas do auditório e do café com jogos; pátio com a fonte do
  emblema, jardim com lago, fogueira e pérgola, quadra e rua;
- **`mapa/fatiar.mjs`**: o quadro vira ladrilhos. Os repetidos viram um só, o que muda de um quadro
  para o outro (água, fogo, neon, telas) vira ladrilho animado, e cada ladrilho ganha 1px de borda
  repetida para não aparecer risco no zoom quebrado;
- **`mapa/wam.mjs`**: o mapeamento (ver abaixo); **`mapa/personagens.mjs`**: os 24 personagens.

Ferramentas: `node mapa/gerar.mjs [--rapido]` gera tudo em `dist/` (o `--rapido` pula a animação);
`node mapa/prancha.mjs <pacote>` põe as peças lado a lado com um boneco de escala;
`node mapa/ver.mjs <x> <y> <w> <h> [zoom]` recorta um pedaço da prévia. `SEDE_PACOTES` e `SEDE_DIST`
deixam duas pessoas trabalharem ao mesmo tempo sem uma pisar na outra. O gerador avisa se algum
ladrilho livre ficou sem acesso a pé.

A Sede é **da comunidade**, não do canal: a entrada é a recepção. Cada lugar tem uma chegada por link
(`…/sede#cafe`, `#tecnologia`, `#lago`…).

### O mapeamento: mesas pessoais, salas, palco, silêncio

O gerador escreve **`dist/sede.wam`**: o que cada pedaço do chão FAZ. A planta declara áreas com um
tipo simples (`m.mesa`, `m.area`, `m.entrada`) e `wam.mjs` traduz para o WorkAdventure v1.35.2:

| Tipo | O que a pessoa vê |
|---|---|
| `mesa` | **Mesa pessoal.** Ao entrar, o jogo pergunta se ela quer a mesa. Daí em diante só ela põe e tira coisas ali dentro, com o catálogo de decoração. O atalho Ctrl+D (Cmd+D no Mac) leva até a mesa |
| `reuniao` | áudio e vídeo só dentro, a câmera aproxima, quem está dentro pode **trancar**, e há lotação |
| `cabine` | o mesmo, para 1 ou 2 pessoas |
| `bolha` | roda de conversa aberta (sofás, fogueira, pérgola), sem o limite de 4 da proximidade |
| `palco` / `plateia` | quem sobe no palco fala para a plateia inteira; a plateia levanta a mão |
| `silencio` | zona de silêncio: a conversa por proximidade não abre |
| `ponto` | ponto de interesse: aparece em "Explorar a sala" e pode mostrar uma dica |

**O catálogo de decoração** (`moveis/decoracao.mjs`, peças com `decor`) sai em `dist/decoracao/` como
uma coleção de entidades e sobe no mesmo zip. É o único catálogo do editor: as coleções que vêm com
o WorkAdventure têm outro traço e ficaram de fora.

⚠️ **O que é das pessoas sobrevive ao envio.** O `enviar.sh` troca tudo no map-storage, então antes
ele busca o `.wam` que está no ar e traz de volta o dono de cada mesa e a decoração dela
(`juntar.mjs`; o id da mesa sai da POSIÇÃO), e também as imagens que as pessoas subiram. O resto do
`.wam` é sempre o do gerador: o que alguém mudar pelo editor fora da própria mesa se perde.

⚠️ **A mesa não guarda e-mail.** O dono da mesa fica gravado no `.wam`, que qualquer um lê sem login.
Por isso a ponte entrega ao WorkAdventure um código no lugar do e-mail (HMAC, `SEDE_SEGREDO_DE_IDENTIDADE`,
que cai no `ADMIN_API_TOKEN` se vazio). **Trocar esse segredo solta todas as mesas.**

⚠️ **Em aberto:** todas as comunidades usam o mesmo `sede.wam`, então uma mesa tomada numa aparece
tomada na outra. A decisão (um arquivo por comunidade ou não) está com o Julio.

Até `MAX_USERS_FOR_WEBRTC` pessoas (padrão 4), o áudio vai direto de navegador a navegador. Acima
disso, vai pelo **LiveKit**. Na máquina, o LiveKit é o serviço `livekit` do compose:

- o sinal passa pelo Traefik em `http://livekit.sede.localhost:8088`, o mesmo endereço para o
  navegador e para o `back`;
- a mídia passa pelas portas 7891/TCP e 7892/UDP, fora das 788x do LiveKit das videochamadas.

O LiveKit local está na **v1.9, a versão do LiveKit da chamada da Comunidade**, que a Sede usa em
produção (com chave própria). Para provar o caminho do LiveKit com só duas pessoas, suba o `back`
com `MAX_USERS_FOR_WEBRTC=1`, que é como a produção roda (ver `producao/README.md`).

### O `play` da Sede

`play/Dockerfile` parte da imagem oficial (`thecodingmachine/workadventure-play:${VERSION}`) e roda
`play/corrigir.mjs`, que aplica as nossas correções **no front já compilado**:

- **Por que não no código-fonte:** o resto do repositório fica igual ao WorkAdventure, para trazer
  versões novas sem conflito. Recompilar o `play` também pede muita memória (o Dockerfile oficial
  reserva 16 GB).
- **Cada correção tem de casar o número certo de vezes, ou o `docker build` falha** e diz qual refazer.
  Ao trocar a `VERSION`, rode o build: se passar, as correções continuam valendo.
- **O arquivo corrigido ganha um nome novo (`-sede-<digital>.js`), e o antigo fica, também
  corrigido.** Os arquivos do front vão com cache "imutável" de 1 ano. A digital é a do próprio
  `corrigir.mjs`: mudou uma correção, mudam os nomes, e o navegador busca de novo. Quem aponta para
  um arquivo renomeado também ganha nome novo (em cascata), senão a cópia velha dele, guardada no
  navegador, seguiria apontando para o arquivo velho. Quem tinha o `main` antigo em cache pede o
  nome antigo, e sem ele a Sede quebraria com 404.

Correções hoje:

1. **Primeira visita vai para o `#sala`:** na volta do login, devolve o `#` que tinha sido guardado
   em `lastRoomUrl` logo antes do redirecionamento.
2. **Marca:** "Sede" no lugar de "WorkAdventure" nos textos da tela, em todos os idiomas ("Instalar
   o app Sede"). Em português, acerta o artigo ("a Sede", "na Sede") e duas concordâncias. Ficam de
   propósito os textos do editor de mapa e da API de scripts, que a pessoa comum não vê. O
   "Powered by WorkAdventure" fica escondido pela ponte (`showPoweredBy: false`).
3. **Título da janela que se destaca** (o vídeo fora da aba): "Sede".

O título da aba, o nome e o ícone do app instalado (`/manifest.json`) e a imagem de compartilhamento
vêm da ponte, nas `metatags` do `/api/map`. Os ícones em PNG (`ponte/marca/icone-*.png`) são o
`porta.svg` em PNG, porque o navegador exige PNG no ícone do app. O `play` guarda o `/api/map` de
cada endereço por um tempo: depois de mudar as `metatags`, o título velho pode durar alguns minutos.

### A ponte: ativar por comunidade e permissão por pessoa

O WorkAdventure tem um ponto de extensão oficial, a [Admin API](../../docs/others/self-hosting/adminAPI.md):
**é ele que pergunta** a um serviço nosso, a cada entrada. A ponte responde duas perguntas:

1. **`/api/map`: a Sede está ativa nesta comunidade?** Se não, ninguém entra e aparece "A Sede
   está desativada".
2. **`/api/room/access`: esta pessoa pode usar a Sede nesta comunidade?** Se não, aparece "Você
   não tem acesso à Sede".

Ela também entrega a **marca**: título da aba, logo, cores e "powered by" desligado.

Cada comunidade é um **mundo separado** (`/@/imperio-medico/<comunidade>/sede`): quem está na Sede
de uma não vê quem está na de outra.

**Quem decide é a Comunidade, nunca a Sede.** É a regra do ecossistema: o Contas diz quem é e a que
tem direito; o produto diz o que a pessoa pode fazer. A ponte só repassa a pergunta, **com o token
da própria pessoa** (o WorkAdventure recebe esse token do login pelo Contas e o entrega à ponte como
`accessToken`). Ninguém lê o banco do vizinho.

**Falha fechada:** se a Comunidade não responder, ninguém entra. A tela pede para tentar de novo.

#### O contrato que a Comunidade precisa implementar

Com `COMUNIDADE_API_URL` definido, a ponte para de ler o arquivo de exemplo e pergunta:

```
GET {COMUNIDADE_API_URL}/comunidades/{slug}/sede/acesso
Authorization: Bearer <token do Contas da pessoa>
```

```json
{
  "comunidade": { "slug": "imperio-medico", "nome": "Império Médico" },
  "sede_ativa": true,
  "pode_usar": true,
  "pode_editar_mapa": false,
  "endereco": "https://sede.imperiomedico.com.br/@/imperio-medico/imperio-medico/sede"
}
```

- `404`: a comunidade não existe, ou a pessoa não é membro dela.
- `401` ou `403`: tratado como "sem permissão".
- `sede_ativa`: o interruptor da comunidade (configuração de quem administra).
- `pode_usar`: a capacidade `usar_sede` da pessoa (permissão padrão para todos, cargo para só alguns).
- `pode_editar_mapa`: libera o editor de mapa do WorkAdventure para essa pessoa (é `gerenciar_comunidade`).

Esta rota já existe na Comunidade (migração 00095, branch `claude/sede-na-comunidade`).

## O que falta

1. **Produção:** roteiro, decisões e variáveis em [`producao/README.md`](producao/README.md) (Railway
   para a parte web, o LiveKit da chamada com chave própria, cliente `sede` no Keycloak de produção).
2. ~~**Lado da Comunidade**~~: feito (PR ciclanoio/comunidade-medico#731) e conferido de ponta a
   ponta no ambiente local.
3. **Presença de volta na Comunidade:** mostrar no canal quem está na sala. O WorkAdventure tem uma
   Room API (gRPC, porta 50051) para isso.
4. **Traduzir o que falta:** o WorkAdventure segue o idioma do navegador; `FALLBACK_LOCALE=pt-BR`
   cobre quem não tem idioma definido.

## Licença

O WorkAdventure é **AGPL-3.0 com a Commons Clause** (veja `play/LICENSE.txt`):

- usar internamente e modificar: pode;
- quem usa a versão modificada pela rede tem direito ao código. Este repositório cumpre isso;
- **vender a Sede como produto ou serviço: não pode** sem licença comercial do WorkAdventure.

Por isso a Sede é um sistema à parte e fala com a Comunidade só por API: a licença fica restrita a
este repositório.

## Manter em dia com o WorkAdventure

```bash
git fetch upstream --tags
git merge v1.36.0          # a versão nova
```

Depois disso, troque `VERSION` no `.env`, rode `docker compose build play` (se uma correção de
`play/corrigir.mjs` não casar mais, o build falha e diz qual refazer) e compare `contrib/docker/docker-compose.prod.yaml` entre as
duas versões: o que mudar lá precisa ir para `contrib/sede/docker-compose.yaml`.
