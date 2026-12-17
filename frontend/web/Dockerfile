# Build from the repo root:  docker build -f frontend/web/Dockerfile .

FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY frontend/web/package.json frontend/web/
COPY backend/gateway/package.json backend/gateway/
COPY backend/auth-service/package.json backend/auth-service/
COPY backend/billing-service/package.json backend/billing-service/
COPY backend/worker/package.json backend/worker/
RUN npm ci --workspace=frontend/web

COPY frontend/web frontend/web

# NEXT_PUBLIC_* values are baked into the JavaScript at build time
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build --workspace=frontend/web

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000

# The standalone output is a tiny server with only the files it needs
COPY --from=build /app/frontend/web/.next/standalone ./
COPY --from=build /app/frontend/web/.next/static ./frontend/web/.next/static
COPY --from=build /app/frontend/web/public ./frontend/web/public

USER node
EXPOSE 3000
CMD ["node", "frontend/web/server.js"]