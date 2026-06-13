FROM --platform=linux/arm64 public.ecr.aws/lambda/nodejs:24 AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@10

WORKDIR /build

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY functions/db-backup/package.json ./functions/db-backup/

RUN echo "inject-workspace-packages=true" >> .npmrc && \
    pnpm install --no-frozen-lockfile

COPY functions/db-backup/ ./functions/db-backup/

RUN pnpm --filter @simpictures/db-backup build && \
    pnpm deploy --filter @simpictures/db-backup --prod /prod

FROM --platform=linux/arm64 public.ecr.aws/lambda/nodejs:24
RUN dnf install -y postgresql16 && dnf clean all
COPY --from=builder /prod/dist ${LAMBDA_TASK_ROOT}/dist
COPY --from=builder /prod/node_modules ${LAMBDA_TASK_ROOT}/node_modules
CMD ["dist/index.handler"]
