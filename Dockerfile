FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.ts tsconfig.json ./
COPY shared ./shared
COPY web ./web
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
ENV NODE_ENV=production LINKTRAIL_BIND=0.0.0.0 LINKTRAIL_DB=/data/linktrail.sqlite
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY server ./server
COPY shared ./shared
USER node
VOLUME ["/data"]
EXPOSE 3473
CMD ["node", "--import", "tsx", "server/http.ts"]
