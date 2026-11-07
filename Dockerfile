# syntax=docker/dockerfile:1
FROM node:24.22.0-alpine AS builder

WORKDIR /app

# Public deployment identity only; never pass credentials through build arguments.
ARG SITE_ORIGIN=
ARG SITE_INDEXING_ENABLED=false
ENV SITE_ORIGIN=$SITE_ORIGIN SITE_INDEXING_ENABLED=$SITE_INDEXING_ENABLED

COPY package.json package-lock.json* ./
RUN --mount=type=secret,id=proxy_ca \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; \
    npm ci
COPY . .


ENV NODE_OPTIONS=--max-old-space-size=1536
RUN --mount=type=secret,id=proxy_ca \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca SSL_CERT_FILE=/run/secrets/proxy_ca; fi; \
    npm run build

FROM node:24.22.0-alpine

ARG SITE_ORIGIN=
ARG SITE_INDEXING_ENABLED=false
ENV SITE_ORIGIN=$SITE_ORIGIN SITE_INDEXING_ENABLED=$SITE_INDEXING_ENABLED

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

RUN chown -R appuser:appgroup /app

USER appuser

EXPOSE 3000

CMD ["node", "server.js"]
