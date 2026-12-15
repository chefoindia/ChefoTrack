# ChefoTrack Core — build from the repository root:
#   docker build -f infrastructure/docker/backend.Dockerfile -t chefotrack-core .
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared-types/package.json packages/shared-types/
COPY backend/package.json backend/
RUN npm ci --workspace @chefotrack/shared-types --workspace @chefotrack/backend --include-workspace-root=false
COPY packages/shared-types packages/shared-types
COPY backend backend
RUN npm run build -w @chefotrack/shared-types && npm run build -w @chefotrack/backend \
 && npm prune --omit=dev --workspace @chefotrack/shared-types --workspace @chefotrack/backend

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/packages/shared-types/package.json packages/shared-types/package.json
COPY --from=build /app/packages/shared-types/dist packages/shared-types/dist
COPY --from=build /app/backend/package.json backend/package.json
COPY --from=build /app/backend/dist backend/dist
USER node
EXPOSE 5070
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:5070/health || exit 1
CMD ["node", "backend/dist/server.js"]
