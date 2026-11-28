#!/usr/bin/env bash
# Gera o mapa e envia para o map-storage da Sede.
# Uso:  contrib/sede/mapa/enviar.sh                      (lê contrib/sede/.env: a Sede da máquina)
#       contrib/sede/mapa/enviar.sh ../.env.producao     (produção: precisa de SEDE_URL e MAPAS_TOKEN)
#
# ⚠️ O ENVIO TROCA O sede.wam QUE ESTÁ LÁ: o que alguém mudou pelo editor de mapa do WorkAdventure
# se perde. O mapa da Sede é o que este gerador escreve.
set -euo pipefail
cd "$(dirname "$0")"
ARQUIVO="${1:-../.env}"
set -a; source "$ARQUIVO"; set +a

node gerar.mjs
rm -f dist/sede.zip
(cd dist && zip -q sede.zip sede.tmj sede.wam sede-tiles.png)

if [[ -n "${SEDE_URL:-}" ]]; then
  # produção: direto no endereço público (o domínio do pedido é o mesmo do navegador)
  ALVO="${SEDE_URL%/}"
  curl -fsS -X POST "$ALVO/map-storage/upload" \
    -H "Authorization: Bearer ${MAPAS_TOKEN}" \
    -F "file=@dist/sede.zip" -F "directory=/"
else
  # máquina: fala com o proxy pelo endereço local, dizendo o nome da Sede no cabeçalho Host: o
  # map-storage guarda os mapas separados por domínio, e o domínio tem de ser o mesmo que o navegador usa.
  ALVO="http://${SEDE_DOMINIO}:${SEDE_PORTA}"
  curl -fsS -X POST "http://127.0.0.1:${SEDE_PORTA}/map-storage/upload" \
    -H "Host: ${SEDE_DOMINIO}:${SEDE_PORTA}" \
    -H "Authorization: Bearer ${MAPAS_TOKEN}" \
    -F "file=@dist/sede.zip" -F "directory=/"
fi
echo
echo "Abra: $ALVO/~/sede.wam"
