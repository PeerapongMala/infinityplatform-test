# Stage 1: Build
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files
COPY package*.json pnpm-lock.yaml ./

# Install pnpm
RUN npm install -g pnpm

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build arguments
ARG BUILD_DATE
ARG GIT_COMMIT_SHA

# Pass git commit hash to Nuxt build
ENV NUXT_PUBLIC_APP_COMMIT=${GIT_COMMIT_SHA}

# Build the application
RUN pnpm run build

# Stage 2: Production
FROM node:20-slim

WORKDIR /app

# Copy built application from builder
COPY --from=builder /app/.output /app/.output
COPY --from=builder /app/package*.json ./

# Set environment variables
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# API Configuration - must be provided at runtime via -e or --env-file
# Example: -e NUXT_API_BASE_URL=https://clients.svg.connextfx.com

# Add build metadata as labels
LABEL build_date="${BUILD_DATE}"
LABEL git_commit="${GIT_COMMIT_SHA}"

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# Start the application
CMD ["node", ".output/server/index.mjs"]
