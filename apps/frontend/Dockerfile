# ---- Build Stage ----
FROM node:22-alpine AS builder

# Install pnpm globally
RUN npm install -g pnpm@9.15.0

WORKDIR /app

# Copy workspace configuration files
COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml ./

# Copy frontend app
COPY apps/frontend ./apps/frontend
COPY tsconfig.base.json ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Build the frontend
WORKDIR /app/apps/frontend
RUN pnpm build

# ---- Serve Stage ----
FROM nginx:alpine AS production

# Copy custom nginx config
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf

# Copy built static files from builder stage
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html

# Expose port 80
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
