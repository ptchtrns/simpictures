import { createServer } from 'node:http';
import { handler } from '../src/index';

/*
 * Local stand-in for the Lambda runtime. MiniStack registers this function in
 * proxy mode (terraform/local) and forwards every invocation here as an HTTP
 * POST whose body is the event; the response body is the function result.
 * Errors are answered in Lambda's error shape so MiniStack records them as a
 * failed invocation rather than a transport error.
 *
 * Started by `pnpm dev` together with the apps, or alone with
 *   pnpm --filter @simpictures/image-process dev
 */

const port = Number(process.env.PORT ?? 9001);

const server = createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/invoke') {
    res.writeHead(404).end();
    return;
  }

  const chunks: Buffer[] = [];
  req.on('data', (chunk: Buffer) => chunks.push(chunk));
  req.on('end', async () => {
    const requestId = req.headers['x-amzn-lambda-request-id'] ?? '-';
    const started = Date.now();
    try {
      const event = JSON.parse(Buffer.concat(chunks).toString() || '{}');
      const result = await handler(event);
      res
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(result ?? null));
      console.log(`[${requestId}] ok in ${Date.now() - started}ms`);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error(`[${requestId}] failed:`, error);
      res.writeHead(500, { 'Content-Type': 'application/json' }).end(
        JSON.stringify({
          errorType: error.name,
          errorMessage: error.message,
          stackTrace: error.stack?.split('\n') ?? [],
        }),
      );
    }
  });
});

server.listen(port, () => {
  console.log(
    `image-process dev server listening on http://localhost:${port}/invoke`,
  );
});
