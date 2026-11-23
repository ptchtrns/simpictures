FROM public.ecr.aws/lambda/nodejs:26 AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@12.21.0

WORKDIR /build

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY functions/image-process/package.json ./functions/image-process/

RUN pnpm install --no-frozen-lockfile

COPY packages/shared/ ./packages/shared/
COPY functions/image-process/ ./functions/image-process/

RUN pnpm --filter @simpictures/shared build && \
    pnpm --filter @simpictures/image-process build && \
    pnpm deploy --filter @simpictures/image-process --prod /prod

FROM public.ecr.aws/lambda/nodejs:26
COPY --from=builder /prod/dist ${LAMBDA_TASK_ROOT}/dist
COPY --from=builder /prod/node_modules ${LAMBDA_TASK_ROOT}/node_modules
COPY functions/image-process/src/watermark_dark.svg ${LAMBDA_TASK_ROOT}/dist/
COPY functions/image-process/src/watermark_white.svg ${LAMBDA_TASK_ROOT}/dist/
CMD ["dist/index.handler"]
