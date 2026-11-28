# A ponte da Sede. ⚠️ O CONTEXTO DO BUILD É A RAIZ DO REPOSITÓRIO (não esta pasta): a imagem leva
# junto a lista de personagens do WorkAdventure (play/src/pusher/data), que a ponte devolve com os
# personagens da Império na frente. Assim a mesma imagem serve na máquina e no Railway, sem volume.
#   docker build -f contrib/sede/ponte/Dockerfile .
FROM node:24-alpine
WORKDIR /ponte
COPY contrib/sede/ponte/servidor.mjs ./
COPY contrib/sede/ponte/marca ./marca
COPY play/src/pusher/data/woka.json play/src/pusher/data/companions.json /dados/
# só vale sem COMUNIDADE_API_URL (piloto sem a Comunidade)
COPY contrib/sede/ponte/comunidades.exemplo.json /config/comunidades.json
USER node
EXPOSE 8090
HEALTHCHECK --interval=10s --timeout=3s CMD wget -qO- http://127.0.0.1:8090/saude || exit 1
CMD ["node", "servidor.mjs"]
