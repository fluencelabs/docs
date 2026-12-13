# syntax=docker.io/docker/dockerfile:1

FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run gate

# Runtime stage: unprivileged nginx (uid 101) on :8080.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine AS runner

USER root
RUN sed -i 's/^worker_processes .*/worker_processes 2;/' /etc/nginx/nginx.conf
USER 101

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/out /usr/share/nginx/html/docs

EXPOSE 8080
