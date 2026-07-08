# ---- Build Stage ----
FROM node:22-alpine AS base

# Install pnpm globally
RUN npm install -g pnpm@9.15.0

WORKDIR /app

# Copy workspace configuration files
COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml ./

# Copy shared packages that backend depends on
COPY packages/crawler ./packages/crawler

# Copy backend app
COPY apps/backend ./apps/backend

# Install dependencies (frozen lockfile for reproducibility)
RUN pnpm install --frozen-lockfile

# ---- Production Stage ----
FROM node:22-alpine AS production

# Install pnpm for runtime (needed because backend uses tsx from devDependencies)
RUN npm install -g pnpm@9.15.0

WORKDIR /app

# Copy installed dependencies and source from build stage
COPY --from=base --chown=node:node /app/packages ./packages
COPY --from=base --chown=node:node /app/apps/backend ./apps/backend
COPY --from=base --chown=node:node /app/node_modules ./node_modules
COPY --from=base --chown=node:node /app/package.json ./package.json
COPY --from=base --chown=node:node /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=base --chown=node:node /app/pnpm-lock.yaml ./pnpm-lock.yaml

WORKDIR /app/apps/backend

# Create data directory for SQLite persistence
RUN mkdir -p /data && chown -R node:node /data
ENV DATA_DIR=/data

# Expose the backend port
EXPOSE 5001

# Use non-root user for security
USER node

# Start the server
CMD ["pnpm", "start"]
