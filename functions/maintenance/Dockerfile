FROM public.ecr.aws/lambda/nodejs:26 AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@12.21.0

WORKDIR /build

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/db/package.json ./packages/db/
COPY packages/shared/package.json ./packages/shared/
COPY functions/maintenance/package.json ./functions/maintenance/

RUN pnpm install --no-frozen-lockfile

COPY packages/db/ ./packages/db/
COPY packages/shared/ ./packages/shared/
COPY functions/maintenance/ ./functions/maintenance/

RUN pnpm --filter @simpictures/shared build && \
    pnpm --filter @simpictures/maintenance build

FROM public.ecr.aws/lambda/nodejs:26
RUN dnf install -y postgresql16 && dnf clean all
COPY --from=builder /build/functions/maintenance/dist ${LAMBDA_TASK_ROOT}/dist
CMD ["dist/index.handler"]
