# syntax=docker/dockerfile:1.7
# MilSimLab web — multi-stage build for Railway.
#
# Stage 1 (build): vite produces a static dist/.
# Stage 2 (serve): Caddy serves it with SPA fallback (see ./Caddyfile).
# Railway injects $PORT — the Caddyfile listens on it; we expose 8080 for
# local `docker run`.

# ---------- build ----------
FROM node:24-alpine AS build

RUN apk upgrade --no-cache

WORKDIR /app

# npm ci wants a lockfile; the * keeps the COPY tolerant if one is missing.
COPY package.json package-lock.json* ./
RUN npm ci

COPY . .

# VITE_API_URL is baked into the bundle at build time. Override per deploy:
#   docker build --build-arg VITE_API_URL=https://api.milsimlab.io ...
# Railway: set VITE_API_URL as a build arg / variable on the service.
ARG VITE_API_URL=https://api.milsimlab.io
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# ---------- serve ----------
FROM caddy:2.11-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0 AS serve

RUN apk upgrade --no-cache

COPY --from=build /app/dist /usr/share/caddy
COPY Caddyfile /etc/caddy/Caddyfile

# Local default; on Railway, $PORT is set by the platform and the Caddyfile
# binds to it automatically.
EXPOSE 8080
