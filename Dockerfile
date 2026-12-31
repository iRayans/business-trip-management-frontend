FROM node:24-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --no-audit --no-fund

COPY . .

ARG VITE_API_BASE_URL=http://localhost:5173

RUN npm run build


FROM nginx:stable-alpine

ENV BACKEND_HOST=backend:8080

COPY default.conf.template /etc/nginx/templates/default.conf.template

COPY --from=build /app/dist/ /usr/share/nginx/html/

EXPOSE 8080