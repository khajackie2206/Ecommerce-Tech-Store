# Production image for the NestJS API (multi-stage build)

# 1. Install all dependencies (including dev tools needed to build)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2. Compile TypeScript to dist/, then drop dev dependencies
FROM deps AS build
COPY . .
RUN npm run build && npm prune --omit=dev

# 3. Small runtime image: compiled code + production dependencies only
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
# Folder for uploaded images, owned by the non-root user that writes into it.
# A volume mounted here (docker-compose.yml) starts with this owner.
RUN mkdir -p /app/uploads && chown node:node /app/uploads
# Never run as root inside the container
USER node
EXPOSE 3000
# First bring the database up to date (runs only the migrations not run yet), then
# start the API. "exec" replaces the shell with node (not npm), so node receives
# SIGTERM and shuts down gracefully. A failing migration stops the container.
CMD ["sh", "-c", "node dist/database/migrate.js && exec node dist/main.js"]
