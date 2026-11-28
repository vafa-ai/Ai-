import { spawn, type ChildProcess } from 'child_process';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const WORKER_HOST = '127.0.0.1';
const WORKER_PORT = 8765;

let workerProc: ChildProcess | null = null;

function startPythonWorker(): void {
  if (workerProc) return;
  workerProc = spawn('python3', ['-m', 'vafa_engine.server_worker'], {
    cwd: __dirname,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  workerProc.stdout?.on('data', (d) => process.stdout.write(`[vafa-engine] ${d}`));
  workerProc.stderr?.on('data', (d) => process.stderr.write(`[vafa-engine:err] ${d}`));
  workerProc.on('exit', (code) => {
    console.error(`[vafa-engine] exited with code ${code}`);
    workerProc = null;
  });
}

async function waitForWorker(retries = 30): Promise<void> {
  for (let i = 0; i < retries; i++) {
    const ok = await new Promise<boolean>((resolve) => {
      const req = http.get(`http://${WORKER_HOST}:${WORKER_PORT}/health`, (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      });
      req.on('error', () => resolve(false));
      req.setTimeout(500, () => {
        req.destroy();
        resolve(false);
      });
    });
    if (ok) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Vafa AI Coding Engine worker failed to start');
}

// Simple sliding-window rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || 'local';
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  bucket.count += 1;
  if (bucket.count > 240) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait briefly.' });
    return;
  }
  next();
}

function proxyToWorker(workerPath: string, req: Request, res: Response, isStream = false): void {
  const payload = req.method === 'GET' ? null : JSON.stringify(req.body ?? {});
  const headers: Record<string, string | number> = {
    Accept: isStream ? 'text/event-stream' : 'application/json',
  };
  if (payload !== null) {
    headers['Content-Type'] = 'application/json';
    headers['Content-Length'] = Buffer.byteLength(payload);
  }

  const proxyReq = http.request(
    {
      hostname: WORKER_HOST,
      port: WORKER_PORT,
      path: workerPath,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.status(proxyRes.statusCode || 200);
      for (const [k, v] of Object.entries(proxyRes.headers)) {
        if (v !== undefined) res.setHeader(k, v);
      }
      proxyRes.pipe(res);
    },
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.status(502).json({ error: 'Vafa Engine unreachable', detail: err.message });
    }
  });

  if (payload !== null) proxyReq.write(payload);
  proxyReq.end();
}

async function main(): Promise<void> {
  startPythonWorker();
  await waitForWorker();

  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', rateLimit);

  // Health & Projects
  app.get('/api/health', (req, res) => proxyToWorker('/health', req, res));
  app.get('/api/projects', (req, res) => proxyToWorker('/projects', req, res));
  app.get('/api/projects/:id/diff', (req, res) => {
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    proxyToWorker(`/projects/${encodeURIComponent(req.params.id)}/diff${qs}`, req, res);
  });
  app.get('/api/projects/:id', (req, res) => proxyToWorker(`/projects/${encodeURIComponent(req.params.id)}`, req, res));
  app.post('/api/projects/save-file', (req, res) => proxyToWorker('/projects/save-file', req, res));
  app.post('/api/projects/delete-file', (req, res) => proxyToWorker('/projects/delete-file', req, res));
  app.post('/api/projects/rollback', (req, res) => proxyToWorker('/projects/rollback', req, res));
  app.post('/api/projects/favorite', (req, res) => proxyToWorker('/projects/favorite', req, res));
  app.post('/api/projects/archive', (req, res) => proxyToWorker('/projects/archive', req, res));
  app.post('/api/projects/rename', (req, res) => proxyToWorker('/projects/rename', req, res));
  app.post('/api/projects/delete', (req, res) => proxyToWorker('/projects/delete', req, res));

  // Search, Providers, Notifications, Code Review
  app.get('/api/messages/search', (req, res) => {
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    proxyToWorker(`/messages/search${qs}`, req, res);
  });
  app.get('/api/providers', (req, res) => proxyToWorker('/providers', req, res));
  app.post('/api/providers', (req, res) => proxyToWorker('/providers', req, res));
  app.post('/api/providers/activate', (req, res) => proxyToWorker('/providers/activate', req, res));
  app.post('/api/providers/test', (req, res) => proxyToWorker('/providers/test', req, res));
  app.get('/api/notifications', (req, res) => proxyToWorker('/notifications', req, res));
  app.post('/api/notifications/read', (req, res) => proxyToWorker('/notifications/read', req, res));
  app.post('/api/analyze/code-review', (req, res) => proxyToWorker('/analyze/code-review', req, res));

  // AI Multi-Agent SSE Stream & Synchronous Run (for Android client)
  app.post('/api/chat/stream', (req, res) => proxyToWorker('/chat/stream', req, res, true));
  app.post('/api/chat/run', (req, res) => {
    const payload = JSON.stringify(req.body ?? {});
    const pReq = http.request(
      {
        hostname: WORKER_HOST,
        port: WORKER_PORT,
        path: '/chat/stream',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
      },
      (pRes) => {
        let buf = '';
        pRes.on('data', (chunk) => {
          buf += chunk.toString('utf-8');
        });
        pRes.on('end', () => {
          const match = buf.match(/event: complete\ndata: (.*)\n/);
          if (match) {
            res.status(200).type('application/json').send(match[1]);
          } else {
            res.status(500).json({ error: 'Pipeline did not return completion payload' });
          }
        });
      },
    );
    pReq.on('error', (err) => res.status(502).json({ error: err.message }));
    pReq.write(payload);
    pReq.end();
  });

  // Sandbox, Models, Feedback, Security, Builds
  app.post('/api/sandbox/run', (req, res) => proxyToWorker('/sandbox/run', req, res));
  app.get('/api/models', (req, res) => proxyToWorker('/models', req, res));
  app.post('/api/models/train', (req, res) => proxyToWorker('/models/train', req, res));
  app.post('/api/feedback', (req, res) => proxyToWorker('/feedback', req, res));
  app.get('/api/security/logs', (req, res) => proxyToWorker('/security/logs', req, res));
  app.get('/api/build/environment', (req, res) => proxyToWorker('/build/environment', req, res));
  app.get('/api/build/zip/:id', (req, res) => proxyToWorker(`/build/zip/${encodeURIComponent(req.params.id)}`, req, res));
  app.get('/api/build/android-source', (req, res) => proxyToWorker('/build/android-source', req, res));
  app.get('/api/build/full-platform', (req, res) => proxyToWorker('/build/full-platform', req, res));

  // Auth
  app.post('/api/auth/login', (req, res) => proxyToWorker('/auth/login', req, res));
  app.post('/api/auth/register', (req, res) => proxyToWorker('/auth/register', req, res));

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vafa Code AI server running on http://0.0.0.0:${PORT}`);
  });
}

process.on('SIGINT', () => {
  workerProc?.kill();
  process.exit(0);
});
process.on('SIGTERM', () => {
  workerProc?.kill();
  process.exit(0);
});

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
