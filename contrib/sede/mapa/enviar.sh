#!/usr/bin/env bash
# Gera o mapa e envia para o map-storage da Sede.
# Uso:  contrib/sede/mapa/enviar.sh            (lê contrib/sede/.env)
set -euo pipefail
cd "$(dirname "$0")"
set -a; source ../.env; set +a

node gerar.mjs
rm -f dist/sede.zip
(cd dist && zip -q sede.zip sede.tmj sede.wam sede-tiles.png)

# Fala com o proxy pelo endereço local, dizendo o nome da Sede no cabeçalho Host: o map-storage
# guarda os mapas separados por domínio, e o domínio tem de ser o mesmo que o navegador usa.
curl -fsS -X POST "http://127.0.0.1:${SEDE_PORTA}/map-storage/upload" \
  -H "Host: ${SEDE_DOMINIO}:${SEDE_PORTA}" \
  -H "Authorization: Bearer ${MAPAS_TOKEN}" \
  -F "file=@dist/sede.zip" -F "directory=/"
echo
echo "Abra: http://${SEDE_DOMINIO}:${SEDE_PORTA}/~/sede.wam"
