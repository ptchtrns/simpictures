FROM public.ecr.aws/lambda/nodejs:26 AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@12.21.0

WORKDIR /build

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/db/package.json ./packages/db/
COPY packages/shared/package.json ./packages/shared/
COPY functions/gdpr-export/package.json ./functions/gdpr-export/

RUN pnpm install --no-frozen-lockfile

COPY packages/db/ ./packages/db/
COPY packages/shared/ ./packages/shared/
COPY functions/gdpr-export/ ./functions/gdpr-export/

RUN pnpm --filter @simpictures/shared build && \
    pnpm --filter @simpictures/gdpr-export build

FROM public.ecr.aws/lambda/nodejs:26
COPY --from=builder /build/functions/gdpr-export/dist ${LAMBDA_TASK_ROOT}/dist
CMD ["dist/index.handler"]
