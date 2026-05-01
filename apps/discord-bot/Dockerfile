FROM --platform=linux/arm64 node:24 AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /app

# Copy only the manifests needed for discord-bot and shared.
# Intentionally excludes apps/web and functions/* to avoid building
# their native deps (canvas, sharp) inside this image.
# pnpm only processes packages that exist in the build context.
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/discord-bot/package.json ./apps/discord-bot/

# inject-workspace-packages is required for pnpm deploy in pnpm 10+
# --no-frozen-lockfile: lockfile was generated with full workspace; subset present here
RUN echo "inject-workspace-packages=true" >> .npmrc && \
    pnpm install --no-frozen-lockfile

COPY packages/shared/ ./packages/shared/
COPY apps/discord-bot/ ./apps/discord-bot/

RUN pnpm --filter @simpictures/shared build && \
    pnpm --filter @simpictures/discord-bot build && \
    pnpm deploy --filter @simpictures/discord-bot --prod /prod

FROM --platform=linux/arm64 node:24 AS runner
WORKDIR /app
COPY --from=builder /prod/dist ./dist
COPY --from=builder /prod/node_modules ./node_modules
ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "dist/index.js"]
