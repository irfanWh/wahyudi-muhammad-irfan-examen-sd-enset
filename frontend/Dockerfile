# syntax=docker/dockerfile:1.7
FROM node:24-alpine AS build
ARG VITE_AUTH_ENABLED=false
ARG VITE_KEYCLOAK_URL=http://127.0.0.1:8090
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.29.4-alpine
COPY --from=build /workspace/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
