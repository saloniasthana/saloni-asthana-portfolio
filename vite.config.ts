import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * In `npm run dev`, answers /api/owl with the real Vercel function (api/owl.ts),
 * so the contact form can be tried locally. Secrets come from .env.local.
 */
function owlApiInDev(env: Record<string, string>): Plugin {
  return {
    name: 'owl-api-dev',
    apply: 'serve',
    configureServer(server) {
      for (const [k, v] of Object.entries(env))
        if (!/^VITE_/.test(k) && process.env[k] === undefined) process.env[k] = v;
      server.middlewares.use('/api/owl', async (req, res) => {
        try {
          const mod = (await server.ssrLoadModule('/api/owl.ts')) as Record<
            string,
            (r: Request) => Promise<Response> | Response
          >;
          const handler = mod[req.method ?? 'GET'];
          if (!handler) {
            res.statusCode = 405;
            res.end();
            return;
          }
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers))
            if (typeof v === 'string') headers.set(k, v);
          headers.set('x-forwarded-for', req.socket.remoteAddress ?? 'local');
          const request = new Request(`http://localhost${req.originalUrl ?? '/api/owl'}`, {
            method: req.method,
            headers,
            body: chunks.length ? Buffer.concat(chunks) : undefined,
          });
          const response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(String(err));
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, reason: 'error' }));
        }
      });
    },
  };
}

/**
 * Social previews need absolute URLs. SITE_URL wins (set it once a custom domain exists);
 * on Vercel the project's production domain is used. Without either, the tags are left out
 * rather than pointing at a guessed address.
 */
function socialMeta(env: Record<string, string>): Plugin {
  const raw =
    env.SITE_URL ||
    process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '');
  const site = raw.replace(/\/+$/, '');
  return {
    name: 'social-meta',
    transformIndexHtml() {
      if (!site) return [];
      const meta = (attrs: Record<string, string>) => ({
        tag: 'meta',
        attrs,
        injectTo: 'head' as const,
      });
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' },
        meta({ property: 'og:url', content: `${site}/` }),
        meta({ property: 'og:image', content: `${site}/og-image.jpg` }),
        meta({ property: 'og:image:width', content: '1200' }),
        meta({ property: 'og:image:height', content: '630' }),
        meta({
          property: 'og:image:alt',
          content:
            'A floating island academy at night: portfolio of Saloni Asthana, Software Engineer',
        }),
        meta({ name: 'twitter:image', content: `${site}/og-image.jpg` }),
      ];
    },
  };
}

/**
 * Preloads the two fonts the first screen is set in, so text doesn't jump when they arrive.
 * Their file names carry build hashes, so the links are written after the bundle exists.
 */
function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const files = Object.keys(ctx.bundle ?? {}).filter((f) =>
          /(inter|cinzel)-latin-wght-normal-[\w-]+\.woff2$/.test(f),
        );
        return files.map((f) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head' as const,
        }));
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss(), owlApiInDev(env), socialMeta(env), preloadFonts()],
    build: {
      // The 3D world (three.js + R3F) is one lazily loaded chunk; it's large by nature.
      chunkSizeWarningLimit: 1400,
    },
  };
});
