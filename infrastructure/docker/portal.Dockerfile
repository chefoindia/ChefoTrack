# ChefoTrack Owner — build from the repository root:
#   docker build -f infrastructure/docker/portal.Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.example.com -t chefotrack-owner .
FROM node:22-alpine AS build
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=""
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared-types/package.json packages/shared-types/
COPY apps/owner-portal/package.json apps/owner-portal/
RUN npm ci --workspace @chefotrack/shared-types --workspace @chefotrack/owner-portal --include-workspace-root=false
COPY packages/shared-types packages/shared-types
COPY apps/owner-portal apps/owner-portal
RUN npm run build -w @chefotrack/shared-types && npm run build -w @chefotrack/owner-portal

FROM node:22-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /app /app
USER node
EXPOSE 3060
CMD ["npm", "run", "start", "-w", "@chefotrack/owner-portal"]
