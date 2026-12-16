import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const notFoundPage = path.resolve(__dirname, 'public', '404.html');

function createNotFoundMiddleware(root: string): Connect.NextHandleFunction {
  return (req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || res.writableEnded) {
      return next();
    }

    const accept = req.headers.accept;
    if (accept && !accept.includes('text/html') && !accept.includes('*/*')) {
      return next();
    }

    let pathname = '/';
    try {
      pathname = decodeURIComponent((req.url ?? '/').split(/[?#]/)[0]);
    } catch {
      return next();
    }

    // Legacy /blog URLs → /writing
    if (/^\/blog\/?$/.test(pathname)) {
      res.statusCode = 301;
      res.setHeader('Location', '/writing');
      res.end();
      return;
    }
    const legacyBlogMatch = pathname.match(/^\/blog\/([^/.]+)\/?$/);
    if (legacyBlogMatch) {
      const query = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.statusCode = 301;
      res.setHeader('Location', `/writing/${decodeURIComponent(legacyBlogMatch[1])}/${query}`);
      res.end();
      return;
    }

    const postMatch = pathname.match(/^\/writing\/([^/.]+)\/?$/);
    if (postMatch && !pathname.endsWith('/')) {
      const slug = decodeURIComponent(postMatch[1]);
      if (fs.existsSync(path.join(root, 'writing', slug, 'index.html'))) {
        const query = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
        res.statusCode = 301;
        res.setHeader('Location', `/writing/${slug}/${query}`);
        res.end();
        return;
      }
    }
    const isSpaPostPath =
      postMatch !== null &&
      fs.existsSync(path.join(root, 'blogs', `${decodeURIComponent(postMatch[1])}.md`));

    if (
      pathname === '/' ||
      pathname === '/vibecheck' ||
      pathname === '/vibecheck/' ||
      /^\/(writing|work|projects|home|about)\/?$/.test(pathname) ||
      isSpaPostPath
    ) {
      const query = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      req.url = `/index.html${query}`;
      return next();
    }

    if (pathname.endsWith('.html')) {
      const filePath = path.resolve(root, `.${pathname}`);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        return next();
      }
    }

    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(notFoundPage).pipe(res);
  };
}

function localNotFoundPlugin(): Plugin {
  return {
    name: 'tp-os-local-404',
    configureServer(server) {
      return () => {
        server.middlewares.use(createNotFoundMiddleware(server.config.root));
      };
    },
    configurePreviewServer(server) {
      return () => {
        const distRoot = path.resolve(server.config.root, server.config.build.outDir);
        server.middlewares.use(createNotFoundMiddleware(distRoot));
      };
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      base: '/',
      appType: 'mpa',
      build: {
        target: 'es2015',
      },
      server: {
        port: 3000,
        host: '0.0.0.0',
        allowedHosts: ['dichromic-suspectingly-marylynn.ngrok-free.dev'],
      },
      plugins: [react(), localNotFoundPlugin()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      assetsInclude: ['**/*.md']
    };
});
