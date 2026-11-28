FROM node:24-alpine
WORKDIR /ponte
COPY servidor.mjs ./
COPY marca ./marca
USER node
EXPOSE 8090
HEALTHCHECK --interval=10s --timeout=3s CMD wget -qO- http://127.0.0.1:8090/saude || exit 1
CMD ["node", "servidor.mjs"]
