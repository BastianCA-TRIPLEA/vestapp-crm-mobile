# ==========================================
# Stage 1: Build Static Expo Web Export
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

# Disable telemetry and set environment
ENV CI=1
ENV NODE_ENV=production

# Install dependencies cleanly
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy full project source
COPY . .

# Export static Progressive Web App (PWA)
RUN npx expo export -p web

# ==========================================
# Stage 2: High-Performance Production Server
# ==========================================
FROM node:22-alpine AS runner

WORKDIR /app

# Install lightweight static server
RUN npm install -g serve

# Copy exported web distribution from builder
COPY --from=builder /app/dist ./dist

# Railway provides PORT dynamically at runtime
ENV PORT=8080
EXPOSE ${PORT}

# Serve with single-page-app routing enabled (-s) on all interfaces
CMD ["sh", "-c", "serve -s dist -l tcp://0.0.0.0:${PORT}"]
