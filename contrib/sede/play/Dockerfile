# O `play` DA SEDE: a imagem oficial do WorkAdventure, com as nossas correções no front compilado.
# Ver `corrigir.mjs` (o que muda e por quê). A versão vem do `.env` (VERSION), como as outras imagens.
ARG VERSION=v1.35.2
FROM thecodingmachine/workadventure-play:${VERSION}
COPY corrigir.mjs /tmp/corrigir.mjs
RUN node /tmp/corrigir.mjs /usr/src/play/dist/public
