#!/usr/bin/env bash
# Cria (ou atualiza) o cliente OIDC `sede` no Keycloak do ECOSSISTEMA LOCAL e grava o segredo
# no `.env` da Sede. Idempotente: rodar de novo só confere e mantém o mesmo segredo.
#
#   contrib/sede/ecossistema/criar-cliente-keycloak.sh
#
# ⚠️ SÓ PARA A MÁQUINA DE DESENVOLVIMENTO (admin/admin do realm de dev). Em produção o cliente
# é cadastrado por quem cuida do Contas/SSO, não por script.
#
# Por que o mapeador de audiência `portal-backend`: a Sede repassa o token da pessoa à
# Comunidade, a Comunidade pergunta ao Contas "quem é?", e o Contas só aceita token cuja
# audiência seja `portal-backend` — o mesmo mapeador que o cliente `comunidade-frontend` tem.
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SSO="${SSO_URL:-http://localhost:8080}"
REALM="${SSO_REALM:-portal-aluno}"
CLIENTE="sede"
SEDE="http://${SEDE_DOMINIO:-sede.localhost}:${SEDE_PORTA:-8088}"

TOKEN=$(curl -fsS "$SSO/realms/master/protocol/openid-connect/token" \
  -d grant_type=password -d client_id=admin-cli \
  -d username="${SSO_ADMIN_USER:-admin}" --data-urlencode password="${SSO_ADMIN_PASSWORD:-admin}" |
  python3 -c 'import json,sys; print(json.load(sys.stdin)["access_token"])')
api() { curl -fsS -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" "$@"; }

CORPO=$(cat <<JSON
{
  "clientId": "$CLIENTE",
  "name": "Sede (escritório virtual)",
  "protocol": "openid-connect",
  "publicClient": false,
  "standardFlowEnabled": true,
  "directAccessGrantsEnabled": false,
  "redirectUris": ["$SEDE/*"],
  "webOrigins": ["$SEDE"],
  "attributes": { "pkce.code.challenge.method": "S256", "post.logout.redirect.uris": "$SEDE/*" },
  "protocolMappers": [{
    "name": "audience-portal-backend",
    "protocol": "openid-connect",
    "protocolMapper": "oidc-audience-mapper",
    "config": { "included.client.audience": "portal-backend", "access.token.claim": "true", "id.token.claim": "false" }
  }]
}
JSON
)

ID=$(api "$SSO/admin/realms/$REALM/clients?clientId=$CLIENTE" | python3 -c 'import json,sys; l=json.load(sys.stdin); print(l[0]["id"] if l else "")')
if [[ -z "$ID" ]]; then
  api -X POST "$SSO/admin/realms/$REALM/clients" -d "$CORPO" >/dev/null
  ID=$(api "$SSO/admin/realms/$REALM/clients?clientId=$CLIENTE" | python3 -c 'import json,sys; print(json.load(sys.stdin)[0]["id"])')
  echo "cliente '$CLIENTE' criado no realm $REALM"
else
  # atualiza sem os mapeadores (PUT não os troca); confere o de audiência à parte
  api -X PUT "$SSO/admin/realms/$REALM/clients/$ID" -d "$(python3 -c 'import json,sys; c=json.loads(sys.argv[1]); c.pop("protocolMappers"); print(json.dumps(c))' "$CORPO")" >/dev/null
  if ! api "$SSO/admin/realms/$REALM/clients/$ID/protocol-mappers/models" | grep -q audience-portal-backend; then
    api -X POST "$SSO/admin/realms/$REALM/clients/$ID/protocol-mappers/models" \
      -d "$(python3 -c 'import json,sys; print(json.dumps(json.loads(sys.argv[1])["protocolMappers"][0]))' "$CORPO")" >/dev/null
  fi
  echo "cliente '$CLIENTE' já existia: conferido"
fi

SEGREDO=$(api "$SSO/admin/realms/$REALM/clients/$ID/client-secret" | python3 -c 'import json,sys; print(json.load(sys.stdin)["value"])')

# grava no .env da Sede, sem imprimir o segredo
ENV="$AQUI/.env"
definir() {
  if grep -q "^$1=" "$ENV"; then sed -i "s|^$1=.*|$1=$2|" "$ENV"; else echo "$1=$2" >> "$ENV"; fi
}
definir OPENID_CLIENT_ID "$CLIENTE"
definir OPENID_CLIENT_SECRET "$SEGREDO"
# o emissor é o que o Keycloak anuncia (o `iss` dos tokens), não o endereço pelo qual o script fala com
# ele: no modo HTTPS do ecossistema é https://sso.imperiomedico.test, no modo localhost é o próprio $SSO
EMISSOR=$(curl -fsS "$SSO/realms/$REALM/.well-known/openid-configuration" | python3 -c 'import json,sys; print(json.load(sys.stdin)["issuer"])')
definir OPENID_CLIENT_ISSUER "$EMISSOR"
definir ADMIN_API_URL "http://ponte:8090"
echo "OPENID_* e ADMIN_API_URL gravados em $ENV"
