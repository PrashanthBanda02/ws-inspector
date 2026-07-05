import { defineConfig, loadEnv, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import httpProxy from 'http-proxy';

/**
 * Proxies /api and /ws to a backend whose URL is configurable at RUNTIME from
 * the UI (POST /__config { target }). Same-origin proxying is what lets the
 * tool own its session cookie, so we can't connect the browser straight to the
 * backend — instead we keep the proxy but make its target mutable.
 */
function dynamicBackendProxy(defaultTarget: string): PluginOption {
  const state = { target: defaultTarget };
  const proxy = httpProxy.createProxyServer({ changeOrigin: true, ws: true });

  // Per-request tracing is opt-in (VITE_PROXY_DEBUG=1); errors always log.
  const verbose = process.env.VITE_PROXY_DEBUG === '1';
  proxy.on('error', (err, req) => {
    console.error(`[proxy] error ${req?.url ?? ''}: ${err.message}`);
  });
  if (verbose) {
    proxy.on('proxyReq', (_pr, req) =>
      console.log(`[proxy] → ${req.method} ${req.url} → ${state.target}`)
    );
    proxy.on('proxyRes', (pr, req) =>
      console.log(`[proxy] ← ${pr.statusCode} ${req.url}`)
    );
    proxy.on('open', () => console.log('[proxy] ws socket opened'));
  }

  const shouldProxy = (url?: string) =>
    !!url && (url.startsWith('/api') || url.startsWith('/ws'));
  const normalize = (t: string) => t.trim().replace(/\/+$/, '');

  return {
    name: 'dynamic-backend-proxy',
    configureServer(server) {
      // Runtime config: GET current target, POST to change it.
      server.middlewares.use('/__config', (req, res) => {
        const reply = () => {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ target: state.target }));
        };
        if (req.method === 'POST') {
          let body = '';
          req.on('data', (c) => (body += c));
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body || '{}');
              if (typeof parsed.target === 'string' && parsed.target.trim()) {
                state.target = normalize(parsed.target);
                console.log(`[ws-inspector] backend target → ${state.target}`);
              }
            } catch {
              /* ignore malformed body */
            }
            reply();
          });
        } else {
          reply();
        }
      });

      // Forward /api and /ws to the current target.
      server.middlewares.use((req, res, next) => {
        if (shouldProxy(req.url)) proxy.web(req, res, { target: state.target });
        else next();
      });

      // Forward the SockJS WebSocket upgrade (leave Vite HMR's own ws alone).
      server.httpServer?.on('upgrade', (req, socket, head) => {
        if (shouldProxy(req.url))
          proxy.ws(req, socket, head, { target: state.target });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const defaultTarget =
    process.env.VITE_BI_API_URL || env.VITE_BI_API_URL || 'http://localhost:8081';
  console.log(`[ws-inspector] initial backend target → ${defaultTarget}`);

  return {
    plugins: [react(), dynamicBackendProxy(defaultTarget)],
    // sockjs-client references `global`, undefined in the browser.
    define: { global: 'globalThis' },
    server: { port: 3000, strictPort: true },
    build: { outDir: 'build', sourcemap: false },
  };
});
