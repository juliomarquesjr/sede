# Sede — o escritório virtual da Império Médico

A Sede é o nosso fork do [WorkAdventure](https://github.com/workadventure/workadventure): um mapa 2D
onde cada pessoa anda com um personagem, e áudio e vídeo abrem sozinhos quando ela chega perto de
alguém. **Tudo o que é nosso mora nesta pasta (`contrib/sede/`)**. O resto do repositório é o
WorkAdventure original, sem mudança, para trazer as versões novas sem conflito.

> **Estado em 28/11/2026: piloto local.** Roda na máquina com as imagens oficiais `v1.35.2`, o
> mapa da Sede e a ponte com respostas de exemplo. Ainda não há login pelo Contas nem integração
> com a Comunidade de verdade (veja "O que falta").

## Como a pessoa chega (direção aprovada em 28/11/2026)

Proposta **B + recepção da C** (artefato "Chegada à Sede"):

- **Cada canal tem uma sala no mapa.** O cabeçalho do canal, na Comunidade, mostra quem está na
  sala e o botão "Entrar na sala". Ele leva a `…/sede#<canal>`, e a pessoa aparece dentro da sala.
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
| `…/imperio-medico/imperio-medico/sede#plantao` | chega direto na sala do #plantão (vale `casos`, `mentoria`, `geral`, `auditorio`) |
| `…/imperio-medico/mentoria-2027/sede` | comunidade com a Sede **desativada** |
| `…/imperio-medico/residencia-clinica/sede` | Sede ativa, mas a pessoa **não tem permissão** |
| `http://sede.localhost:8088/map-storage/` | lista de mapas (usuário e senha do `.env`) |

Para testar com duas pessoas, abra uma segunda janela anônima e ande até perto do outro personagem.

## As peças

```
contrib/sede/
├── docker-compose.yaml   o compose oficial, adaptado para rodar local (HTTP na porta 8088)
├── .env.exemplo          variáveis; o .env de verdade fica fora do git
├── mapa/
│   ├── gerar.mjs         desenha os ladrilhos e monta o mapa (formato Tiled) a partir da planta
│   └── enviar.sh         gera e envia o mapa ao map-storage
└── ponte/                o porteiro (Admin API do WorkAdventure)
    ├── servidor.mjs
    ├── comunidades.exemplo.json   respostas de exemplo enquanto a Comunidade não responde
    └── marca/            logo e ícone da Sede
```

### O mapa

`mapa/gerar.mjs` desenha tudo por código, sem tileset de terceiros, então não há licença de arte a
cuidar. A planta é uma grade de 36×22 ladrilhos de 32px:

- uma **sala por canal**: #plantão, #casos-clínicos, #mentoria e a recepção, que é o #geral;
- corredor, café, auditório (com palco e telão) e jardim;
- uma **camada de entrada por canal**, com o nome do canal. É o nome da camada que o WorkAdventure
  casa com o `#plantao` do endereço;
- uma **área nomeada por sala** na `floorLayer`, com as propriedades `sala` e `canal`, para os
  scripts do mapa saberem em que canal a pessoa está.

Para mudar a planta, edite `gerar.mjs` e rode `mapa/enviar.sh` de novo.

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

1. **Login pelo Contas (OIDC):** preencher `OPENID_*` no `.env` e ligar `LOGIN_OBRIGATORIO=true`.
   Sem isso a pessoa entra anônima. Precisa de um cliente OIDC da Sede cadastrado no Contas.
2. **Lado da Comunidade:** o interruptor "Sede" nas configurações da comunidade, a permissão por
   pessoa, a rota `/comunidades/{slug}/sede/acesso` acima e o botão "Entrar na sala" no cabeçalho
   do canal (proposta B).
3. **Presença de volta na Comunidade:** mostrar no canal quem está na sala. O WorkAdventure tem uma
   Room API (gRPC, porta 50051) para isso.
4. **Produção:** parte web no Railway; TURN e LiveKit na Hostinger, porque o Railway não tem UDP. A
   Hostinger já roda o LiveKit das chamadas com 4 núcleos: medir a folga antes de somar a Sede.
5. **Traduzir o que falta:** o WorkAdventure segue o idioma do navegador; `FALLBACK_LOCALE=pt-BR`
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

Depois disso, troque `VERSION` no `.env` e compare `contrib/docker/docker-compose.prod.yaml` entre as
duas versões: o que mudar lá precisa ir para `contrib/sede/docker-compose.yaml`.
