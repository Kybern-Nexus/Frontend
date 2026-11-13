# syntax=docker/dockerfile:1
FROM node:24.22.2-alpine3.24@sha256:a34ab6d7f6f4813f4d0c5469d74685604b962fbdbf5793a7bc7b4998ecb867c8 AS base

RUN --mount=type=secret,id=proxy_ca \
    SSL_CERT_FILE="$(if [ -f /run/secrets/proxy_ca ]; then echo /run/secrets/proxy_ca; else echo /etc/ssl/certs/ca-certificates.crt; fi)" \
    apk upgrade --no-cache

FROM base AS builder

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

FROM base AS runtime

ARG SITE_ORIGIN=
ARG SITE_INDEXING_ENABLED=false
ENV SITE_ORIGIN=$SITE_ORIGIN SITE_INDEXING_ENABLED=$SITE_INDEXING_ENABLED

# The standalone server needs node, not global package installers or their vendors.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-v* && \
    rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg && \
    addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

RUN chown -R appuser:appgroup /app

USER appuser

EXPOSE 3000

CMD ["node", "server.js"]
