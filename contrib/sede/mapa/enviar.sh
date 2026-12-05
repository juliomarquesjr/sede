#!/usr/bin/env bash
# Gera o mapa e envia para o map-storage da Sede.
# Uso:  contrib/sede/mapa/enviar.sh                      (lê contrib/sede/.env: a Sede da máquina)
#       contrib/sede/mapa/enviar.sh ../.env.producao     (produção: precisa de SEDE_URL e MAPAS_TOKEN)
#
# O envio troca TUDO o que está no map-storage. Para não apagar o que é das pessoas, antes de
# enviar este script busca o que está no ar e traz de volta:
#   - as mesas pessoais que já têm dono e a decoração delas (juntar.mjs)
#   - as imagens que as pessoas subiram pelo editor (pasta assets/)
# ⚠️ Quem tomar uma mesa nos segundos entre a busca e o envio perde a mesa: envie em hora calma.
# O resto do sede.wam é sempre o do gerador: o que alguém mudar pelo editor de mapa fora da
# própria mesa se perde. Mude a planta (planta.mjs), não o editor.
set -euo pipefail
cd "$(dirname "$0")"
ARQUIVO="${1:-../.env}"
set -a; source "$ARQUIVO"; set +a

if [[ -n "${SEDE_URL:-}" ]]; then
  # produção: direto no endereço público (o domínio do pedido é o mesmo do navegador)
  ALVO="${SEDE_URL%/}"; BASE="$ALVO"; HOST=()
else
  # máquina: fala com o proxy pelo endereço local, dizendo o nome da Sede no cabeçalho Host: o
  # map-storage guarda os mapas separados por domínio, e o domínio tem de ser o mesmo que o navegador usa.
  ALVO="http://${SEDE_DOMINIO}:${SEDE_PORTA}"; BASE="http://127.0.0.1:${SEDE_PORTA}"; HOST=(-H "Host: ${SEDE_DOMINIO}:${SEDE_PORTA}")
fi
# ⚠️ O ENDEREÇO DO MAPA QUE O MAP-STORAGE AVISA DEPOIS DO ENVIO. Ele monta
# `<protocolo>://<X-Map-Storage-Host><directory>/sede.wam` e o `back` só manda os conectados
# recarregarem se isso for IGUAL ao endereço da sala (`…/map-storage/sede.wam`). Sem o cabeçalho, sai
# `…//sede.wam` (sem /map-storage, que o proxy tira, e com a barra do directory): ninguém recarrega
# e, pior, o map-storage limpa a chave errada da memória e regrava o mapa VELHO por cima do enviado.
PUBLICO="${ALVO#*://}/map-storage"

node gerar.mjs

# 1. o que é das pessoas, do mapa que está no ar
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
if curl -fsS "${HOST[@]}" "$BASE/map-storage/sede.wam" -o "$TMP/no-ar.wam" 2>/dev/null; then
  cp "$TMP/no-ar.wam" "dist/sede.no-ar.$(date +%Y%m%d-%H%M%S).wam"          # cópia de segurança do que estava no ar
  node juntar.mjs "$TMP/no-ar.wam" dist/sede.wam
else
  echo "sem mapa no ar (primeiro envio): nada a preservar"
fi
if curl -fsS "${HOST[@]}" -H "Authorization: Bearer ${MAPAS_TOKEN}" "$BASE/map-storage/download" -o "$TMP/tudo.zip" 2>/dev/null \
   && unzip -q -o "$TMP/tudo.zip" 'assets/*' -d "$TMP/no-ar" 2>/dev/null; then
  echo "preservadas as imagens que as pessoas subiram ($(find "$TMP/no-ar/assets" -type f | wc -l) arquivo(s))"
fi

# 2. o pacote
rm -f dist/sede.zip
(cd dist && zip -q -r sede.zip sede.*.tmj sede.wam sede-tiles-*.png decoracao)
[[ -d "$TMP/no-ar/assets" ]] && (cd "$TMP/no-ar" && zip -q -r "$OLDPWD/dist/sede.zip" assets)

# 3. o envio
curl -fsS -X POST "$BASE/map-storage/upload" "${HOST[@]}" -H "X-Map-Storage-Host: ${PUBLICO}" \
  -H "Authorization: Bearer ${MAPAS_TOKEN}" \
  -F "file=@dist/sede.zip" -F "directory="
echo
echo "Abra: $ALVO/~/sede.wam"
