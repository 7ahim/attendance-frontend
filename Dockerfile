# ---------- 1. install dependencies ----------
FROM node:26-alpine AS deps
WORKDIR /app
# package-lock.json must be committed: "npm ci" installs exactly the locked versions.
COPY package.json package-lock.json ./
RUN npm ci

# ---------- 2. build the app ----------
FROM node:26-alpine AS builder
WORKDIR /app

# NEXT_PUBLIC_API_URL is baked into the JavaScript at BUILD time, so it must be passed here.
# It is public (every visitor can read it in the browser), so it is not a secret.
ARG NEXT_PUBLIC_API_URL
RUN test -n "$NEXT_PUBLIC_API_URL" || (echo "ERROR: pass --build-arg NEXT_PUBLIC_API_URL=<backend url>" && exit 1)
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 3. small runtime image ----------
FROM node:26-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME=0.0.0.0

# Only what the standalone server needs: no source code, no dev dependencies, no .env files.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# The app only needs the "node" program. npm, npx, corepack and yarn are build tools: removing them
# makes the image smaller and removes every vulnerability that lives inside them
# (Trivy found one in the sigstore package bundled with npm).
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*

# The official node image already has an unprivileged user called "node". Never run as root.
USER node

EXPOSE 3001

# /login is a plain page (the app has no API routes), so a 200 there means the server is up.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3001/login || exit 1

CMD ["node", "server.js"]