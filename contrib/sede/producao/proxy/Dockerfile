# O proxy da Sede em produção (Railway). Ver Caddyfile.
FROM caddy:2.10-alpine
COPY Caddyfile /etc/caddy/Caddyfile
RUN caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
