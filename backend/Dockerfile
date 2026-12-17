# One Dockerfile for every backend service.
# Build from the repo root:  docker build -f backend/Dockerfile --build-arg SERVICE=gateway .

# ---- build stage: compile TypeScript ----
FROM node:22-alpine AS build
WORKDIR /app
ARG SERVICE

# Manifests first, so the dependency layer is cached until package files change.
# npm ci needs every workspace manifest to validate the root lockfile.
COPY package.json package-lock.json ./
COPY frontend/web/package.json frontend/web/
COPY backend/gateway/package.json backend/gateway/
COPY backend/auth-service/package.json backend/auth-service/
COPY backend/billing-service/package.json backend/billing-service/
COPY backend/worker/package.json backend/worker/
RUN npm ci --workspace=backend/${SERVICE}

COPY backend/${SERVICE} backend/${SERVICE}
RUN npm run build --workspace=backend/${SERVICE}

# ---- runtime stage: production dependencies and compiled output only ----
FROM node:22-alpine AS runtime
WORKDIR /app
ARG SERVICE
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY frontend/web/package.json frontend/web/
COPY backend/gateway/package.json backend/gateway/
COPY backend/auth-service/package.json backend/auth-service/
COPY backend/billing-service/package.json backend/billing-service/
COPY backend/worker/package.json backend/worker/
RUN npm ci --omit=dev --workspace=backend/${SERVICE}

COPY --from=build /app/backend/${SERVICE}/dist backend/${SERVICE}/dist

WORKDIR /app/backend/${SERVICE}
USER node
CMD ["node", "dist/index.js"]