import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { createCloudflareCoinMiddleware } from './server/cloudflareCoinService.mjs';

function cloudflareCoinApiPlugin(env: Record<string, string>): Plugin {
  const middleware = createCloudflareCoinMiddleware({ ...process.env, ...env });
  return {
    name: 'cloudflare-coin-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), cloudflareCoinApiPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react-router-dom',
        'framer-motion',
        'zustand',
        'lucide-react',
        'clsx',
        'tailwind-merge',
      ],
    },
    server: {
      host: true,
    },
    preview: {
      host: true,
    },
  };
});
