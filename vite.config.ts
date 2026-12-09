import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { createGroqCoinMiddleware } from './server/groqCoinService.mjs';

function groqCoinApiPlugin(env: Record<string, string>): Plugin {
  const middleware = createGroqCoinMiddleware({ ...process.env, ...env });
  return {
    name: 'groq-coin-api',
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
    plugins: [react(), groqCoinApiPlugin(env)],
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
