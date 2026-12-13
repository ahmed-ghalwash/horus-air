# Horus Air - production image
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
RUN apk add --no-cache openssl
COPY --from=builder /app ./
EXPOSE 3000
# Creates the SQLite schema, seeds the catalogue on first boot, then serves the app.
CMD ["sh", "-c", "npx prisma db push --skip-generate && node scripts/ensure-seed.mjs && npm start"]
