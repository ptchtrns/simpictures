FROM --platform=linux/arm64 public.ecr.aws/lambda/nodejs:24 AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@10

WORKDIR /build

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY functions/image-process/package.json ./functions/image-process/

RUN echo "inject-workspace-packages=true" >> .npmrc && \
    pnpm install --no-frozen-lockfile

COPY packages/shared/ ./packages/shared/
COPY functions/image-process/ ./functions/image-process/

RUN pnpm --filter @simpictures/shared build && \
    pnpm --filter @simpictures/image-process build && \
    pnpm deploy --filter @simpictures/image-process --prod /prod

FROM --platform=linux/arm64 public.ecr.aws/lambda/nodejs:24
COPY --from=builder /prod/dist ${LAMBDA_TASK_ROOT}/dist
COPY --from=builder /prod/node_modules ${LAMBDA_TASK_ROOT}/node_modules
COPY functions/image-process/src/watermark_dark.svg ${LAMBDA_TASK_ROOT}/dist/
COPY functions/image-process/src/watermark_white.svg ${LAMBDA_TASK_ROOT}/dist/
CMD ["dist/index.handler"]
